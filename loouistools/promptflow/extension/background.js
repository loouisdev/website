const MENU_ID = "promptflow-save-selection";
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({id:MENU_ID,title:"Enregistrer la sélection dans PromptFlow",contexts:["selection"]});
  });
});
chrome.contextMenus.onClicked.addListener(async (info) => {
  if (info.menuItemId !== MENU_ID || !info.selectionText) return;
  const content = info.selectionText.trim().slice(0,20000);
  if (!content) return;
  const entry = {id:crypto.randomUUID(),title:content.split(/\s+/).slice(0,8).join(" ").slice(0,80) || "Extrait capturé",content,createdAt:new Date().toISOString()};
  const stored = await chrome.storage.local.get({snippets:[]});
  await chrome.storage.local.set({snippets:[entry,...stored.snippets].slice(0,100)});
});