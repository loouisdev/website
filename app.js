(() => {
  'use strict';
  const apps=[];
  const grid=document.getElementById('appGrid');
  const search=document.getElementById('search');
  const empty=document.getElementById('emptyState');
  let filter='all';
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function render(){
    const q=(search.value||'').trim().toLocaleLowerCase('fr');
    const shown=apps.filter(a=>(filter==='all'||a.category===filter)&&`${a.name} ${a.description} ${a.category}`.toLocaleLowerCase('fr').includes(q));
    grid.innerHTML=shown.map(a=>`<article class="app-card"><div class="card-top"><span class="card-icon" aria-hidden="true">${esc(a.icon)}</span><span class="category-pill">${a.category==='outil'?'Outil':'App'}</span></div><h2>${esc(a.name)}</h2><p>${esc(a.description)}</p><div class="card-bottom"><span class="rating">${esc(a.detail)}</span><a class="open-app" href="${esc(a.href)}">Ouvrir <span aria-hidden="true">↗</span></a></div></article>`).join('');
    empty.hidden=shown.length>0;
    empty.querySelector('h2').textContent=apps.length?'Aucune app trouvée':'Aucune application disponible';
    empty.querySelector('p').textContent=apps.length?'Essaie un autre nom ou enlève le filtre.':'Les applications apparaîtront ici.';
  }
  render();
  search.addEventListener('input',render);
  document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
    filter=button.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(item=>{const active=item===button;item.classList.toggle('active',active);item.setAttribute('aria-pressed',String(active));});
    render();
  }));
  document.addEventListener('keydown',event=>{if(event.key==='/'&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)){event.preventDefault();search.focus();}});
  let installPrompt=null;
  const installButton=document.getElementById('installLauncher');
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;installButton.hidden=false;});
  installButton.addEventListener('click',async()=>{if(!installPrompt)return;installPrompt.prompt();await installPrompt.userChoice;installPrompt=null;installButton.hidden=true;});
  if('serviceWorker'in navigator)window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js').catch(()=>{}));
})();
