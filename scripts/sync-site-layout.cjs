const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const check = process.argv.includes("--check");
const nested = "corporate-training/index.html";
const pages = fs.readdirSync(root, { withFileTypes: true })
  .filter((entry) => entry.isFile() && /\.html$/i.test(entry.name))
  .map((entry) => entry.name)
  .concat(nested);

const headerPattern = /^([ \t]*)<header\b(?=[^>]*(?:id="header"|class="dt-header\b))[^>]*>[\s\S]*?<\/header>/im;
const footerPattern = /^([ \t]*)<footer\b(?=[^>]*(?:id="footer"|class="dt-footer\b))[^>]*>[\s\S]*?<\/footer>/im;
const assetVersion = "audit-20261213";

function renderHeader(file, prefix) {
  const active = (target, parent = false) => target === file
    ? ' class="active" aria-current="page"'
    : parent ? ' class="active"' : "";
  const training = /^training(?:[-.]|$)|^it-training-|^corporate-training\//i.test(file);
  const services = !training && /^(?:appdevelopment|cloud|digital-marketing|ecommerce|ai-automation|chatbot|testing|projects|portfolio-details|service-details|software-development|webdevelopment|website-development)/i.test(file);
  return `  <header id="header" class="site-header">
    <div class="site-header-inner">
      <a class="site-wordmark" href="${prefix}index.html" aria-label="Digi Trick Consultancy, home">Digi <span>Trick</span><small>Consultancy Services</small></a>
      <button class="site-nav-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav"><i class="bi bi-list" aria-hidden="true"></i></button>
      <nav class="site-nav" id="site-nav" aria-label="Main navigation">
        <ul>
          <li><a href="${prefix}index.html"${active("index.html")}>Home</a></li>
          <li><a href="${prefix}about.html"${active("about.html")}>About</a></li>
          <li><a href="${prefix}services.html"${active("services.html", services)}>Services</a></li>
          <li>
            <details class="site-training-menu">
              <summary${training ? ' class="active"' : ""}>Training</summary>
              <div class="site-training-links">
                <a href="${prefix}${nested}"${active(nested)}>Corporate &amp; College Training</a>
                <a href="${prefix}Training.html"${active("Training.html", training && file !== nested)}>Student Courses</a>
              </div>
            </details>
          </li>
          <li><a href="${prefix}jobs.html"${active("jobs.html", /^(?:apply|jobs-admin|Recruitment)\.html$/.test(file))}>Browse Jobs</a></li>
          <li><a href="${prefix}blog.html"${active("blog.html", file === "blog-details.html")}>Blogs</a></li>
          <li><a href="${prefix}index.html#contact">Contact</a></li>
        </ul>
      </nav>
    </div>
  </header>`;
}

function renderFooter(prefix, protectedFooter) {
  const links = (items) => items.map(([href, label]) =>
    `          <li><a href="${prefix}${href}">${label}</a></li>`).join("\n");
  return `  <footer id="footer" class="site-footer${protectedFooter ? " admin-protected" : ""}">
    <div class="site-footer-inner">
      <div class="site-footer-grid">
        <div class="site-footer-company">
          <a class="site-footer-brand" href="${prefix}index.html">Digi <span>Trick</span> Consultancy</a>
          <p>A brand of Ashford Pvt. Ltd.</p>
          <address>B-49, Tej Kumar Plaza, Hazratganj<br>Lucknow, Uttar Pradesh 226001</address>
          <a href="mailto:Info@digitrick.in">Info@digitrick.in</a>
          <div class="site-footer-social">
            <a href="https://www.linkedin.com/company/digi-trick-consultancy" aria-label="Digi Trick on LinkedIn"><i class="bi bi-linkedin" aria-hidden="true"></i></a>
            <a href="https://www.instagram.com/digitrickconsultancy/" aria-label="Digi Trick on Instagram"><i class="bi bi-instagram" aria-hidden="true"></i></a>
            <a href="https://x.com/Digi_Trick" aria-label="Digi Trick on X"><i class="bi bi-twitter-x" aria-hidden="true"></i></a>
          </div>
        </div>
        <div>
          <h2>Company</h2>
          <ul>
${links([
    ["about.html", "About Us"], ["services.html", "All Services"],
    ["jobs.html", "Browse Jobs"], ["blog.html", "Blogs"], ["index.html#contact", "Contact Us"]
  ])}
          </ul>
        </div>
        <div>
          <h2>IT Services</h2>
          <ul>
${links([
    ["webdevelopment.html", "Website &amp; E-commerce"],
    ["webdevelopment.html#web-projects", "Website Projects"],
    ["appdevelopment.html", "App Development"],
    ["software-development.html", "Software Development"],
    ["digital-marketing.html", "Digital Marketing &amp; SEO"],
    ["service-details.html", "IT Consulting &amp; Support"]
  ])}
          </ul>
        </div>
        <div>
          <h2>Training &amp; Hiring</h2>
          <ul>
${links([
    [nested, "Corporate &amp; College Training"],
    [nested + "#request-a-trainer", "Request a Trainer"],
    ["Training.html", "Student Courses"],
    ["Recruitment.html", "Recruitment Services"],
    ["request-talent.html", "Request Talent"]
  ])}
          </ul>
        </div>
      </div>
      <div class="site-footer-bottom">
        <p>&copy; 2026 Ashford Pvt. Ltd. All rights reserved.</p>
        <div>
          <a href="${prefix}privacypolicy.html">Privacy Policy</a>
          <a href="${prefix}termsofservice.html">Terms of Service</a>
        </div>
      </div>
    </div>
  </footer>`;
}

let changed = 0;
for (const file of pages) {
  const filename = path.join(root, file);
  const original = fs.readFileSync(filename, "utf8");
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  let html = original.replace(/\r\n/g, "\n");
  const prefix = file === nested ? "../" : "";
  const header = renderHeader(file, prefix);
  const footer = renderFooter(prefix, file === "jobs-admin.html");
  html = html.replace(/https:\/\/wa\.me\/(?:919565956161|919198888000)\b/g, "https://wa.me/919161236758");
  html = html.replace(/(assets\/js\/(main|training-enquiries|training-engine|jobs-data)\.js)(?:\?v=[^"]*)?"/g,
    (_, src, script) => `${src}?v=${script === "training-enquiries" && file === "index.html" ? "map-20261214" : assetVersion}"`);
  html = html.replace(/(<a href="#" id="scroll-top")(?! aria-label)/g, '$1 aria-label="Back to top"');

  // Replace only site chrome; print mastheads and article headers remain intact.
  html = headerPattern.test(html)
    ? html.replace(headerPattern, () => header)
    : html.replace(/<body\b[^>]*>/i, (tag) => `${tag}\n${header}`);
  html = footerPattern.test(html)
    ? html.replace(footerPattern, () => footer)
    : html.replace(/^(?=[ \t]*<nav class="site-contact-actions"|[ \t]*<\/body>)/im, () => `${footer}\n`);

  const sharedCss = `<link href="${prefix}assets/css/site-shared.css?v=${assetVersion}" rel="stylesheet">`;
  const navJs = `<script src="${prefix}assets/js/site-navigation.js?v=${assetVersion}" defer></script>`;
  html = html.replace(/<link\b[^>]*href="[^"]*assets\/css\/site-shared\.css[^"]*"[^>]*>/i, sharedCss);
  html = html.replace(/<script\b[^>]*src="[^"]*assets\/js\/site-navigation\.js[^"]*"[^>]*><\/script>/i, navJs);
  const includes = [];
  if (!html.includes("assets/vendor/bootstrap-icons/bootstrap-icons.css")) {
    includes.push(`<link href="${prefix}assets/vendor/bootstrap-icons/bootstrap-icons.css" rel="stylesheet">`);
  }
  if (!html.includes(sharedCss)) includes.push(sharedCss);
  if (!html.includes(navJs)) includes.push(navJs);
  if (includes.length) html = html.replace(/<\/head>/i, () => `  ${includes.join("\n  ")}\n</head>`);

  const result = html.replace(/\n/g, eol);
  if (result !== original) {
    changed += 1;
    if (check) console.error(`Layout is out of sync: ${file}`);
    else fs.writeFileSync(filename, result);
  }
}

if (check && changed) process.exitCode = 1;
console.log(`Site layout: ${pages.length} pages checked; ${changed} ${check ? "out of sync" : "updated"}.`);
