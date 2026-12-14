(() => {
  const header = document.querySelector(".site-header");
  if (!header) return;

  const button = header.querySelector(".site-nav-toggle");
  const icon = button.querySelector(".bi");
  const nav = header.querySelector(".site-nav");
  const training = header.querySelector(".site-training-menu");
  const mobile = matchMedia("(max-width: 1199px)");
  const main = [...document.querySelectorAll("main, body > section")].find((element) => element.getClientRects().length);
  if (main) {
    main.id ||= "main-content";
    main.setAttribute("tabindex", "-1");
    const skip = document.createElement("a");
    skip.className = "site-skip-link";
    skip.href = "#" + main.id;
    skip.textContent = "Skip to main content";
    header.before(skip);
  }

  const setMenu = (open) => {
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("site-mobile-menu-open", open);
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    icon.className = open ? "bi bi-x-lg" : "bi bi-list";
    if (!open) training.open = false;
  };

  header.classList.add("is-enhanced");
  button.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
  nav.addEventListener("click", (event) => {
    const link = event.target.closest("a");
    if (!link) return;
    const wasOpen = nav.classList.contains("is-open");
    setMenu(false);
    if (wasOpen) button.focus();
  });
  document.addEventListener("click", (event) => {
    if (!training.contains(event.target)) training.open = false;
    if (!header.contains(event.target)) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (training.open) {
      training.open = false;
      training.querySelector("summary").focus();
    } else if (nav.classList.contains("is-open")) {
      setMenu(false);
      button.focus();
    }
  });
  mobile.addEventListener("change", () => setMenu(false));
})();
