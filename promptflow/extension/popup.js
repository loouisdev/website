const $=s=>document.querySelector(s);
async function read(){const data=await chrome.storage.local.get({snippets:[]});return data.snippets||[];}
async function render(){
  const snippets=await read();
  $("#items").innerHTML=snippets.length?snippets.map(item=>'<article class="item" data-id="'+escapeHtml(item.id)+'"><strong>'+escapeHtml(item.title)+'</strong><p>'+escapeHtml(item.content)+'</p><div class="actions"><button data-action="copy">Copier</button><button data-action="open">Ouvrir dans PromptFlow</button><button data-action="delete">Supprimer</button></div></article>').join(""):'<div class="empty">Aucun extrait enregistré.</div>';
}
function escapeHtml(value){return String(value||"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function saveSelection(){
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  if(!tab?.id)return;
  try{
    const result=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>window.getSelection()?.toString()||""});
    const content=String(result?.[0]?.result||"").trim();
    if(!content){$("#status").textContent="Aucune sélection. Sélectionne du texte puis réessaie.";return;}
    const snippets=await read();snippets.unshift({id:crypto.randomUUID(),title:content.split(/\s+/).slice(0,8).join(" ").slice(0,80)||"Extrait capturé",content,createdAt:new Date().toISOString()});
    await chrome.storage.local.set({snippets:snippets.slice(0,100)});
    $("#status").textContent="Extrait enregistré.";render();
  }catch(error){$("#status").textContent="Capture refusée sur cette page. Essaie le menu contextuel."; }
}
$("#capture").addEventListener("click",saveSelection);
$("#openApp").addEventListener("click",()=>chrome.tabs.create({url:"https://www.loouis.xyz/promptflow/"}));
$("#items").addEventListener("click",async event=>{
  const button=event.target.closest("[data-action]");if(!button)return;
  const item=button.closest(".item");const id=item.dataset.id;const snippets=await read();const selected=snippets.find(x=>x.id===id);if(!selected)return;
  if(button.dataset.action==="copy"){await navigator.clipboard.writeText(selected.content);$("#status").textContent="Texte copié.";}
  if(button.dataset.action==="open"){
    const url=new URL("https://www.loouis.xyz/promptflow/");url.searchParams.set("capture",selected.content.slice(0,10000));
    chrome.tabs.create({url:url.toString()});
  }
  if(button.dataset.action==="delete"){await chrome.storage.local.set({snippets:snippets.filter(x=>x.id!==id)});render();}
});
render();
