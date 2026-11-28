const MENU_ID = "promptflow-save-selection";
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({id:MENU_ID,title:"Enregistrer la sélection dans PromptFlow",contexts:["selection"]});
});
chrome.contextMenus.onClicked.addListener(async (info,tab) => {
  if (info.menuItemId !== MENU_ID || !info.selectionText) return;
  const entry = {id:crypto.randomUUID(),title:info.selectionText.trim().split(/\s+/).slice(0,8).join(" ").slice(0,80) || "Extrait capturé",content:info.selectionText.trim(),createdAt:new Date().toISOString()};
  const stored = await chrome.storage.local.get({snippets:[]});
  const snippets = [entry,...stored.snippets].slice(0,100);
  await chrome.storage.local.set({snippets});
  if (tab?.id) chrome.tabs.sendMessage(tab.id,{type:"PROMPTFLOW_SAVED"}).catch(()=>{});
});
