(() => {
  "use strict";
  const STORE_KEY = "loouis-app-launcher-v1";
  const grid = document.getElementById("appGrid");
  const emptyState = document.getElementById("emptyState");
  const appCount = document.getElementById("appCount");
  const dialog = document.getElementById("appDialog");
  const form = document.getElementById("appForm");
  const error = document.getElementById("formError");
  const toast = document.getElementById("toast");
  const installSelf = document.getElementById("installSelf");
  let pendingInstall = null;
  let toastTimer;

  function readApps() {
    try {
      const data = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      return Array.isArray(data) ? data.filter(item => item && typeof item.name === "string" && typeof item.url === "string") : [];
    } catch (_) { return []; }
  }

  function saveApps(apps) {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(apps));
      return true;
    } catch (_) {
      showToast("Enregistrement impossible sur cet appareil.");
      return false;
    }
  }

  function safeUrl(value) {
    try {
      const url = new URL(value);
      return url.protocol === "https:" ? url.href : null;
    } catch (_) { return null; }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
  }

  function render() {
    const apps = readApps();
    grid.replaceChildren();
    emptyState.hidden = apps.length > 0;
    appCount.textContent = apps.length + (apps.length > 1 ? " apps" : " app");
    apps.forEach((app, index) => {
      const card = document.createElement("article");
      card.className = "app-card";
      const top = document.createElement("div");
      top.className = "app-card-top";
      const icon = document.createElement("span");
      icon.className = "app-icon";
      icon.setAttribute("aria-hidden", "true");
      icon.textContent = app.icon || "✦";
      const remove = document.createElement("button");
      remove.className = "remove-app";
      remove.type = "button";
      remove.setAttribute("aria-label", "Supprimer " + app.name);
      remove.title = "Supprimer l’application";
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        const next = readApps();
        next.splice(index, 1);
        if (saveApps(next)) render();
      });
      top.append(icon, remove);
      const name = document.createElement("h3");
      name.textContent = app.name;
      const url = document.createElement("p");
      url.className = "app-url";
      url.textContent = new URL(app.url).hostname;
      url.title = app.url;
      const actions = document.createElement("div");
      actions.className = "card-actions";
      const open = document.createElement("a");
      open.className = "open-app";
      open.href = app.url;
      open.target = "_blank";
      open.rel = "noopener noreferrer";
      open.textContent = "Ouvrir pour installer";
      const copy = document.createElement("button");
      copy.className = "copy-link";
      copy.type = "button";
      copy.setAttribute("aria-label", "Copier le lien de " + app.name);
      copy.title = "Copier le lien";
      copy.textContent = "↗";
      copy.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(app.url);
          showToast("Lien copié.");
        } catch (_) { showToast("Copie non disponible dans ce navigateur."); }
      });
      actions.append(open, copy);
      card.append(top, name, url, actions);
      grid.append(card);
    });
    if (apps.length) {
      const add = document.createElement("button");
      add.className = "add-another";
      add.type = "button";
      add.textContent = "＋ Ajouter une autre app";
      add.addEventListener("click", openDialog);
      grid.append(add);
    }
  }

  function openDialog() {
    error.hidden = true;
    error.textContent = "";
    form.reset();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    setTimeout(() => document.getElementById("appName").focus(), 50);
  }

  document.getElementById("emptyAdd").addEventListener("click", openDialog);
  document.getElementById("closeDialog").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = document.getElementById("appName").value.trim();
    const url = safeUrl(document.getElementById("appUrl").value.trim());
    if (!name || !url) {
      error.textContent = "Entre un nom et une adresse HTTPS valide.";
      error.hidden = false;
      return;
    }
    const apps = readApps();
    if (apps.some(app => app.url === url)) {
      error.textContent = "Cette adresse est déjà dans ta collection.";
      error.hidden = false;
      return;
    }
    apps.push({name, url, icon: document.getElementById("appIcon").value});
    if (saveApps(apps)) {
      render();
      dialog.close();
      showToast("App ajoutée à ta collection.");
    }
  });

  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const platformMessage = document.getElementById("platformMessage");
  if (isIOS) {
    platformMessage.textContent = "Sur iPhone ou iPad : ouvre une app dans Safari, touche Partager, puis « Sur l’écran d’accueil »."; 
  } else if (isAndroid) {
    platformMessage.textContent = "Sur Android : ouvre une app dans Chrome, touche ⋮, puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».";
  } else {
    platformMessage.textContent = "Sur mobile, ouvre une app dans Safari (iPhone/iPad) ou Chrome (Android), puis choisis « Ajouter à l’écran d’accueil ». ";
  }

  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    pendingInstall = event;
    installSelf.hidden = false;
  });
  installSelf.addEventListener("click", async () => {
    if (!pendingInstall) {
      showToast("Utilise le menu du navigateur pour ajouter Loouis Apps à l’accueil.");
      return;
    }
    pendingInstall.prompt();
    await pendingInstall.userChoice;
    pendingInstall = null;
    installSelf.hidden = true;
  });
  window.addEventListener("appinstalled", () => showToast("Loouis Apps est installé."));

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations => {
      const launcherWorkerUrl = new URL("/launcher-sw.js", location.href).href;
      registrations
        .filter(registration => registration.active && registration.active.scriptURL === launcherWorkerUrl)
        .forEach(registration => registration.unregister());
    }).catch(() => {});
  }
  render();
})();