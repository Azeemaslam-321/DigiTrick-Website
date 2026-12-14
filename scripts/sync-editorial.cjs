const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const articles = [
  {
    id: "website-launch", category: "Web Development", title: "What to check before launching a business website",
    image: "working-1.jpg", alt: "A team collaborating at a shared workspace",
    summary: "A launch checklist for pages, mobile usability, contact links, and search metadata.",
    sections: [
      ["Test the customer journey", "On a phone, start on the home page, find a relevant service and follow its enquiry link. Check every required field, error message and confirmation. Confirm that someone on your team receives the enquiry and knows how to respond."],
      ["Prepare the URLs people will share", "Give core pages descriptive titles and distinct descriptions. Choose one preferred URL for each page, verify redirects from replaced URLs and include the live canonical pages in your sitemap."],
      ["Plan the handover", "Record who owns the domain, hosting, analytics and website accounts. Assign someone to check content and form delivery periodically after the launch."],
    ],
    link: ["webdevelopment.html", "Website &amp; e-commerce services"],
  },
  {
    id: "local-seo", category: "Digital Marketing", title: "A practical local SEO checklist for Lucknow businesses",
    image: "working-2.jpg", alt: "Colleagues discussing a project",
    summary: "Make your services, location and contact information easier for customers to find.",
    sections: [
      ["Keep business information consistent", "Use the same real business name, operating address and contact details on your website and business listings. Review service categories, opening hours and enquiry links when something changes."],
      ["Give each service a useful page", "Explain who it is for, what is included and what the customer should share before asking for a quote. Create location-specific content only when there is meaningful local information to add."],
      ["Measure enquiries, not just impressions", "Compare which pages people land on with the enquiries you actually receive. Improve weak calls to action and clarify confusing service descriptions before publishing more pages."],
    ],
    link: ["digital-marketing-lucknow.html", "Digital marketing and SEO in Lucknow"],
  },
  {
    id: "technical-training", category: "Training", title: "How to scope a technical training programme",
    image: "working-3.jpg", alt: "People working together during a technical session",
    summary: "Define the audience, outcomes, lab setup and feedback before choosing a delivery format.",
    sections: [
      ["Start with a measurable outcome", "Describe what learners should be able to build, demonstrate or explain after the programme. Check their baseline skills so the trainer can avoid repeating familiar material or skipping prerequisites."],
      ["Plan practical work", "Allow time for setup, guided exercises and independent practice. Decide who provides the accounts, lab environment and access permissions before the first session."],
      ["Review the programme", "Use a short practical assessment or final project to see which learning objectives were met. Collect examples of blockers and use them to plan follow-up sessions."],
    ],
    link: ["corporate-training/index.html", "Corporate and college training"],
  },
];

const markup = `<main class="main site-editorial">
    <section class="editorial-hero">
      <div class="container">
        <p class="editorial-kicker">Digi Trick Consultancy</p>
        <h1>Insights for businesses and learning teams</h1>
        <p>Practical guides on websites, local visibility and technical training.</p>
      </div>
    </section>
    <section class="editorial-index" aria-label="Latest guides">
      <div class="container">
        <div class="editorial-grid">
          ${articles.map((post) => `<article class="editorial-card">
            <img src="assets/img/${post.image}" alt="${post.alt}" width="800" height="600">
            <div><p class="editorial-kicker">${post.category}</p><h2><a href="#${post.id}">${post.title}</a></h2>
            <p>${post.summary}</p><a class="editorial-read" href="#${post.id}" aria-label="Read: ${post.title}">Read guide <i class="bi bi-arrow-right" aria-hidden="true"></i></a></div>
          </article>`).join("\n          ")}
        </div>
      </div>
    </section>
    <div class="container editorial-articles">
      ${articles.map((post) => `<article id="${post.id}" aria-labelledby="${post.id}-title">
        <p class="editorial-kicker">${post.category}</p>
        <h2 id="${post.id}-title">${post.title}</h2>
        ${post.sections.map(([heading, text]) => `<h3>${heading}</h3><p>${text}</p>`).join("\n        ")}
        <a class="btn btn-outline-primary" href="${post.link[0]}">${post.link[1]}</a>
      </article>`).join("\n      ")}
    </div>
  </main>`;

