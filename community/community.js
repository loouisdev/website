import { authHeaders, setupAuthUI } from './auth.js';
const CONFIG={
 scamradar:{title:'ScamRadar',empty:'Aucun signalement publié pour le moment.',fields:[
  ['reportType','Type de signalement','select',[['website','Site web'],['email','E-mail (sans adresse personnelle)'],['sms','SMS'],['message','Message'],['other','Autre']]],
  ['title','Titre du signalement','text'],['targetUrl','Lien suspect (facultatif)','url'],
  ['category','Catégorie','select',[['phishing','Hameçonnage'],['fake_shop','Fausse boutique'],['impersonation','Usurpation de marque'],['malware','Malware'],['subscription_trap','Abonnement piégé'],['other','Autre']]],
  ['summary','Décris les faits sans nom, numéro ou e-mail personnel','textarea']]},
 statusboard:{title:'StatusBoard',empty:'Aucun état communautaire publié pour le moment.',fields:[
  ['serviceName','Nom du service','text'],['serviceUrl','Site officiel du service (facultatif)','url'],
  ['category','Type de service','select',[['social','Réseaux sociaux'],['gaming','Jeux vidéo'],['cloud','Cloud'],['developer','Développement'],['streaming','Streaming'],['finance','Finance'],['shopping','Shopping'],['other','Autre']]],
  ['reportedState','État observé','select',[['operational','Fonctionne'],['degraded','Fonctionnement dégradé'],['outage','Panne signalée'],['maintenance','Maintenance']]],
  ['summary','Que constates-tu ?','textarea']]},
 freealternatives:{title:'FreeAlternatives',empty:'Aucune alternative publiée pour le moment.',fields:[
  ['originalName','Logiciel de départ','text'],['alternativeName','Alternative proposée','text'],['alternativeUrl','Site officiel de l’alternative','url'],
  ['category','Catégorie','select',[['productivity','Productivité'],['design','Design'],['development','Développement'],['security','Sécurité'],['media','Multimédia'],['office','Bureautique'],['other','Autre']]],
  ['pricingModel','Modèle économique','select',[['free','Gratuit'],['freemium','Freemium'],['open_source','Open source'],['paid','Payant']]],
  ['platforms','Plateformes (Web, Windows, Linux...)','text'],['summary','Description et différences','textarea']]}
};
const app=document.body.dataset.communityApp, cfg=CONFIG[app], API='/api/community';
const list=document.getElementById('communityList'), formHost=document.getElementById('communityForm'), search=document.getElementById('communitySearch'), sort=document.getElementById('communitySort'), noticeDialog=document.getElementById('noticeDialog');
let items=[],busy=false,noticeId=null;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const date=v=>new Intl.DateTimeFormat('fr-BE',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v));
const stateNames={operational:'Fonctionnement normal signalé',degraded:'Fonctionnement dégradé signalé',outage:'Panne signalée',maintenance:'Maintenance signalée'};
const prices={free:'Gratuit',freemium:'Freemium',open_source:'Open source',paid:'Payant'};
function fieldMarkup(field){
 const n=field[0],label=field[1],type=field[2],opts=field[3];
 if(type==='select')return '<label>'+esc(label)+'<select name="'+esc(n)+'" required>'+opts.map(o=>'<option value="'+esc(o[0])+'">'+esc(o[1])+'</option>').join('')+'</select></label>';
 if(type==='textarea')return '<label>'+esc(label)+'<textarea name="'+esc(n)+'" required minlength="'+(app==='scamradar'?20:10)+'" maxlength="'+(app==='scamradar'?1600:1200)+'" rows="4"></textarea></label>';
 return '<label>'+esc(label)+'<input name="'+esc(n)+'" type="'+type+'" '+(type==='url'?'placeholder="https://"':'required')+' maxlength="'+(type==='url'?2048:160)+'"></label>';
}
function renderForm(){
 const title=app==='scamradar'?'Ajouter un signalement':app==='statusboard'?'Partager un état observé':'Ajouter une alternative';
 formHost.innerHTML='<form class="comm-form" id="communitySubmit"><div class="comm-form-heading"><span class="comm-kicker">PARTICIPER</span><h2>'+title+'</h2><p>Les propositions sont vérifiées avant publication. La connexion est facultative.</p></div>'+
 cfg.fields.map(fieldMarkup).join('')+'<label class="comm-honeypot">Ne pas remplir<input name="website" tabindex="-1" autocomplete="off"></label><button class="comm-primary" type="submit">Envoyer pour validation</button><p class="comm-form-message" id="submitMessage" aria-live="polite"></p></form>';
 document.getElementById('communitySubmit').addEventListener('submit',submitForm);
}
function textOf(x){
 if(app==='scamradar')return [x.title,x.summary,x.category,x.target_url].join(' ').toLocaleLowerCase('fr-BE');
 if(app==='statusboard')return [x.service_name,x.summary,x.category,stateNames[x.reported_state]].join(' ').toLocaleLowerCase('fr-BE');
 return [x.original_name,x.alternative_name,x.summary,x.category,x.platforms].join(' ').toLocaleLowerCase('fr-BE');
}
function card(x){
 let title='',meta='';
 if(app==='scamradar'){
  title=x.title;meta='<span class="comm-chip">'+esc(x.category)+'</span><span class="comm-chip">'+esc(x.report_type)+'</span>'+(x.target_url?'<a class="comm-url" href="'+esc(x.target_url)+'" target="_blank" rel="noopener noreferrer">'+esc(new URL(x.target_url).hostname)+'</a>':'');
 }else if(app==='statusboard'){
  title=x.service_name;meta='<span class="comm-state state-'+esc(x.reported_state)+'">'+esc(stateNames[x.reported_state]||'État rapporté')+'</span><span class="comm-chip">'+esc(x.category)+'</span>'+(x.service_url?'<a class="comm-url" href="'+esc(x.service_url)+'" target="_blank" rel="noopener noreferrer">Site officiel</a>':'');
 }else{
  title=x.original_name+' → '+x.alternative_name;meta='<span class="comm-chip">'+esc(prices[x.pricing_model]||x.pricing_model)+'</span><span class="comm-chip">'+esc(x.platforms)+'</span><span class="comm-chip">'+esc(x.category)+'</span><a class="comm-url" href="'+esc(x.alternative_url)+'" target="_blank" rel="noopener noreferrer">Site de l’alternative</a>';
 }
 return '<article class="comm-card"><div class="comm-card-top"><div class="comm-card-meta">'+meta+'</div><time>'+esc(date(x.created_at))+'</time></div><h3>'+esc(title)+'</h3><p>'+esc(x.summary)+'</p><div class="comm-card-actions"><span class="comm-author">Par '+esc(x.author_label||'Visiteur')+' · contribution non vérifiée</span><div class="comm-buttons"><button class="comm-vote '+(x.has_voted?'is-voted':'')+'" data-vote="'+esc(x.id)+'" type="button" '+(x.has_voted?'disabled':'')+'>'+(x.has_voted?'Voté':'Utile')+' · '+Number(x.vote_count||0)+'</button><button class="comm-text-button" type="button" data-notice="'+esc(x.id)+'">Signaler</button></div></div></article>';
}
function render(){
 if(busy){list.innerHTML='<p class="comm-empty">Chargement…</p>';return;}
 const term=search.value.trim().toLocaleLowerCase('fr-BE'), visible=items.filter(x=>!term||textOf(x).includes(term));
 document.getElementById('communityVisible').textContent=visible.length+' contribution(s)';
 list.innerHTML=visible.length?visible.map(card).join():'<div class="comm-empty"><strong>'+esc(cfg.empty)+'</strong><p>Tu peux proposer la première contribution.</p></div>';
}
async function load(){
 busy=true;render();
 try{
  const response=await fetch(API+'?app='+encodeURIComponent(app)+'&sort='+encodeURIComponent(sort.value),{cache:'no-store',credentials:'same-origin',headers:{Accept:'application/json',...await authHeaders()}});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'Chargement impossible.');
  items=Array.isArray(data.items)?data.items:[];
  document.getElementById('communityTotal').textContent=Number(data.stats?.total||0).toLocaleString('fr-BE');
  document.getElementById('communityVotes').textContent=Number(data.stats?.votes||0).toLocaleString('fr-BE');
 }catch(e){items=[];document.getElementById('communityMessage').textContent=e.message||'Service indisponible.';}
 finally{busy=false;render();}
}
async function submitForm(e){
 e.preventDefault();const form=e.currentTarget,btn=form.querySelector('button[type=submit]'),out=document.getElementById('submitMessage');btn.disabled=true;out.textContent='Envoi…';
 try{
  const values=Object.fromEntries(new FormData(form).entries());
  const response=await fetch(API,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',...await authHeaders()},body:JSON.stringify({action:'submit',app,...values})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'Envoi impossible.');
  form.reset();out.textContent=data.message||'Proposition envoyée.';out.classList.add('is-success');
 }catch(e){out.textContent=e.message||'Une erreur est survenue.';out.classList.add('is-error');}
 finally{btn.disabled=false;}
}
function openNotice(id){noticeId=id;noticeDialog.showModal();}
function setupNotice(){
 noticeDialog.innerHTML='<form class="comm-auth-panel comm-report-panel" id="noticeForm"><div class="comm-dialog-head"><div><span class="comm-kicker">SIGNALEMENT DE CONTENU</span><h2>Signaler cette contribution</h2></div><button class="comm-close" type="button" id="noticeClose" aria-label="Fermer">×</button></div><p>Les coordonnées sont privées et servent uniquement au traitement du signalement.</p>'+
 '<label>Nom ou organisation<input name="name" required maxlength="120"></label><label>Adresse e-mail<input name="email" type="email" required maxlength="254"></label>'+
 '<label>Motif<select name="reason" required><option value="illegal">Contenu potentiellement illégal</option><option value="personal_data">Données personnelles</option><option value="copyright">Droits d’auteur</option><option value="defamation">Diffamation / atteinte à la réputation</option><option value="spam">Spam</option><option value="false_information">Information inexacte</option><option value="other">Autre</option></select></label>'+
 '<label>Explique précisément le problème<textarea name="explanation" required minlength="20" maxlength="2000" rows="4"></textarea></label><button class="comm-primary" type="submit">Envoyer le signalement</button><p class="comm-form-message" aria-live="polite"></p></form>';
 noticeDialog.querySelector('#noticeClose').addEventListener('click',()=>noticeDialog.close());
 noticeDialog.querySelector('#noticeForm').addEventListener('submit',async e=>{
  e.preventDefault();const form=e.currentTarget,btn=form.querySelector('button[type=submit]'),out=form.querySelector('.comm-form-message');btn.disabled=true;out.textContent='Transmission…';
  try{
   const values=Object.fromEntries(new FormData(form).entries());
   const response=await fetch(API,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'notice',app,itemId:noticeId,...values})});
   const data=await response.json();if(!response.ok)throw new Error(data.error||'Signalement impossible.');
   out.textContent=data.message||'Signalement transmis.';form.reset();
  }catch(error){out.textContent=error.message||'Erreur.';}
  finally{btn.disabled=false;}
 });
 noticeDialog.addEventListener('click',e=>{if(e.target===noticeDialog)noticeDialog.close();});
}
list.addEventListener('click',async e=>{
 const report=e.target.closest('[data-notice]');if(report){openNotice(report.dataset.notice);return;}
 const btn=e.target.closest('[data-vote]');if(!btn||btn.disabled)return;btn.disabled=true;
 try{
  const response=await fetch(API,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',...await authHeaders()},body:JSON.stringify({action:'vote',app,itemId:btn.dataset.vote})});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'Vote impossible.');await load();
 }catch(error){document.getElementById('communityMessage').textContent=error.message||'Vote impossible.';btn.disabled=false;}
});
search.addEventListener('input',render);sort.addEventListener('change',load);
renderForm();setupNotice();setupAuthUI();load();
