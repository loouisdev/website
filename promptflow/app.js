import { getNeonAccessToken } from "./neon-auth-client.mjs";
let authClient = null;
try {
  const neonAuth = await import("https://esm.sh/@neondatabase/auth");
  authClient = neonAuth.createAuthClient(new URL("/api/auth", location.origin).toString());
} catch (error) {
  console.warn("Neon Auth indisponible : PromptFlow reste utilisable en local.", error);
}

const STORAGE_KEY = "promptflow.library.v3";
const LEGACY_KEYS = ["promptflow.library.v2", "promptflow.prompts.v1"];
const COLORS = ["#8292df", "#d29a58", "#64a38d", "#9a83c9", "#5b9cb9", "#ca8490", "#9c9eaa"];
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const now = () => new Date().toISOString();
const id = () => crypto.randomUUID ? crypto.randomUUID() : "pf-" + Date.now().toString(36) + Math.random().toString(36).slice(2);
const escapeHTML = value => String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
const safeColor = value => /^#[0-9a-f]{6}$/i.test(String(value || "")) ? value : "#8292df";
const uuid = value => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(value || ""));

const samples = [
  { title:"Revue de code sans complaisance", category:"Développement", model:"ChatGPT", tags:["qualité","code review","architecture"], content:"Agis comme un ingénieur logiciel senior spécialisé en {{technologie}}.\n\nAnalyse le code suivant selon quatre axes : justesse, lisibilité, sécurité et maintenabilité. Pour chaque problème, indique sa gravité, le risque concret et une correction proposée. Distingue les bugs certains des préférences de style.\n\nContexte : {{contexte}}\nCode à examiner : {{code}}\n\nTermine par les trois priorités à traiter en premier.", favorite:true },
  { title:"Un texte qui sonne juste", category:"Rédaction", model:"Tous les modèles", tags:["édition","ton","clarté"], content:"Réécris le texte ci-dessous pour le rendre fluide, précis et naturel. Conserve les idées, les faits et l'intention d'origine. Évite les formules creuses, les répétitions et le ton publicitaire.\n\nPublic visé : {{public}}\nTon souhaité : {{ton}}\nTexte : {{texte}}\n\nDonne la version réécrite, puis signale séparément les ambiguïtés qui empêchent une reformulation fidèle." },
  { title:"Du brief au plan de lancement", category:"Produit", model:"Claude", tags:["stratégie","roadmap"], content:"Agis comme un responsable produit pragmatique. Transforme le brief en plan de lancement exploitable.\n\nProjet : {{projet}}\nÉchéance : {{échéance}}\nÉquipe et contraintes : {{ressources}}\n\nFais ressortir le problème utilisateur, le résultat attendu et les hypothèses à vérifier. Découpe le travail en étapes avec livrables vérifiables, dépendances et risques. Sépare l'indispensable du souhaitable." },
  { title:"Comprendre un sujet en profondeur", category:"Apprentissage", model:"ChatGPT", tags:["pédagogie","explication"], content:"Agis comme un professeur patient et exigeant. Aide-moi à comprendre {{sujet}}.\n\nMon niveau actuel : {{niveau}}\nMon objectif : {{objectif}}\n\nCommence par une question pour évaluer mon niveau. Explique ensuite une idée à la fois avec un exemple concret. Après chaque partie, pose une question de vérification et adapte la suite à ma réponse. Ne donne pas la solution d'un exercice avant que j'aie essayé." },
  { title:"Analyser des données avec prudence", category:"Analyse", model:"Gemini", tags:["données","décision"], content:"Analyse les données que je vais partager comme un analyste rigoureux.\n\nQuestion à résoudre : {{question}}\nSource et période : {{source}}\nDonnées : {{données}}\n\nVérifie les unités, les valeurs manquantes et les biais possibles. Distingue observations, interprétations et recommandations. Quantifie les écarts sans inventer de précision. Termine par les enseignements actionnables et les limites de l'analyse." },
  { title:"Déboguer avant de réécrire", category:"Développement", model:"Tous les modèles", tags:["debug","méthode"], content:"Aide-moi à diagnostiquer ce problème sans partir directement sur une réécriture.\n\nComportement attendu : {{attendu}}\nComportement observé : {{observé}}\nMessage d'erreur : {{erreur}}\nEnvironnement : {{environnement}}\n\nFormule les causes probables, classées par vraisemblance. Propose une vérification simple pour chacune. Attends mes résultats avant la correction. Explique les changements et leurs effets de bord possibles." }
];

function normalizePrompt(item) {
  if (!item || typeof item !== "object") return null;
  const title = String(item.title || "").trim().slice(0, 120);
  const content = String(item.content || item.prompt || "").trim().slice(0, 20000);
  if (!title || !content) return null;
  const tags = Array.isArray(item.tags) ? item.tags : String(item.tags || "").split(",");
  return {
    id: uuid(item.id) ? item.id : id(), title, content,
    category: String(item.category || "Autre").trim().slice(0, 60) || "Autre",
    notes: String(item.notes || "").slice(0, 5000),
    model: String(item.model || "Tous les modèles").slice(0, 40),
    tags: tags.map(tag => String(tag).trim().slice(0, 32)).filter(Boolean).slice(0, 12),
    collectionId: uuid(item.collectionId) ? item.collectionId : null,
    variants: Array.isArray(item.variants) ? item.variants.slice(0, 15).map(v => ({ id: String(v.id || id()), title: String(v.title || "Variante").slice(0, 80), content: String(v.content || "").slice(0, 20000), createdAt: v.createdAt || now() })).filter(v => v.content) : [],
    versions: Array.isArray(item.versions) ? item.versions.slice(-25).map(v => ({
      title: String(v.title || title).slice(0, 120), content: String(v.content || "").slice(0, 20000), notes: String(v.notes || "").slice(0, 5000),
      category: String(v.category || "Autre").slice(0, 60), model: String(v.model || "Tous les modèles").slice(0, 40),
      tags: Array.isArray(v.tags) ? v.tags.slice(0, 12) : [], savedAt: v.savedAt || now()
    })) : [],
    favorite: Boolean(item.favorite), usageCount: Math.max(0, Number(item.usageCount) || 0),
    createdAt: item.createdAt || now(), updatedAt: item.updatedAt || item.createdAt || now(),
    lastUsedAt: item.lastUsedAt || null, isPublic: Boolean(item.isPublic),
    shareCode: /^[A-Za-z0-9_-]{20,64}$/.test(String(item.shareCode || "")) ? item.shareCode : null,
    workspacePromptId: uuid(item.workspacePromptId) ? item.workspacePromptId : null
  };
}
function normalizeCollection(item) {
  if (!item || typeof item !== "object") return null;
  const name = String(item.name || "").trim().slice(0, 80);
  if (!name) return null;
  return { id: uuid(item.id) ? item.id : id(), name, color: safeColor(item.color), createdAt: item.createdAt || now(), updatedAt: item.updatedAt || item.createdAt || now() };
}
function defaultState() {
  const prompts = samples.map((item, index) => normalizePrompt({ ...item, id: id(), createdAt: new Date(Date.now() - index * 86400000).toISOString(), updatedAt: new Date(Date.now() - index * 86400000).toISOString(), usageCount: index < 2 ? 2 - index : 0, lastUsedAt: index < 2 ? new Date(Date.now() - index * 86400000).toISOString() : null }));
  const collections = [
    normalizeCollection({ id:id(), name:"Mes projets", color:"#8292df" }),
    normalizeCollection({ id:id(), name:"À réutiliser", color:"#64a38d" })
  ];
  prompts[0].collectionId = collections[0].id;
  prompts[1].collectionId = collections[1].id;
  return { prompts, collections, deletedPromptIds:[], deletedCollectionIds:[] };
}
function loadState() {
  try {
    const current = localStorage.getItem(STORAGE_KEY);
    if (current) {
      const parsed = JSON.parse(current);
      return {
        prompts: (parsed.prompts || []).map(normalizePrompt).filter(Boolean),
        collections: (parsed.collections || []).map(normalizeCollection).filter(Boolean),
        deletedPromptIds: Array.isArray(parsed.deletedPromptIds) ? parsed.deletedPromptIds.filter(uuid) : [],
        deletedCollectionIds: Array.isArray(parsed.deletedCollectionIds) ? parsed.deletedCollectionIds.filter(uuid) : []
      };
    }
    for (const key of LEGACY_KEYS) {
      const legacy = localStorage.getItem(key);
      if (!legacy) continue;
      const parsed = JSON.parse(legacy);
      const list = Array.isArray(parsed) ? parsed : parsed.prompts;
      if (Array.isArray(list)) return { prompts:list.map(normalizePrompt).filter(Boolean), collections:[], deletedPromptIds:[], deletedCollectionIds:[] };
    }
  } catch (error) { console.warn("PromptFlow local data could not be read.", error); }
  return defaultState();
}
let state = loadState();
let view = "all";
let selectedCollection = "";
let editingPromptId = null;
let editingCollectionId = null;
let activePreviewPromptId = null;
let activeSharePromptId = null;
let activeVersionPromptId = null;
let activeVariantsPromptId = null;
let activeOptimizerPromptId = null;
let sharedRemotePrompt = null;
let authMode = "signin";
let signedInUser = null;
let authBusy = false;
let syncTimer = null;
let toastTimer = null;
let searchQuery = "";
let currentCategory = "";
let currentModel = "";
let currentCollection = "";

