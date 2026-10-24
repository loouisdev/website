(() => {
  'use strict';

  const apps = [
    { name:'TripCheck', category:'Voyage', description:'Vérifie ton voyage avant de partir : infos pays, météo, checklist, score de préparation et raccourcis vers les autres outils.', href:'/tripcheck/', action:'Ouvrir' },
    { name:'PackCheck', category:'Voyage', description:'Crée une checklist de valise adaptée à la durée et au type de voyage.', href:'/packcheck/', action:'Ouvrir' },
    { name:'WeatherPack', category:'Voyage', description:'Prépare tes vêtements selon la météo disponible et la durée du séjour.', href:'/weatherpack/', action:'Ouvrir' },
    { name:'HotelCheck', category:'Voyage', description:'Checklist avant l’arrivée, dans la chambre et avant de quitter ton hébergement.', href:'/hotelcheck/', action:'Ouvrir' },
    { name:'HomeCheck', category:'Voyage', description:'Vérifie ta maison avant de partir : fenêtres, appareils, animaux, plantes et sécurité.', href:'/homecheck/', action:'Ouvrir' },
    { name:'TravelDocs', category:'Voyage', description:'Prépare une checklist claire de tous les documents à vérifier et emporter.', href:'/traveldocs/', action:'Ouvrir' },
    { name:'CityStarter', category:'Voyage', description:'Comprends une destination en quelques secondes : langue, monnaie, heure, météo, conduite et infos pratiques.', href:'/citystarter/', action:'Ouvrir' },
    { name:'OneDayCheck', category:'Voyage', description:'Prépare une excursion d’une journée avec checklist, météo, transport, tenue et objets à ne pas oublier.', href:'/onedaycheck/', action:'Ouvrir' },

    { name:'FocusTimer', category:'Productivité', description:'Pomodoro simple avec sessions 25/50 minutes, pauses et historique local.', href:'/focustimer/', action:'Ouvrir' },
    { name:'TaskFlow', category:'Productivité', description:'Todo list avec priorité, deadline et statut À faire / En cours / Fait.', href:'/taskflow/', action:'Ouvrir' },
    { name:'DayPlan', category:'Productivité', description:'Ajoute tes tâches et leur durée, puis génère automatiquement le planning de ta journée.', href:'/dayplan/', action:'Ouvrir' },
    { name:'HabitCheck', category:'Productivité', description:'Habitudes quotidiennes à cocher avec séries de jours et sauvegarde locale.', href:'/habitcheck/', action:'Ouvrir' },
    { name:'WeekPlan', category:'Productivité', description:'Organise ta semaine avec des objectifs par jour et suis ce qui est terminé.', href:'/weekplan/', action:'Ouvrir' },

    { name:'PaceCalc', category:'Sport', description:'Calcule allure/km, vitesse, chrono final et passages sur piste pour les distances d’athlétisme.', href:'/pacecalc/', action:'Ouvrir' },
    { name:'SplitCheck', category:'Sport', description:'Calcule automatiquement les temps de passage tous les 100, 200, 400 m ou 1 km.', href:'/splitcheck/', action:'Ouvrir' },
    { name:'RacePlan', category:'Sport', description:'Prépare une stratégie de course avec chrono cible, allure, départ et final.', href:'/raceplan/', action:'Ouvrir' },
    { name:'TrackTimer', category:'Sport', description:'Chronomètre piste avec tours, splits, temps cumulés et meilleur tour.', href:'/tracktimer/', action:'Ouvrir' },
    { name:'TrainingCheck', category:'Sport', description:'Checklist avant entraînement selon le type de séance : piste, footing, haies, sauts ou renforcement.', href:'/trainingcheck/', action:'Ouvrir' },
    { name:'MeetCheck', category:'Sport', description:'Checklist compétition avec dossard, licence, pointes, chambre d’appel et timeline avant le départ.', href:'/meetcheck/', action:'Ouvrir' },
    { name:'WarmUp', category:'Sport', description:'Construit un échauffement selon la discipline et le temps disponible.', href:'/warmup/', action:'Ouvrir' },
    { name:'RecoveryCheck', category:'Sport', description:'Checklist de récupération après entraînement ou compétition : hydratation, repas, mobilité et sommeil.', href:'/recoverycheck/', action:'Ouvrir' },
    { name:'RaceBag', category:'Sport', description:'Génère ton sac de compétition selon la discipline et adapte la liste à la météo disponible.', href:'/racebag/', action:'Ouvrir' },

    { name:'GroceryCheck', category:'Maison', description:'Liste de courses avec catégories, quantités et suivi des articles déjà achetés.', href:'/grocerycheck/', action:'Ouvrir' },
    { name:'FridgeCheck', category:'Maison', description:'Inventaire du frigo et des placards avec dates saisies et priorités d’utilisation.', href:'/fridgecheck/', action:'Ouvrir' },
    { name:'CleanPlan', category:'Maison', description:'Génère un plan de ménage selon les pièces, le niveau et le temps disponible.', href:'/cleanplan/', action:'Ouvrir' },
    { name:'ChoreFlow', category:'Maison', description:'Gère les tâches ménagères récurrentes et leurs prochaines échéances.', href:'/choreflow/', action:'Ouvrir' },
    { name:'StockCheck', category:'Maison', description:'Suit les produits de la maison et signale ceux qui passent sous le stock minimum.', href:'/stockcheck/', action:'Ouvrir' },
    { name:'MoveCheck', category:'Maison', description:'Checklist de déménagement organisée de J-30 aux premiers jours dans le nouveau logement.', href:'/movecheck/', action:'Ouvrir' },
    { name:'HouseReset', category:'Maison', description:'Checklist rapide pour remettre la maison en ordre avec plusieurs modes et un chrono.', href:'/housereset/', action:'Ouvrir' }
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