const $ = (selector, root = document) => root.querySelector(selector);
const safe = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
let featureView = "";
const TEMPLATE_SET = [
  {id:"code-review",title:"Audit de code senior",category:"Développement",model:"ChatGPT",level:"Avancé",description:"Détecte les bugs, risques de sécurité et problèmes de maintenabilité sans réécrire inutilement.",tags:["code review","sécurité","qualité"],content:"Agis comme un ingénieur logiciel senior spécialisé en {{stack:text}}.\n\nContexte du projet : {{contexte:textarea}}\nCode à examiner : {{code:textarea}}\n\nAnalyse la justesse, la sécurité, les performances et la maintenabilité. Classe les problèmes par gravité, explique leur impact et propose une correction minimale.\n\nFormat : tableau avec fichier/zone, problème, gravité, preuve et correction. Termine par les trois priorités."},
  {id:"product-brief",title:"Brief produit actionnable",category:"Produit",model:"Claude",level:"Intermédiaire",description:"Transforme une idée en brief clair, objectifs mesurables, hypothèses et plan d'exécution.",tags:["produit","brief","roadmap"],content:"Agis comme un Product Manager pragmatique.\n\nIdée : {{idee:textarea}}\nUtilisateurs visés : {{utilisateurs:text}}\nÉchéance : {{echeance:date}}\nContrainte principale : {{contrainte:textarea}}\n\nConstruis un brief comprenant le problème, les utilisateurs, la proposition de valeur, le périmètre, les métriques de réussite, les hypothèses à tester et les risques. Distingue clairement faits, hypothèses et questions ouvertes."},
  {id:"writing",title:"Réécriture naturelle",category:"Rédaction",model:"Tous les modèles",level:"Débutant",description:"Améliore la clarté et le rythme sans changer le sens ni inventer des faits.",tags:["rédaction","édition","ton"],content:"Réécris le texte ci-dessous pour le rendre naturel, précis et fluide.\n\nPublic cible : {{public:text}}\nTon : {{ton:select|Professionnel|Direct|Chaleureux|Pédagogique|Persuasif}}\nLongueur souhaitée : {{longueur:select|Plus court|Similaire|Plus détaillé}}\nTexte : {{texte:textarea}}\n\nConserve les faits et l'intention. Supprime les répétitions et les formules creuses. Donne d'abord la version réécrite, puis liste les ambiguïtés éventuelles sans inventer d'informations."},
  {id:"research",title:"Recherche avec esprit critique",category:"Analyse",model:"Gemini",level:"Avancé",description:"Organise une recherche, vérifie les sources et sépare observations et interprétations.",tags:["recherche","sources","analyse"],content:"Agis comme un analyste documentaire rigoureux.\n\nQuestion : {{question:textarea}}\nPérimètre : {{perimetre:text}}\nPériode : {{periode:date}}\n\nÉtablis les sous-questions nécessaires. Privilégie les sources primaires et récentes. Pour chaque affirmation importante, fournis une source, sa date et ce qu'elle démontre réellement. Signale les désaccords entre sources, les limites et les informations introuvables. Termine par une synthèse et les points à vérifier."},
  {id:"data",title:"Analyse de données",category:"Analyse",model:"ChatGPT",level:"Intermédiaire",description:"Analyse un jeu de données en explicitant les calculs, les biais et les limites.",tags:["data","statistiques","décision"],content:"Agis comme un data analyst prudent.\n\nObjectif de l'analyse : {{objectif:textarea}}\nSource et période : {{source:text}}\nDonnées ou extrait : {{donnees:textarea}}\nUnité principale : {{unite:text}}\n\nVérifie les valeurs manquantes, unités, doublons et valeurs aberrantes. Calcule uniquement ce que les données permettent d'établir. Sépare faits, interprétations et recommandations. Donne les hypothèses, les formules utiles et les limites de l'analyse."},
  {id:"debug",title:"Débogage méthodique",category:"Développement",model:"Tous les modèles",level:"Intermédiaire",description:"Remonte aux causes probables avec une procédure de diagnostic avant toute réécriture.",tags:["debug","diagnostic","méthode"],content:"Agis comme un développeur expérimenté spécialisé dans le diagnostic.\n\nEnvironnement : {{environnement:text}}\nRésultat attendu : {{attendu:textarea}}\nRésultat observé : {{observe:textarea}}\nErreur exacte : {{erreur:textarea}}\n\nPropose les causes probables dans l'ordre. Pour chacune, donne un test court qui permet de confirmer ou d'éliminer l'hypothèse. N'écris pas une réécriture complète avant d'avoir isolé la cause. Après diagnostic, propose le correctif minimal et ses risques."},
  {id:"customer-support",title:"Réponse support client",category:"Service client",model:"Tous les modèles",level:"Débutant",description:"Prépare une réponse humaine, utile et conforme aux informations réellement disponibles.",tags:["support","client","communication"],content:"Tu es un spécialiste du support client, calme et orienté résolution.\n\nMessage reçu : {{message:textarea}}\nContexte confirmé : {{contexte:textarea}}\nPolitique ou limites à respecter : {{politique:textarea}}\nTon : {{ton:select|Empathique|Professionnel|Concis}}\n\nRédige une réponse qui reconnaît le problème, reformule si nécessaire, propose une prochaine étape concrète et évite toute promesse non confirmée. Si une information manque, pose une question ciblée. N'invente jamais un remboursement, un délai ou une règle."},
  {id:"learning",title:"Tuteur adaptatif",category:"Apprentissage",model:"ChatGPT",level:"Débutant",description:"Explique progressivement un sujet et vérifie la compréhension au lieu de déverser un cours.",tags:["apprentissage","pédagogie","exercices"],content:"Agis comme un tuteur exigeant et bienveillant.\n\nSujet : {{sujet:text}}\nMon niveau : {{niveau:select|Débutant|Intermédiaire|Avancé}}\nObjectif : {{objectif:textarea}}\nTemps disponible : {{temps:number}} minutes\n\nCommence par vérifier mon niveau avec une question. Explique une notion à la fois avec un exemple concret. Donne ensuite un exercice court et attends ma réponse avant de corriger. Adapte la difficulté à mes erreurs. Termine par un récapitulatif et les prochaines étapes."}
];