const localSave = () => {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); $("#saveStatus").textContent = "Sauvegarde locale effectuée"; return true; }
  catch (error) { console.error(error); toast("Stockage local saturé. Exporte une sauvegarde avant de continuer."); return false; }
};
function toast(message) {
  const node = $("#toast");
  node.textContent = message; node.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => node.classList.remove("show"), 3000);
}
const getPrompt = promptId => state.prompts.find(prompt => prompt.id === promptId);
const getCollection = collectionId => state.collections.find(collection => collection.id === collectionId);
function sortMerge(local, remote, blockedIds) {
  const map = new Map();
  [...remote, ...local].forEach(item => {
    if (blockedIds.includes(item.id)) return;
    const existing = map.get(item.id);
    if (!existing || new Date(item.updatedAt || 0) >= new Date(existing.updatedAt || 0)) map.set(item.id, item);
  });
  return Array.from(map.values());
}
function renderNavigation() {
  $("#navAllCount").textContent = state.prompts.length;
  $("#navFavCount").textContent = state.prompts.filter(prompt => prompt.favorite).length;
  $$("#mainNav [data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === view && !selectedCollection));
  $("#collectionNav").innerHTML = state.collections.map(collection => {
    const count = state.prompts.filter(prompt => prompt.collectionId === collection.id).length;
    return '<div class="collection-nav-row"><button class="collection-nav-link '+(selectedCollection===collection.id?"active":"")+'" data-collection="'+collection.id+'"><i style="background:'+safeColor(collection.color)+'"></i><span>'+escapeHTML(collection.name)+'</span><b>'+count+'</b></button><button class="collection-more" data-action="collection-menu" data-id="'+collection.id+'" aria-label="Options">···</button></div>';
  }).join("") || '<p class="nav-empty">Aucune collection.</p>';
}
function renderStats() {
  $("#statPrompts").textContent = state.prompts.length;
  $("#statFavorites").textContent = state.prompts.filter(prompt => prompt.favorite).length;
  $("#statUses").textContent = state.prompts.reduce((total,prompt) => total + prompt.usageCount,0);
}
function syncFilters() {
  const cats = Array.from(new Set(state.prompts.map(prompt => prompt.category))).sort((a,b)=>a.localeCompare(b,"fr"));
  $("#categoryFilter").innerHTML = '<option value="">Toutes</option>' + cats.map(cat=>'<option value="'+escapeHTML(cat)+'">'+escapeHTML(cat)+'</option>').join("");
  $("#categoryFilter").value = currentCategory;
  $("#collectionFilter").innerHTML = '<option value="">Toutes</option>' + state.collections.map(c=>'<option value="'+c.id+'">'+escapeHTML(c.name)+'</option>').join("");
  $("#collectionFilter").value = currentCollection;
  $("#promptCollection").innerHTML = '<option value="">Aucune collection</option>' + state.collections.map(c=>'<option value="'+c.id+'">'+escapeHTML(c.name)+'</option>').join("");
}
function filteredPrompts() {
  const query = searchQuery.toLocaleLowerCase("fr");
  let list = state.prompts.filter(prompt => {
    if (view === "favorites" && !prompt.favorite) return false;
    if (view === "recent" && !prompt.lastUsedAt) return false;
    if (selectedCollection && prompt.collectionId !== selectedCollection) return false;
    if (currentCategory && prompt.category !== currentCategory) return false;
    if (currentModel && prompt.model !== currentModel) return false;
    if (currentCollection && prompt.collectionId !== currentCollection) return false;
    if (query && ![prompt.title,prompt.content,prompt.category,prompt.model,prompt.notes,...prompt.tags,...(prompt.variants||[]).flatMap(v=>[v.title,v.content])].join(" ").toLocaleLowerCase("fr").includes(query)) return false;
    return true;
  });
  const sort = $("#sortSelect").value;
  list.sort((a,b) => {
    if (sort === "title") return a.title.localeCompare(b.title,"fr");
    if (sort === "created") return new Date(a.createdAt)-new Date(b.createdAt);
    if (sort === "used") return b.usageCount-a.usageCount;
    if (sort === "favorites") return Number(b.favorite)-Number(a.favorite) || new Date(b.updatedAt)-new Date(a.updatedAt);
    return new Date(b.updatedAt)-new Date(a.updatedAt);
  });
  if (view === "recent") list.sort((a,b)=>new Date(b.lastUsedAt||0)-new Date(a.lastUsedAt||0));
  return list;
}
function cardHTML(prompt) {
  const collection = getCollection(prompt.collectionId);
  const short = prompt.content.length > 145 ? prompt.content.slice(0,145).trimEnd()+"…" : prompt.content;
  const tags = prompt.tags.slice(0,3).map(tag=>'<span class="tag">'+escapeHTML(tag)+'</span>').join("");
  return '<article class="prompt-card"><div class="prompt-card-top"><span class="category-badge">'+escapeHTML(prompt.category)+'</span><button class="favorite-button '+(prompt.favorite?"on":"")+'" data-action="favorite" data-id="'+prompt.id+'" title="Favori" aria-label="Favori">★</button></div>'+
    '<h3>'+escapeHTML(prompt.title)+'</h3><p class="prompt-excerpt">'+escapeHTML(short)+'</p><div class="prompt-meta">'+(collection?'<span class="collection-meta"><i style="background:'+safeColor(collection.color)+'"></i>'+escapeHTML(collection.name)+'</span>':"")+'<span>'+escapeHTML(prompt.model)+'</span></div>'+
    '<div class="tag-row">'+tags+'</div><div class="prompt-card-footer"><span class="used-count">'+prompt.usageCount+' utilisation'+(prompt.usageCount>1?"s":"")+'</span><div class="card-buttons">'+
    '<button class="mini-button strong" data-action="use" data-id="'+prompt.id+'">Utiliser ↗</button><button class="mini-button" data-action="edit" data-id="'+prompt.id+'" title="Modifier">Éditer</button><button class="mini-button" data-action="more" data-id="'+prompt.id+'" title="Plus d’actions">···</button></div></div>'+
    '<div class="card-action-menu" data-menu="'+prompt.id+'" hidden><button data-action="variants" data-id="'+prompt.id+'">Gérer les variantes ('+(prompt.variants||[]).length+')</button><button data-action="versions" data-id="'+prompt.id+'">Historique des versions</button><button data-action="optimize" data-id="'+prompt.id+'">Améliorer le prompt</button><button data-action="share" data-id="'+prompt.id+'">Partager un lien</button><button data-action="duplicate" data-id="'+prompt.id+'">Dupliquer</button><button class="danger-text" data-action="delete" data-id="'+prompt.id+'">Supprimer</button></div></article>';
}
function setHeader() {
  const headings = {
    all:["Ma bibliothèque","Tes instructions, organisées pour être réutilisées.","Ma bibliothèque"],
    favorites:["Tes favoris","Les prompts que tu veux garder sous la main.","Favoris"],
    recent:["Récemment utilisés","Reprends là où tu en étais.","Récemment utilisés"],
    stats:["Statistiques","Comprends comment tu utilises ta bibliothèque.","Statistiques"],
    shared:["Bibliothèque publique","Découvre des prompts partagés par la communauté.","Bibliothèque publique"],
    collections:["Collections","Organise tes prompts par projet ou par usage.","Collections"]
  };
  const heading = selectedCollection ? [getCollection(selectedCollection)?.name || "Collection","Tous les prompts de cette collection.",getCollection(selectedCollection)?.name || "Collection"] : headings[view];
  $("#breadcrumbTitle").textContent = heading[2];
  $("#panelTitle").textContent = heading[0];
  $("#panelSubtitle").textContent = heading[1];
  $("#heroTitle").innerHTML = view==="stats" ? 'Ta bibliothèque.<br><em>En quelques chiffres.</em>' : view==="shared" ? 'Les idées circulent.<br><em>Les bons prompts aussi.</em>' : view==="collections" ? 'Tout bien rangé.<br><em>À ta manière.</em>' : 'De meilleures consignes.<br><em>De meilleures réponses.</em>';
  $("#heroDescription").textContent = view==="shared" ? "Explore, copie et adapte des instructions publiées par d'autres utilisateurs." : "Écris, organise et améliore les instructions que tu réutilises avec tes IA.";
  $("#statsRow").hidden = view==="shared" || view==="collections";
  $("#filterToggle").hidden = view!=="all" && view!=="favorites" && view!=="recent";
  $("#sortSelect").hidden = view==="stats" || view==="collections";
  $("#exportButton").hidden = view==="shared";
  $("#refreshPublicButton").hidden = view!=="shared";
  $("#newPromptButton").hidden = view==="shared" || view==="stats";
}
function renderLibrary() {
  const list = filteredPrompts();
  $("#contentBody").innerHTML = list.length ? '<div class="prompt-grid">'+list.map(cardHTML).join("")+'</div>' :
    '<div class="empty-state"><div class="empty-illustration">✳</div><h3>Aucun prompt ici pour le moment</h3><p>Crée un nouveau prompt ou ajuste les filtres pour retrouver tes instructions.</p><button class="button button-primary" data-action="new">＋ Créer un prompt</button></div>';
  $("#panelCount").textContent = list.length;
  $("#visibleCount").textContent = list.length+" résultat"+(list.length>1?"s":"");
  $("#saveStatus").textContent = signedInUser ? "Synchronisé avec ton compte" : "Sauvegarde locale automatique";
}
function renderCollections() {
  const query=searchQuery.toLocaleLowerCase("fr").trim();
  const visibleCollections=state.collections.filter(collection=>{
    if(!query)return true;
    const prompts=state.prompts.filter(prompt=>prompt.collectionId===collection.id);
    return [collection.name,...prompts.flatMap(prompt=>[prompt.title,prompt.content,...prompt.tags])].join(" ").toLocaleLowerCase("fr").includes(query);
  });
  const cards = visibleCollections.map(collection => {
    const prompts = state.prompts.filter(prompt=>prompt.collectionId===collection.id);
    return '<article class="collection-card"><div class="collection-card-top"><span class="collection-symbol" style="background:'+safeColor(collection.color)+'22;color:'+safeColor(collection.color)+'">▤</span><button class="mini-button" data-action="collection-edit" data-id="'+collection.id+'">Modifier</button></div><h3>'+escapeHTML(collection.name)+'</h3><p>'+prompts.length+' prompt'+(prompts.length>1?"s":"")+'</p><div class="collection-card-footer"><button class="mini-button strong" data-action="open-collection" data-id="'+collection.id+'">Ouvrir ↗</button><button class="mini-button danger-text" data-action="collection-delete" data-id="'+collection.id+'">Supprimer</button></div></article>';
  }).join("");
  $("#contentBody").innerHTML = '<div class="section-toolbar"><span>'+visibleCollections.length+' / '+state.collections.length+' collection(s)</span><button class="button button-primary" data-action="collection-new">＋ Nouvelle collection</button></div>'+
    (cards ? '<div class="collection-grid">'+cards+'</div>' : '<div class="empty-state"><h3>'+ (query?"Aucune collection trouvée":"Commence par créer une collection") +'</h3><p>'+ (query?"Essaie un autre mot-clé.":"Regroupe les prompts qui appartiennent au même projet.") +'</p><button class="button button-primary" data-action="collection-new">＋ Nouvelle collection</button></div>');
  $("#panelCount").textContent = visibleCollections.length;
  $("#visibleCount").textContent = visibleCollections.length+" collection(s)";
}
function renderStatsView() {
  const used = [...state.prompts].sort((a,b)=>b.usageCount-a.usageCount).slice(0,6);
  const totalUses = state.prompts.reduce((sum,p)=>sum+p.usageCount,0);
  const categories = Array.from(new Set(state.prompts.map(p=>p.category))).map(category=>({category,count:state.prompts.filter(p=>p.category===category).length})).sort((a,b)=>b.count-a.count);
  const max = Math.max(1,...categories.map(x=>x.count));
  const categoryBars = categories.map(x=>'<div class="bar-row"><span>'+escapeHTML(x.category)+'</span><div class="bar-track"><i style="width:'+(x.count/max*100)+'%"></i></div><b>'+x.count+'</b></div>').join("");
  const top = used.map((p,i)=>'<div class="ranking-row"><span class="rank-number">'+(i+1)+'</span><div><strong>'+escapeHTML(p.title)+'</strong><small>'+escapeHTML(p.category)+'</small></div><b>'+p.usageCount+'×</b></div>').join("");
  $("#contentBody").innerHTML = '<div class="stats-dashboard"><div class="insight-card"><span class="insight-label">VOLUME TOTAL</span><strong>'+state.prompts.length+'</strong><p>prompts dans ta bibliothèque</p></div><div class="insight-card"><span class="insight-label">UTILISATIONS</span><strong>'+totalUses+'</strong><p>copies effectuées</p></div><div class="insight-card"><span class="insight-label">JAMAIS UTILISÉS</span><strong>'+state.prompts.filter(p=>!p.usageCount).length+'</strong><p>prompts à tester</p></div>'+
    '<div class="analytics-card"><div class="card-heading"><h3>Répartition par catégorie</h3><span>Bibliothèque</span></div>'+(categoryBars||'<p class="muted-note">Ajoute des prompts pour voir les statistiques.</p>')+'</div>'+
    '<div class="analytics-card"><div class="card-heading"><h3>Les plus utilisés</h3><span>Top 6</span></div>'+(top||'<p class="muted-note">Aucune utilisation pour le moment.</p>')+'</div></div>';
  $("#panelCount").textContent = state.prompts.length;
  $("#visibleCount").textContent = "Statistiques locales";
}
let publicPrompts = [];
let publicPromptsLoaded = false;
async function renderShared(force=false) {
  if(!publicPromptsLoaded||force){
    $("#contentBody").innerHTML = '<div class="loading-state">Chargement des prompts publics…</div>';
    $("#panelCount").textContent = "…";
    try {
      const response = await fetch("/api/promptflow?public=1");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Service indisponible");
      publicPrompts = data.prompts || [];
      publicPromptsLoaded = true;
    } catch (error) {
      $("#contentBody").innerHTML = '<div class="empty-state"><h3>Impossible de charger la bibliothèque publique</h3><p>Le service cloud est momentanément indisponible. Réessaie dans quelques instants.</p><button class="button button-quiet" data-action="refresh-public">Réessayer</button></div>';
      $("#panelCount").textContent = "—";
      $("#visibleCount").textContent = "Service indisponible";
      return;
    }
  }
  const query=searchQuery.toLocaleLowerCase("fr").trim();
  const visible=publicPrompts.filter(prompt=>!query||[prompt.title,prompt.content,prompt.category,prompt.model,...(prompt.tags||[])].join(" ").toLocaleLowerCase("fr").includes(query));
  $("#contentBody").innerHTML = visible.length ? '<div class="prompt-grid">'+visible.map(prompt => '<article class="prompt-card"><div class="prompt-card-top"><span class="category-badge">'+escapeHTML(prompt.category)+'</span><span class="public-badge">PUBLIC</span></div><h3>'+escapeHTML(prompt.title)+'</h3><p class="prompt-excerpt">'+escapeHTML(prompt.content.slice(0,145))+'</p><div class="prompt-meta"><span>'+escapeHTML(prompt.model)+'</span><span>'+Number(prompt.usageCount||0)+' utilisations</span></div><div class="tag-row">'+(prompt.tags||[]).slice(0,3).map(tag=>'<span class="tag">'+escapeHTML(tag)+'</span>').join("")+'</div><div class="prompt-card-footer"><span class="used-count">Prompt partagé</span><div class="card-buttons"><button class="mini-button strong" data-action="view-shared" data-id="'+prompt.id+'">Voir ↗</button><button class="mini-button" data-action="clone-public" data-id="'+prompt.id+'">＋ Ajouter</button></div></div></article>').join("")+'</div>' : '<div class="empty-state"><div class="empty-illustration">◇</div><h3>'+ (query?"Aucun prompt correspondant":"La bibliothèque publique est encore vide") +'</h3><p>'+ (query?"Essaie un autre mot-clé.":"Connecte-toi et partage un prompt pour commencer à alimenter la communauté.") +'</p><button class="button button-quiet" data-action="refresh-public">Actualiser</button></div>';
  $("#panelCount").textContent = visible.length;
  $("#visibleCount").textContent = visible.length+" / "+publicPrompts.length+" prompt(s) public(s)";
}
function render() {
  renderNavigation(); renderStats(); syncFilters(); setHeader();
  if (view === "stats") renderStatsView();
  else if (view === "collections") renderCollections();
  else if (view === "shared") renderShared();
  else renderLibrary();
}
function setView(next) { view = next; selectedCollection = ""; currentCategory=""; currentCollection=""; render(); }
function rememberVersion(prompt) {
  prompt.versions = prompt.versions || [];
  prompt.versions.unshift({title:prompt.title,content:prompt.content,notes:prompt.notes||"",category:prompt.category,model:prompt.model,tags:[...prompt.tags],savedAt:now()});
  prompt.versions = prompt.versions.slice(0,25);
}
function openEditor(promptId = null) {
  editingPromptId = promptId;
  const prompt = promptId ? getPrompt(promptId) : null;
  syncFilters();
  $("#editorHeading").textContent = prompt ? "Modifier le prompt" : "Créer un prompt";
  $("#promptTitle").value = prompt?.title || "";
  $("#promptCategory").value = prompt?.category || "Autre";
  $("#promptNotes").value = prompt?.notes || "";
  $("#promptModel").value = prompt?.model || "Tous les modèles";
  $("#promptCollection").value = prompt?.collectionId || "";
  $("#promptTags").value = (prompt?.tags || []).join(", ");
  $("#promptContent").value = prompt?.content || "";
  $("#promptFavorite").checked = Boolean(prompt?.favorite);
  $("#notesCharCount").textContent=$("#promptNotes").value.length+" / 5 000";
  updateEditorHints();
  $("#editorDialog").showModal();
  setTimeout(()=>$("#promptTitle").focus(),30);
}
function updateEditorHints() {
  const text = $("#promptContent").value;
  const variables = parseVariableDefinitions(text);
  $("#promptCharCount").textContent = text.length.toLocaleString("fr-BE")+" / 20 000";
  const examples = variables.map(item => "{{"+item.name+(item.type!=="text"?":"+item.type:"")+(item.options.length?"|"+item.options.join("|"):"")+"}}");
  $("#variableHint").textContent = variables.length ? variables.length+" variable(s) détectée(s) : "+examples.join(", ") : "Astuce : utilise {{nom_variable:type}} pour créer des champs typés.";
}
function parseVariables(content) {
  return parseVariableDefinitions(content).map(item => item.name);
}
function parseVariableDefinitions(content) {
  const found = new Map();
  const pattern = /\{\{\s*([a-zA-Z0-9_.-]{1,60})(?::(text|textarea|number|url|date|email|select))?(?:\|([^{}]{1,160}))?\s*\}\}/g;
  let match;
  while ((match = pattern.exec(content))) {
    if (!found.has(match[1])) found.set(match[1], {
      name: match[1], type: match[2] || "text",
      options: (match[3] || "").split("|").map(value => value.trim()).filter(Boolean).slice(0, 12)
    });
  }
  return Array.from(found.values());
}
function variableFieldHTML(definition) {
  const name = escapeHTML(definition.name);
  const label = escapeHTML(definition.name.replace(/[_.-]/g, " "));
  const idValue = "var-" + name;
  let control = "";
  if (definition.type === "textarea") {
    control = '<textarea id="' + idValue + '" data-var="' + name + '" rows="3" placeholder="Renseigne ' + label + '…"></textarea>';
  } else if (definition.type === "select") {
    const options = definition.options.length ? definition.options : ["Option 1", "Option 2"];
    control = '<select id="' + idValue + '" data-var="' + name + '">' + options.map(option => '<option value="' + escapeHTML(option) + '">' + escapeHTML(option) + '</option>').join("") + '</select>';
  } else {
    const type = ["number","url","date","email"].includes(definition.type) ? definition.type : "text";
    control = '<input id="' + idValue + '" type="' + type + '" data-var="' + name + '" placeholder="Renseigne ' + label + '…" autocomplete="off"' + (type === "number" ? ' step="any"' : "") + '>';
  }
  return '<div class="form-field"><label for="' + idValue + '">' + label + ' <small>' + escapeHTML(definition.type) + '</small></label>' + control + '</div>';
}
function closeDialog(dialogId) { const dialog = $("#"+dialogId); if (dialog?.open) dialog.close(); }
function savePrompt(event) {
  event.preventDefault();
  const title = $("#promptTitle").value.trim();
  const content = $("#promptContent").value.trim();
  if (!title || !content) return toast("Ajoute un nom et une instruction.");
  const payload = { title, content, notes:$("#promptNotes").value.trim(), category:$("#promptCategory").value.trim()||"Autre", model:$("#promptModel").value,
    collectionId:$("#promptCollection").value||null, tags:$("#promptTags").value.split(",").map(x=>x.trim()).filter(Boolean).slice(0,12), favorite:$("#promptFavorite").checked };
  if (editingPromptId) {
    const prompt = getPrompt(editingPromptId);
    if (!prompt) return;
    rememberVersion(prompt);
    Object.assign(prompt,payload,{updatedAt:now()});
    toast("Prompt mis à jour. Ancienne version conservée.");
  } else {
    state.prompts.unshift(normalizePrompt({id:id(),...payload,usageCount:0,versions:[],createdAt:now(),updatedAt:now()}));
    toast("Nouveau prompt ajouté.");
  }
  localSave(); closeDialog("editorDialog"); render(); queueSync();
}
function openPreview(promptId) {
  const prompt = getPrompt(promptId);
  if (!prompt) return;
  activePreviewPromptId = promptId;
  $("#previewHeading").textContent = prompt.title;
  $("#previewModel").textContent = prompt.model;
  const variables = parseVariableDefinitions(prompt.content);
  $("#variableFields").innerHTML = variables.length ? variables.map(variableFieldHTML).join("") : '<div class="no-variables">Ce prompt ne contient pas de variables. Tu peux le copier directement.</div>';
  updateGeneratedPrompt();
  $("#previewDialog").showModal();
  const first = $("#variableFields [data-var]");
  if (first) first.focus();
}
function updateGeneratedPrompt() {
  const prompt = getPrompt(activePreviewPromptId);
  if (!prompt) return;
  let output = prompt.content;
  $$("[data-var]",$("#variableFields")).forEach(input=>{
    const name = input.dataset.var;
    const value = input.value || "{{"+name+"}}";
    const escapedName=name.split("").map(char=>".^$*+?()[]{}|\\".includes(char)?"\\"+char:char).join("");
    output = output.replace(new RegExp("\\{\\{\\s*"+escapedName+"(?::(?:text|textarea|number|url|date|email|select))?(?:\\|[^{}]{1,160})?\\s*\\}\\}","g"),()=>value);
  });
  $("#generatedPrompt").value = output;
}
async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(text);
    else {
      const area = document.createElement("textarea"); area.value=text; area.style.position="fixed"; area.style.opacity="0";
      document.body.appendChild(area); area.select();
      const ok=document.execCommand("copy"); area.remove();
      if (!ok) throw new Error("copy denied");
    }
    return true;
  } catch (_) { return false; }
}
async function usePrompt(promptId) {
  const prompt = getPrompt(promptId); if (!prompt) return;
  openPreview(promptId);
}
async function recordPromptUse(promptId) {
  const prompt=getPrompt(promptId);if(!prompt)return;
  prompt.usageCount+=1;
  prompt.lastUsedAt=now();
  prompt.updatedAt=now();
  localSave();render();
  if(!signedInUser)return;
  const token=await getToken();
  if(!token){toast("Copie enregistrée sur cet appareil. La synchronisation reprendra après reconnexion.");return;}
  try{
    const response=await fetch("/api/promptflow",{
      method:"POST",
      headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},
      body:JSON.stringify({action:"use",promptId})
    });
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||"Usage non synchronisé");
    prompt.usageCount=Math.max(prompt.usageCount,Number(data.usageCount)||0);
    if(data.lastUsedAt)prompt.lastUsedAt=data.lastUsedAt;
    localSave();render();
  }catch(error){
    toast("Copie enregistrée localement ; compteur cloud à resynchroniser.");
  }
}
function duplicatePrompt(promptId) {
  const prompt = getPrompt(promptId); if (!prompt) return;
  const copy = structuredClone(prompt);
  copy.id=id();copy.variants=[];copy.title="Copie de "+prompt.title;copy.favorite=false;copy.isPublic=false;copy.shareCode=null;copy.workspacePromptId=null;copy.usageCount=0;copy.lastUsedAt=null;copy.versions=[];copy.createdAt=now();copy.updatedAt=now();
  state.prompts.unshift(copy);localSave();setView("all");toast("Prompt dupliqué.");queueSync();
}
function deletePrompt(promptId) {
  const prompt=getPrompt(promptId);if(!prompt) return;
  if(!confirm("Supprimer « "+prompt.title+" » ? Cette action ne peut pas être annulée.")) return;
  state.prompts=state.prompts.filter(item=>item.id!==promptId);
  state.deletedPromptIds.push(promptId);localSave();render();queueSync();toast("Prompt supprimé.");
}
function toggleFavorite(promptId) {
  const prompt=getPrompt(promptId);if(!prompt)return;
  prompt.favorite=!prompt.favorite;prompt.updatedAt=now();localSave();render();queueSync();
}
function openVariants(promptId) {
  const prompt=getPrompt(promptId);if(!prompt)return;
  activeVariantsPromptId=promptId;
  renderVariants();
  $("#variantsDialog").showModal();
}
function renderVariants() {
  const prompt=getPrompt(activeVariantsPromptId);if(!prompt)return;
  const variants=prompt.variants||[];
  $("#variantsHeading").textContent="Variantes · "+prompt.title;
  $("#variantsList").innerHTML=variants.length?variants.map((variant,index)=>'<article class="version-item"><div><strong>'+escapeHTML(variant.title)+'</strong><small>Variante '+(index+1)+' · '+new Date(variant.createdAt).toLocaleString("fr-BE")+'</small><p>'+escapeHTML(variant.content.slice(0,170))+(variant.content.length>170?"…":"")+'</p></div><div class="variant-actions"><button class="mini-button strong" data-action="variant-apply" data-id="'+prompt.id+'" data-variant-id="'+variant.id+'">Utiliser</button><button class="mini-button danger-text" data-action="variant-delete" data-id="'+prompt.id+'" data-variant-id="'+variant.id+'">Supprimer</button></div></article>').join(""):'<div class="empty-state compact"><h3>Pas encore de variante</h3><p>Crée plusieurs formulations pour comparer différentes approches sans perdre ton prompt principal.</p></div>';
  $("#variantContent").value=prompt.content;
  $("#variantTitle").value="Variante "+(variants.length+1);
}
function saveVariant() {
  const prompt=getPrompt(activeVariantsPromptId);if(!prompt)return;
  const title=$("#variantTitle").value.trim()||"Variante";
  const content=$("#variantContent").value.trim();
  if(!content)return toast("Ajoute du texte avant d'enregistrer la variante.");
  prompt.variants=prompt.variants||[];
  if(prompt.variants.length>=15)return toast("Maximum de 15 variantes par prompt.");
  prompt.variants.push({id:id(),title:title,content:content,createdAt:now()});
  prompt.updatedAt=now();localSave();queueSync();renderVariants();render();
  toast("Variante enregistrée.");
}
function applyVariant(promptId,variantId) {
  const prompt=getPrompt(promptId);const variant=prompt?.variants?.find(v=>v.id===variantId);if(!prompt||!variant)return;
  if(!confirm("Remplacer le prompt principal par « "+variant.title+" » ? La version actuelle sera conservée."))return;
  rememberVersion(prompt);prompt.content=variant.content;prompt.updatedAt=now();
  localSave();queueSync();render();renderVariants();toast("Variante appliquée. Version précédente conservée.");
}
function deleteVariant(promptId,variantId) {
  const prompt=getPrompt(promptId);if(!prompt)return;
  prompt.variants=(prompt.variants||[]).filter(v=>v.id!==variantId);
  prompt.updatedAt=now();localSave();queueSync();renderVariants();render();toast("Variante supprimée.");
}
function openVersionHistory(promptId) {
  const prompt=getPrompt(promptId);if(!prompt)return;
  activeVersionPromptId=promptId;
  $("#versionsHeading").textContent="Historique · "+prompt.title;
  const versions=prompt.versions||[];
  $("#versionsBody").innerHTML=versions.length?'<div class="version-list">'+versions.map((v,index)=>'<article class="version-item"><div><strong>Version '+(versions.length-index)+'</strong><small>'+new Date(v.savedAt).toLocaleString("fr-BE")+' · '+escapeHTML(v.title)+'</small><p>'+escapeHTML(v.content.slice(0,180))+(v.content.length>180?"…":"")+'</p></div><button class="mini-button strong" data-action="restore-version" data-index="'+index+'">Restaurer</button></article>').join("")+'</div>':'<div class="empty-state compact"><h3>Aucune ancienne version</h3><p>Les versions précédentes apparaîtront ici lors des prochaines modifications.</p></div>';
  $("#versionsDialog").showModal();
}
function restoreVersion(index) {
  const prompt=getPrompt(activeVersionPromptId);const version=prompt?.versions?.[index];if(!prompt||!version)return;
  if(!confirm("Restaurer cette version ? La version actuelle sera conservée dans l'historique."))return;
  rememberVersion(prompt);Object.assign(prompt,{title:version.title,content:version.content,notes:version.notes||"",category:version.category,model:version.model,tags:[...version.tags],updatedAt:now()});
  localSave();closeDialog("versionsDialog");render();queueSync();toast("Ancienne version restaurée.");
}
function openCollectionEditor(collectionId=null) {
  editingCollectionId=collectionId;
  const collection=collectionId?getCollection(collectionId):null;
  $("#collectionHeading").textContent=collection?"Modifier la collection":"Nouvelle collection";
  $("#collectionName").value=collection?.name||"";
  $("#collectionColor").value=collection?.color||"#8292df";
  $("#collectionDialog").showModal();
}
function saveCollection(event) {
  event.preventDefault();
  const name=$("#collectionName").value.trim();
  if(!name)return;
  const duplicate=state.collections.find(item=>item.name.toLocaleLowerCase("fr")===name.toLocaleLowerCase("fr")&&item.id!==editingCollectionId);
  if(duplicate)return toast("Une collection porte déjà ce nom.");
  const payload={name,color:safeColor($("#collectionColor").value),updatedAt:now()};
  if(editingCollectionId){Object.assign(getCollection(editingCollectionId),payload);toast("Collection mise à jour.");}
  else{state.collections.push(normalizeCollection({id:id(),...payload,createdAt:now()}));toast("Collection créée.");}
  localSave();closeDialog("collectionDialog");render();queueSync();
}
function deleteCollection(collectionId) {
  const collection=getCollection(collectionId);if(!collection)return;
  if(!confirm("Supprimer la collection « "+collection.name+" » ? Les prompts seront conservés sans collection."))return;
  state.prompts.forEach(prompt=>{if(prompt.collectionId===collectionId){prompt.collectionId=null;prompt.updatedAt=now();}});
  state.collections=state.collections.filter(item=>item.id!==collectionId);
  state.deletedCollectionIds.push(collectionId);if(selectedCollection===collectionId)selectedCollection="";
  localSave();render();queueSync();toast("Collection supprimée.");
}
function openShare(promptId) {
  const prompt=getPrompt(promptId);if(!prompt)return;
  if(!signedInUser){toast("Connecte-toi pour créer un lien de partage public.");openAccount();return;}
  activeSharePromptId=promptId;
  $("#shareUrl").value=prompt.shareCode?new URL("?share="+encodeURIComponent(prompt.shareCode),location.href).toString():"";
  $("#shareUrl").placeholder="Création du lien en cours…";
  $("#disableShare").hidden=!prompt.shareCode;
  $("#shareDialog").showModal();
  if(prompt.shareCode) { $("#disableShare").hidden=false; }
  else updateShare(true);
}
async function cloudRequest(path, options={}) {
  const token=await getToken();
  const headers={"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{}),...(options.headers||{})};
  return fetch(path,{...options,headers});
}
async function updateShare(enabled) {
  const prompt=getPrompt(activeSharePromptId);if(!prompt)return;
  try{
    const response=await cloudRequest("/api/promptflow",{method:"POST",body:JSON.stringify({action:"share",promptId:prompt.id,enabled})});
    const data=await response.json();
    if(!response.ok)throw new Error(data.message||data.error||"Partage indisponible");
    prompt.isPublic=data.enabled;prompt.shareCode=data.shareCode;prompt.updatedAt=now();
    publicPromptsLoaded=false;
    localSave();queueSync();
    $("#shareUrl").value=data.shareCode?new URL("?share="+encodeURIComponent(data.shareCode),location.href).toString():"";
    $("#disableShare").hidden=!data.enabled;
    toast(data.enabled?"Lien public activé.":"Lien public désactivé.");
  }catch(error){$("#shareUrl").placeholder="Impossible de créer le lien";toast(error.message);}
}
function showSharedPrompt(prompt) {
  sharedRemotePrompt=prompt;
  $("#sharedPromptTitle").textContent=prompt.title;
  $("#sharedPromptMeta").textContent=prompt.category+" · "+prompt.model+" · "+(prompt.tags||[]).join(", ");
  $("#sharedPromptContent").textContent=prompt.content;
  $("#sharedPromptDialog").showModal();
}
function clonePublicPrompt(prompt) {
  const copy=normalizePrompt({...prompt,id:id(),title:prompt.title,collectionId:null,favorite:false,usageCount:0,lastUsedAt:null,isPublic:false,shareCode:null,versions:[],createdAt:now(),updatedAt:now()});
  state.prompts.unshift(copy);localSave();setView("all");toast("Prompt ajouté à ta bibliothèque.");queueSync();
}
function heuristicOptimize(content) {
  const suggestions=[];
  if(!/(agis comme|tu es|rôle|expert|spécialiste)/i.test(content))suggestions.push("Préciser le rôle ou le niveau d'expertise attendu.");
  if(!/(contexte|public cible|situation|environnement)/i.test(content))suggestions.push("Ajouter le contexte et le public concernés.");
  if(!/(étape|objectif|mission|tâche|aide-moi|analyse|crée|rédige|transforme)/i.test(content))suggestions.push("Formuler une tâche et un résultat concret.");
  if(!/(contraintes|évite|ne pas|interdit|limite|doit)/i.test(content))suggestions.push("Lister les contraintes et les éléments à éviter.");
  if(!/(format|structure|tableau|liste|json|markdown|longueur)/i.test(content))suggestions.push("Définir le format de sortie attendu.");
  if(!suggestions.length)suggestions.push("La consigne est déjà bien structurée. Clarifie les critères de réussite.");
  const improved="## RÔLE\n[Précise le rôle ou l'expertise à adopter]\n\n## CONTEXTE\n[Ajoute les informations utiles, le public et les contraintes de situation]\n\n## TÂCHE\n"+content+"\n\n## CONTRAINTES\n- Ne pas inventer d'informations manquantes.\n- Signaler les incertitudes plutôt que les masquer.\n- Respecter le contexte et les objectifs fournis.\n\n## FORMAT DE SORTIE\n[Précise la structure, le niveau de détail et le format souhaités]\n\n## CRITÈRES DE RÉUSSITE\n[Décris à quoi ressemble une réponse vraiment satisfaisante]";
  return {suggestions,improved};
}
async function openOptimizer(promptId) {
  const prompt=getPrompt(promptId);if(!prompt)return;
  activeOptimizerPromptId=promptId;
  $("#optimizerStatus").textContent="Analyse en cours…";
  $("#optimizerSuggestions").innerHTML="";
  $("#optimizedContent").value=prompt.content;
  $("#optimizerDialog").showModal();
  const local=heuristicOptimize(prompt.content);
  $("#optimizerSuggestions").innerHTML=local.suggestions.map(s=>'<div class="suggestion-item">✦ '+escapeHTML(s)+'</div>').join("");
  $("#optimizedContent").value=local.improved;
  $("#optimizerStatus").textContent="Optimisation guidée locale · aucun texte envoyé à un service externe";
  try{
    const response=await cloudRequest("/api/promptflow",{method:"POST",body:JSON.stringify({action:"optimize",prompt:prompt.content})});
    const data=await response.json();
    if(response.ok&&data.optimizedPrompt){
      $("#optimizedContent").value=data.optimizedPrompt;
      $("#optimizerStatus").textContent="Optimisé par IA · "+escapeHTML(data.model||"modèle configuré");
    }else if(data.error!=="AI_NOT_CONFIGURED"&&response.status!==503){
      $("#optimizerStatus").textContent="Optimisation guidée locale · "+(data.message||data.error||"service IA indisponible");
    }
  }catch(error){/* Le mode guidé reste disponible hors ligne. */}
}
function applyOptimization() {
  const prompt=getPrompt(activeOptimizerPromptId);const content=$("#optimizedContent").value.trim();
  if(!prompt||!content)return;
  rememberVersion(prompt);prompt.content=content;prompt.updatedAt=now();
  localSave();closeDialog("optimizerDialog");render();queueSync();toast("Prompt amélioré. L'ancienne version est conservée.");
}
function exportBackup() {
  const prompts=state.prompts.map(prompt=>({...prompt,isPublic:false,shareCode:null}));
  const data={app:"PromptFlow",version:3,exportedAt:now(),prompts,collections:state.collections};
  const blob=new Blob([JSON.stringify(data,null,2)],{type:"application/json"});
  const url=URL.createObjectURL(blob);const link=document.createElement("a");
  link.href=url;link.download="promptflow-backup-"+new Date().toISOString().slice(0,10)+".json";
  document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);toast("Sauvegarde exportée.");
}
async function importBackup(file) {
  if(!file)return;
  try{
    const parsed=JSON.parse(await file.text());
    if(!parsed||parsed.app&&parsed.app!=="PromptFlow"||!Array.isArray(parsed.prompts))throw new Error("invalid");
    const collectionMap=new Map();
    const importedCollections=[];
    const rawCollections=Array.isArray(parsed.collections)?parsed.collections:[];
    rawCollections.forEach(raw=>{
      const collection=normalizeCollection(raw);
      if(!collection)return;
      const key=String(raw.id||collection.id);
      const existing=state.collections.concat(importedCollections).find(item=>item.name.toLocaleLowerCase("fr")===collection.name.toLocaleLowerCase("fr"));
      if(existing){collectionMap.set(key,existing.id);return;}
      const newId=id();
      collectionMap.set(key,newId);
      importedCollections.push({...collection,id:newId});
    });
    const importedPrompts=parsed.prompts.map(raw=>{
      const prompt=normalizePrompt(raw);
      if(!prompt)return null;
      return {...prompt,id:id(),collectionId:collectionMap.get(String(raw.collectionId||""))||null,isPublic:false,shareCode:null,workspacePromptId:null};
    }).filter(Boolean);
    if(!importedPrompts.length&&!importedCollections.length)throw new Error("empty");
    state.collections=state.collections.concat(importedCollections);
    state.prompts=importedPrompts.concat(state.prompts);
    localSave();render();queueSync();toast(importedPrompts.length+" prompt(s) importé(s). Les liens publics ne sont pas réimportés.");
  }catch(error){toast("Fichier JSON PromptFlow invalide.");}
  finally{$("#importFile").value="";}
}

