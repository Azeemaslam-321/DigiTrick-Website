/**
 * Digi Trick Consultancy - IT Training Engine & UI Hydrator
 * Manages course hydration, roadmap accordions, dynamic certificate, validation, and WhatsApp CTA
 */

document.addEventListener("DOMContentLoaded", function () {
  const dataStore = window.DIGITRICK_TRAINING_DATA;
  if (!dataStore) {
    console.error("DigiTrick Training Data Store not loaded.");
    return;
  }

  // Determine current course key from URL param or default
  const urlParams = new URLSearchParams(window.location.search);
  let courseKey = urlParams.get("course");

  // Fallback check from page attribute if present
  if (!courseKey && document.body.dataset.courseSlug) {
    courseKey = document.body.dataset.courseSlug;
  }

  // Default fallback
  if (!courseKey || !dataStore[courseKey]) {
    courseKey = "web-software-development";
  }

  const course = dataStore[courseKey];

  // 1. Update Document Title, Meta Tags, and Canonical Link
  if (course.metaTitle) document.title = course.metaTitle;
  
  let metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc && course.metaDescription) {
    metaDesc.setAttribute("content", course.metaDescription);
  }

  let canonicalLink = document.querySelector('link[rel="canonical"]');
  if (canonicalLink && course.canonicalUrl) {
    canonicalLink.setAttribute("href", course.canonicalUrl);
  }

  // Inject Course JSON-LD Schema
  injectCourseSchema(course);

  // 2. Hydrate Hero Section
  setTextContent("dt-course-title", course.title);
  setTextContent("dt-course-subtitle", `"${course.subtitle}"`);
  setTextContent("dt-course-hero-desc", course.heroDescription);

  if (course.badges) {
    setTextContent("dt-badge-duration", course.badges.duration);
    setTextContent("dt-badge-mode", course.badges.mode);
    setTextContent("dt-badge-level", course.badges.level);
    setTextContent("dt-badge-training", course.badges.training);
    setTextContent("dt-badge-certificate", course.badges.certificate);
  }

  // 3. Hydrate Course Overview
  const overviewContainer = document.getElementById("dt-course-overview-paragraphs");
  if (overviewContainer && course.overviewParagraphs) {
    overviewContainer.innerHTML = course.overviewParagraphs
      .map(p => `<p class="lead text-light mb-3" style="color:#cbd5e1 !important; font-size:1.05rem; line-height:1.7;">${escapeHtml(p)}</p>`)
      .join("");
  }

  // What You Will Learn Grid
  const learnGrid = document.getElementById("dt-what-you-will-learn-grid");
  if (learnGrid && course.whatYouWillLearn) {
    learnGrid.innerHTML = course.whatYouWillLearn
      .map(item => `
        <div class="col-lg-3 col-md-4 col-sm-6" data-aos="fade-up">
          <div class="dt-learn-card h-100 p-3 rounded-3" style="background: #111827; border: 1px solid rgba(10, 229, 233, 0.2); transition: transform 0.2s;">
            <i class="bi ${escapeHtml(item.icon)} display-6 mb-2 d-inline-block" style="color: #0AE5E9 !important;"></i>
            <h5 class="text-white fw-bold mb-0" style="font-size: 0.98rem;">${escapeHtml(item.title)}</h5>
          </div>
        </div>
      `)
      .join("");
  }

  // 4. Hydrate 3-Month Learning Roadmap
  renderRoadmap(course.roadmap);

  // 5. Hydrate Projects Section
  const projectGrid = document.getElementById("dt-projects-grid");
  if (projectGrid && course.projects) {
    projectGrid.innerHTML = course.projects
      .map((proj, idx) => `
        <div class="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay="${idx * 80}">
          <div class="dt-project-card p-4 rounded-3 h-100 position-relative" style="background: #111827; border: 1px solid rgba(10, 229, 233, 0.2); box-shadow: 0 10px 25px rgba(0,0,0,0.4);">
            <div class="badge bg-dark text-info border border-info mb-3 px-3 py-2 fw-bold" style="color: #0AE5E9 !important; border-color: #0AE5E9 !important;">Project ${idx + 1}</div>
            <h4 class="text-white fw-bold mb-2">${escapeHtml(proj.title)}</h4>
            <p class="text-light small mb-0" style="color: #cbd5e1 !important; line-height:1.6;">${escapeHtml(proj.description)}</p>
          </div>
        </div>
      `)
      .join("");
  }

  // 6. Hydrate Tools Section
  const toolsContainer = document.getElementById("dt-tools-flex-container");
  if (toolsContainer && course.tools) {
    toolsContainer.innerHTML = course.tools
      .map(tool => `
        <div class="dt-tool-pill px-3 py-2 rounded-pill fw-bold text-white d-inline-flex align-items-center gap-2" style="background: #1e293b; border: 1px solid rgba(10, 229, 233, 0.25); font-size: 0.9rem;">
          <i class="bi bi-cpu-fill text-info" style="color: #0AE5E9 !important;"></i> ${escapeHtml(tool)}
        </div>
      `)
      .join("");
  }

  // 7. Hydrate Who Can Join Section
  const whoJoinList = document.getElementById("dt-who-can-join-list");
  if (whoJoinList && course.whoCanJoin) {
    whoJoinList.innerHTML = course.whoCanJoin
      .map(item => `
        <div class="col-md-6" data-aos="fade-up">
          <div class="p-3 rounded-3 d-flex align-items-center gap-3" style="background: #111827; border: 1px solid rgba(255,255,255,0.06);">
            <i class="bi bi-person-check-fill text-info fs-3" style="color: #0AE5E9 !important;"></i>
            <span class="text-white fw-semibold">${escapeHtml(item)}</span>
          </div>
        </div>
      `)
      .join("");
  }

  // 8. Hydrate Certificate Mockup Title & Details
  setTextContent("dt-cert-course-name", `3-Month ${course.title}`);

  // 9. Hydrate FAQs Accordion
  const faqAccordion = document.getElementById("dt-faq-accordion");
  if (faqAccordion && course.faqs) {
    faqAccordion.innerHTML = course.faqs
      .map((faq, idx) => {
        const collapseId = `faqCollapse${idx}`;
        const headingId = `faqHeading${idx}`;
        const isFirst = idx === 0;
        return `
          <div class="accordion-item mb-3 border-0 rounded-3 overflow-hidden" style="background: #111827; border: 1px solid rgba(255,255,255,0.08) !important;">
            <h2 class="accordion-header" id="${headingId}">
              <button class="accordion-button ${isFirst ? '' : 'collapsed'} text-white fw-bold" type="button" data-bs-toggle="collapse" data-bs-target="#${collapseId}" aria-expanded="${isFirst}" aria-controls="${collapseId}" style="background: #111827; color: #fff;">
                <i class="bi bi-question-circle text-info me-2" style="color: #0AE5E9 !important;"></i> ${escapeHtml(faq.q)}
              </button>
            </h2>
            <div id="${collapseId}" class="accordion-collapse collapse ${isFirst ? 'show' : ''}" aria-labelledby="${headingId}" data-bs-parent="#dt-faq-accordion">
              <div class="accordion-body text-light" style="background: #0f172a; color: #cbd5e1 !important; line-height: 1.7; font-size: 0.95rem;">
                ${escapeHtml(faq.a)}
              </div>
            </div>
          </div>
        `;
      })
      .join("");
  }

  // 10. Pre-select course in registration dropdown
  const selectCourseDropdown = document.getElementById("regSelectCourse");
  if (selectCourseDropdown) {
    for (let opt of selectCourseDropdown.options) {
      if (opt.value === courseKey || opt.text.includes(course.title)) {
        opt.selected = true;
        break;
      }
    }
  }

  // 11. Handle Registration Form Submission & WhatsApp CTA
  const regForm = document.getElementById("dt-registration-form");
  if (regForm) {
    regForm.addEventListener("submit", function (e) {
      e.preventDefault();

      const fullName = document.getElementById("regFullName").value.trim();
      const phone = document.getElementById("regPhone").value.trim();
      const email = document.getElementById("regEmail").value.trim();
      const selectedCourse = selectCourseDropdown ? selectCourseDropdown.options[selectCourseDropdown.selectedIndex].text : course.title;
      const mode = document.querySelector('input[name="regMode"]:checked')?.value || "Offline";
      const qualification = document.getElementById("regQualification")?.value.trim() || "Not Specified";
      const message = document.getElementById("regMessage")?.value.trim() || "";
      const termsCheck = document.getElementById("regTermsCheck");

      const alertBox = document.getElementById("regAlertBox");

      if (!fullName || !email || !/^\+?[0-9 ()-]{10,18}$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, ""))) {
        showFormAlert(alertBox, "Enter your name, email, and a valid phone number with 10 to 15 digits.", "danger");
        return;
      }

      if (termsCheck && !termsCheck.checked) {
        showFormAlert(alertBox, "Please accept the Privacy Policy and Terms to proceed.", "warning");
        return;
      }

      const chat = new URL(regForm.action);
      chat.searchParams.set("text",
        `Hello DigiTrick Team,\nI want to register for the 3-Month IT Training Programme.\n\n*Details:*\n- Name: ${fullName}\n- Phone: ${phone}\n- Email: ${email}\n- Course: ${selectedCourse}\n- Qualification: ${qualification}\n- Preferred Mode: ${mode}\n- Message: ${message}`
      );
      window.open(chat.href, "_blank", "noopener,noreferrer");
      showFormAlert(alertBox, "Your message is ready. Press Send in WhatsApp to complete your enquiry.", "info");
      const link = document.createElement("a");
      link.className = "alert-link";
      link.href = chat.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Open WhatsApp";
      alertBox.querySelector(".alert").append(" ", link);
    });
  }

  // Handle Callback Request Button
  const callbackBtn = document.getElementById("dt-request-callback-btn");
  if (callbackBtn) {
    callbackBtn.addEventListener("click", function (e) {
      e.preventDefault();
      const regSection = document.getElementById("registration-section");
      if (regSection) {
        regSection.scrollIntoView({ behavior: "smooth" });
        const nameInput = document.getElementById("regFullName");
        if (nameInput) nameInput.focus();
      }
    });
  }
});

