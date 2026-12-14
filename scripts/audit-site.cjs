const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const http = require("node:http");
const { spawn } = require("node:child_process");
const assert = require("node:assert/strict");
const root = process.env.AUDIT_SITE_ROOT ? path.resolve(process.env.AUDIT_SITE_ROOT) : path.join(__dirname, "..");
const hasJobsDemo = fs.existsSync(path.join(root, "jobs-admin.html"));
const output = path.resolve(process.argv[2] || path.join(root, "tmp", "site-audit"));
const chrome = process.env.AUDIT_CHROMIUM || path.join(process.env.LOCALAPPDATA || "", "ms-playwright/chromium_headless_shell-1228/chrome-headless-shell-win64/chrome-headless-shell.exe");
const size = { desktop: [1440, 1000], tablet: [768, 1024], mobile: [390, 844] };
const mime = { html: "text/html; charset=utf-8", css: "text/css", js: "text/javascript", xml: "text/xml", txt: "text/plain", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", webp: "image/webp", pdf: "application/pdf", woff2: "font/woff2", ico: "image/x-icon" };
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const captures = [];
const requests = [];
const functional = [];
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (url.pathname.endsWith(".php")) {
    if (url.pathname === "/contact.php") {
      res.writeHead(410).end();
      return;
    }
    if (req.method !== "POST") {
      res.writeHead(405, { Allow: "POST" }).end();
      return;
    }
    let data = "";
    for await (const chunk of req) data += chunk;
    requests.push(data);
    const fail = data.includes("qa-retry@example.test");
    res.writeHead(fail ? 503 : 200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: !fail, message: fail ? "Test delivery unavailable." : "Test enquiry received." }));
    return;
  }
  let pathname = decodeURIComponent(url.pathname);
  if (!url.searchParams.has("raw")) {
    const legacy = {
      "/projects.html": "/webdevelopment.html#web-projects",
      "/portfolio-details.html": "/webdevelopment.html#web-projects",
      "/blog-details.html": "/blog.html",
      "/ecommerce.html": "/webdevelopment.html#e-commerce",
      "/ecommercesolution.html": "/webdevelopment.html#e-commerce",
      "/corporate-training/": "/corporate-training",
      "/corporate-training/index.html": "/corporate-training",
    };
    if (legacy[pathname.toLowerCase()]) {
      res.writeHead(301, { Location: legacy[pathname.toLowerCase()] }).end();
      return;
    }
    if (/^\/(?:ai-automation|chatbot|cloud|testing)\.html$/i.test(pathname)) {
      res.writeHead(410).end("Gone");
      return;
    }
  }
  if (pathname === "/corporate-training") pathname = "/corporate-training/index.html";
  if (pathname === "/") pathname = "/index.html";
  const filename = path.resolve(root, "." + pathname);
  if (!filename.startsWith(root + path.sep)) {
    res.writeHead(403).end();
    return;
  }
  try {
    if (!fs.statSync(filename).isFile()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": mime[filename.split(".").at(-1)] || "application/octet-stream" });
    fs.createReadStream(filename).pipe(res);
  } catch {
    res.writeHead(404).end();
  }
});