function openAccount(mode="signin") {
  if(signedInUser){if(confirm("Déconnecter "+(signedInUser.name||signedInUser.email)+" ?"))signOut();return;}
  authMode=mode;renderAuthMode();$("#accountMessage").textContent="";
  $("#accountDialog").showModal();
}
function renderAuthMode() {
  $("#accountHeading").textContent=authMode==="signup"?"Crée ton espace PromptFlow.":"Retrouve ta bibliothèque partout.";
  $("#nameField").hidden=authMode!=="signup";
  $("#accountSubmit").textContent=authMode==="signup"?"Créer mon compte":"Se connecter";
  $("#forgotPasswordButton").hidden=authMode!=="signin";
  $("#accountModeTabs").querySelectorAll("[data-auth-mode]").forEach(button=>button.classList.toggle("active",button.dataset.authMode===authMode));
  $("#accountPassword").autocomplete=authMode==="signup"?"new-password":"current-password";
}
function extractSession(result) {
  const data=result?.data||result;
  const session=data?.session||data;
  const user=data?.user||session?.user||null;
  return user&&user.id?user:null;
}
async function refreshSession() {
  if(!authClient){updateAccountUI();return;}
  try{
    const result=await authClient.getSession();
    signedInUser=extractSession(result);
  }catch(error){signedInUser=null;console.warn("Session check failed.",error);}
  updateAccountUI();
}
function updateAccountUI() {
  $("#accountLabel").textContent=signedInUser?(signedInUser.name||signedInUser.email||"Mon compte"):"Mon compte";
  $("#accountAvatar").textContent=signedInUser?(signedInUser.name||signedInUser.email||"PF").slice(0,2).toUpperCase():"PF";
  $("#storageTitle").textContent=signedInUser?"Compte connecté":"Stockage local";
  $("#storageDescription").textContent=signedInUser?"Bibliothèque synchronisée sur ton compte.":"Tes prompts sont sauvegardés dans ce navigateur.";
  $("#syncButton").textContent=signedInUser?"Synchroniser maintenant ↻":"Connecter mon compte ↗";
  $("#saveStatus").textContent=signedInUser?"Synchronisation activée":"Sauvegarde locale automatique";
}
async function accountSubmit(event) {
  event.preventDefault();
  if(!authClient)return $("#accountMessage").textContent="Le module d'authentification n'est pas disponible. Réessaie plus tard.";
  if(authBusy)return;
  authBusy=true;$("#accountSubmit").disabled=true;$("#accountMessage").textContent="Connexion en cours…";
  const email=$("#accountEmail").value.trim();const password=$("#accountPassword").value;
  try{
    const result=authMode==="signup"
      ?await authClient.signUp.email({name:$("#accountName").value.trim()||email.split("@")[0],email,password})
      :await authClient.signIn.email({email,password});
    if(result?.error)throw new Error(result.error.message||"Connexion impossible.");
    await refreshSession();
    if(!signedInUser){$("#accountMessage").textContent="Vérifie ton adresse e-mail si une confirmation est demandée, puis connecte-toi.";return;}
    const token=await getToken();
    if(!token){$("#accountMessage").textContent="La connexion est valide, mais le jeton de synchronisation n'est pas disponible. Ferme cette fenêtre puis réessaie.";return;}
    closeDialog("accountDialog");toast("Connecté. Synchronisation de ta bibliothèque…");await syncNow();
  }catch(error){$("#accountMessage").textContent=error.message||"La connexion a échoué.";}
  finally{authBusy=false;$("#accountSubmit").disabled=false;}
}
async function googleSignIn() {
  if(!authClient?.signIn?.social){
    $("#accountMessage").textContent="La connexion Google n'est pas disponible pour le moment.";
    return;
  }
  if(authBusy)return;
  const button=$("#googleSignInButton");
  authBusy=true;
  if(button)button.disabled=true;
  $("#accountMessage").textContent="Redirection vers Google…";
  try{
    const result=await authClient.signIn.social({
      provider:"google",
      callbackURL:location.href
    });
    if(result?.error)throw new Error(result.error.message||"Connexion Google impossible.");
    const redirectUrl=result?.data?.url||result?.url;
    if(redirectUrl)location.assign(redirectUrl);
  }catch(error){
    $("#accountMessage").textContent=error.message||"La connexion Google a échoué.";
  }finally{
    authBusy=false;
    if(button)button.disabled=false;
  }
}
async function requestPasswordReset() {
  if(!authClient?.requestPasswordReset){$("#accountMessage").textContent="La récupération de mot de passe n'est pas disponible pour cette session.";return;}
  const email=$("#accountEmail").value.trim();
  if(!email||!$("#accountEmail").checkValidity()){
    $("#accountMessage").textContent="Entre d'abord une adresse e-mail valide.";
    $("#accountEmail").focus();
    return;
  }
  const button=$("#forgotPasswordButton");
  button.disabled=true;
  $("#accountMessage").textContent="Envoi de l'e-mail de récupération…";
  try{
    const redirectTo=new URL("?resetPassword=1",location.origin+location.pathname).toString();
    const result=await authClient.requestPasswordReset({email,redirectTo});
    if(result?.error)throw new Error(result.error.message||"Impossible d'envoyer l'e-mail.");
    $("#accountMessage").textContent="Si un compte correspond à cette adresse, un lien de récupération vient d'être envoyé.";
  }catch(error){
    $("#accountMessage").textContent=error.message||"L'envoi du lien de récupération a échoué.";
  }finally{button.disabled=false;}
}
async function resetPasswordSubmit(event) {
  event.preventDefault();
  const password=$("#resetPasswordValue").value;
  const confirmation=$("#resetPasswordConfirm").value;
  const token=new URLSearchParams(location.search).get("token");
  if(password.length<8){$("#resetPasswordMessage").textContent="Le mot de passe doit contenir au moins 8 caractères.";return;}
  if(password!==confirmation){$("#resetPasswordMessage").textContent="Les deux mots de passe ne correspondent pas.";return;}
  if(!token){$("#resetPasswordMessage").textContent="Le lien est incomplet ou a expiré. Demande un nouveau lien.";return;}
  if(!authClient?.resetPassword){$("#resetPasswordMessage").textContent="Le module de réinitialisation n'est pas disponible.";return;}
  const button=$("#resetPasswordSubmit");button.disabled=true;
  $("#resetPasswordMessage").textContent="Mise à jour du mot de passe…";
  try{
    const result=await authClient.resetPassword({newPassword:password,token});
    if(result?.error)throw new Error(result.error.message||"Impossible de modifier le mot de passe.");
    const url=new URL(location.href);url.searchParams.delete("token");url.searchParams.delete("resetPassword");
    history.replaceState(history.state,"",url.pathname+url.search+url.hash);
    closeDialog("resetPasswordDialog");
    $("#resetPasswordForm").reset();
    toast("Mot de passe modifié. Tu peux te connecter.");
    openAccount("signin");
  }catch(error){
    $("#resetPasswordMessage").textContent=error.message||"Le lien est invalide ou expiré. Demande-en un nouveau.";
  }finally{button.disabled=false;}
}
function handlePasswordResetLink() {
  const params=new URLSearchParams(location.search);
  if(params.get("resetPassword")==="1"){
    if(params.get("token"))$("#resetPasswordDialog").showModal();
    else if(params.get("error"))toast("Le lien de récupération est invalide ou expiré. Demande-en un nouveau.");
    else toast("Lien de récupération incomplet. Demande un nouveau lien.");
  }
}
async function signOut() {
  if(!authClient?.signOut){toast("Le service Neon Auth est indisponible. Réessaie dans un instant.");return;}
  try{
    await authClient.signOut();
    clearTimeout(syncTimer);
    signedInUser=null;
    updateAccountUI();
    toast("Déconnecté. Tes données locales restent disponibles.");
    render();
  }catch(error){
    console.warn("Neon Auth sign-out failed.",error);
    toast(error.message||"La déconnexion a échoué. Réessaie.");
  }
}
async function getToken() {
  return getNeonAccessToken(authClient);
}
async function syncNow() {
  if(!authClient||!signedInUser){openAccount();return;}
  $("#saveStatus").textContent="Synchronisation…";
  try{
    const token=await getToken();
    if(!token){$("#saveStatus").textContent="Session à renouveler";toast("Ta session Neon Auth doit être renouvelée. Reconnecte-toi.");return;}
    const response=await fetch("/api/promptflow",{headers:{Authorization:"Bearer "+token}});
    const cloud=await response.json();
    if(!response.ok)throw new Error(cloud.message||cloud.error||"Synchronisation indisponible");
    const removedPrompts=(cloud.tombstones||[]).filter(x=>x.type==="prompt").map(x=>x.id);
    const removedCollections=(cloud.tombstones||[]).filter(x=>x.type==="collection").map(x=>x.id);
    state.prompts=sortMerge(state.prompts,cloud.prompts||[],removedPrompts.concat(state.deletedPromptIds));
    state.collections=sortMerge(state.collections,cloud.collections||[],removedCollections.concat(state.deletedCollectionIds));
    state.prompts.forEach(prompt=>{if(prompt.collectionId&&!state.collections.some(c=>c.id===prompt.collectionId))prompt.collectionId=null;});
    const merged=await fetch("/api/promptflow",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+token},body:JSON.stringify({
      action:"sync",prompts:state.prompts,collections:state.collections,
      deletedPromptIds:state.deletedPromptIds,deletedCollectionIds:state.deletedCollectionIds
    })});
    const synced=await merged.json();
    if(!merged.ok)throw new Error(synced.message||synced.error||"Impossible d'enregistrer les changements cloud.");
    state.prompts=(synced.prompts||state.prompts).map(normalizePrompt).filter(Boolean);
    state.collections=(synced.collections||state.collections).map(normalizeCollection).filter(Boolean);
    state.deletedPromptIds=[];state.deletedCollectionIds=[];
    localSave();render();$("#saveStatus").textContent="Synchronisé à l'instant";toast("Ta bibliothèque est à jour.");
  }catch(error){
    $("#saveStatus").textContent="Mode local · cloud indisponible";
    toast(error.message||"Synchronisation impossible. Tes données locales sont conservées.");
  }
}
function queueSync() {
  if(!signedInUser)return;
  clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow(),1200);
}
async function loadSharedLink() {
  const share=new URLSearchParams(location.search).get("share");
  if(!share)return;
  try{
    const response=await fetch("/api/promptflow?share="+encodeURIComponent(share));
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||"Lien invalide");
    showSharedPrompt(data.prompt);
  }catch(error){toast("Ce lien public n'est plus disponible.");}
}
async function handleAction(action, promptId, element) {
  if(action==="new")return openEditor();
  if(action==="edit")return openEditor(promptId);
  if(action==="use")return usePrompt(promptId);
  if(action==="favorite")return toggleFavorite(promptId);
  if(action==="versions")return openVersionHistory(promptId);
  if(action==="variants")return openVariants(promptId);
  if(action==="variant-apply")return applyVariant(promptId,element.dataset.variantId);
  if(action==="variant-delete")return deleteVariant(promptId,element.dataset.variantId);
  if(action==="restore-version")return restoreVersion(Number(element.dataset.index));
  if(action==="optimize")return openOptimizer(promptId);
  if(action==="share")return openShare(promptId);
  if(action==="duplicate")return duplicatePrompt(promptId);
  if(action==="delete")return deletePrompt(promptId);
  if(action==="more"){
    const menu=$('[data-menu="'+promptId+'"]');
    if(menu){const opening=menu.hidden;$$(".card-action-menu").forEach(item=>item.hidden=true);menu.hidden=!opening;}
    return;
  }
  if(action==="collection-new")return openCollectionEditor();
  if(action==="collection-edit")return openCollectionEditor(promptId);
  if(action==="collection-delete")return deleteCollection(promptId);
  if(action==="open-collection"){selectedCollection=promptId;view="all";render();return;}
  if(action==="account")return signedInUser?syncNow():openAccount();
  if(action==="view-shared"){
    const prompt=publicPrompts.find(p=>p.id===promptId);if(prompt)showSharedPrompt(prompt);return;
  }
  if(action==="clone-public"){
    const prompt=publicPrompts.find(p=>p.id===promptId);if(prompt)clonePublicPrompt(prompt);return;
  }
  if(action==="refresh-public"){publicPromptsLoaded=false;return renderShared(true);}
  if(action==="collection-menu"){
    const collection=getCollection(promptId);if(!collection)return;
    if(confirm("Modifier la collection « "+collection.name+" » ?"))openCollectionEditor(promptId);return;
  }
}
$("#mainNav").addEventListener("click",event=>{const button=event.target.closest("[data-view]");if(button)setView(button.dataset.view);});
$("#collectionNav").addEventListener("click",event=>{
  const link=event.target.closest("[data-collection]");if(link){selectedCollection=link.dataset.collection;view="all";render();return;}
  const action=event.target.closest("[data-action]");if(action)handleAction(action.dataset.action,action.dataset.id,action);
});
$("#contentBody").addEventListener("click",event=>{
  const button=event.target.closest("[data-action]");if(!button)return;
  handleAction(button.dataset.action,button.dataset.id,button);
});
$("#refreshPublicButton").addEventListener("click",()=>renderShared(true));
$("#newPromptButton").addEventListener("click",()=>openEditor());
$("#newCollectionSmall").addEventListener("click",()=>openCollectionEditor());
$("#importButton").addEventListener("click",()=>$("#importFile").click());
$("#exportButton").addEventListener("click",exportBackup);
$("#saveVariantButton").addEventListener("click",saveVariant);
$("#variantsList").addEventListener("click",event=>{const button=event.target.closest("[data-action]");if(button)handleAction(button.dataset.action,activeVariantsPromptId,button);});
$("#importFile").addEventListener("change",event=>importBackup(event.target.files?.[0]));
$("#editorForm").addEventListener("submit",savePrompt);
$("#collectionForm").addEventListener("submit",saveCollection);
$("#promptContent").addEventListener("input",updateEditorHints);
$("#promptNotes").addEventListener("input",()=>{$("#notesCharCount").textContent=$("#promptNotes").value.length+" / 5 000";});
$("#variableFields").addEventListener("input",updateGeneratedPrompt);
$("#copyGenerated").addEventListener("click",async()=>{
  const ok=await copyText($("#generatedPrompt").value);
  if(ok){await recordPromptUse(activePreviewPromptId);toast("Prompt copié dans le presse-papiers.");}
  else toast("Copie impossible dans ce navigateur.");
});
$("#versionsBody").addEventListener("click",event=>{const button=event.target.closest('[data-action="restore-version"]');if(button)handleAction("restore-version",activeVersionPromptId,button);});
$("#applyOptimization").addEventListener("click",applyOptimization);
$("#accountButton").addEventListener("click",()=>openAccount());
$("#syncButton").addEventListener("click",()=>signedInUser?syncNow():openAccount());
$("#accountForm").addEventListener("submit",accountSubmit);
$("#googleSignInButton").addEventListener("click",googleSignIn);
$("#forgotPasswordButton").addEventListener("click",requestPasswordReset);
$("#resetPasswordForm").addEventListener("submit",resetPasswordSubmit);
$("#accountModeTabs").addEventListener("click",event=>{
  const button=event.target.closest("[data-auth-mode]");if(!button)return;
  authMode=button.dataset.authMode;renderAuthMode();$("#accountMessage").textContent="";
});
$("#copyShareLink").addEventListener("click",async()=>{
  const ok=await copyText($("#shareUrl").value);toast(ok?"Lien copié.":"Impossible de copier le lien.");
});
$("#disableShare").addEventListener("click",()=>updateShare(false));
$("#saveSharedPrompt").addEventListener("click",()=>{
  if(!sharedRemotePrompt)return;
  clonePublicPrompt(sharedRemotePrompt);closeDialog("sharedPromptDialog");
});
$("#copySharedPrompt").addEventListener("click",async()=>toast(await copyText(sharedRemotePrompt?.content||"")?"Texte copié.":"Copie impossible."));
$("#globalSearch").addEventListener("input",event=>{
  searchQuery=event.target.value;
  if(["all","favorites","recent"].includes(view))renderLibrary();
  else if(view==="collections")renderCollections();
  else if(view==="shared")renderShared();
});
$("#sortSelect").addEventListener("change",renderLibrary);
$("#categoryFilter").addEventListener("change",event=>{currentCategory=event.target.value;renderLibrary();});
$("#modelFilter").addEventListener("change",event=>{currentModel=event.target.value;renderLibrary();});
$("#collectionFilter").addEventListener("change",event=>{currentCollection=event.target.value;renderLibrary();});
$("#filterToggle").addEventListener("click",()=>$("#filterBar").classList.toggle("open"));
document.addEventListener("click",event=>{
  const close=event.target.closest("[data-close]");
  if(close)closeDialog(close.dataset.close);
  if(event.target.matches("dialog"))event.target.close();
  if(!event.target.closest(".card-buttons,.card-action-menu"))$$(".card-action-menu").forEach(menu=>menu.hidden=true);
});
document.addEventListener("keydown",event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="k"){event.preventDefault();$("#globalSearch").focus();}
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==="n"){event.preventDefault();openEditor();}
});
window.addEventListener("promptflow:import-workspace",event=>{
  const incoming=Array.isArray(event.detail?.prompts)?event.detail.prompts:[];
  let added=0,updated=0;
  incoming.forEach(item=>{
    if(!item||!item.title||!item.content)return;
    const existing=state.prompts.find(prompt=>prompt.id===item.id||prompt.workspacePromptId===item.id);
    if(existing){
      const remoteTime=new Date(item.updatedAt||0).getTime();
      const localTime=new Date(existing.updatedAt||0).getTime();
      if(remoteTime>localTime){
        if(existing.title!==item.title||existing.content!==item.content)rememberVersion(existing);
        Object.assign(existing,{title:String(item.title).slice(0,120),content:String(item.content).slice(0,20000),
          category:String(item.category||"Autre").slice(0,60),model:String(item.model||"Tous les modèles").slice(0,40),
          tags:Array.isArray(item.tags)?item.tags.slice(0,12):[],favorite:Boolean(item.favorite),updatedAt:item.updatedAt||now()});
        updated++;
      }
    }else{
      const prompt=normalizePrompt({...item,id:id(),workspacePromptId:item.id,notes:"",collectionId:null,variants:[],versions:[],isPublic:false,shareCode:null,
        createdAt:item.createdAt||now(),updatedAt:item.updatedAt||now()});
      if(prompt){state.prompts.unshift(prompt);added++;}
    }
    state.deletedPromptIds=state.deletedPromptIds.filter(id=>id!==item.id);
  });
  if(added||updated){localSave();render();queueSync();toast(added+" prompt(s) importé(s), "+updated+" mis à jour depuis l’espace.");}
  else toast("Les prompts de cet espace sont déjà à jour.");
});
async function boot() {
  localSave();render();
  await refreshSession();
  if(signedInUser)syncNow();
  loadSharedLink();
  handlePasswordResetLink();
}
boot();
