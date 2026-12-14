(() => {
  const mapButton = document.querySelector("#show-contact-map");
  if (mapButton) {
    const map = document.querySelector("#contact-map");
    const template = document.querySelector("#contact-map-template");
    const label = mapButton.querySelector("span");
    mapButton.hidden = false;
    mapButton.addEventListener("click", () => {
      const opening = map.hidden;
      if (opening && !map.firstElementChild) map.append(template.content.cloneNode(true));
      map.hidden = !opening;
      mapButton.setAttribute("aria-expanded", String(opening));
      label.textContent = opening ? "Hide Map" : "Show Map";
    });
  }

  const contact = document.querySelector("#contact-form");
  if (contact) {
    contact.addEventListener("submit", (event) => {
      event.preventDefault();
      const fields = new FormData(contact);
      const message = [
        "Hello Digi Trick Consultancy,",
        "",
        "I am looking for: " + fields.get("interest"),
        "Name: " + fields.get("name"),
        "Email: " + fields.get("email"),
        "Subject: " + fields.get("subject"),
        "Message: " + fields.get("message")
      ].join("\n");
      const chat = new URL(contact.action);
      chat.searchParams.set("text", message);
      window.open(chat.href, "_blank", "noopener,noreferrer");
      const status = document.querySelector("#contact-status");
      if (status) {
        status.textContent = "Your message is ready. Press Send in WhatsApp to complete your enquiry. ";
        const link = document.createElement("a");
        link.href = chat.href;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Open WhatsApp";
        status.append(link);
      }
    });
    contact.querySelector("button[type=submit]").disabled = false;
  }

  const maximumUploadBytes = 2 * 1024 * 1024;
  document.querySelectorAll(".training-form").forEach((form) => {
    const status = form.querySelector(".training-form-status");
    const button = form.querySelector("button[type=submit]");
    const programmes = Array.from(form.querySelectorAll('[name="programmes[]"]'));
    const requiredOptions = [...form.querySelectorAll("[data-required-options]")].map((group) => [...group.querySelectorAll('input[type="checkbox"]')]);
    if (programmes.length) requiredOptions.push(programmes);
    const upload = form.elements.namedItem("syllabus");
    const locations = form.querySelector("#trainer-location");
    const startDate = form.elements.namedItem("startDate");
    const endDate = form.elements.namedItem("endDate");
    let requestId;

    function validateFields() {
      requiredOptions.forEach((options) => {
        options[0]?.setCustomValidity(options.some((item) => item.checked) ? "" : "Select at least one option.");
      });
      form.querySelectorAll('input[type="tel"]').forEach((field) => {
        const phone = field.value.trim();
        const isValid = /^\+?[\d ().-]+$/.test(phone) && /^\d{7,15}$/.test(phone.replace(/\D/g, ""));
        field.setCustomValidity(!phone || isValid ? "" : "Enter a phone number with 7 to 15 digits.");
      });
      if (locations) {
        locations.required = ["Onsite", "Hybrid"].includes(form.elements.mode.value);
        locations.setCustomValidity(locations.required && !locations.value.trim() ? "Enter a location for onsite or hybrid training." : "");
      }
      if (endDate) {
        endDate.min = startDate.value;
        endDate.setCustomValidity(endDate.value && startDate.value && endDate.value < startDate.value ? "Choose an end date on or after the start date." : "");
      }
    }

    function setStatus(state, message) {
      status.dataset.state = state;
      status.textContent = message;
      if (state !== "pending") status.focus();
    }

    validateFields();
    form.addEventListener("input", () => {
      validateFields();
      requestId = undefined;
    });
    if (programmes.length) {
      const selection = form.querySelector("#syllabus-selection");
      document.querySelectorAll("[data-programme]").forEach((link) => {
        link.addEventListener("click", () => {
          const interest = programmes.find((item) => item.value === link.dataset.programme);
          if (!interest) return;
          interest.checked = true;
          form.elements.syllabusRequest.value = link.dataset.syllabus;
          selection.textContent = "Syllabus requested: " + link.dataset.syllabus;
          selection.hidden = false;
          form.dispatchEvent(new Event("input"));
        });
      });
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      validateFields();
      if (button.disabled || !form.reportValidity()) return;
      const file = upload?.files[0];
      if (file && (!/\.(pdf|docx?|xlsx?)$/i.test(file.name) || file.size === 0 || file.size > maximumUploadBytes)) {
        setStatus("error", "Choose a PDF, Word or Excel file between 1 byte and 2 MB.");
        return;
      }

      requestId ??= globalThis.crypto?.randomUUID?.();
      const data = new FormData(form);
      if (requestId) data.set("requestId", requestId);
      button.disabled = true;
      setStatus("pending", "Sending your enquiry...");
      try {
        const response = await fetch(form.action, { method: "POST", body: data, headers: { Accept: "application/json" } });
        if (!response.headers.get("content-type")?.includes("application/json")) throw new Error();
        const result = await response.json();
        if (!response.ok || result.ok !== true) {
          setStatus("error", result.message || "We could not confirm your enquiry. Please try again or contact us on WhatsApp.");
          return;
        }
        form.reset();
        const selection = form.querySelector("#syllabus-selection");
        if (selection) {
          form.elements.syllabusRequest.value = "";
          selection.hidden = true;
        }
        requestId = undefined;
        validateFields();
        setStatus("success", result.message || "Thank you. Our team will contact you within one working day.");
      } catch {
        setStatus("error", "Online submission is unavailable. Please try again or contact us on WhatsApp.");
      } finally {
        button.disabled = false;
      }
    });
  });
})();
