(() => {
  const sessionPhotos = [];
  const caseStudies = [];
  const trainers = [];

  function element(tag, text, className) {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (className) node.className = className;
    return node;
  }

  function image(item, alt) {
    const node = element("img");
    node.src = new URL(item.image, new URL("../../", document.currentScript.src));
    node.alt = alt;
    node.loading = "lazy";
    return node;
  }

  function publish(selector, items, render) {
    if (!items.length) return;
    document.querySelectorAll(selector).forEach((container) => {
      container.append(...items.map(render));
      container.closest("[hidden]")?.removeAttribute("hidden");
    });
  }

  publish("[data-training-gallery]", sessionPhotos, (photo) => {
    const figure = element("figure");
    figure.append(image(photo, photo.alt), element("figcaption", photo.caption));
    return figure;
  });

  publish("[data-training-cases]", caseStudies, (item) => {
    const card = element("article", "", "training-item");
    card.append(element("h3", item.title));
    for (const label of ["Challenge", "What we did", "Result"]) {
      const paragraph = element("p");
      paragraph.append(element("strong", label + " "), item[label]);
      card.append(paragraph);
    }
    return card;
  });

  publish("[data-training-trainers]", trainers, (trainer) => {
    const card = element("article", "", "training-item training-trainer");
    card.append(image(trainer, trainer.name), element("h3", trainer.name), element("p", trainer.technology + " · " + trainer.experience));
    if (trainer.video) {
      const video = element("a", "Watch introduction");
      video.href = trainer.video;
      card.append(video);
    }
    return card;
  });
})();
