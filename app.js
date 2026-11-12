(() => {
  'use strict';
  const apps = [
    { name:'TripCheck', category:'Voyage', description:'Vérifie ton voyage avant de partir : infos pays, météo, checklist, score de préparation et raccourcis vers les autres outils.', href:'/tripcheck/' },
    { name:'PackCheck', category:'Voyage', description:'Crée une checklist de valise adaptée à la durée et au type de voyage.', href:'/packcheck/' },
    { name:'WeatherPack', category:'Voyage', description:'Prépare tes vêtements selon la météo disponible et la durée du séjour.', href:'/weatherpack/' },
    { name:'HotelCheck', category:'Voyage', description:'Checklist avant l’arrivée, dans la chambre et avant de quitter ton hébergement.', href:'/hotelcheck/' },
    { name:'HomeCheck', category:'Voyage', description:'Vérifie ta maison avant de partir : fenêtres, appareils, animaux, plantes et sécurité.', href:'/homecheck/' },
    { name:'TravelDocs', category:'Voyage', description:'Prépare une checklist claire de tous les documents à vérifier et emporter.', href:'/traveldocs/' },
    { name:'CityStarter', category:'Voyage', description:'Comprends une destination en quelques secondes : langue, monnaie, heure, météo, conduite et infos pratiques.', href:'/citystarter/' },
    { name:'OneDayCheck', category:'Voyage', description:'Prépare une excursion d’une journée avec checklist, météo, transport, tenue et objets à ne pas oublier.', href:'/onedaycheck/' },
    { name:'FocusTimer', category:'Productivité', description:'Pomodoro simple avec sessions 25/50 minutes, pauses et historique local.', href:'/focustimer/' },
    { name:'TaskFlow', category:'Productivité', description:'Todo list avec priorité, deadline et statut À faire / En cours / Fait.', href:'/taskflow/' },
    { name:'DayPlan', category:'Productivité', description:'Ajoute tes tâches et leur durée, puis génère automatiquement le planning de ta journée.', href:'/dayplan/' },
    { name:'HabitCheck', category:'Productivité', description:'Habitudes quotidiennes à cocher avec séries de jours et sauvegarde locale.', href:'/habitcheck/' },
    { name:'WeekPlan', category:'Productivité', description:'Organise ta semaine avec des objectifs par jour et suis ce qui est terminé.', href:'/weekplan/' },
    { name:'PaceCalc', category:'Sport', description:'Calcule allure/km, vitesse, chrono final et passages sur piste pour les distances d’athlétisme.', href:'/pacecalc/' },
    { name:'SplitCheck', category:'Sport', description:'Calcule automatiquement les temps de passage tous les 100, 200, 400 m ou 1 km.', href:'/splitcheck/' },
    { name:'RacePlan', category:'Sport', description:'Prépare une stratégie de course avec chrono cible, allure, départ et final.', href:'/raceplan/' },
    { name:'TrackTimer', category:'Sport', description:'Chronomètre piste avec tours, splits, temps cumulés et meilleur tour.', href:'/tracktimer/' },
    { name:'TrainingCheck', category:'Sport', description:'Checklist avant entraînement selon le type de séance : piste, footing, haies, sauts ou renforcement.', href:'/trainingcheck/' },
    { name:'MeetCheck', category:'Sport', description:'Checklist compétition avec dossard, licence, pointes, chambre d’appel et timeline avant le départ.', href:'/meetcheck/' },
    { name:'WarmUp', category:'Sport', description:'Construit un échauffement selon la discipline et le temps disponible.', href:'/warmup/' },
    { name:'RecoveryCheck', category:'Sport', description:'Checklist de récupération après entraînement ou compétition : hydratation, repas, mobilité et sommeil.', href:'/recoverycheck/' },
    { name:'RaceBag', category:'Sport', description:'Génère ton sac de compétition selon la discipline et adapte la liste à la météo disponible.', href:'/racebag/' },
    { name:'GroceryCheck', category:'Maison', description:'Liste de courses avec catégories, quantités et suivi des articles déjà achetés.', href:'/grocerycheck/' },
    { name:'FridgeCheck', category:'Maison', description:'Inventaire du frigo et des placards avec dates saisies et priorités d’utilisation.', href:'/fridgecheck/' },
    { name:'CleanPlan', category:'Maison', description:'Génère un plan de ménage selon les pièces, le niveau et le temps disponible.', href:'/cleanplan/' },
    { name:'ChoreFlow', category:'Maison', description:'Gère les tâches ménagères récurrentes et leurs prochaines échéances.', href:'/choreflow/' },
    { name:'StockCheck', category:'Maison', description:'Suit les produits de la maison et signale ceux qui passent sous le stock minimum.', href:'/stockcheck/' },
    { name:'MoveCheck', category:'Maison', description:'Checklist de déménagement organisée de J-30 aux premiers jours dans le nouveau logement.', href:'/movecheck/' },
    { name:'HouseReset', category:'Maison', description:'Checklist rapide pour remettre la maison en ordre avec plusieurs modes et un chrono.', href:'/housereset/' },
    { name:'QR Maker', category:'Outils', description:'Crée localement un QR code pour texte, lien, Wi-Fi, téléphone ou email.', href:'/tools/#qr-maker' },
    { name:'Password Generator', category:'Outils', description:'Génère des mots de passe aléatoires avec longueur et caractères personnalisables.', href:'/tools/#password-generator' },
    { name:'Unit Converter', category:'Outils', description:'Convertis longueur, poids, température, vitesse, volume et surface.', href:'/tools/#unit-converter' },
    { name:'Text Tools', category:'Outils', description:'Majuscules, minuscules, comptage, tri de lignes et suppression des doublons.', href:'/tools/#text-tools' },
    { name:'Random Picker', category:'Outils', description:'Choisis au hasard un ou plusieurs éléments d’une liste.', href:'/tools/#random-picker' },
    { name:'Number Tools', category:'Outils', description:'Pourcentages, règle de trois, moyenne et arrondis.', href:'/tools/#number-tools' },
    { name:'Color Tools', category:'Outils', description:'Convertis HEX/RGB/HSL et calcule le contraste entre deux couleurs.', href:'/tools/#color-tools' },
    { name:'Timestamp Converter', category:'Outils', description:'Convertis date/heure et timestamps Unix en secondes ou millisecondes.', href:'/tools/#timestamp-converter' },
    { name:'Base64 Tool', category:'Outils', description:'Encode ou décode du texte Unicode en Base64.', href:'/tools/#base64-tool' },
    { name:'JSON Tools', category:'Outils', description:'Valide, formate et minifie du JSON directement dans le navigateur.', href:'/tools/#json-tools' },
    { name:'UUID Generator', category:'Outils', description:'Génère un ou plusieurs UUID v4 avec l’aléatoire cryptographique du navigateur.', href:'/tools/#uuid-generator' },
    { name:'URL Tools', category:'Outils', description:'Encode, décode et analyse une URL et ses paramètres.', href:'/tools/#url-tools' },
    { name:'Hash Generator', category:'Outils', description:'Calcule SHA-256 ou SHA-512 d’un texte ou fichier sans upload.', href:'/tools/#hash-generator' },
    { name:'Stopwatch+', category:'Outils', description:'Chronomètre, tours, compte à rebours et intervalles.', href:'/tools/#stopwatch-plus' },
    { name:'Counter', category:'Outils', description:'Crée plusieurs compteurs personnalisés avec sauvegarde locale.', href:'/tools/#counter' },
    { name:'Clipboard Pad', category:'Outils', description:'Garde des petits textes localement pour les recopier rapidement.', href:'/tools/#clipboard-pad' },
    { name:'Date Calculator', category:'Outils', description:'Calcule le nombre de jours entre deux dates ou ajoute/retire des jours.', href:'/tools/#date-calculator' },
    { name:'Aspect Ratio', category:'Outils', description:'Calcule automatiquement largeur ou hauteur pour les ratios courants.', href:'/tools/#aspect-ratio' },
    { name:'File Info', category:'Outils', description:'Affiche nom, taille, type et SHA-256 d’un fichier sans l’envoyer sur un serveur.', href:'/tools/#file-info' },
    { name:'Decision Maker', category:'Outils', description:'Choisis une option aléatoire avec poids facultatifs.', href:'/tools/#decision-maker' },
    { name:'PaletteStudio', category:'Design & Créativité', description:'Crée des palettes harmonieuses, extrait des couleurs depuis une image et vérifie le contraste WCAG.', href:'/palettestudio/' },
    { name:'FontPair', category:'Design & Créativité', description:'Trouve des associations de polices Google Fonts, prévisualise tes textes et exporte le CSS.', href:'/fontpair/' }
  ];

  const grid = document.querySelector('#appGrid');
  const search = document.querySelector('#searchInput');
  const categories = document.querySelector('#categories');
  const empty = document.querySelector('#emptyState');
  const appCount = document.querySelector('#appCount');
  let activeCategory = 'Tout';

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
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
    grid.innerHTML = visible.map((app) => `<article class="app-card"><div class="card-main">${iconMarkup(app)}<div class="app-copy"><h2>${escapeHtml(app.name)}</h2><p class="app-category">${escapeHtml(app.category)}</p></div><a class="open-app" href="${escapeHtml(app.href)}" target="_blank" rel="noopener noreferrer" aria-label="Ouvrir ${escapeHtml(app.name)}">Ouvrir</a></div><p class="app-description">${escapeHtml(app.description)}</p></article>`).join('');
    empty.hidden = visible.length !== 0;
    appCount.textContent = `${visible.length} ${visible.length > 1 ? 'applications' : 'application'}`;
  }

  grid.addEventListener('click', (event) => { const link = event.target.closest('.open-app'); if (!link) return; event.preventDefault(); window.open(link.href, '_blank', 'noopener,noreferrer'); });
  categories.addEventListener('click', (event) => { const button = event.target.closest('[data-category]'); if (!button) return; activeCategory = button.dataset.category; renderCategories(); renderApps(); });
  search.addEventListener('input', renderApps);
  document.addEventListener('keydown', (event) => { if (event.key === '/' && !['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) { event.preventDefault(); search.focus(); } });
  renderCategories(); renderApps();
  if ('serviceWorker' in navigator) window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
})();