# PromptFlow

PromptFlow est une application web autonome servie depuis `/promptflow/`. L'interface fonctionne sans compte en sauvegardant les données dans le navigateur. Un compte Neon Auth active la synchronisation de la bibliothèque sur le cloud.

## Fonctions

- Création, modification, duplication et suppression des prompts
- Variables dynamiques au format `{{nom}}` et prévisualisation avant copie
- Collections, couleurs, catégories, mots-clés, favoris, tri et recherche
- Notes privées et variantes enregistrées par prompt
- Historique des 25 dernières versions avec restauration
- Statistiques d'utilisation
- Import/export JSON
- Partage public par lien révocable et bibliothèque communautaire
- Comptes e-mail/mot de passe, récupération du mot de passe et synchronisation multi-appareils
- Optimiseur local guidé et optimisation distante facultative

## Configuration serveur

Le projet Vercel doit disposer de :

- `DATABASE_URL` : connexion Neon à la base qui contient les tables PromptFlow
- `OPENAI_API_KEY` : facultatif ; active l'optimisation IA distante
- `PROMPTFLOW_AI_MODEL` : facultatif ; modèle utilisé, par défaut `gpt-4.1-mini`
- `PROMPTFLOW_RATE_LIMIT_SECRET` : facultatif ; secret dédié au hachage des limites de débit. À défaut, la clé de connexion DB sert de secret.

Ne jamais placer ces valeurs dans le code ou dans Git. Le projet utilise déjà Neon Auth via la réécriture `/api/auth/:path*` de `vercel.json`. Les domaines de production autorisés doivent rester `https://www.loouis.xyz` et `https://loouis.xyz`.

## Base de données

Le schéma de production a été appliqué le 28 novembre 2026 avec `db/migrations/20261128_promptflow.sql`. Il crée les tables :

- `promptflow_prompts`
- `promptflow_collections`
- `promptflow_tombstones`
- `promptflow_rate_limits`

La migration contient les champs privés (`notes`, `versions`, `variants`) et le code de partage public. Les endpoints de partage ne renvoient jamais les notes, variantes, versions, identifiants utilisateur ou codes de partage.

## API

`api/promptflow.js` expose :

- `GET /api/promptflow` : bibliothèque personnelle authentifiée
- `GET /api/promptflow?public=1` : bibliothèque publique
- `GET /api/promptflow?share=CODE` : lecture d'un prompt partagé
- `POST action=sync` : synchronisation authentifiée
- `POST action=share` : création ou révocation d'un lien public
- `POST action=use` : incrément atomique du compteur d'utilisation
- `POST action=optimize` : optimisation IA facultative

## Vérifications manuelles après déploiement

1. Créer un compte, se déconnecter, puis se reconnecter.
2. Créer un prompt contenant `{{nom}}`, le remplir et le copier.
3. Créer une collection, affecter le prompt, rechercher et filtrer.
4. Modifier le prompt, ouvrir l'historique et restaurer une version.
5. Ajouter une variante, l'appliquer, puis vérifier l'historique.
6. Exporter puis importer un JSON ; les nouveaux prompts sont recréés sous de nouveaux identifiants et les liens publics ne sont pas réimportés.
7. Partager un prompt, ouvrir le lien dans une fenêtre privée, puis révoquer le lien.
8. Se connecter au même compte sur un autre appareil et vérifier la synchronisation.
9. Tester la récupération de mot de passe avec une adresse de test.

Sans `OPENAI_API_KEY`, l'optimiseur garde son mode guidé local. Sans connexion, création, édition, variables, collections, variantes, versions, copie et sauvegarde JSON restent utilisables sur l'appareil courant.
