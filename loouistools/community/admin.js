import { authHeaders, setupAuthUI } from './auth.js';
const content=document.getElementById('adminContent'), message=document.getElementById('adminMessage'), API='/api/community';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function load(){
 content.innerHTML='<p class="comm-empty">Chargement…</p>';
 try{
  const r=await fetch(API+'?action=admin',{cache:'no-store',credentials:'same-origin',headers:{...await authHeaders()}});
  const d=await r.json();if(!r.ok)throw new Error(d.error||'Accès refusé.');
  const posts=(d.pending||[]).map(x=>'<article class="comm-card"><div class="comm-card-top"><span class="comm-chip">'+esc(x.app)+'</span><time>'+esc(new Date(x.created_at).toLocaleString('fr-BE'))+'</time></div><h3>'+esc(x.title)+'</h3><p>'+esc(x.summary)+'</p><div class="comm-buttons"><button class="comm-primary" data-moderate="'+esc(x.id)+'" data-app="'+esc(x.app)+'" data-status="published">Publier</button><button class="comm-secondary" data-moderate="'+esc(x.id)+'" data-app="'+esc(x.app)+'" data-status="rejected">Refuser</button></div></article>').join('');
  const notices=(d.notices||[]).map(x=>'<article class="comm-card"><div class="comm-card-top"><span class="comm-chip">Signalement · '+esc(x.app_key)+'</span><time>'+esc(new Date(x.created_at).toLocaleString('fr-BE'))+'</time></div><h3>'+esc(x.reason)+' — '+esc(x.reporter_name)+'</h3><p>'+esc(x.explanation)+'</p><p><strong>Contact privé :</strong> '+esc(x.reporter_email)+'</p><div class="comm-buttons"><button class="comm-secondary" data-notice="'+esc(x.id)+'" data-status="reviewed">Marquer traité</button><button class="comm-secondary" data-notice="'+esc(x.id)+'" data-status="rejected">Classer sans suite</button></div></article>').join('');
  content.innerHTML='<h2>Contributions en attente ('+(d.pending||[]).length+')</h2>'+(posts||'<p class="comm-empty">Aucune contribution en attente.</p>')+'<h2>Signalements reçus ('+(d.notices||[]).length+')</h2>'+(notices||'<p class="comm-empty">Aucun signalement en attente.</p>');
  message.textContent='';
 }catch(e){content.innerHTML='';message.textContent=e.message||'Impossible de charger la modération.';}
}
content.addEventListener('click',async e=>{
 const post=e.target.closest('[data-moderate]'), notice=e.target.closest('[data-notice]');if(!post&&!notice)return;
 const btn=post||notice;btn.disabled=true;
 try{
  const body=post?{action:'moderate',app:post.dataset.app,itemId:post.dataset.moderate,status:post.dataset.status}:{action:'review_notice',noticeId:notice.dataset.notice,status:notice.dataset.status};
  const r=await fetch(API,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',...await authHeaders()},body:JSON.stringify(body)});
  const d=await r.json();if(!r.ok)throw new Error(d.error||'Action impossible.');await load();
 }catch(error){message.textContent=error.message||'Action impossible.';btn.disabled=false;}
});
setupAuthUI();load();