// Utility Functions
function setTextContent(elementId, text) {
  const el = document.getElementById(elementId);
  if (el) el.textContent = text;
}

function escapeHtml(str) {
  if (typeof str !== "string") return str;
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function showFormAlert(container, message, type) {
  if (!container) return;
  container.innerHTML = `
    <div class="alert alert-${type} alert-dismissible fade show fw-semibold" role="alert">
      ${message}
      <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
    </div>
  `;
}

function renderRoadmap(roadmapData) {
  const container = document.getElementById("dt-roadmap-months-container");
  if (!container || !roadmapData) return;

  const months = [roadmapData.month1, roadmapData.month2, roadmapData.month3];

  let html = `<ul class="nav nav-pills nav-justified mb-4 p-2 rounded-3" id="roadmapPills" role="tablist" style="background:#111827; border:1px solid rgba(10,229,233,0.2);">`;

  months.forEach((m, idx) => {
    if (!m) return;
    const active = idx === 0 ? "active" : "";
    const badgeColor = idx === 0 ? "#0AE5E9" : idx === 1 ? "#38bdf8" : "#818cf8";
    html += `
      <li class="nav-item" role="presentation">
        <button class="nav-link ${active} fw-bold py-3 text-white" id="month-tab-${idx}" data-bs-toggle="pill" data-bs-target="#month-pane-${idx}" type="button" role="tab" aria-controls="month-pane-${idx}" aria-selected="${idx === 0}">
          <span class="badge me-2" style="background-color:${badgeColor}; color:#000;">Month 0${idx + 1}</span>
          ${escapeHtml(m.title.replace(/Month \d – /, ""))}
        </button>
      </li>
    `;
  });

  html += `</ul><div class="tab-content" id="roadmapPillsContent">`;

  months.forEach((m, idx) => {
    if (!m) return;
    const active = idx === 0 ? "show active" : "";
    html += `
      <div class="tab-pane fade ${active}" id="month-pane-${idx}" role="tabpanel" aria-labelledby="month-tab-${idx}">
        <div class="p-4 rounded-3 mb-3" style="background:#111827; border:1px solid rgba(255,255,255,0.08);">
          <h4 class="text-white fw-bold mb-1">${escapeHtml(m.title)}</h4>
          <p class="text-info small mb-4" style="color:#0AE5E9 !important;">${escapeHtml(m.subtitle)}</p>
          <div class="row gy-3">
    `;

    m.weeks.forEach(w => {
      html += `
        <div class="col-md-6">
          <div class="p-3 rounded-3 h-100" style="background:#0f172a; border-left:4px solid #0AE5E9; border-top:1px solid rgba(255,255,255,0.05);">
            <div class="d-flex align-items-center justify-content-between mb-2">
              <span class="badge bg-dark text-info border border-info fw-bold">${escapeHtml(w.week)}</span>
            </div>
            <h6 class="text-white fw-bold mb-2" style="font-size:1.02rem;">${escapeHtml(w.title)}</h6>
            <p class="text-light small mb-0" style="color: #cbd5e1 !important; line-height:1.6; font-size:0.9rem;">${escapeHtml(w.description)}</p>
          </div>
        </div>
      `;
    });

    html += `</div></div></div>`;
  });

  html += `</div>`;
  container.innerHTML = html;
}

function injectCourseSchema(course) {
  const existingSchema = document.getElementById("dt-course-jsonld");
  if (existingSchema) existingSchema.remove();

  const schemaObj = {
    "@context": "https://schema.org",
    "@type": "Course",
    "name": course.title,
    "description": course.heroDescription,
    "provider": {
      "@type": "EducationalOrganization",
      "name": "Digi Trick Consultancy",
      "legalName": "Ashford Pvt. Ltd.",
      "url": "https://digitrick.in/",
      "address": {
        "@type": "PostalAddress",
        "streetAddress": "B-49, Tej Kumar Plaza, Hazratganj",
        "addressLocality": "Lucknow",
        "addressRegion": "Uttar Pradesh",
        "postalCode": "226001",
        "addressCountry": "IN"
      }
    },
    "hasCourseInstance": {
      "@type": "CourseInstance",
      "courseMode": ["Onsite", "Online"],
      "duration": "P3M",
      "courseWorkload": "PT3M"
    }
  };

  const script = document.createElement("script");
  script.id = "dt-course-jsonld";
  script.type = "application/ld+json";
  script.text = JSON.stringify(schemaObj);
  document.head.appendChild(script);
}
