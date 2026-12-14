const assert = require("node:assert/strict");
const path = require("node:path");
const net = require("node:net");
const { spawn, spawnSync } = require("node:child_process");
const root = process.env.AUDIT_SITE_ROOT ? path.resolve(process.env.AUDIT_SITE_ROOT) : path.resolve(__dirname, "..");
const php = process.env.AUDIT_PHP || "C:/xampp/php/php.exe";
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const env = { ...process.env, TRAINING_APPS_SCRIPT_URL: "", TRAINING_APPS_SCRIPT_TOKEN: "" };

async function startLoopbackPort() {
  const socket = net.createServer();
  await new Promise((resolve) => socket.listen(0, "127.0.0.1", resolve));
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

function captureMail() {
  const received = [];
  const sink = net.createServer((socket) => {
    let buffer = "", body = "", receiving = false;
    const envelope = [];
    socket.setEncoding("utf8");
    socket.write("220 audit.local SMTP\r\n");
    socket.on("data", (chunk) => {
      buffer += chunk;
      let next;
      while ((next = buffer.indexOf("\r\n")) !== -1) {
        const line = buffer.slice(0, next);
        buffer = buffer.slice(next + 2);
        if (receiving) {
          if (line === ".") {
            received.push({ envelope: envelope.slice(), body });
            body = "";
            receiving = false;
            socket.write("250 Captured locally\r\n");
          } else body += line + "\r\n";
        } else if (/^(EHLO|HELO)\b/i.test(line)) socket.write("250 audit.local\r\n");
        else if (/^(MAIL FROM|RCPT TO):/i.test(line)) { envelope.push(line); socket.write("250 OK\r\n"); }
        else if (line === "DATA") { receiving = true; socket.write("354 End with a dot\r\n"); }
        else if (line === "QUIT") socket.end("221 Bye\r\n");
        else socket.write("250 OK\r\n");
      }
    });
  });
  return { sink, received };
}

async function run() {
  for (const file of ["training-enquiry.php", "contact.php"]) {
    const result = spawnSync(php, ["-l", file], { cwd: root, encoding: "utf8" });
    assert.equal(result.status, 0, result.stderr);
    process.stdout.write(result.stdout);
  }
  // The mail server is a local sink. It never forwards messages.
  const { sink, received } = captureMail();
  await new Promise((resolve) => sink.listen(0, "127.0.0.1", resolve));
  const smtpPort = sink.address().port;
  const port = await startLoopbackPort();
  const child = spawn(php, ["-d", "SMTP=127.0.0.1", "-d", "smtp_port=" + smtpPort, "-d", "display_errors=0", "-S", "127.0.0.1:" + port, "-t", root], { env, windowsHide: true, stdio: "ignore" });
  const endpoint = "http://127.0.0.1:" + port;
  let count = 0;
  try {
    for (let i = 0; i < 30; i++) {
      try { await fetch(endpoint + "/contact.php"); break; } catch { await pause(70); }
    }
    const req = async (fields, status, message, file) => {
      let response;
      if (fields) {
        const data = new FormData();
        for (const [key, value] of Object.entries(fields)) {
          if (Array.isArray(value)) value.forEach((item) => data.append(key + "[]", item));
          else data.append(key, value);
        }
        if (file) data.append("syllabus", new Blob([file.contents]), file.name);
        response = await fetch(endpoint + "/training-enquiry.php", { method: "POST", body: data });
      } else response = await fetch(endpoint + "/training-enquiry.php");
      assert.match(response.headers.get("content-type"), /application\/json/);
      assert.equal(response.status, status);
      const body = await response.json();
      assert.equal(body.ok, status === 200);
      assert.match(body.message, message);
      count++;
    };
    const base = { name: "QA Person", email: "qa@example.test", phone: "2025550147", details: "Synthetic audit only" };
    const quote = { ...base, formType: "trainer_quote", company: "QA Team", buyer: "Company (end client)", topic: "Java", mode: "Online", participants: "18", lastName: "Sample", designation: "Manager", domain: "Education", trainingLevel: "Beginner", trainerExperience: "2 to 5 years", labRequired: "No", materials: "Yes", followUp: "No", audience: "QA learners" };
    const talent = { ...base, formType: "talent", company: "QA Team", designation: "Manager", addressLine1: "QA Street", city: "Lucknow", region: "UP", postalCode: "226001", country: "India", jobRole: "Engineer", positions: "2", domain: "IT", jobType: "Full-time", employmentType: "Permanent", workMode: "Remote", workLocation: "India", jobDescription: "Synthetic description", skills: "QA", experience: ["Fresher"] };
    const college = { ...base, formType: "college", designation: "TPO", institution: "QA College", city: "Lucknow", programmes: ["Python"] };
    await req(null, 405, /website form/);
    await req({ ...base, formType: "wrong" }, 422, /listed options/);
    await req({ ...college, website: "bot" }, 422, /could not accept/);
    await req({ ...college, email: "missing-at-sign" }, 422, /valid email/);
    await req({ ...college, phone: "123" }, 422, /valid contact/);
    await req({ ...college, programmes: [] }, 422, /at least one/);
    await req({ ...quote, mode: "Onsite" }, 422, /location/);
    await req({ ...quote, startDate: "2027-03-11", endDate: "2027-03-09" }, 422, /end date/);
    await req(quote, 422, /valid PDF/, { name: "not-a-pdf.pdf", contents: "Not a PDF" });
    await req(quote, 200, /sent successfully/, { name: "sample.pdf", contents: "%PDF-1.4\n%%EOF" });
    await req(talent, 200, /sent successfully/);
    await req(college, 200, /sent successfully/);
    assert.equal(received.length, 3);
    for (const email of received) {
      assert.ok(email.envelope.some((line) => /RCPT TO:\s*<Info@digitrick\.in>/i.test(line)));
      assert.match(email.body, /Reply-To: qa@example\.test/i);
      assert.match(email.body, /Additional details: Synthetic audit only/);
    }
    assert.match(received[0].body, /Trainer Quote/);
    assert.match(received[0].body, /Company name: QA Team/);
    assert.match(received[0].body, /filename="sample.pdf"/);
    assert.match(received[0].body, /JVBERi0xLjQKJSVFT0Y=/);
    assert.match(received[1].body, /Request Talent/);
    assert.match(received[1].body, /Company name: QA Team/);
    assert.match(received[1].body, /Job title or role: Engineer/);
    assert.match(received[2].body, /Plan a College Programme/);
    assert.match(received[2].body, /Institution name: QA College/);
    assert.match(received[2].body, /Programme interest: Python/);
    count += 3;
    await new Promise((resolve) => sink.close(resolve));
    await req(talent, 503, /delivery/);
    assert.equal((await fetch(endpoint + "/contact.php")).status, 410);
    count++;
    console.log(count + " PHP checks passed, including three messages delivered to the loopback SMTP sink. No external mail was sent.");
  } finally {
    if (sink.listening) sink.close();
    if (child.pid && child.exitCode === null) await new Promise((resolve) => { child.once("exit", resolve); child.kill(); });
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
