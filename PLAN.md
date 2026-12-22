# Plan de réalisation — Carnet (todo-locale)

Application de gestion de tâches locale, sans installation ni serveur, prévue pour Firefox 140.7 ESR.
Nom de l'application : **Carnet**. Dossier livré : `todo-locale/`.

## 1. Contraintes et décisions validées

- Tout tient dans un seul dossier, sans installation, sans build, sans framework, sans CDN et sans réseau.
- Ouverture par double-clic sur `index.html` (`file://`), scripts classiques (pas de modules ES).
- Stockage principal : IndexedDB dans le profil Firefox (base `todo-locale-db`). Vérifié sur Firefox 162.0 : les pages ouvertes en `file://` partagent le stockage local du profil, donc copier ou déplacer le dossier Carnet conserve les données dans le même profil. Les données restent en revanche liées au profil Firefox (un autre profil, une réinitialisation ou une navigation privée repartent de zéro) : une sauvegarde exportée reste le seul moyen de transfert fiable.
- Sauvegarde manuelle unique : `todo-sauvegarde.json`, sans historique, sans suffixe ni nom daté. L'écriture dans le dossier choisi dépend du réglage Firefox « Toujours demander où enregistrer les fichiers » et d'une confirmation de remplacement.
- Import : remplacement complet uniquement, après validation et aperçu, dans une transaction IndexedDB atomique.
- Modèle :
  - liste : `id`, `nom`, `position` ;
  - tâche : `id`, `listId`, `titre`, `description`, `fait`, `doneAt`, `tagIds`, `position` ;
  - tag : `id`, `nom`, `couleur`, `position`.
- **Date de réalisation** : cocher une tâche renseigne `doneAt` avec la date et l'heure courantes (ISO 8601, UTC). Décocher efface `doneAt`.
- Tags : vocabulaire commun, plusieurs tags par tâche, couleur choisie dans une palette, noms uniques sans tenir compte de la casse.
- Réorganisation :
  - listes : glisser-déposer sur le tableau de bord ;
  - tâches : glisser-déposer dans la vue d'une liste, à l'intérieur d'une même section (à faire / terminées) ;
  - alternative clavier : `Alt` + flèches sur la poignée de déplacement.
- Suppression d'une liste : supprime ses tâches après confirmation. Suppression d'un tag : le retire des tâches sans les supprimer.
- Aucune donnée utilisateur injectée comme HTML. Aucune ressource externe.
- **Thème** : thème sombre « Cyberpunk Froum » appliqué à toute l'application (palette cyan/rouge/jaune sur fond `#05070C`, typographies Orbitron / Rajdhani / Share Tech Mono, chanfreins, grille et scanlines). Les polices et leurs licences OFL sont hébergées localement dans `assets/fonts/` ; les tokens du thème sont dans `css/cp-tokens.css` et la couche d'adaptation dans `css/cyberpunk.css`, chargée après `css/style.css`. Aucune requête réseau.

## 2. Arborescence

```text
todo-locale/
├── index.html
├── assets/fonts/     # Orbitron, Rajdhani, Share Tech Mono + licences OFL (locales)
├── css/style.css     # structure, composants et responsive (base fonctionnelle)
├── css/cp-tokens.css # tokens du thème Cyberpunk Froum
├── css/cyberpunk.css # thème Cyberpunk Froum : polices locales et surcharges
├── js/config.js      # constantes et palettes partagées
├── js/store.js       # IndexedDB
├── js/state.js       # état en mémoire, règles métier, transactions
├── js/backup.js      # export, validation d'import
├── js/ui.js          # rendu HTML des écrans (échappement systématique)
├── js/app.js         # routeur, dialogues, événements, glisser-déposer, synchronisation
├── README.txt        # mode d'emploi
├── PLAN.md
└── PROGRESSION.md
```

## 3. Architecture