const archived = (target, title, description) => `<main class="main site-editorial">
    <section class="editorial-hero">
      <div class="container">
        <p class="editorial-kicker">Digi Trick Consultancy</p>
        <h1>${title}</h1>
        <p>${description}</p>
        <a class="btn btn-primary" href="${target}">View current page <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
      </div>
    </section>
  </main>`;

const serviceDetails = `<main class="main site-editorial">
    <section class="editorial-hero">
      <div class="container">
        <p class="editorial-kicker">Digi Trick Consultancy</p>
        <h1>IT consulting and website support</h1>
        <p>Get help planning a new system, improving an existing website, or deciding which tools your team needs.</p>
      </div>
    </section>
    <div class="container editorial-articles">
      <article id="consulting">
        <h2>IT consulting</h2>
        <p>Share the process you want to improve, your current tools and who will use the solution. We can help you compare approaches, decide what to build first and identify what needs testing before launch.</p>
        <a class="btn btn-outline-primary" href="index.html#contact">Discuss your requirements</a>
      </article>
      <article id="support">
        <h2>Website maintenance and support</h2>
        <p>Tell us which pages or enquiry flows need attention. We can review mobile usability and broken links and propose a scope for updates to your existing site.</p>
        <a class="btn btn-outline-primary" href="services.html">Explore all services</a>
      </article>
    </div>
  </main>`;

for (const [file, content] of Object.entries({
  "blog.html": markup,
  "blog-details.html": archived("blog.html", "Digi Trick Insights", "Our current guides on websites, digital marketing and training are available in Insights."),
  "portfolio-details.html": archived("webdevelopment.html#web-projects", "Website development portfolio", "Browse our current business websites and web applications in the Website Development service."),
  "service-details.html": serviceDetails,
  "ai-automation.html": archived("services.html", "Explore our current IT services", "This standalone service is no longer offered. Visit Services for the current Digi Trick Consultancy offering."),
  "chatbot.html": archived("services.html", "Explore our current IT services", "This standalone service is no longer offered. Visit Services for the current Digi Trick Consultancy offering."),
  "cloud.html": archived("services.html", "Explore our current IT services", "This standalone service is no longer offered. Visit Services for the current Digi Trick Consultancy offering."),
  "Testing.html": archived("services.html", "Explore our current IT services", "This standalone service is no longer offered. Visit Services for the current Digi Trick Consultancy offering."),
  "ecommerce.html": archived("webdevelopment.html#e-commerce", "E-commerce website development", "E-commerce now sits within Website Development. Explore store planning, catalogues, checkout and integrations there."),
  "EcommerceSolution.html": archived("webdevelopment.html#e-commerce", "E-commerce website development", "E-commerce now sits within Website Development. Explore store planning, catalogues, checkout and integrations there."),
})) {
  const filename = path.join(root, file);
  const original = fs.readFileSync(filename, "utf8").replace(/\r+\n/g, "\n").replace(/\r+$/gm, "").replace(/[ \t]+$/gm, "");
  const body = /<main\b[^>]*>[\s\S]*?<\/main>/i;
  const eol = original.includes("\r\n") ? "\r\n" : "\n";
  const rendered = content.replace(/\n/g, eol);
  let html = original.replace(body, () => rendered);
  if (!body.test(original)) {
    const chrome = /(<\/header>)[\s\S]*?(?=<footer id="footer")/i;
    if (!chrome.test(original)) throw new Error("Missing shared site layout in " + file);
    html = original.replace(chrome, (_, close) => close + eol + "  " + rendered + eol + "  ");
  }
  if (/^(?:ai-automation|chatbot|cloud|testing|ecommerce|ecommercesolution)\.html$/i.test(file)) {
    html = html.replace(/^\s*<script\b[^>]*src="https:[^"]*"[^>]*><\/script>/gim, "");
    if (!/name="robots"/.test(html)) html = html.replace(/<\/head>/i, '  <meta name="robots" content="noindex, follow">' + eol + "</head>");
  }
  if (file === "service-details.html") {
    html = html.replace(/<script>\s*(?:\/\/[^\n]*\s*)*const services = \{[\s\S]*?<\/script>/i, "");
  }
  fs.writeFileSync(filename, html);
}