function scorePrompt(content) {
  const text = String(content || "").trim();
  const checks = [
    {weight:15, label:"Rôle défini", test:/\b(agis comme|tu es|rôle|expert|spécialiste|en tant que)\b/i},
    {weight:15, label:"Contexte fourni", test:/\b(contexte|public cible|environnement|situation|projet|données|niveau)\b/i},
    {weight:20, label:"Tâche explicite", test:/\b(analyse|crée|rédige|réécris|compare|explique|transforme|conçois|génère|diagnostique|construis|aide-moi|décris)\b/i},
    {weight:15, label:"Contraintes précisées", test:/\b(contrainte|évite|ne pas|interdit|limite|doit|obligatoire|respecte)\b/i},
    {weight:15, label:"Format de sortie", test:/\b(format|structure|tableau|liste|json|markdown|longueur|livrable)\b/i},
    {weight:8, label:"Exemple ou repère", test:/\b(exemple|exemples|cas concret|illustration|modèle)\b/i},
    {weight:7, label:"Critères de réussite", test:/\b(critères de réussite|résultat attendu|mesurable|priorités|succès|vérifiable)\b/i}
  ];
  let score = 0;
  const missing = [];
  checks.forEach(item => { if (item.test.test(text)) score += item.weight; else missing.push(item.label); });
  if (text.length >= 350 && text.length <= 12000) score += 5;
  else missing.push(text.length < 350 ? "Ajouter assez de contexte" : "Raccourcir ou structurer le texte");
  if (/\{\{\s*[\w.-]+(?::(?:text|textarea|number|url|date|email|select))?/.test(text)) score += 5;
  else missing.push("Ajouter des variables réutilisables");
  return {score:Math.min(100,score),missing};
}
function qualityLabel(score) {
  return score >= 80 ? "Très structuré" : score >= 60 ? "Solide" : score >= 40 ? "À améliorer" : "À préciser";
}
function decorateQuality() {
  const stored = (() => { try { return JSON.parse(localStorage.getItem("promptflow.library.v3") || "{}"); } catch (_) { return {}; } })();
  const prompts = Array.isArray(stored.prompts) ? stored.prompts : [];
  $$("#contentBody .prompt-card").forEach(card => {
    const action = card.querySelector('[data-action="use"]');
    const id = action?.dataset.id;
    const prompt = prompts.find(item => item.id === id);
    if (!prompt || card.querySelector(".pf-quality-pill")) return;
    const result = scorePrompt(prompt.content);
    const node = document.createElement("span");
    node.className = "pf-quality-pill";
    node.title = "Score structurel local · " + result.missing.join(", ");
    node.textContent = "Qualité " + result.score + "/100";
    (card.querySelector(".prompt-meta") || card.querySelector(".prompt-card-top"))?.append(node);
  });
}
function updateEditorQuality() {
  const content = $("#promptContent");
  const hint = $("#variableHint");
  if (!content || !hint) return;
  let display = $(".pf-editor-quality");
  if (!display) {
    display = document.createElement("div");
    display.className = "pf-editor-quality";
    hint.closest(".char-line")?.insertAdjacentElement("afterend", display);
  }
  const result = scorePrompt(content.value);
  display.innerHTML = '<strong>Score structurel : ' + result.score + '/100 · ' + qualityLabel(result.score) + '</strong><span>' +
    (result.missing.length ? "À compléter : " + result.missing.slice(0,3).map(safe).join(" · ") : "Structure complète. Vérifie encore la justesse du contenu.") + '</span>';
}



function setTemplateView() {
  featureView = "templates";
  $$("#mainNav [data-view]").forEach(button => button.classList.toggle("active", button.dataset.view === "templates"));
  $("#breadcrumbTitle").textContent = "Galerie de modèles";
  $("#panelTitle").textContent = "Modèles prêts à l’emploi";
  $("#panelSubtitle").textContent = "Des bases réutilisables, enregistrées uniquement dans ta bibliothèque locale.";
  $("#heroTitle").innerHTML = 'Pars d’une bonne base.<br><em>Gagne du temps.</em>';
  $("#heroDescription").textContent = "Choisis un modèle, adapte-le et enregistre-le sur cet appareil.";
  $("#statsRow").hidden = true;
  $("#filterBar")?.classList.remove("open");
  $("#filterToggle").hidden = true;
  $("#sortSelect").hidden = true;
  $("#newPromptButton").hidden = true;
  $("#importButton").hidden = true;
  $("#exportButton").hidden = true;
  $("#contentPanel").hidden = false;
  renderTemplates();
}

function renderTemplates() {
  const q = ($("#globalSearch")?.value || "").trim().toLocaleLowerCase("fr");
  const list = TEMPLATE_SET.filter(item => !q || [item.title,item.category,item.description,item.tags.join(" "),item.content].join(" ").toLocaleLowerCase("fr").includes(q));
  $("#contentBody").innerHTML = list.length ? '<div class="pf-template-grid">' + list.map(item => {
    const result = scorePrompt(item.content);
    return '<article class="pf-template-card"><div class="pf-template-top"><span class="category-badge">' + safe(item.category) + '</span><span class="pf-quality-pill">Score ' + result.score + '/100</span></div>' +
      '<h3>' + safe(item.title) + '</h3><p>' + safe(item.description) + '</p><div class="pf-template-tags">' + item.tags.map(tag => '<span class="tag">' + safe(tag) + '</span>').join("") + '</div>' +
      '<div class="pf-template-meta"><span>' + safe(item.model) + '</span><span>' + safe(item.level) + '</span></div>' +
      '<div class="pf-template-actions"><button class="mini-button" data-pf-action="template-preview" data-template="' + item.id + '">Aperçu</button><button class="mini-button strong" data-pf-action="template-add" data-template="' + item.id + '"> Ajouter</button></div></article>';
  }).join("") + '</div>' : '<div class="empty-state"><h3>Aucun modèle trouvé</h3><p>Essaie un autre terme.</p></div>';
  $("#panelCount").textContent = list.length;
  $("#visibleCount").textContent = list.length + " modèle(s)";
  $("#saveStatus").textContent = "Galerie intégrée · " + TEMPLATE_SET.length + " modèles";
}
function addTemplate(templateId) {
  const item = TEMPLATE_SET.find(template => template.id === templateId);
  if (!item) return;
  $("#mainNav [data-view='all']")?.click();
  $("#newPromptButton")?.click();
  $("#promptTitle").value = item.title;
  $("#promptCategory").value = item.category;
  $("#promptModel").value = item.model;
  $("#promptTags").value = item.tags.join(", ");
  $("#promptContent").value = item.content;
  $("#promptNotes").value = "Modèle PromptFlow · " + item.description;
  $("#promptFavorite").checked = false;
  $("#promptContent").dispatchEvent(new Event("input", {bubbles:true}));
  $("#editorForm").requestSubmit();
}
function previewTemplate(templateId) {
  const item = TEMPLATE_SET.find(template => template.id === templateId);
  if (!item) return;
  const preview = document.createElement("dialog");
  preview.className = "dialog pf-template-preview";
  preview.innerHTML = '<div class="dialog-card"><div class="dialog-header"><div><span class="dialog-kicker">APERÇU DU MODÈLE</span><h2>' + safe(item.title) + '</h2></div><button type="button" class="icon-close" data-close-preview>Fermer</button></div><div class="dialog-content"><p class="dialog-intro">' + safe(item.description) + '</p><pre class="shared-prompt-content">' + safe(item.content) + '</pre><div class="pf-preview-score">Score structurel indicatif : ' + scorePrompt(item.content).score + '/100</div></div><div class="dialog-footer"><span class="muted-note">Les valeurs seront demandées à l’utilisation.</span><div><button class="button button-primary" data-add-template="' + item.id + '">Ajouter à ma bibliothèque</button></div></div></div>';
  document.body.append(preview);
  preview.showModal();
  preview.querySelector("[data-close-preview]").addEventListener("click",()=>{preview.close();preview.remove();});
  preview.addEventListener("click",event=>{if(event.target===preview){preview.close();preview.remove();}});
  preview.querySelector("[data-add-template]").addEventListener("click",()=>{preview.close();preview.remove();addTemplate(item.id);});
}



$("#mainNav").addEventListener("click", event => {
  const button = event.target.closest("[data-view]");
  if (!button) return;
  if (button.dataset.view === "templates") {
    event.preventDefault();
    event.stopImmediatePropagation();
    setTemplateView();
  } else if (featureView) {
    featureView = "";
    $("#statsRow").hidden = false;
    $("#filterToggle").hidden = !["all","favorites","recent"].includes(button.dataset.view);
    $("#sortSelect").hidden = ["stats","collections"].includes(button.dataset.view);
    $("#newPromptButton").hidden = button.dataset.view === "stats";
    $("#importButton").hidden = false;
    $("#exportButton").hidden = false;
  }
}, true);

$("#contentBody").addEventListener("click", event => {
  if (featureView !== "templates") return;
  const button = event.target.closest("[data-pf-action]");
  if (!button) return;
  event.stopImmediatePropagation();
  if (button.dataset.pfAction === "template-add") addTemplate(button.dataset.template);
  if (button.dataset.pfAction === "template-preview") previewTemplate(button.dataset.template);
}, true);

$("#globalSearch")?.addEventListener("input", event => {
  if (featureView !== "templates") return;
  event.stopImmediatePropagation();
  renderTemplates();
}, true);

$("#promptContent")?.addEventListener("input", updateEditorQuality);
$("#promptContent")?.addEventListener("input", () => {
  let hint = $(".pf-typing-hint");
  if (!hint) {
    hint = document.createElement("div");
    hint.className = "pf-typing-hint";
    $("#variableHint")?.closest(".char-line")?.insertAdjacentElement("afterend", hint);
  }
  hint.textContent = "Variables typées : {{nom:number}}, {{date:date}}, {{details:textarea}}, {{site:url}}, {{choix:select|A|B|C}}.";
});
$("#variableFields")?.addEventListener("change", event => {
  if (event.target.matches("[data-var]")) event.target.dispatchEvent(new Event("input", {bubbles:true}));
});
const contentObserver = new MutationObserver(() => { decorateQuality(); });
if ($("#contentBody")) contentObserver.observe($("#contentBody"), {childList:true,subtree:true});
const editorObserver = new MutationObserver(() => { updateEditorQuality(); });
if ($("#editorDialog")) editorObserver.observe($("#editorDialog"), {attributes:true,attributeFilter:["open"]});
updateEditorQuality();

const captureText = new URLSearchParams(location.search).get("capture");
if (captureText) {
  const url = new URL(location.href); url.searchParams.delete("capture");
  history.replaceState(history.state,"",url.pathname+url.search+url.hash);
  window.setTimeout(() => {
    $("#mainNav [data-view='all']")?.click();
    $("#newPromptButton")?.click();
    $("#promptTitle").value = "Extrait capturé";
    $("#promptCategory").value = "À classer";
    $("#promptTags").value = "capture, extension";
    $("#promptContent").value = captureText.slice(0,20000);
    $("#promptNotes").value = "Capturé depuis l’extension Chrome PromptFlow.";
    $("#editorForm").requestSubmit();
  }, 350);
}

