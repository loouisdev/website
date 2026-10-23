(() => {
  'use strict';
  const apps = [];
  const grid=document.getElementById('appGrid'), search=document.getElementById('search'), empty=document.getElementById('emptyState');
  let filter='all';
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render(){const q=(search.value||'').trim().toLocaleLowerCase('fr');const shown=apps.filter(a=>(filter==='all'||a.category===filter)&&`${a.name} ${a.description} ${a.category}`.toLocaleLowerCase('fr').includes(q));grid.innerHTML=shown.map(a=>`<article class="app-card"><div class="card-top"><span class="card-icon" aria-hidden="true">${esc(a.icon)}</span><span class="category-pill">${a.category==='outil'?'Outil':'App'}</span></div><h3>${esc(a.name)}</h3><p>${esc(a.description)}</p><div class="card-bottom"><span class="rating">${esc(a.detail)}</span><a class="open-app" href="${esc(a.href)}">Ouvrir <span aria-hidden="true">↗</span></a></div></article>`).join('');empty.hidden=shown.length>0;empty.querySelector('h3').textContent=apps.length?'Aucune app trouvée':'Aucune app disponible';empty.querySelector('p').textContent=apps.length?'Essaie un autre nom ou enlève le filtre.':'De nouvelles applications arriveront ici bientôt.';}
  render(); search.addEventListener('input',render);
  document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>{const active=x===b;x.classList.toggle('active',active);x.setAttribute('aria-pressed',String(active));});render();}));
  document.addEventListener('keydown',e=>{if(e.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){e.preventDefault();search.focus();}});

  const dialog=document.getElementById('guideDialog'),backdrop=document.getElementById('dialogBackdrop'),tabs=[...document.querySelectorAll('.guide-tab')],content=document.getElementById('guideContent');
  const instructions={android:['Ouvre ce catalogue dans Chrome.','Appuie sur ⋮ en haut à droite.','Choisis « Installer l’application » ou « Ajouter à l’écran d’accueil », puis confirme.'],iphone:['Ouvre ce catalogue dans Safari.','Appuie sur le bouton Partager.','Choisis « Sur l’écran d’accueil », puis appuie sur Ajouter.'],ordinateur:['Ouvre ce catalogue dans Chrome ou Edge.','Clique sur l’icône d’installation dans la barre d’adresse, ou ouvre le menu du navigateur.','Choisis « Installer Mes Apps » puis confirme.']};
  function showPlatform(id){content.innerHTML=`<ol>${instructions[id].map(x=>`<li>${esc(x)}</li>`).join('')}</ol>`;tabs.forEach(t=>{const active=t.dataset.platform===id;t.classList.toggle('selected',active);t.setAttribute('aria-selected',String(active));});}
  showPlatform('android');function openGuide(){dialog.showModal();backdrop.hidden=false;}function closeGuide(){dialog.close();backdrop.hidden=true;}
  document.querySelectorAll('[data-open-guide],#guideOpen').forEach(b=>b.addEventListener('click',openGuide));document.querySelectorAll('[data-close-dialog]').forEach(b=>b.addEventListener('click',closeGuide));backdrop.addEventListener('click',closeGuide);dialog.addEventListener('click',e=>{if(e.target===dialog)closeGuide();});tabs.forEach(t=>t.addEventListener('click',()=>showPlatform(t.dataset.platform)));
  let promptEvent=null,toastTimer;const installButton=document.getElementById('installLauncher'),toast=document.getElementById('toast');
  function notify(msg){toast.textContent=msg;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),3200);}
  window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;installButton.hidden=false;});
  installButton.addEventListener('click',async()=>{if(!promptEvent){openGuide();return;}promptEvent.prompt();await promptEvent.userChoice;promptEvent=null;installButton.hidden=true;});
  window.addEventListener('appinstalled',()=>notify('Mes Apps a été ajouté à ton appareil.'));
  if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
})();
