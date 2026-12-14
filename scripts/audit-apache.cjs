const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const net = require("node:net");
const https = require("node:https");
const { spawn, spawnSync } = require("node:child_process");
const root = process.env.AUDIT_SITE_ROOT ? path.resolve(process.env.AUDIT_SITE_ROOT) : path.resolve(__dirname, "..");
const apache = process.env.AUDIT_APACHE_ROOT || "C:/xampp/apache";
const native = path.join(apache, "bin", "httpd.exe");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const quote = (value) => '"' + value.replace(/\\/g, "/") + '"';

async function run() {
  const sock = net.createServer();
  await new Promise((resolve) => sock.listen(0, "127.0.0.1", resolve));
  const { port } = sock.address();
  await new Promise((resolve) => sock.close(resolve));
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), "digitrick-apache-"));
  const config = path.join(temporary, "audit.conf");
  const modules = ["authz_core", "dir", "mime", "rewrite", "ssl", "headers", "socache_shmcb"];
  fs.writeFileSync(config, [
    "ServerRoot " + quote(apache), "Listen 127.0.0.1:" + port, "ServerName localhost",
    ...modules.map((name) => `LoadModule ${name}_module modules/mod_${name}.so`),
    "ErrorLog " + quote(path.join(temporary, "error.log")),
    "PidFile " + quote(path.join(temporary, "audit.pid")),
    "DocumentRoot " + quote(root),
    "SSLEngine on", "SSLCertificateFile conf/ssl.crt/server.crt", "SSLCertificateKeyFile conf/ssl.key/server.key",
    "DirectoryIndex index.html",
    '<Directory />', 'AllowOverride None', '</Directory>',
    "<Directory " + quote(root) + ">", "Options FollowSymLinks", "AllowOverride All", "Require all granted", "</Directory>",
  ].join("\n") + "\n");
  const configTest = spawnSync(native, ["-t", "-f", config], { encoding: "utf8", windowsHide: true });
  assert.equal(configTest.status, 0, configTest.stderr);
  const child = spawn(native, ["-X", "-f", config], { windowsHide: true, stdio: "ignore" });
  const read = (route) => new Promise((resolve, reject) => {
    https.get({ hostname: "127.0.0.1", port, path: route, rejectUnauthorized: false }, (response) => {
      let body = "";
      response.setEncoding("utf8").on("data", (chunk) => { body += chunk; });
      response.on("end", () => resolve({ status: response.statusCode, location: response.headers.location, body }));
    }).on("error", reject);
  });
  try {
    for (let i = 0; i < 40; i++) {
      try { await read("/"); break; } catch { await wait(100); }
    }
    let count = 0;
    for (const [route, target] of Object.entries({
      "/projects.html": "/webdevelopment.html#web-projects",
      "/portfolio-details.html": "/webdevelopment.html#web-projects",
      "/blog-details.html": "/blog.html",
      "/ecommerce.html": "/webdevelopment.html#e-commerce",
      "/EcommerceSolution.html": "/webdevelopment.html#e-commerce",
      "/corporate-training/": "/corporate-training",
      "/corporate-training/index.html": "/corporate-training",
    })) {
      const response = await read(route);
      assert.equal(response.status, 301, route);
      assert.equal(new URL(response.location).pathname + new URL(response.location).hash, target, route);
      count++;
    }
    for (const route of ["/ai-automation.html", "/chatbot.html", "/cloud.html", "/Testing.html", "/service-details.html?service=qa"]) {
      assert.equal((await read(route)).status, 410, route);
      count++;
    }
    const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
    for (const [, url] of sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)) {
      const response = await read(new URL(url).pathname);
      assert.equal(response.status, 200, url);
      assert.ok(response.body.includes('rel="canonical" href="' + url + '"'), url);
      count++;
    }
    for (const route of ["/training/web-software-development", "/training/app-development", "/training/seo-digital-marketing", "/training/qa-testing", "/training/cloud-hosting", "/training/internship-readiness"]) {
      assert.equal((await read(route)).status, 200, route);
      count++;
    }
    if (process.env.AUDIT_SITE_ROOT) {
      assert.equal((await read("/apply.html")).status, 301);
      assert.match((await read("/apply.html")).location, /\/jobs\.html$/);
      assert.equal((await read("/jobs-admin.html")).status, 410);
      assert.equal((await read("/assets/js/jobs-data.js")).status, 404);
      assert.match((await read("/jobs.html")).body, /Careers at Digi Trick Consultancy/);
      count += 4;
    }
    console.log(count + " real Apache HTTPS route and canonical checks passed.");
  } catch (error) {
    const log = path.join(temporary, "error.log");
    if (fs.existsSync(log)) console.error(fs.readFileSync(log, "utf8").trim().split(/\r?\n/).slice(-6).join("\n"));
    throw error;
  } finally {
    if (child.pid && child.exitCode === null) await new Promise((resolve) => { child.once("exit", resolve); child.kill(); });
    if (path.dirname(temporary) === path.resolve(os.tmpdir()) && path.basename(temporary).startsWith("digitrick-apache-")) {
      fs.rmSync(temporary, { recursive: true, force: true, maxRetries: 5 });
    }
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
