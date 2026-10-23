(() => {
  'use strict';

  // Les applications affichées dans le catalogue.
  const apps = [
    {
      name: 'BWP Training',
      category: 'Sport',
      description: 'Le carnet d’entraînement du club d’athlétisme BWP.',
      icon: 'bwp',
      href: 'https://bwpapp.vercel.app',
      label: 'Ouvrir'
    }
  ];

  const grid = document.querySelector('#appGrid');
  const search = document.querySelector('#searchInput');
  const categories = document.querySelector('#categories');
  const empty = document.querySelector('#emptyState');
  const appCount = document.querySelector('#appCount');
  let activeCategory = 'Tout';

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);

  const iconMarkup = (app) => app.icon === 'bwp'
    ? '<span class="tile-icon tile-bwp" aria-hidden="true"><span>B</span><i></i><i></i><i></i></span>'
    : '<span class="tile-icon" aria-hidden="true">✦</span>';

  const categoryList = ['Tout', ...new Set(apps.map((app) => app.category))];

  function renderCategories() {
    categories.innerHTML = categoryList.map((category) => {
      const selected = activeCategory === category;
      return `<button class="category${selected ? ' selected' : ''}" type="button" data-category="${escapeHtml(category)}" aria-pressed="${selected}">${escapeHtml(category)}</button>`;
    }).join('');
  }

  function renderApps() {
    const query = search.value.trim().toLocaleLowerCase('fr-BE');
    const visible = apps.filter((app) => {
      const matchesCategory = activeCategory === 'Tout' || app.category === activeCategory;
      const matchesQuery = `${app.name} ${app.category} ${app.description}`.toLocaleLowerCase('fr-BE').includes(query);
      return matchesCategory && matchesQuery;
    });

    grid.innerHTML = visible.map((app) => `
      <article class="app-card">
        <div class="card-main">
          ${iconMarkup(app)}
          <div class="app-copy">
            <h2>${escapeHtml(app.name)}</h2>
            <p class="app-category">${escapeHtml(app.category)}</p>
          </div>
          <a class="open-app" href="${escapeHtml(app.href)}" target="_blank" rel="noopener noreferrer" aria-label="Ouvrir ${escapeHtml(app.name)}">Ouvrir</a>
        </div>
        <p class="app-description">${escapeHtml(app.description)}</p>
      </article>`).join('');

    empty.hidden = visible.length !== 0;
    appCount.textContent = `${visible.length} ${visible.length > 1 ? 'applications' : 'application'}`;
  }

  categories.addEventListener('click', (event) => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    activeCategory = button.dataset.category;
    renderCategories();
    renderApps();
  });

  search.addEventListener('input', renderApps);
  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && !['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      event.preventDefault();
      search.focus();
    }
  });

  renderCategories();
  renderApps();
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  }
})();
