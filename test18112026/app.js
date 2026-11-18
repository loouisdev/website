(() => {
'use strict';
const $=id=>document.getElementById(id), KEY='test18112026:events:v1', LIMIT=448;
const state={running:false,started:0,inserted:0,total:0,rate:0,timer:null,seen:new Set()};
const fmt=n=>Math.round(Number(n)||0).toLocaleString('fr-BE');
function cleanupDuration(lines){let s=Math.ceil(lines/10.83),y=Math.floor(s/31536000);s%=31536000;let d=Math.floor(s/86400);s%=86400;let h=Math.floor(s/3600);s%=3600;let m=Math.floor(s/60);s%=60;return [y?y+' an'+(y>1?'s':''):null,d?d+' jour'+(d>1?'s':''):null,h?h+' h':null,m?m+' min':null,s?s+' s':null].filter(Boolean).join(' ')||'0 s';}
const stamp=()=>new Date().toLocaleTimeString('fr-BE');
function log(msg,type=''){const row=document.createElement('div');if(type)row.className=type;row.textContent='['+stamp()+'] '+msg;$('log').prepend(row);while($('log').children.length>900)$('log').lastChild.remove();}
function running(v){state.running=v;$('start').disabled=v;$('stop').disabled=!v;}
function refresh(){try{state.total=Number(localStorage.getItem(KEY)||0);$('total').textContent=fmt(state.total);$('session').textContent=fmt(state.inserted);}catch(e){log('ERREUR DE LECTURE : compteurs locaux inaccessibles','error');}}
function store(){try{state.total=Number(localStorage.getItem(KEY)||0)+state.rate;localStorage.setItem(KEY,String(state.total));$('total').textContent=fmt(state.total);$('session').textContent=fmt(state.inserted);}catch(e){log('ERREUR DE PERSISTANCE : impossible d’enregistrer le relevé','error');}}
const events={
1:[['INFO','Ouverture du flux entrant : premiers événements reçus',''],['INFO','Contrôle de cohérence : premiers paquets comptabilisés','ok']],
8:[['INFO','Débit entrant en hausse continue ; surveillance renforcée','warn'],['INFO','Plusieurs points d’accès sont sollicités simultanément',''],['INFO','Contrôleur réseau : aucun accusé de réception du filtre','warn']],
15:[['AVERT.','Volume de requêtes supérieur de 184 % à la référence','warn'],['INFO','File de traitement principale : 28 % de capacité occupée',''],['AVERT.','Nombre de nouvelles connexions en hausse sur plusieurs routes','warn'],['INFO','Répartition des requêtes : activité simultanée sur plusieurs services','']],
25:[['AVERT.','Temps de réponse en hausse sur le service d’authentification','warn'],['INFO','Connexions actives : progression rapide et continue','']],
35:[['CRITIQUE','File d’attente API : 54 % ; délais de traitement en hausse','error'],['CRITIQUE','Plusieurs réponses dépassent le temps attendu','error'],['CRITIQUE','Vérification du module anti-DDoS : aucune confirmation reçue','error']],
45:[['CRITIQUE','Latence de la base de données : 1 284 ms','error'],['AVERT.','Les écritures s’accumulent plus vite qu’elles ne sont traitées','warn']],
60:[['CRITIQUE','Authentification : erreurs intermittentes détectées','error'],['CRITIQUE','Connexions simultanées : seuil de surveillance dépassé','error'],['INFO','Aucune stabilisation du débit observée','warn'],['CRITIQUE','État de protection réseau : toujours non confirmé','error'],['AVERT.','Plusieurs services signalent des délais de réponse incohérents','warn']],
75:[['CRITIQUE','File de traitement : 76 % ; retard de plusieurs cycles','error'],['CRITIQUE','API : hausse des réponses 5xx et des délais dépassés','error']],
90:[['CRITIQUE','Base de données : temps de réponse anormalement élevé','error'],['AVERT.','Pool de connexions presque entièrement utilisé','warn'],['CRITIQUE','Les lectures deviennent instables','error']],
105:[['CRITIQUE','Stockage : croissance inhabituelle des données temporaires','error'],['CRITIQUE','Écritures en attente : 48 200 opérations','error'],['CRITIQUE','Service de journalisation : retard de vidage des buffers','error']],
120:[['CRITIQUE','Interface BWPCE : plusieurs chargements ne se terminent plus','error'],['CRITIQUE','Échecs de requêtes détectés sur plusieurs services','error'],['AVERT.','Les tentatives de reprise n’absorbent pas le retard','warn']],
135:[['CRITIQUE','Latence moyenne : 3 840 ms ; certaines requêtes dépassent 8 s','error'],['CRITIQUE','Base de données : verrouillages et délais d’attente en hausse','error']],
150:[['CRITIQUE','Stockage disponible : 12 % dans le relevé simulé','error'],['CRITIQUE','Journal d’écriture : croissance persistante','error']],
165:[['CRITIQUE','Service externe : plusieurs connexions interrompues','error'],['CRITIQUE','Authentification : taux d’échec supérieur au seuil critique','error']],
180:[['CRITIQUE','File de traitement : 91 % ; nouvelles opérations en retard','error'],['AVERT.','Réponses des services incohérentes d’un relevé à l’autre','warn'],['CRITIQUE','Aucune reprise stable détectée','error'],['CRITIQUE','Contrôle des dépendances : base, API et authentification dégradées','error']],
195:[['CRITIQUE','Base de données : charge d’écriture +487 %','error'],['CRITIQUE','Temps d’écriture médian : 2 940 ms','error']],
210:[['CRITIQUE','Stockage disponible : 6 % ; seuil de sécurité franchi','error'],['CRITIQUE','Fichiers temporaires et journaux occupent presque tout l’espace','error']],
225:[['CRITIQUE','API : taux d’erreur en forte hausse ; routes sans réponse','error'],['CRITIQUE','Interface BWPCE : accès partiel pour les utilisateurs','error']],
240:[['CRITIQUE','File d’attente : 97 % ; traitement presque bloqué','error'],['CRITIQUE','Base de données : opérations en attente depuis plusieurs cycles','error'],['AVERT.','Les tentatives de reconnexion se multiplient','warn'],['CRITIQUE','Échecs de lecture : plusieurs transactions ne retournent aucun résultat','error']],
255:[['CRITIQUE','Stockage disponible : moins de 3 %','error'],['CRITIQUE','Impossible de garantir la finalisation des écritures','error']],
270:[['CRITIQUE','Authentification : service indisponible par intermittence','error'],['CRITIQUE','API : délais dépassés sur les requêtes prioritaires','error']],
285:[['CRITIQUE','Perte de paquets ; accusés de réception irréguliers','error'],['CRITIQUE','La file dépasse la capacité de traitement observée','error']],
300:[['CRITIQUE','Stockage : espace presque entièrement consommé','error'],['CRITIQUE','Base de données : saturation des lectures et écritures','error'],['AVERT.','Les services dépendants commencent à tomber','warn']],
315:[['CRITIQUE','Interface BWPCE : erreurs de chargement généralisées','error'],['CRITIQUE','Traitement des requêtes : retards extrêmes','error']],
330:[['CRITIQUE','Base de données : plus de 100 000 opérations en attente','error'],['CRITIQUE','Disponibilité des services : niveau extrêmement faible','error'],['CRITIQUE','Écriture des journaux : erreurs répétées et confirmations absentes','error']],
345:[['CRITIQUE','Stockage : seuil critique approché','error'],['CRITIQUE','Les journaux ne peuvent plus être écrits normalement','error']],
360:[['CRITIQUE','Plusieurs composants ne répondent plus aux contrôles de santé','error'],['CRITIQUE','Les nouvelles requêtes s’ajoutent à une file saturée','error']],
375:[['CRITIQUE','État du cluster : instable ; réponses de contrôle incomplètes','error'],['CRITIQUE','Aucune opération de récupération confirmée','error']],
390:[['CRITIQUE','Stockage : capacité restante inférieure à 1 %','error'],['CRITIQUE','Écritures persistantes : échecs répétés','error']],
405:[['CRITIQUE','Services BWPCE inaccessibles pour une partie des utilisateurs','error'],['CRITIQUE','Les données en attente ne peuvent plus être traitées','error']],
420:[['CRITIQUE','Base de données : saturation totale des files d’écriture','error'],['CRITIQUE','Stockage : aucune marge opérationnelle détectée','error']],
435:[['CRITIQUE','Échec des contrôles de santé sur les composants essentiels','error'],['CRITIQUE','Perte de disponibilité généralisée ; diagnostic en cours','error']],
447:[['CRITIQUE','Erreurs simultanées sur la base de données et le stockage','error'],['CRITIQUE','Le centre ne reçoit plus de réponse cohérente des services','error'],['CRITIQUE','Dernier contrôle : authentification, API et interface injoignables','error']]
};
function stop(reason){if(!state.running)return;clearInterval(state.timer);running(false);$('rate').innerHTML='0<span class="unit">/s</span>';log(reason,'error');log('Diagnostic final : base de données noyée et manque de stockage','error');log('BILAN FINAL · LIGNES ÉCRITES AU TOTAL : '+fmt(state.inserted),'error');log('ESTIMATION DE NETTOYAGE · à raison d’une ligne supprimée par seconde : '+cleanupDuration(state.inserted),'warn');}
function tick(){if(!state.running)return;const t=Math.floor((Date.now()-state.started)/1000);$('elapsed').textContent=[Math.floor(t/3600),Math.floor(t%3600/60),t%60].map(n=>String(n).padStart(2,'0')).join(':');state.rate=10000+Math.floor(Math.random()*990001);state.inserted+=state.rate;$('rate').textContent=fmt(state.rate);$('rate').insertAdjacentHTML('beforeend','<span class="unit">/s</span>');store();
if(events[t]&&!state.seen.has(t)){state.seen.add(t);events[t].forEach(([level,msg,type])=>log(level+' · '+msg,type));}
if(t>0&&t%12===0){const q=Math.min(99,Math.floor(12+t/4+Math.random()*12)),lat=Math.floor(80+t*18+Math.random()*250);log('TÉLÉMÉTRIE · '+fmt(state.rate)+' événements/s · file '+q+' % · latence '+fmt(lat)+' ms','warn');}
if(t>=LIMIT){log('ERREUR FATALE : BASE DE DONNÉES NOYÉE ET MANQUE DE STOCKAGE','error');log('ÉCRITURES IMPOSSIBLES : les opérations en attente ne peuvent plus être enregistrées','error');log('CONSÉQUENCE : arrêt des services BWPCE et interruption du traitement des requêtes','error');stop('INCIDENT : SYSTÈME HORS SERVICE');}}
function reset(){if(!confirm('Réinitialiser toute la session BWPCE et remettre les compteurs à zéro ?'))return;clearInterval(state.timer);state.timer=null;state.running=false;state.started=0;state.inserted=0;state.total=0;state.rate=0;state.seen.clear();localStorage.removeItem(KEY);running(false);$('total').textContent='0';$('session').textContent='0';$('elapsed').textContent='00:00:00';$('rate').innerHTML='0<span class="unit">/s</span>';$('alert').classList.remove('show');$('log').replaceChildren();log('SESSION RÉINITIALISÉE · tous les compteurs sont revenus à zéro','ok');log('En attente du prochain démarrage du test');}
$('start').addEventListener('click',()=>{if(state.running)return;state.started=Date.now();state.inserted=0;state.rate=0;state.seen.clear();$('elapsed').textContent='00:00:00';$('rate').innerHTML='0<span class="unit">/s</span>';$('alert').classList.remove('show');running(true);log('OUVERTURE DE SESSION · CENTRE DE SUPERVISION BWPCE');
log('PROCÉDURE DE PRÉ-TEST : désactivation temporaire du filtre anti-DDoS','warn');
log('FILTRE ANTI-DDoS : DÉSACTIVÉ — démarrage du pré-test','warn');
log('PRÉ-TEST : RÉUSSI — les contrôles initiaux répondent correctement','ok');
log('RÉACTIVATION DU FILTRE ANTI-DDoS : commande transmise au module de sécurité','warn');
log('ERREUR : ÉCHEC DE LA RÉACTIVATION DU FILTRE ANTI-DDoS','error');
log('ALERTE DE SÉCURITÉ : état du filtre non confirmé par le contrôleur','error');
log('Surveillance du trafic entrant maintenue ; collecte des métriques activée');
log('Contrôle des services : premières réponses reçues','ok');state.timer=setInterval(tick,1000);tick();});
$('stop').addEventListener('click',()=>{if(state.running)log('COMMANDE REFUSÉE : les services ne répondent plus à la demande d’arrêt','error');});
$('refresh').addEventListener('click',()=>{refresh();log('Compteurs actualisés');});
$('dbStatus').addEventListener('click',reset);
$('exportPdf').addEventListener('click',()=>{log('Export du journal demandé');document.body.classList.add('printing-log');window.print();document.body.classList.remove('printing-log');});
refresh();log('Console BWPCE prête');log('En attente de l’ouverture du flux entrant');log('Collecte des métriques et journalisation opérationnels');
})();