# PromptFlow

PromptFlow est une application web autonome servie depuis `/promptflow/`. L'interface fonctionne sans compte en sauvegardant les données dans le navigateur. Un compte Neon Auth active la synchronisation de la bibliothèque sur le cloud.

## Système visuel

L'identité visuelle de PromptFlow est centralisée dans `design-system.css`, chargé après les styles de l'application et des fonctionnalités. Elle applique Host Grotesk, une palette blanc/noir/jaune, des surfaces neutres, des boutons arrondis et des états de focus visibles à la bibliothèque, aux statistiques, à la galerie, aux espaces d'équipe et aux dialogues.

Les mises en page se réorganisent sur mobile et respectent `prefers-reduced-motion`. Les couleurs de statut restent réservées aux états réels. Le fichier peut être ajusté sans toucher à la logique métier de l'application.

## Fonctions principales

- Création, modification, duplication et suppression des prompts
- Variables dynamiques typées dans le format `{{nom:type}}` : `text`, `textarea`, `number`, `url`, `date`, `email` et `select`
- Choix dans une liste : `{{priorite:select|Basse|Normale|Haute}}`
- Galerie intégrée de modèles prêts à adapter
- Score structurel local sur 100, calculé à partir du rôle, du contexte, de la tâche, des contraintes, du format, des exemples et des critères de réussite. Ce score évalue la structure, pas la véracité du contenu ni la qualité garantie d'une réponse IA.
- Collections, couleurs, catégories, mots-clés, favoris, tri et recherche
- Notes privées et variantes enregistrées par prompt
- Historique des 25 dernières versions avec restauration
- Statistiques d'utilisation
- Import/export JSON
- Partage public par lien révocable et bibliothèque communautaire
- Comptes e-mail/mot de passe, récupération du mot de passe et synchronisation multi-appareils
- Optimiseur local guidé et optimisation distante facultative
- Espaces d'équipe avec invitations, rôles owner/editor, publication et import de prompts avec contrôle de révision
- Extension Chrome Manifest V3 pour capturer une sélection depuis le menu contextuel ou le popup

## Variables typées

Les variables historiques `{{nom}}` restent compatibles. Les types sont facultatifs et la syntaxe reste dans le texte du prompt :

| Syntaxe | Champ affiché |
| --- | --- |
| `{{nom:text}}` ou `{{nom}}` | Texte court |
| `{{details:textarea}}` | Texte multiligne |
| `{{budget:number}}` | Nombre |
| `{{site:url}}` | URL |
| `{{date:date}}` | Date |
| `{{email:email}}` | Adresse e-mail |
| `{{ton:select|Direct|Neutre|Chaleureux}}` | Liste déroulante |

Les métadonnées de type sont retirées lorsque le prompt final est généré.

## Espaces d'équipe

Appliquer la migration `db/migrations/20261128_promptflow_workspaces.sql` sur la même base Neon que PromptFlow avant d'activer les espaces d'équipe.

L'endpoint `POST/GET /api/workspaces` est protégé par un jeton Neon Auth validé côté serveur. Les liens d'invitation sont conservés sous forme de hash, expirent après 7 jours et autorisent jusqu'à 5 utilisations. La publication utilise un numéro de révision pour refuser une mise à jour basée sur une version obsolète.

La publication partagée contient uniquement les champs nécessaires à l'équipe : titre, contenu, catégorie, modèle, tags, favori et date de mise à jour. Les notes privées, variantes, historique personnel, identifiants utilisateur et liens de partage publics ne sont pas inclus. Un membre peut importer les prompts dans sa bibliothèque personnelle tout en conservant l'identifiant commun, ce qui permet de republier des modifications.

Rôles actuellement utilisés : `owner` pour le créateur et `editor` pour les membres qui rejoignent via un lien. Les rôles `admin` et `viewer` sont prévus dans le schéma pour une gestion d'accès plus fine.

## Extension Chrome

