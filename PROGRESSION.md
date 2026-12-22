# Journal de progression — Carnet (todo-locale)

Dernière mise à jour : 2026-12-18 15:59 CET

## État général

- [x] Plan rédigé (`PLAN.md`)
- [x] Stockage et règles métier
- [x] Interface complète
- [x] Dates de réalisation et glisser-déposer
- [x] Export / import / effacement
- [x] README
- [x] Tests Firefox `file://` et captures
- [ ] Recette finale sur Firefox 140.7 ESR

## Journal

### 2026-12-18 14:59 — Cadrage

- Plan validé avec l'utilisateur : tags multiples, import en remplacement complet, réorganisation, contraintes Firefox acceptées.
- Règles ajoutées : date de réalisation enregistrée au cochage, réorganisation par glisser-déposer.
- Arborescence et spécifications fonctionnelles fixées dans `PLAN.md`.

### 2026-12-18 15:26 — Stockage, règles métier et coque

- Écriture de `index.html`, `css/style.css`, `js/config.js`, `js/store.js` (IndexedDB `todo-locale-db`), `js/state.js` (règles métier, brouillons, transactions différentielles), `js/backup.js` (export, validation stricte d'import) et `js/ui.js` (rendu HTML échappé).
- Ajout de `js/ui.js` dans `index.html` et `js/config.js` dans la chaîne de chargement.
- `getStats()` retourne `listCount`, `taskCount`, `tagCount`, `doneCount`, `pendingCount`.
- Les noms de listes peuvent être en double ; seuls les noms de tags sont uniques (casse ignorée).

### 2026-12-18 15:28 — Interface et interactions

- Écriture de `js/app.js` : routeur par fragments, dialogues natifs (liste, tag, tâche, confirmation), CRUD, ajout rapide, tags à la volée, recherche/filtres, export, import avec aperçu, effacement, menu mobile.
- Glisser-déposer HTML5 pour les listes (tableau de bord) et les tâches (vue d'une liste, même section uniquement) ; alternative clavier `Alt` + flèches sur les poignées ; annonces aux lecteurs d'écran et restauration du focus.
- Synchronisation entre onglets par `BroadcastChannel` et contrôle au retour de focus.
- Écran d'erreur fatale si IndexedDB est indisponible.
- `node --check` passe sur les six fichiers JavaScript.

### 2026-12-18 15:45 — Sauvegardes et finitions

- Correctifs CSS : croix du menu latéral masquée sur bureau, actions de tâche toujours accessibles (y compris le bouton Supprimer), grille de statistiques compactée sur petits écrans.
- Textes de stockage corrigés après constat réel : dans Firefox, les pages `file://` partagent le stockage local du profil.
- Tests d'export et de persistance : fichier `todo-sauvegarde.json` au format attendu, relecture brute d'IndexedDB, redémarrage de Firefox avec le même profil.

### 2026-12-18 15:58 — Tests fonctionnels Firefox (headless, WebDriver BiDi)

Environnement : Firefox 162.0 local, profil de test dans `/tmp/opencode/carnet-test/profile`, application ouverte par `file://`.

| Suite | Objet | Résultat |
| --- | --- | --- |
| `test_flow.py` | Création de listes, ajout rapide, vue liste, cochage/décochage (`doneAt`), tags, édition, échappement HTML, focus | 21/21 |
| `test_export.py` | Persistance après redémarrage, IndexedDB brute, export `todo-sauvegarde.json` | 10/10 |
| `test_ordering.py` | Réorganisation listes/tâches au clavier et par glisser-déposer (événements `DragEvent`), refus inter-sections, `doneAt` conservée | 19/19 |
| `test_search.py` | Recherche accents/casse, filtres liste/état/tags (`any`/`all`), tris, réinitialisation, liens de tag, édition/suppression de tag | 40/40 |
| `test_import.py` | Imports invalides sans modification de la base (JSON, application, version, références, dates, taille), aperçu, annulation, import valide, suppression tâche/liste, synchronisation deux onglets, effacement complet puis ré-import | 49/49 |
| `test_final.py` | Persistance post-import, écran Toutes les tâches, dialogue de tâche, Échap, accessibilité de base, menu mobile, absence de débordement horizontal, dossier copié | 16/16 |

Total : **155/155** vérifications réussies.

- Thème sombre vérifié par la préférence `layout.css.prefers-color-scheme.content-override=0` (captures `23-dark-dashboard.png`, `23b-dark-settings.png`).
- Captures complémentaires : vue « Toutes les tâches », dialogue de tâche, tableau de bord final, écrans mobiles 390 px, recherche vide, filtres, tri, tags, import, liste importée, tag de couleur personnalisée.
- Dossier copié vers `/tmp/opencode/carnet-test/copy-locale` : dans le même profil Firefox, les données restent accessibles (stockage `file://` partagé par profil) ; le retour au dossier d'origine retrouve les mêmes données.

### 2026-12-18 15:59 — Documentation

- Rédaction de `README.txt` (ouverture, écrans, dates, tags, réorganisation souris/clavier, sauvegardes, stockage, dépannage).
- Mise à jour de `PLAN.md` : arborescence avec `js/config.js` et `js/ui.js`, architecture, comportement réel du stockage `file://`.
- Mise à jour du présent journal.

## Points de vigilance

- Validation finale à rejouer sur Firefox 140.7 ESR : les tests locaux utilisent le Firefox disponible (162.0). Le comportement du stockage `file://` (partagé par profil) y est à confirmer ; l'export/import reste le moyen fiable de transfert.
- Le glisser-déposer a été validé dans Firefox via des `DragEvent` synthétiques complets (avec `DataTransfer`, indicateurs visuels, dépôt, nettoyage et focus). La simulation de glisser souris par WebDriver BiDi en mode headless déclenche bien `dragstart`/`dragover` mais pas `drop` (limite connue de la simulation, pas un test manuel à la souris) : un essai manuel à la souris dans Firefox 140.7 ESR est recommandé avant livraison.
- Le nom `todo-sauvegarde.json` est fixe ; pour l'enregistrer directement dans le dossier de Carnet, le réglage Firefox « Toujours demander où enregistrer les fichiers » doit être activé.
- Le stockage `file://` est partagé par tout le profil Firefox : ne pas ouvrir de fichiers HTML non fiables dans le même profil, ni utiliser la navigation privée.
- L'import remplace la totalité des données ; un fichier invalide est refusé sans toucher à la base (vérifié).
