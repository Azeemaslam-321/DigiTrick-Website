const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const check = process.argv.includes("--check");
const brand = "Digi Trick Consultancy";
const origin = "https://digitrick.in";
const sitemap = fs.readFileSync(path.join(root, "sitemap.xml"), "utf8");
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
const routeFiles = { "/": "index.html", "/corporate-training": "corporate-training/index.html" };
let changed = 0;

function ensureTag(head, pattern, tag, replace = false) {
  return pattern.test(head)
    ? replace ? head.replace(pattern, () => tag) : head
    : head.replace(/<\/head>/i, () => `  ${tag}\n</head>`);
}

for (const canonical of urls) {
  const url = new URL(canonical);
  if (url.origin !== origin || url.search || url.hash) throw new Error(`Unexpected sitemap URL: ${canonical}`);
  const file = path.join(root, routeFiles[url.pathname] || url.pathname.slice(1));
  const prefix = url.pathname === "/corporate-training" ? "../" : "";
  const original = fs.readFileSync(file, "utf8");
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  const html = original.replace(/\r\n/g, "\n").replace(/<head\b[^>]*>[\s\S]*?<\/head>/i, (originalHead) => {
    const title = originalHead.match(/<title>([^<]+)<\/title>/i)?.[1].trim().replace(/"/g, "&quot;");
    const description = originalHead.match(/<meta\s+name="description"\s+content="([^"]+)"/i)?.[1];
    if (!title || !description || /name="robots"[^>]*\bnoindex\b/i.test(originalHead)) {
      throw new Error(`Invalid or missing indexable metadata: ${url.pathname}`);
    }

    let head = ensureTag(originalHead, /<link\s+rel="canonical"[^>]*>/i, `<link rel="canonical" href="${canonical}">`,
      !originalHead.includes(`rel="canonical" href="${canonical}"`));
    const social = (property, value, replace = false) => {
      head = ensureTag(head, new RegExp(`<meta\\s+property="og:${property}"[^>]*>`, "i"),
        `<meta property="og:${property}" content="${value}">`, replace);
    };
    const genericSocial = /og:title" content="Digi Trick Consultancy - IT Training & Software Development"/i.test(head);
    social("title", title, genericSocial);
    social("description", description, genericSocial);
    social("url", canonical, !head.includes(`property="og:url" content="${canonical}"`));
    social("type", "website");
    social("site_name", brand);
    social("image", `${origin}/assets/img/Logo.jpg`);
    head = ensureTag(head, /<link\b[^>]*\brel="icon"[^>]*>/i,
      `<link rel="icon" type="image/png" sizes="32x32" href="${prefix}assets/img/favicon-32x32.png">`);
    return head;
  });

  const result = html.replace(/\n/g, eol);
  if (result !== original) {
    changed += 1;
    if (check) console.error(`SEO metadata is out of sync: ${url.pathname}`);
    else fs.writeFileSync(file, result);
  }
}

if (check && changed) process.exitCode = 1;
console.log(`Sitemap SEO: ${urls.length} pages checked; ${changed} ${check ? "out of sync" : "updated"}.`);
