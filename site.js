(() => {
  "use strict";
  const installButton = document.getElementById("installButton");
  let installPrompt = null;

  if (installButton) {
    window.addEventListener("beforeinstallprompt", event => {
      event.preventDefault();
      installPrompt = event;
      installButton.hidden = false;
    });

    installButton.addEventListener("click", async () => {
      if (!installPrompt) return;
      installButton.disabled = true;
      installPrompt.prompt();
      await installPrompt.userChoice;
      installPrompt = null;
      installButton.hidden = true;
      installButton.disabled = false;
    });

    window.addEventListener("appinstalled", () => {
      installPrompt = null;
      installButton.hidden = true;
    });
  }

  const search = document.getElementById("appSearch");
  const cards = [...document.querySelectorAll("[data-app-card]")];
  const filters = [...document.querySelectorAll("[data-filter]")];
  const noResults = document.getElementById("noResults");
  const count = document.getElementById("appCount");
  let activeFilter = "all";

  function updateCatalogue() {
    const query = (search?.value || "").trim().toLocaleLowerCase("fr");
    let visible = 0;
    cards.forEach(card => {
      const matchesText = (card.dataset.search || "").toLocaleLowerCase("fr").includes(query);
      const matchesCategory = activeFilter === "all" || card.dataset.category === activeFilter;
      const show = matchesText && matchesCategory;
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (noResults) noResults.hidden = visible !== 0;
    if (count) count.textContent = visible + (visible > 1 ? " apps" : " app");
  }

  search?.addEventListener("input", updateCatalogue);
  filters.forEach(button => button.addEventListener("click", () => {
    activeFilter = button.dataset.filter || "all";
    filters.forEach(item => {
      const selected = item === button;
      item.classList.toggle("selected", selected);
      item.setAttribute("aria-selected", String(selected));
    });
    updateCatalogue();
  }));

  document.addEventListener("keydown", event => {
    if (event.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      search?.focus();
    }
  });
})();