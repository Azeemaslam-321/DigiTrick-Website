(function () {
  const storageKey = "digitrick_jobs";
  const applicationsKey = "digitrick_job_applications";

  const seedJobs = [
    {
      id: "frontend-developer-intern",
      title: "Frontend Developer Intern",
      category: "Web Development",
      type: "Internship",
      mode: "On-site / Hybrid",
      location: "Lucknow",
      experience: "Fresher to 6 months",
      salary: "Performance based stipend",
      deadline: "Open",
      summary: "Work on responsive business websites, landing pages, portfolio sections and SEO-friendly user interfaces using HTML, CSS, JavaScript and Bootstrap.",
      responsibilities: ["Create mobile-first page layouts", "Improve UI sections with animation and spacing", "Optimize forms, CTAs and page speed basics"],
      skills: ["HTML5", "CSS3", "JavaScript", "Bootstrap", "Responsive Design"],
      status: "Open"
    },
    {
      id: "app-developer-intern",
      title: "App Developer Intern",
      category: "App Development",
      type: "Internship",
      mode: "On-site / Hybrid",
      location: "Lucknow",
      experience: "Fresher to 1 year",
      salary: "Performance based stipend",
      deadline: "Open",
      summary: "Assist in planning and building Android, iOS and cross-platform app flows for bookings, education, ecommerce, field teams and customer engagement.",
      responsibilities: ["Convert app ideas into screens and user flows", "Support API-ready form and dashboard screens", "Test app journeys on mobile devices"],
      skills: ["Flutter / React Native", "Firebase Basics", "UI Flow", "REST API Basics"],
      status: "Open"
    },
    {
      id: "seo-digital-marketing-executive",
      title: "SEO & Digital Marketing Executive",
      category: "Digital Marketing",
      type: "Full Time",
      mode: "On-site",
      location: "Lucknow",
      experience: "0.5 to 2 years",
      salary: "As per interview",
      deadline: "Open",
      summary: "Manage keyword research, on-page SEO, local SEO, blog planning, campaign reporting and social media content coordination for growing brands.",
      responsibilities: ["Prepare keyword and competitor research", "Improve page titles, descriptions and content briefs", "Track leads, ranking direction and campaign quality"],
      skills: ["SEO", "Google Business Profile", "Content Planning", "Analytics", "Social Media"],
      status: "Open"
    },
    {
      id: "wordpress-web-developer",
      title: "WordPress / Web Developer",
      category: "Web Development",
      type: "Full Time",
      mode: "Hybrid",
      location: "Lucknow / Remote",
      experience: "1 to 3 years",
      salary: "As per skills",
      deadline: "Open",
      summary: "Build and maintain business websites, service pages, blog templates, forms, speed improvements and CMS-ready website structures.",
      responsibilities: ["Develop professional WordPress and static pages", "Set up service, portfolio and blog layouts", "Fix responsive, SEO and performance issues"],
      skills: ["WordPress", "HTML", "CSS", "JavaScript", "SEO Basics"],
      status: "Open"
    },
    {
      id: "ui-ux-designer-intern",
      title: "UI/UX Designer Intern",
      category: "Design",
      type: "Internship",
      mode: "Hybrid",
      location: "Lucknow",
      experience: "Fresher",
      salary: "Performance based stipend",
      deadline: "Open",
      summary: "Create clean website, app and dashboard designs with strong spacing, visual hierarchy, icons, form states and mobile responsiveness.",
      responsibilities: ["Design landing and service page sections", "Prepare app wireframes and user flows", "Create social creatives and brand-aligned UI assets"],
      skills: ["Figma", "Wireframes", "Layout", "Typography", "Branding"],
      status: "Open"
    },
    {
      id: "qa-testing-intern",
      title: "QA & Testing Intern",
      category: "QA Testing",
      type: "Internship",
      mode: "On-site / Hybrid",
      location: "Lucknow",
      experience: "Fresher",
      salary: "Performance based stipend",
      deadline: "Open",
      summary: "Test websites, forms, mobile responsiveness, page links, user journeys and basic functional flows before client delivery.",
      responsibilities: ["Prepare test cases and bug reports", "Check browser and mobile behavior", "Verify forms, links, content and UI polish"],
      skills: ["Manual Testing", "Bug Reporting", "Responsive QA", "Basic Tools"],
      status: "Open"
    },
    {
      id: "business-development-executive",
      title: "Business Development Executive",
      category: "Sales & Growth",
      type: "Full Time",
      mode: "On-site",
      location: "Lucknow",
      experience: "0 to 2 years",
      salary: "Fixed + incentive",
      deadline: "Open",
      summary: "Connect with local businesses, explain website/app/software services, manage follow-ups and help convert qualified digital growth enquiries.",
      responsibilities: ["Identify business leads and service needs", "Coordinate proposals and follow-ups", "Maintain clear enquiry and client communication records"],
      skills: ["Communication", "Lead Generation", "CRM Basics", "Presentation"],
      status: "Open"
    },
    {
      id: "software-developer-trainee",
      title: "Software Developer Trainee",
      category: "Software Development",
      type: "Training + Internship",
      mode: "On-site / Hybrid",
      location: "Lucknow",
      experience: "Fresher",
      salary: "Training based",
      deadline: "Open",
      summary: "Learn and contribute to CRM-style systems, admin panels, dashboards, reporting tools and business process software under project guidance.",
      responsibilities: ["Understand database-backed workflows", "Build small modules and admin screens", "Document features and test user flows"],
      skills: ["JavaScript", "PHP / Node Basics", "Database Basics", "Git Basics"],
      status: "Open"
    }
  ];

  function normaliseList(value, separator) {
    if (Array.isArray(value)) return value;
    return String(value || "").split(separator).map((item) => item.trim()).filter(Boolean);
  }

  function normaliseJob(job) {
    return {
      id: job.id || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      title: job.title || "Untitled Role",
      category: job.category || "General",
      type: job.type || "Full Time",
      mode: job.mode || "On-site / Hybrid",
      location: job.location || "Lucknow",
      experience: job.experience || "Open",
      salary: job.salary || "As per interview",
      deadline: job.deadline || "Open",
      summary: job.summary || "",
      responsibilities: normaliseList(job.responsibilities, "\n"),
      skills: normaliseList(job.skills, ","),
      status: job.status || "Open"
    };
  }

  function getJobs() {
    try {
      const stored = localStorage.getItem(storageKey);
      if (!stored) {
        localStorage.setItem(storageKey, JSON.stringify(seedJobs));
        return seedJobs.slice();
      }
      const parsed = JSON.parse(stored);
      return Array.isArray(parsed) ? parsed.map(normaliseJob) : seedJobs.slice();
    } catch (error) {
      return seedJobs.slice();
    }
  }

  function saveJobs(jobs) {
    localStorage.setItem(storageKey, JSON.stringify(jobs.map(normaliseJob)));
  }

  function getApplications() {
    try {
      const stored = localStorage.getItem(applicationsKey);
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function saveApplication(application) {
    const applications = getApplications();
    applications.unshift({
      ...application,
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      submittedAt: new Date().toISOString()
    });
    localStorage.setItem(applicationsKey, JSON.stringify(applications));
    return applications;
  }

  function clearApplications() {
    localStorage.removeItem(applicationsKey);
  }

  function escapeText(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  window.DigiTrickJobs = {
    storageKey,
    applicationsKey,
    seedJobs,
    getJobs,
    saveJobs,
    getApplications,
    saveApplication,
    clearApplications,
    escapeText
  };
})();