Le dossier `promptflow/extension/` contient l'extension Manifest V3. Pour la charger localement :

1. Ouvre `chrome://extensions`.
2. Active le mode développeur.
3. Clique sur « Charger l'extension non empaquetée ».
4. Sélectionne le dossier `promptflow/extension`.
5. Sélectionne un passage sur une page, ouvre le menu contextuel et choisis « Enregistrer la sélection dans PromptFlow ».

Les extraits sont stockés dans `chrome.storage.local`. L'extension ne contient aucun script injecté en permanence et n'analyse pas les pages en arrière-plan.

## Configuration serveur

Le projet Vercel doit disposer de :

- `DATABASE_URL` : connexion Neon à la base qui contient les tables PromptFlow
- `OPENAI_API_KEY` : facultatif ; active l'optimisation IA distante
- `PROMPTFLOW_AI_MODEL` : facultatif ; modèle utilisé, par défaut `gpt-4.1-mini`
- `PROMPTFLOW_RATE_LIMIT_SECRET` : facultatif ; secret dédié au hachage des limites de débit. À défaut, la clé de connexion DB sert de secret.

Ne jamais placer ces valeurs dans le code ou dans Git. Le projet utilise déjà Neon Auth via la réécriture `/api/auth/:path*` de `vercel.json`. Les domaines de production autorisés doivent rester `https://www.loouis.xyz` et `https://loouis.xyz`.

## Base de données

Le schéma PromptFlow de base a été appliqué le 28 novembre 2026 avec `db/migrations/20261128_promptflow.sql`. La migration d'équipe séparée est `db/migrations/20261128_promptflow_workspaces.sql`.

Tables de base :
- `promptflow_prompts`
- `promptflow_collections`
- `promptflow_tombstones`
- `promptflow_rate_limits`

Tables collaboratives :
- `promptflow_workspaces`
- `promptflow_workspace_members`
- `promptflow_workspace_invites`

## API

`api/promptflow.js` expose :

- `GET /api/promptflow` : bibliothèque personnelle authentifiée
- `GET /api/promptflow?public=1` : bibliothèque publique
- `GET /api/promptflow?share=CODE` : lecture d'un prompt partagé
- `POST action=sync` : synchronisation authentifiée
- `POST action=share` : création ou révocation d'un lien public
- `POST action=use` : incrément atomique du compteur d'utilisation
- `POST action=optimize` : optimisation IA facultative

`api/workspaces.js` expose :

- `GET /api/workspaces` : espaces de l'utilisateur connecté
- `POST action=create` : créer un espace
- `POST action=invite` : créer un lien d'invitation
- `POST action=join` : rejoindre via un lien
- `POST action=save` : publier les prompts avec contrôle de révision

## Vérifications manuelles après déploiement

1. Créer un compte, se déconnecter, puis se reconnecter.
2. Créer un prompt avec `{{budget:number}}`, `{{details:textarea}}` et `{{priorite:select|Basse|Haute}}`, puis vérifier la génération.
3. Ajouter un modèle depuis la galerie et vérifier qu'il apparaît dans la bibliothèque.
4. Modifier le prompt, contrôler le score structurel et restaurer une version.
5. Créer un espace, inviter un second compte, rejoindre puis publier/importer des prompts.
6. Vérifier que les notes privées, variantes et historiques ne sont pas exposés à l'espace.
7. Exporter puis importer un JSON ; les liens publics ne sont pas réimportés.
8. Partager un prompt, ouvrir le lien dans une fenêtre privée, puis révoquer le lien.
9. Charger l'extension Chrome, capturer un passage, l'ouvrir dans PromptFlow et vérifier sa création.

Sans `OPENAI_API_KEY`, l'optimiseur garde son mode guidé local. Sans connexion, la bibliothèque personnelle, les variables, la galerie, le score, les collections, les variantes, les versions, la copie et la sauvegarde JSON restent utilisables sur l'appareil courant. Les espaces d'équipe nécessitent un compte et la migration dédiée.
