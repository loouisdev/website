(() => {
  'use strict';

  const apps = [
    {
      name: 'TripCheck',
      category: 'Voyage',
      description: 'Vérifie ton voyage avant de partir : infos pays, météo, checklist, score de préparation et raccourcis vers les autres outils.',
      href: '/tripcheck/',
      action: 'Ouvrir'
    },
    {
      name: 'PackCheck',
      category: 'Voyage',
      description: 'Crée une checklist de valise adaptée à la durée et au type de voyage.',
      href: '/packcheck/',
      action: 'Ouvrir'
    },
    {
      name: 'WeatherPack',
      category: 'Voyage',
      description: 'Prépare tes vêtements selon la météo disponible et la durée du séjour.',
      href: '/weatherpack/',
      action: 'Ouvrir'
    },
    {
      name: 'HotelCheck',
      category: 'Voyage',
      description: 'Checklist avant l’arrivée, dans la chambre et avant de quitter ton hébergement.',
      href: '/hotelcheck/',
      action: 'Ouvrir'
    },
    {
      name: 'HomeCheck',
      category: 'Voyage',
      description: 'Vérifie ta maison avant de partir : fenêtres, appareils, animaux, plantes et sécurité.',
      href: '/homecheck/',
      action: 'Ouvrir'
    },
    {
      name: 'TravelDocs',
      category: 'Voyage',
      description: 'Prépare une checklist claire de tous les documents à vérifier et emporter.',
      href: '/traveldocs/',
      action: 'Ouvrir'
    },
    {
      name: 'CityStarter',
      category: 'Voyage',
      description: 'Comprends une destination en quelques secondes : langue, monnaie, heure, météo, conduite et infos pratiques.',
      href: '/citystarter/',
      action: 'Ouvrir'
    },
    {
      name: 'OneDayCheck',
      category: 'Voyage',
      description: 'Prépare une excursion d’une journée avec checklist, météo, transport, tenue et objets à ne pas oublier.',
      href: '/onedaycheck/',
      action: 'Ouvrir'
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

  const iconMarkup = () => '<span class="tile-icon" aria-hidden="true"><img src="/logo.png" alt="" style="width:100%;height:100%;object-fit:cover;display:block"></span>';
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
          <a class="open-app" href="${escapeHtml(app.href)}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(app.action || 'Ouvrir')} ${escapeHtml(app.name)}">${escapeHtml(app.action || 'Ouvrir')}</a>
        </div>
        <p class="app-description">${escapeHtml(app.description)}</p>
      </article>`).join('');

    empty.hidden = visible.length !== 0;
    appCount.textContent = `${visible.length} ${visible.length > 1 ? 'applications' : 'application'}`;
  }

  grid.addEventListener('click', (event) => {
    const link = event.target.closest('.open-app');
    if (!link) return;
    event.preventDefault();
    window.open(link.href, '_blank', 'noopener,noreferrer');
  });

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
