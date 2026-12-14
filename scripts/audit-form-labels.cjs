const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const targets = new Map([
  ["apply.html", ["applicationForm"]],
  ["jobs-admin.html", ["adminLoginForm", "jobForm"]],
  ["jobs.html", []],
  ...fs.readdirSync(root).filter((name) => /^training-.*\.html$/i.test(name)).map((name) => [name, ["dt-registration-form"]]),
]);

for (const [name, forms] of targets) {
  const filename = path.join(root, name);
  const previous = fs.readFileSync(filename, "utf8");
  let html = previous;
  for (const form of forms) {
    const pattern = new RegExp(`<form id="${form}"[^>]*>[\\s\\S]*?</form>`);
    html = html.replace(pattern, (source) => {
      if (form === "dt-registration-form") {
        source = source.replace('<form id="dt-registration-form">', '<form id="dt-registration-form" action="https://wa.me/919161236758">');
      }
      // A label and its first adjacent control belong to the same field.
      return source.replace(/(<label\b)([^>]*)(>[^<]*<\/label>)([ \r\n]*(?:<div class="(?:skills-input-row|resume-upload-box|dt-input-group)">\s*)?(?:<i\b[^>]*><\/i>\s*)?)(<(?:input|select|textarea)\b)([^>]*)(>)/g,
        (field, label, attrs, labelEnd, between, control, inputAttrs, end) => {
          if (/\bfor=/.test(attrs)) return field;
          const id = inputAttrs.match(/\bid="([^"]+)"/)?.[1];
          const fieldName = inputAttrs.match(/\bname="([^"]+)"/)?.[1];
          if (!id && !fieldName) return field;
          const target = id || form + "-" + fieldName;
          return label + attrs + ' for="' + target + '"' + labelEnd + between + control + inputAttrs + (id ? "" : ' id="' + target + '"') + end;
        });
    });
  }
  if (name === "jobs.html") {
    [["jobSearch", "Search by title or skill"], ["jobLocation", "Location"], ["jobCategory", "Category"]].forEach(([id, label]) => {
      html = html.replace(new RegExp(`(id="${id}")(?! aria-label)`), `$1 aria-label="${label}"`);
    });
  }
  if (html !== previous) fs.writeFileSync(filename, html);
}
