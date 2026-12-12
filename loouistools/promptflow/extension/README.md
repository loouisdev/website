# Extension Chrome PromptFlow

Extension Manifest V3, sans serveur externe et sans collecte analytique.

## Installation locale
1. Télécharge ou clone le dépôt.
2. Ouvre `chrome://extensions` dans Chrome.
3. Active le mode développeur.
4. Choisis « Charger l’extension non empaquetée » et sélectionne ce dossier.
5. Pour capturer du texte : sélectionne un passage, clic droit, puis « Enregistrer la sélection dans PromptFlow ».

Les extraits sont stockés localement dans `chrome.storage.local`. Les autorisations sont limitées au menu contextuel, au stockage, à l’onglet actif et au scripting déclenché par l’utilisateur. L’extension n’accède pas automatiquement au contenu de tous les sites.