function inspectPage() {
  const box = (node) => node.getBoundingClientRect();
  const visible = (node) => box(node).width > 0 && box(node).height > 0 && getComputedStyle(node).visibility !== "hidden";
  const label = (node) => node.tagName.toLowerCase() + (node.id ? "#" + node.id : "") + (typeof node.className === "string" && node.className ? "." + node.className.trim().split(/\s+/).slice(0, 3).join(".") : "");
  const base = location.origin;
  const head = [...document.querySelectorAll("h1")].filter(visible);
  const ids = [...document.querySelectorAll("[id]")].map((node) => node.id);
  return {
    title: document.title,
    h1: head.map((node) => node.textContent.trim()),
    viewport: innerWidth,
    pageWidth: document.documentElement.scrollWidth,
    pageHeight: document.documentElement.scrollHeight,
    overflow: [...document.querySelectorAll("body *")].filter((node) => visible(node) && (box(node).right > innerWidth + 2 || box(node).left < -2) && !node.closest(".swiper,.glightbox-container")).map(label).slice(0, 20),
    chrome: [document.querySelectorAll(".site-header").length, document.querySelectorAll(".site-footer").length],
    duplicates: ids.filter((value, index) => ids.indexOf(value) !== index),
    unlabeled: [...document.querySelectorAll("input:not([type='hidden']):not([type='submit']),select,textarea")].filter((node) => visible(node) && !node.hasAttribute("aria-label") && !node.hasAttribute("aria-labelledby") && !node.labels?.length).map((node) => node.name || label(node)),
    emptyControls: [...document.querySelectorAll("a,button")].filter((node) => visible(node) && !node.textContent.trim() && !node.querySelector("img[alt]:not([alt=''])") && !node.getAttribute("aria-label") && !node.getAttribute("aria-labelledby") && !node.title).map(label),
    images: [...document.images].filter((node) => visible(node) && node.getAttribute("src")).map((node) => ({ src: node.src, missingAlt: !node.hasAttribute("alt"), broken: node.complete && !node.naturalWidth, distortion: getComputedStyle(node).objectFit === "fill" && node.naturalWidth && Math.abs((box(node).width / box(node).height) / (node.naturalWidth / node.naturalHeight) - 1) > .18 })).filter((item) => item.missingAlt || item.broken || item.distortion),
    missingLocalHashes: [...document.querySelectorAll("a[href^='#']:not([href='#'])")].filter((node) => !document.getElementById(decodeURIComponent(node.hash.slice(1)))).map((node) => node.getAttribute("href")),
    links: [...new Set([...document.querySelectorAll("a[href]")].map((node) => node.href).filter((href) => href.startsWith(base) || /^https?:/.test(href)))],
    forms: [...document.forms].map((form) => ({ id: form.id || form.className, action: form.getAttribute("action") || "", method: form.method })),
    canonical: document.querySelector("link[rel=canonical]")?.href,
    description: document.querySelector("meta[name=description]")?.content,
  };
}

