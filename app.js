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
    { name:'QR Maker', category:'Outils', description:'Crée localement un QR code pour texte, lien, Wi-Fi, téléphone ou email.', href:'/tools/qr-code-generator/' },
    { name:'Password Generator', category:'Outils', description:'Génère des mots de passe aléatoires avec longueur et caractères personnalisables.', href:'/tools/password-generator/' },
    { name:'Unit Converter', category:'Outils', description:'Convertis longueur, poids, température, vitesse, volume et surface.', href:'/tools/unit-converter/' },
    { name:'Text Tools', category:'Outils', description:'Majuscules, minuscules, comptage, tri de lignes et suppression des doublons.', href:'/tools/text-tools/' },
    { name:'Random Picker', category:'Outils', description:'Choisis au hasard un ou plusieurs éléments d’une liste.', href:'/tools/random-picker/' },
    { name:'Number Tools', category:'Outils', description:'Pourcentages, règle de trois, moyenne et arrondis.', href:'/tools/percentage-calculator/' },
    { name:'Color Tools', category:'Outils', description:'Convertis HEX/RGB/HSL et calcule le contraste entre deux couleurs.', href:'/tools/color-converter/' },
    { name:'Timestamp Converter', category:'Outils', description:'Convertis date/heure et timestamps Unix en secondes ou millisecondes.', href:'/tools/timestamp-converter/' },
    { name:'Base64 Tool', category:'Outils', description:'Encode ou décode du texte Unicode en Base64.', href:'/tools/base64-encoder-decoder/' },
    { name:'JSON Tools', category:'Outils', description:'Valide, formate et minifie du JSON directement dans le navigateur.', href:'/tools/json-formatter/' },
    { name:'UUID Generator', category:'Outils', description:'Génère un ou plusieurs UUID v4 avec l’aléatoire cryptographique du navigateur.', href:'/tools/uuid-generator/' },
    { name:'URL Tools', category:'Outils', description:'Encode, décode et analyse une URL et ses paramètres.', href:'/tools/url-encoder-decoder/' },
    { name:'Hash Generator', category:'Outils', description:'Calcule SHA-256 ou SHA-512 d’un texte ou fichier sans upload.', href:'/tools/hash-generator/' },
    { name:'Stopwatch+', category:'Outils', description:'Chronomètre, tours, compte à rebours et intervalles.', href:'/tools/online-stopwatch/' },
    { name:'Counter', category:'Outils', description:'Crée plusieurs compteurs personnalisés avec sauvegarde locale.', href:'/tools/online-counter/' },
    { name:'Clipboard Pad', category:'Outils', description:'Garde des petits textes localement pour les recopier rapidement.', href:'/tools/clipboard-pad/' },
    { name:'Date Calculator', category:'Outils', description:'Calcule le nombre de jours entre deux dates ou ajoute/retire des jours.', href:'/tools/date-calculator/' },
    { name:'Aspect Ratio', category:'Outils', description:'Calcule automatiquement largeur ou hauteur pour les ratios courants.', href:'/tools/aspect-ratio-calculator/' },
    { name:'File Info', category:'Outils', description:'Affiche nom, taille, type et SHA-256 d’un fichier sans l’envoyer sur un serveur.', href:'/tools/file-analyzer/' },
    { name:'Decision Maker', category:'Outils', description:'Choisis une option aléatoire avec poids facultatifs.', href:'/tools/random-decision-maker/' },
    { name:'FontPair', category:'Design & Créativité', description:'Trouve des associations de polices Google Fonts, prévisualise tes textes et exporte le CSS.', href:'/fontpair/' },
    { name:'TipCalc', category:'Quotidien', description:'Calcule un pourboire, le total et la répartition de l’addition entre plusieurs personnes.', href:'/tipcalc/' },
    { name:'DiscountCalc', category:'Quotidien', description:'Calcule le prix après réduction et le montant économisé.', href:'/discountcalc/' },
    { name:'TimeZoneCalc', category:'Voyage', description:'Compare l’heure actuelle dans plusieurs villes et fuseaux horaires.', href:'/timezonecalc/' },
    { name:'RecipeScaler', category:'Quotidien', description:'Adapte les quantités d’une recette selon le nombre de portions souhaité.', href:'/recipescaler/' },
    { name:'TextDiff', category:'Outils', description:'Compare deux textes ligne par ligne pour repérer les ajouts et suppressions.', href:'/textdiff/' },
    { name:'ColorPicker', category:'Design & Créativité', description:'Extrait une palette et prélève les couleurs d’une image localement.', href:'/colorpicker/' },
    { name:'ScreenTest', category:'Informatique', description:'Affiche des motifs de couleur et une grille pour inspecter visuellement un écran.', href:'/screentest/' },
    { name:'KeyboardTest', category:'Informatique', description:'Teste les touches du clavier et affiche les frappes détectées.', href:'/keyboardtest/' },
    { name:'MouseTest', category:'Informatique', description:'Teste les boutons de la souris, les clics, la molette et les coordonnées.', href:'/mousetest/' },
    { name:'AudioTest', category:'Informatique', description:'Teste le microphone et la sortie audio de l’appareil.', href:'/audiotest/' },
    { name:'ImageConverter', category:'Outils', description:'Convertit des images en PNG, JPEG ou WebP sans téléversement.', href:'/imageconverter/' },
    { name:'QRScanner', category:'Outils', description:'Scanne un QR code avec la caméra ou depuis une image.', href:'/qrscanner/' },
    { name:'MetadataViewer', category:'Informatique', description:'Affiche les informations et dimensions d’un fichier image.', href:'/metadataviewer/' },
    { name:'HTMLPreview', category:'Informatique', description:'Édite du HTML et CSS avec un aperçu isolé en direct.', href:'/htmlpreview/' },
    { name:'ReactionTest', category:'Sport', description:'Mesure ton temps de réaction sur cinq essais.', href:'/reactiontest/' },
    { name:'Projet de jeu', category:'Jeux', description:'Un nouveau jeu est en préparation. Son développement est assuré par un développeur externe.', project:true, href:null }
  ];

  const grid = document.querySelector('#appGrid');
  const search = document.querySelector('#searchInput');
  const categories = document.querySelector('#categories');
  const empty = document.querySelector('#emptyState');
  const appCount = document.querySelector('#appCount');
  let activeCategory = 'Tout';

  const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[char]);
  const iconPaths = {
    compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8 4.8-2.2Z"/>',
    package:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v8l9 5 9-5V8M12 13v8M7.5 5.5l9 5"/>',
    cloud:'<path d="M20 16.2A4.8 4.8 0 0 0 18 7h-1.2A6 6 0 1 0 6 18h11a3 3 0 0 0 3-1.8Z"/><path d="m8 21 2-2m4 2 2-2"/>',
    bed:'<path d="M3 18V6m0 9h18v3M3 11h18v4M7 11V8h5a3 3 0 0 1 3 3"/>',
    house:'<path d="m3 10 9-7 9 7v10h-6v-6H9v6H3V10Z"/>',
    file:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z"/><path d="M14 2v6h6M8 13h8M8 17h8"/>',
    pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar:'<rect x="3" y="4" width="18" height="17"/><path d="M16 2v4M8 2v4M3 9h18m-13 5 2 2 4-4"/>',
    timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6m-3 0v3"/>',
    list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
    repeat:'<path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/>',
    gauge:'<path d="M20 13a8 8 0 1 0-16 0"/><path d="m12 13 4-4M5 17h14"/>',
    route:'<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h2a4 4 0 0 0 4-4V9a4 4 0 0 1 4-4"/>',
    flag:'<path d="M5 21V4m0 1c6-4 8 4 15 0v11c-7 4-9-4-15 0"/>',
    stopwatch:'<circle cx="12" cy="14" r="8"/><path d="M12 10v4l3 2M10 2h4m-2 0v4m6 1 2-2"/>',
    dumbbell:'<path d="M6 8v8m12-8v8M3 10v4m18-4v4M6 12h12"/>',
    trophy:'<path d="M8 21h8m-4-4v4M7 4h10v5a5 5 0 0 1-10 0V4ZM7 7H4v2a4 4 0 0 0 4 4m9-6h3v2a4 4 0 0 1-4 4"/>',
    flame:'<path d="M12 22c4 0 7-3 7-7 0-3-2-5-4-7 0 3-2 4-2 4 0-4-2-7-4-10 0 5-4 8-4 13 0 4 3 7 7 7Z"/><path d="M12 22c-2 0-3-2-3-4s2-3 3-5c2 2 3 3 3 5s-1 4-3 4Z"/>',
    heart:'<path d="M20.8 8.8c0 5.2-8.8 11-8.8 11s-8.8-5.8-8.8-11A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 8.8 2.8Z"/><path d="M3 12h4l2-3 3 7 2-4h7"/>',
    basket:'<path d="m3 10 2 10h14l2-10H3ZM2 10h20M8 10l4-7 4 7"/>',
    fridge:'<rect x="5" y="2" width="14" height="20"/><path d="M5 11h14M9 6v2m0 6v3"/>',
    spray:'<path d="M7 8h10l1 13H6L7 8ZM9 8V5h7l2 3M13 5V3h5l2 2"/>',
    boxes:'<path d="m3 7 6-4 6 4-6 4-6-4Zm6 4v7m6-11v7l6-4V3l-6 4Zm-6 7 6 4 6-4"/>',
    truck:'<path d="M3 6h11v12H3zM14 10h4l3 4v4h-7z"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
    qr:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM19 14h2v2h-2zM19 19h2v2h-2zM14 19h2v2h-2z"/>',
    lock:'<rect x="4" y="10" width="16" height="11"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4v3"/>',
    ruler:'<path d="M3 7 7 3l14 14-4 4L3 7Z"/><path d="m7 7 2-2m2 6 2-2m2 6 2-2"/>',
    type:'<path d="M4 6V4h16v2M12 4v16m-4 0h8"/>',
    shuffle:'<path d="m16 3 5 4-5 4M3 7h3a5 5 0 0 1 4 2l4 6a5 5 0 0 0 4 2h3m-5-14 5 4-5 4"/>',
    percent:'<path d="m19 5-14 14"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/>',
    palette:'<path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1.7-3.1 1.8 1.8 0 0 1 1.5-2.9H18a3 3 0 0 0 3-3c0-5-4-9-9-9Z"/><path d="M7.5 11h.01M10 7.5h.01M15 7.5h.01"/>',
    code:'<path d="m8 8-4 4 4 4m8-8 4 4-4 4m-2-11-4 14"/>',
    clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    hash:'<path d="M5 9h14M4 15h14M10 3 8 21m8-18-2 18"/>',
    fileSearch:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h8M14 2v6h6M14 2l6 6m-5 8a3 3 0 1 0 6 0 3 3 0 0 0-6 0Zm5 2 3 3"/>',
    calendarClock:'<rect x="3" y="4" width="18" height="17"/><path d="M16 2v4M8 2v4M3 9h18m9 4v3l2 1"/>'
  };
  const appIcons = {
    TripCheck:'compass',PackCheck:'package',WeatherPack:'cloud',HotelCheck:'bed',HomeCheck:'house',
    TravelDocs:'file',CityStarter:'pin',OneDayCheck:'calendar',FocusTimer:'timer',TaskFlow:'list',
    DayPlan:'calendar',HabitCheck:'repeat',WeekPlan:'calendar',PaceCalc:'gauge',SplitCheck:'route',
    RacePlan:'flag',TrackTimer:'stopwatch',TrainingCheck:'dumbbell',MeetCheck:'trophy',WarmUp:'flame',
    RecoveryCheck:'heart',RaceBag:'package',GroceryCheck:'basket',FridgeCheck:'fridge',CleanPlan:'spray',
    ChoreFlow:'list',StockCheck:'boxes',MoveCheck:'truck',HouseReset:'house','QR Maker':'qr',
    'Password Generator':'lock','Unit Converter':'ruler','Text Tools':'type','Random Picker':'shuffle',
    'Number Tools':'percent','Color Tools':'palette','Timestamp Converter':'clock','Base64 Tool':'code',
    'JSON Tools':'code','UUID Generator':'hash','URL Tools':'route','Hash Generator':'hash',
    'Stopwatch+':'stopwatch','Counter':'percent','Clipboard Pad':'file','Date Calculator':'calendarClock',
    'Aspect Ratio':'ruler','File Info':'fileSearch','Decision Maker':'shuffle','FontPair':'type','TipCalc':'percent','DiscountCalc':'percent','TimeZoneCalc':'clock','RecipeScaler':'basket','TextDiff':'type','ColorPicker':'palette','ScreenTest':'monitor','KeyboardTest':'keyboard','MouseTest':'mouse','AudioTest':'audio-lines','ImageConverter':'image','QRScanner':'scan-qr','MetadataViewer':'file-search','HTMLPreview':'code','ReactionTest':'timer','Projet de jeu':'gamepad'
  };
  const iconMarkup = () => '<span class="tile-icon" aria-hidden="true"><img src="/logo.png" alt="" width="62" height="62" loading="lazy" decoding="async"></span>';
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
    grid.innerHTML = visible.map((app) => {
      const isProject = app.project === true;
      const projectBadges = isProject
        ? '<div class="project-badges"><span class="project-badge">DÉVELOPPEMENT EXTERNE</span></div>'
        : '';
      const action = app.href
        ? `<a class="open-app" href="${escapeHtml(app.href)}" target="_blank" rel="noopener noreferrer" aria-label="Ouvrir ${escapeHtml(app.name)}">Ouvrir</a>`
        : '<span class="project-coming-soon">Bientôt disponible</span>';
      return `<article class="app-card${isProject ? ' app-card-project' : ''}"><div class="card-main">${iconMarkup(app)}<div class="app-copy"><h2>${escapeHtml(app.name)}</h2><p class="app-category">${escapeHtml(app.category)}</p>${projectBadges}</div>${action}</div><p class="app-description">${escapeHtml(app.description)}</p></article>`;
    }).join('');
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