- `store.js` : ouverture de `todo-locale-db` (version 1), magasins `lists`, `tasks`, `tags`, lecture complète, écriture différentielle dans une transaction unique, remplacement complet atomique.
- `state.js` : données chargées en mémoire. Chaque mutation travaille sur une copie (brouillon), valide les règles, calcule le différentiel avec l'état courant, l'écrit dans IndexedDB, puis seulement remplace l'état et notifie l'interface. En cas d'échec, l'état et la base restent inchangés.
- `backup.js` : construction du JSON, validation stricte (structure, types, identifiants, références, dates, tailles), déclenchement du téléchargement.
- `config.js` : nom de l'application, noms de base et de sauvegarde, limites de saisie, palettes de couleurs.
- `ui.js` : fonctions pures de rendu HTML (coque, écrans, lignes de tâches, filtres) ; toute donnée utilisateur passe par `h()` qui échappe `& < > " '`. Aucune donnée n'est injectée comme HTML.
- `app.js` : routage par fragments (`#/tableau`, `#/liste/:id`, `#/taches`, `#/tags`, `#/recherche`, `#/parametres`), dialogues natifs `<dialog>`, événements délégués, glisser-déposer HTML5, alternative clavier `Alt` + flèches, notifications, synchronisation entre onglets (`BroadcastChannel` + contrôle au retour de focus).
- `cp-tokens.css` + `cyberpunk.css` : surcouche de thème purement visuelle (aucune modification de la logique dans `app.js` ni des noms de classes testés). Les variables de Carnet sont aliasées vers les tokens Cyberpunk Froum, les composants existants sont restylés (barre latérale, cartes, boutons chanfreinés, champs, dialogues, notifications, états vides, mobile) et les polices sont déclarées en `@font-face` depuis `assets/fonts/`. Le thème est sombre par défaut (`color-scheme: dark`) et respecte `prefers-reduced-motion`.

## 4. Écrans

1. **Tableau de bord** : statistiques globales, graphique d'activité « façon GitHub » (53 semaines × 7 jours, une case par jour sur les 12 derniers mois, intensité relative au nombre de tâches terminées ce jour d'après `doneAt`, défilement horizontal sur mobile positionné sur les semaines récentes), cartes de listes réordonnables, progression, ajout rapide, création de liste.
2. **Vue d'une liste** : sections « À faire » et « Terminées », ajout rapide, édition, suppression, glisser-déposer des tâches, dates de réalisation visibles.
3. **Toutes les tâches** : toutes les listes groupées, avec état, tags et date de réalisation.
4. **Tags** : création, renommage, couleur, suppression, compteurs, accès aux tâches filtrées.
5. **Recherche et filtres** : recherche titre + description (insensible à la casse et aux accents), filtres liste / état / tags (au moins un ou tous), tri dont « terminées récemment », réinitialisation.
6. **Paramètres et sauvegardes** : export, import avec aperçu, informations de stockage, effacement complet.

Un dialogue d'édition de tâche est partagé : titre, description multiligne, liste, état, tags, création de tag à la volée.

## 5. Sauvegarde JSON

```json
{
  "application": "todo-locale",
  "version": 1,
  "exportedAt": "2026-12-18T14:00:00.000Z",
  "lists": [],
  "tasks": [],
  "tags": []
}
```

- Export : JSON indenté, nom fixe `todo-sauvegarde.json`, toutes les listes, tâches, tags et dates de réalisation.
- Import : fichier limité à 20 Mo, JSON valide, `application` et `version` reconnus, identifiants uniques, listes et tags référencés existants, `doneAt` cohérent avec `fait`, longueurs maximales. Aperçu puis remplacement atomique.
- Effacement complet : confirmation renforcée, remise à zéro de la base et de l'interface.

## 6. Étapes et recette

1. Rédiger ce plan et le journal de progression.
2. Développer le stockage IndexedDB et les règles métier.
3. Développer l'interface : coque, tableau de bord, listes, tâches, tags, recherche, paramètres.
4. Ajouter les dates de réalisation, le glisser-déposer et l'alternative clavier.
5. Ajouter export / import / effacement.
6. Rédiger le README.
7. Tester dans Firefox en `file://` : création, persistance après redémarrage, dates, réorganisation, filtres, export, import valide/invalide, dossier copié dans le même profil, clavier, affichage mobile, captures visuelles. Tests locaux réalisés sur Firefox 162.0 (headless, WebDriver BiDi) ; recette finale à rejouer sur Firefox 140.7 ESR.
8. Mettre à jour `PROGRESSION.md` à chaque étape.

Critères de recette :

- l'application fonctionne hors connexion, sans requête réseau, dans un unique dossier ;
- les données persistent après fermeture et réouverture au même emplacement ;
- cocher enregistre une date de réalisation visible, décocher l'efface ;
- le glisser-déposer réordonne listes et tâches, avec alternative clavier ;
- l'export produit `todo-sauvegarde.json` et l'import remplace exactement les données ;
- un import invalide ne modifie pas la base ;
- l'interface reste utilisable au clavier et lisible à 1280 px comme en fenêtre réduite ;
- le thème Cyberpunk Froum (polices Orbitron / Rajdhani / Share Tech Mono, palette sombre, accents cyan) s'applique à tous les écrans et dialogues avec les seuls fichiers du dossier, sans requête réseau.