async function run() {
  fs.mkdirSync(output, { recursive: true });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + server.address().port;
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "digitrick-audit-"));
  const child = spawn(chrome, ["--headless", "--disable-background-networking", "--no-first-run", "--disable-gpu", "--remote-debugging-port=0", "--user-data-dir=" + profile, "about:blank"], { windowsHide: true, stdio: "ignore" });
  child.on("error", (error) => console.error(error.message));
  let ws;
  try {
    let port;
    for (let i = 0; i < 100 && !port; i++) {
      try { port = fs.readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").split(/\r?\n/)[0]; } catch {}
      if (!port) await wait(70);
    }
    assert.ok(port, "Chromium did not expose a debugging port");
    const [page] = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
    ws = new WebSocket(page.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
    let sequence = 0;
    const pending = new Map();
    let telemetry = { errors: [], console: [], failed: [] };
    const resources = new Map();
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (message.id) {
        const { resolve, reject } = pending.get(message.id) || {};
        pending.delete(message.id);
        message.error ? reject?.(message.error) : resolve?.(message.result);
      }
      if (message.method === "Runtime.exceptionThrown") telemetry.errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
      if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) telemetry.console.push(message.params.args.map((arg) => arg.value || arg.description).join(" "));
      if (message.method === "Network.requestWillBeSent") resources.set(message.params.requestId, message.params.request.url);
      if (message.method === "Network.loadingFailed" && !message.params.canceled) telemetry.failed.push([resources.get(message.params.requestId), message.params.errorText]);
      if (message.method === "Network.responseReceived" && message.params.response.status >= 400) telemetry.failed.push([message.params.response.url, message.params.response.status]);
    };
    const call = (method, params = {}) => new Promise((resolve, reject) => { pending.set(++sequence, { resolve, reject }); ws.send(JSON.stringify({ id: sequence, method, params })); });
    const evaluate = async (expression) => {
      const result = await call("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
      return result.result.value;
    };
    await call("Page.enable");
    await call("Runtime.enable");
    await call("Network.enable");
    await call("Browser.setDownloadBehavior", { behavior: "deny" });
    if (!process.env.AUDIT_EXTERNAL) await call("Network.setBlockedURLs", { urls: ["https://*"] });
    await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const visit = async (route) => {
      telemetry = { errors: [], console: [], failed: [] };
      resources.clear();
      await call("Page.navigate", { url: origin + route });
      const expected = new URL(origin + route);
      if (expected.pathname === "/projects.html") expected.pathname = "/webdevelopment.html";
      for (let i = 0; i < 160; i++) {
        if (await evaluate("location.origin===" + JSON.stringify(origin) + " && location.pathname===" + JSON.stringify(expected.pathname) + " && document.readyState==='complete'")) break;
        await wait(35);
      }
      await wait(110);
    };
    const files = fs.readdirSync(root).filter((file) => /\.html$/i.test(file));
    const routes = files.map((file) => [file, "/" + file + (/^(ai-automation|chatbot|cloud|testing|ecommerce|ecommercesolution|portfolio-details|blog-details)\.html$/i.test(file) ? "?raw" : "")]).concat([["corporate-training", "/corporate-training"]]);
    if (hasJobsDemo) routes.push(["jobs-admin-dashboard", "/jobs-admin.html"]);
    for (const [viewport, [width, height]] of Object.entries(size)) {
      await call("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false });
      for (const [name, route] of routes) {
        if (name === "jobs-admin-dashboard") {
          await evaluate("sessionStorage.setItem('digitrick_admin_demo_auth','true')");
        } else if (name === "jobs-admin.html") {
          await evaluate("sessionStorage.removeItem('digitrick_admin_demo_auth')");
        }
        await visit(route);
        const capture = await evaluate("(" + inspectPage + ")()");
        capture.name = name;
        capture.viewportName = viewport;
        capture.route = route;
        capture.url = await evaluate("location.href");
        capture.telemetry = telemetry;
        await evaluate(`scrollTo({top:0,behavior:"instant"});new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))`);
        const screenshot = await call("Page.captureScreenshot", { format: "jpeg", quality: 75, captureBeyondViewport: true, clip: { x: 0, y: 0, width, height: Math.min(capture.pageHeight, 15000), scale: 1 } });
        capture.screenshot = viewport + "-" + name.replace(/\.html$/i, "") + ".jpg";
        fs.writeFileSync(path.join(output, capture.screenshot), Buffer.from(screenshot.data, "base64"));
        captures.push(capture);
      }
      console.log(viewport + ": " + routes.length + " screenshots");
    }

    const check = async (title, body) => {
      try { await body(); functional.push({ title, pass: true }); }
      catch (error) { functional.push({ title, pass: false, error: error.message }); }
    };
    const attempt = async (expression) => {
      for (let i = 0; i < 80; i++) {
        if (await evaluate(expression)) return;
        await wait(40);
      }
      throw new Error("Condition not met: " + expression);
    };
    const openRecorder = "window.open=(url)=>{window.qaOpen=url;};";
    const runForm = (selector, email, options = {}) => evaluate(`(() => {
      const form = document.querySelector(${JSON.stringify(selector)});
      for (const field of form.elements) {
        if (field.type === "hidden" || field.disabled || !field.required || field.type === "submit" || !field.name) continue;
        if (field.type === "checkbox") field.checked = true;
        else if (field.tagName === "SELECT") field.selectedIndex = field.options[0].value ? 0 : 1;
        else if (field.type === "email") field.value = ${JSON.stringify(email)};
        else if (field.type === "tel") field.value = "2025550147";
        else if (field.type === "number") field.value = field.min || "1";
        else if (field.type === "date") field.value = "2027-02-10";
        else field.value = "QA sample";
      }
      form.querySelectorAll("[data-required-options], #college-interests-hint").forEach((group) => {
        const option = group.querySelector("input[type=checkbox]") || group.parentElement.querySelector("input[type=checkbox]");
        if (option) option.checked = true;
      });
      if (form.elements.mode) form.elements.mode.value = "Online";
      if (form.elements.details) form.elements.details.value = "QA delivery note";
      if (form.elements.email) form.elements.email.value = ${JSON.stringify(email)};
      form.dispatchEvent(new Event("input"));
      ${options.upload ? `const transfer = new DataTransfer(); transfer.items.add(new File(["%PDF-1.4 synthetic QA fixture"], "${options.upload}", { type: "application/pdf" })); form.elements.syllabus.files = transfer.files;` : ""}
      const invalid = Array.from(form.elements).filter(field => !field.checkValidity()).map(field => field.name + ": " + field.validationMessage);
      if (!invalid.length) form.requestSubmit();
      return invalid;
    })()`);

    await check("Homepage contact: validation, all fields in WhatsApp URL and truthful handoff", async () => {
      await visit("/index.html");
      const result = await evaluate(`(() => {${openRecorder}
        const form = document.querySelector("#contact-form");
        const blocksEmpty = !form.checkValidity();
        for (const [key, value] of Object.entries({ name:"QA Person", email:"qa@example.test", interest:"IT development project", subject:"QA subject", message:"QA message" })) form.elements[key].value=value;
        form.requestSubmit();
        return [blocksEmpty, window.qaOpen, document.querySelector("#contact-status").textContent];
      })()`);
      assert.ok(result[0]);
      assert.equal(new URL(result[1]).pathname, "/919161236758");
      const message = new URL(result[1]).searchParams.get("text");
      for (const value of ["QA Person", "qa@example.test", "IT development project", "QA subject", "QA message"]) assert.ok(message.includes(value));
      assert.match(result[2], /Press Send/);
    });
    await check("Home and Corporate Training: readable headings, real counts, smaller hero and on-demand map", async () => {
      await visit("/index.html");
      assert.deepEqual(await evaluate(`[...document.querySelectorAll(".training-metrics dd")].map(node => node.textContent)`), ["5", "18", "3", "3 months"]);
      assert.equal(await evaluate(`getComputedStyle(document.querySelector(".pro-service-card .title a")).color`), "rgb(255, 255, 255)");
      assert.equal(await evaluate(`getComputedStyle(document.querySelector(".pro-service-card .service-link")).color`), "rgb(140, 238, 241)");
      assert.ok(await evaluate(`document.querySelector("#hero img").currentSrc.endsWith("hero-900.webp") && document.querySelector("#hero img").naturalWidth > 0`));
      assert.ok(await evaluate(`(() => {
        const button = document.querySelector("#show-contact-map");
        const map = document.querySelector("#contact-map");
        const initiallyDeferred = !map.querySelector("iframe") && map.hidden && !button.hidden;
        button.click();
        const loaded = !!map.querySelector("iframe") && button.getAttribute("aria-expanded") === "true";
        button.click();
        return initiallyDeferred && loaded && map.hidden && button.getAttribute("aria-expanded") === "false";
      })()`));
      await evaluate(`document.querySelector('[data-bs-target="#tab-2"]').click()`);
      await attempt(`document.querySelector("#tab-2").classList.contains("active")`);
      await visit("/services.html");
      assert.ok(await evaluate(`[...document.querySelectorAll(".service-band h2")].every(node => getComputedStyle(node).color === "rgb(248, 250, 252)")`));
      assert.ok(await evaluate(`[...document.querySelectorAll("#add-on-services .addon-box")].length === 4 && [...document.querySelectorAll("#add-on-services .addon-box")].every(node =>
        getComputedStyle(node).backgroundColor === "rgb(243, 249, 250)" &&
        getComputedStyle(node.querySelector("h3")).color === "rgb(23, 50, 54)" &&
        getComputedStyle(node.querySelector("p")).color === "rgb(67, 87, 92)")`));
      await visit("/corporate-training");
      assert.equal(await evaluate(`document.querySelectorAll(".training-technology").length`), 18);
      assert.equal(await evaluate(`document.querySelectorAll(".training-programme").length`), 5);
      assert.ok(await evaluate(`document.querySelector(".training-hero-image").currentSrc.endsWith("hero-900.webp") && document.querySelector(".training-hero-image").naturalWidth > 0`));
    });
    const courses = files.filter((file) => /^training-.*\.html$/i.test(file));
    for (const file of courses) await check(file + ": invalid phone, correct course and WhatsApp handoff", async () => {
      await visit("/" + file);
      const result = await evaluate(`(() => {${openRecorder}
        const form=document.querySelector("#dt-registration-form");
        const fields={regFullName:"QA Student",regEmail:"qa@example.test",regPhone:"123"};
        for(const [id,value] of Object.entries(fields)) document.getElementById(id).value=value;
        form.requestSubmit();
        const blocked=!window.qaOpen;
        document.getElementById("regPhone").value="2025550147";
        form.requestSubmit();
        const selected=document.getElementById("regSelectCourse").selectedOptions[0].textContent.trim();
        return [blocked,window.qaOpen,selected,document.querySelector("#regAlertBox").textContent];
      })()`);
      assert.ok(result[0]);
      const url = new URL(result[1]);
      assert.equal(url.pathname, "/919161236758");
      assert.ok(url.searchParams.get("text").includes(result[2]));
      assert.match(result[3], /Press Send/);
    });
    for (const [page, type, upload] of [["/request-talent.html", "talent", false], ["/corporate-training", "trainer_quote", true], ["/corporate-training", "college", false]]) {
      const selector = '.training-form:has([name="formType"][value="' + type + '"])';
      await check(type + ": required fields, multipart body, success and simulated delivery failure", async () => {
        await visit(page);
        assert.ok(await evaluate("!document.querySelector(" + JSON.stringify(selector) + ").checkValidity()"));
        if (upload) {
          assert.deepEqual(await runForm(selector, "qa-file@example.test", { upload: "invalid.exe" }), []);
          await attempt('document.querySelector(' + JSON.stringify(selector) + ').querySelector(".training-form-status").dataset.state==="error"');
        }
        assert.deepEqual(await runForm(selector, "qa@example.test", { upload: upload ? "qa-syllabus.pdf" : "" }), []);
        await attempt('document.querySelector(' + JSON.stringify(selector) + ').querySelector(".training-form-status").dataset.state==="success"');
        const submitted = requests.at(-1);
        assert.ok(submitted.includes('name="formType"') && submitted.includes(type) && submitted.includes("QA delivery note"));
        if (upload) assert.ok(submitted.includes("qa-syllabus.pdf"));
        assert.deepEqual(await runForm(selector, "qa-retry@example.test"), []);
        await attempt('document.querySelector(' + JSON.stringify(selector) + ').querySelector(".training-form-status").dataset.state==="error"');
        assert.equal(await evaluate("document.querySelector(" + JSON.stringify(selector) + ").elements.email.value"), "qa-retry@example.test");
      });
    }
    if (hasJobsDemo) await check("Jobs: filtering, admin rejection, posting, applicant resume and review", async () => {
      await visit("/jobs.html");
      assert.equal(await evaluate(`(() => {const input=document.querySelector("#jobSearch"); input.value="unmatched-QA-123";input.dispatchEvent(new Event("input"));return document.querySelectorAll(".job-card").length;})()`), 0);
      await visit("/jobs-admin.html");
      assert.ok(await evaluate(`(() => {document.querySelector("#adminUser").value="invalid";document.querySelector("#adminPass").value="invalid";document.querySelector("#adminLoginForm").requestSubmit();return document.querySelector("#adminLoginError").style.display==="block";})()`));
      await evaluate("sessionStorage.setItem('digitrick_admin_demo_auth','true')");
      await visit("/jobs-admin.html");
      assert.ok(await evaluate(`(() => {const form=document.querySelector("#jobForm");form.elements.title.value="QA Website Engineer";form.elements.category.value="QA Engineering";form.elements.summary.value="Synthetic QA listing";form.requestSubmit();return document.body.innerText.includes("QA Website Engineer");})()`));
      await visit("/jobs.html");
      assert.ok(await evaluate("document.querySelector('#jobsList').innerText.includes('QA Website Engineer')"));
      await visit("/apply.html?job=qa-website-engineer");
      assert.equal(await evaluate("document.querySelector('#jobSelect').selectedOptions[0].value"), "QA Website Engineer");
      await evaluate(`(() => {const form=document.querySelector("#applicationForm");for(const [key,value] of Object.entries({name:"QA Applicant",email:"qa@example.test",phone:"2025550147",currentLocation:"Lucknow",totalExperience:"0",message:"Synthetic QA application"}))form.elements[key].value=value;
      document.querySelector("#skillInput").value="QA Testing";document.querySelector("#addSkill").click();
      const transfer=new DataTransfer();transfer.items.add(new File(["%PDF-1.4 QA fixture"],"qa-resume.pdf",{type:"application/pdf"}));form.elements.resumeFile.files=transfer.files;form.requestSubmit();})()`);
      await attempt("getComputedStyle(document.querySelector('#applicationSuccess')).display!=='none'");
      await visit("/jobs-admin.html");
      assert.ok(await evaluate(`document.querySelector("#applicationsList").innerText.includes("QA Applicant") && !!document.querySelector('a[download="qa-resume.pdf"]')`));
      assert.ok(await evaluate(`(() => {document.querySelector('[data-edit="qa-website-engineer"]').click();const form=document.querySelector("#jobForm");form.elements.status.value="Closed";form.requestSubmit();return window.DigiTrickJobs.getJobs().find(job=>job.id==="qa-website-engineer").status==="Closed";})()`));
      await visit("/jobs.html");
      assert.ok(!await evaluate("document.querySelector('#jobsList').innerText.includes('QA Website Engineer')"));
    });
    else await check("Public Careers: email handoff and no demo application or credential surface", async () => {
      await visit("/jobs.html");
      assert.ok(await evaluate(`document.querySelector("h1").textContent.includes("Careers at Digi Trick Consultancy") &&
        document.querySelector('main a[href^="mailto:Info@digitrick.in"]') &&
        !document.querySelector('main form, a[href*="jobs-admin.html"], a[href*="apply.html"], script[src*="jobs-data.js"]')`));
    });
    await check("Keyboard and links: mobile menu, FAQ, blog, portfolio, brochure downloads", async () => {
      await visit("/index.html");
      assert.ok(await evaluate(`(() => {const toggle=document.querySelector(".site-nav-toggle");toggle.click();const open=toggle.getAttribute("aria-expanded")==="true";document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}));const faq=document.querySelector(".site-faq-button");const old=faq.getAttribute("aria-expanded");faq.click();return open&&toggle.getAttribute("aria-expanded")==="false"&&old!==faq.getAttribute("aria-expanded");})()`));
      await visit("/blog.html");
      assert.equal(await evaluate("document.querySelectorAll('.editorial-card').length"), 3);
      await visit("/projects.html");
      assert.equal(await evaluate("location.hash"), "#web-projects");
      assert.equal(await evaluate("document.querySelectorAll('.dt-project-card').length"), 7);
      for (const filename of ["Digi-Trick-Consultancy-Brochure.pdf", "Digi-Trick-Consultancy-Poster.pdf"]) {
        const response = await fetch(origin + "/output/pdf/" + filename);
        assert.equal(response.status, 200);
        assert.equal(Buffer.from(await response.arrayBuffer()).subarray(0, 4).toString(), "%PDF");
      }
    });

    // Resolve local links and fragments without sending form data or following external URLs.
    const links = [...new Set(captures.flatMap((page) => page.links))];
    const cache = new Map();
    const broken = [];
    for (const href of links.filter((url) => url.startsWith(origin))) {
      const url = new URL(href);
      url.hash = "";
      let info = cache.get(url.href);
      if (!info) {
        const result = await fetch(url);
        info = { status: result.status, text: (result.headers.get("content-type") || "").includes("text/html") ? await result.text() : "" };
        cache.set(url.href, info);
      }
      const fragment = decodeURIComponent(new URL(href).hash.slice(1));
      if (url.origin + url.pathname === origin + "/" && fragment === "main-content") continue;
      if (info.status >= 400 || (fragment && fragment !== "main-content" && info.text && !info.text.includes('id="' + fragment + '"'))) broken.push({ href: href.slice(origin.length), status: info.status, missingFragment: fragment || undefined });
    }
    fs.writeFileSync(path.join(output, "audit.json"), JSON.stringify({ origin, captures, broken, functional, checkedLinks: links.filter((url) => url.startsWith(origin)).length, external: links.filter((url) => !url.startsWith(origin)) }, null, 2));
    console.log(functional.filter((result) => result.pass).length + "/" + functional.length + " functional checks passed.");
    console.log("Report: " + path.join(output, "audit.json"));
  } finally {
    ws?.close();
    server.close();
    if (child.pid && child.exitCode === null) {
      await new Promise((resolve) => { child.once("exit", resolve); child.kill(); });
    }
    const temporary = path.resolve(profile);
    if (path.dirname(temporary) === path.resolve(os.tmpdir()) && path.basename(temporary).startsWith("digitrick-audit-")) {
      fs.rmSync(temporary, { recursive: true, force: true, maxRetries: 5 });
    }
  }
}

run().catch((error) => { console.error(error); process.exitCode = 1; });
