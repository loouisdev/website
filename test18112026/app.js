(() => {
'use strict';
const $=id=>document.getElementById(id);
const STORAGE_KEY='test18112026:events:v1';
const DURATION_SECONDS=7*60+28;
const state={running:false,runId:null,started:0,inserted:0,total:0,timer:null,alertTimer:null,lastJournalAt:0,rate:0,logs:[]};
const fmt=n=>Math.round(Number(n)||0).toLocaleString('fr-BE');
const stamp=()=>new Date().toLocaleTimeString('fr-BE');
function log(msg,type=''){const entry={time:stamp(),message:msg,type};state.logs.push(entry);const row=document.createElement('div');if(type)row.className=type;row.textContent='['+entry.time+'] '+msg;$('log').prepend(row);while($('log').children.length>160)$('log').lastChild.remove();}
function setRunning(on){state.running=on;$('start').disabled=on;$('stop').disabled=!on;}
function updateStore(){try{const old=Number(localStorage.getItem(STORAGE_KEY)||0);state.total=old+state.rate;localStorage.setItem(STORAGE_KEY,String(state.total));$('total').textContent=fmt(state.total);$('session').textContent=fmt(state.inserted);}catch(e){log('STOCKAGE : capacité insuffisante pour poursuivre les écritures','error');}}
function refresh(){try{state.total=Number(localStorage.getItem(STORAGE_KEY)||0);$('total').textContent=fmt(state.total);$('session').textContent=fmt(state.inserted);}catch(e){log('Lecture des compteurs impossible','error');}}
function tick(){if(!state.running)return;const elapsed=Math.floor((Date.now()-state.started)/1000);const h=String(Math.floor(elapsed/3600)).padStart(2,'0'),m=String(Math.floor(elapsed%3600/60)).padStart(2,'0'),s=String(elapsed%60).padStart(2,'0');$('elapsed').textContent=h+':'+m+':'+s;
state.rate=Math.floor(10000+Math.random()*(1000000-10000+1));state.inserted+=state.rate;$('rate').textContent=fmt(state.rate);$('rate').insertAdjacentHTML('beforeend','<span class="unit">/s</span>');updateStore();
if(elapsed===1)log('Flux entrant détecté : montée rapide du volume de requêtes','warn');
if(elapsed===15)log('Seuil de surveillance dépassé : volume inhabituel');
if(elapsed===45)log('Files d’attente : accumulation des événements','warn');
if(elapsed===90)log('Base de données : latence simulée en forte hausse','warn');
if(elapsed===150)log('Stockage : espace disponible presque épuisé','error');
if(elapsed===240)log('Base de données : saturation simulée des opérations d’écriture','error');
if(elapsed===330)log('Alerte critique : retards de traitement et manque de stockage','error');
if(elapsed>=DURATION_SECONDS){log('CAUSE DE L’ARRÊT : BASE DE DONNÉES NOYÉE ET MANQUE DE STOCKAGE','error');log('FIN DE SESSION AUTOMATIQUE · DURÉE 07:28','error');stop('Arrêt automatique après saturation simulée');return;}
if(Date.now()-state.lastJournalAt>=10000){state.lastJournalAt=Date.now();log('Rapport de charge : '+fmt(state.rate)+' événements/s · cumul '+fmt(state.inserted),'ok');}
}
function stop(reason){if(!state.running)return;clearInterval(state.timer);clearTimeout(state.alertTimer);setRunning(false);$('rate').innerHTML='0<span class="unit">/s</span>';log(reason,'warn');log('Bilan : '+fmt(state.inserted)+' événements simulés en '+$('elapsed').textContent);}
function resetAll(){if(state.running){log('Réinitialisation refusée : session en cours','error');return;}if(!confirm('Réinitialiser les compteurs BWPCE ?'))return;try{localStorage.removeItem(STORAGE_KEY);state.inserted=0;state.total=0;$('total').textContent='0';$('session').textContent='0';$('elapsed').textContent='00:00:00';$('rate').innerHTML='0<span class="unit">/s</span>';$('alert').classList.remove('show');log('Compteurs réinitialisés','ok');}catch(e){log('Réinitialisation impossible','error');}}
$('start').addEventListener('click',()=>{if(state.running)return;state.runId='BWPCE-'+Date.now().toString(36).toUpperCase();state.started=Date.now();state.inserted=0;state.rate=0;state.lastJournalAt=Date.now();$('elapsed').textContent='00:00:00';$('rate').innerHTML='0<span class="unit">/s</span>';$('alert').classList.remove('show');setRunning(true);
log('SÉCURITÉ DDoS : DÉSACTIVÉE','error');log('PRÉ-TEST : RÉUSSI','ok');log('ERREUR : SÉCURITÉ DDoS NON RÉACTIVE','error');log('Session '+state.runId+' initialisée');log('Début de la montée en charge : débit variable de 10 000 à 1 000 000 événements/s');log('Arrêt programmé : 07 min 28 s');state.timer=setInterval(tick,1000);tick();});
$('stop').addEventListener('click',()=>{if(state.running)log('COMMANDE REFUSÉE : trop de requêtes, arrêt manuel indisponible','error');});
$('refresh').addEventListener('click',()=>{refresh();log('Compteurs actualisés');});
$('dbStatus').addEventListener('click',resetAll);
$('dbStatus').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();resetAll();}});
$('exportPdf').addEventListener('click',()=>{log('Export du journal demandé');document.body.classList.add('printing-log');window.print();document.body.classList.remove('printing-log');});
refresh();log('Console BWPCE prête');log('En attente du lancement du pré-test');
})();