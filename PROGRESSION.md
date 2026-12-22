# Journal de progression — Carnet (todo-locale)

Dernière mise à jour : 2026-12-18 16:51 CET

## État général

- [x] Plan rédigé (`PLAN.md`)
- [x] Stockage et règles métier
- [x] Interface complète
- [x] Dates de réalisation et glisser-déposer
- [x] Export / import / effacement
- [x] Thème « Cyberpunk Froum » appliqué (polices locales, aucun réseau)
- [x] Graphique d'activité sur le tableau de bord (tâches terminées par jour)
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
| `test_activity.py` | Graphique d'activité du tableau de bord : grille, calcul des jours/intensités, import, cocher/décocher, mobile | 19/19 |

Total : **174/174** vérifications réussies (155 fonctionnelles + 19 pour le graphique d'activité ajouté ensuite).

- Thème sombre vérifié par la préférence `layout.css.prefers-color-scheme.content-override=0` (captures `23-dark-dashboard.png`, `23b-dark-settings.png`).
- Captures complémentaires : vue « Toutes les tâches », dialogue de tâche, tableau de bord final, écrans mobiles 390 px, recherche vide, filtres, tri, tags, import, liste importée, tag de couleur personnalisée.
- Dossier copié vers `/tmp/opencode/carnet-test/copy-locale` : dans le même profil Firefox, les données restent accessibles (stockage `file://` partagé par profil) ; le retour au dossier d'origine retrouve les mêmes données.

### 2026-12-18 15:59 — Documentation

- Rédaction de `README.txt` (ouverture, écrans, dates, tags, réorganisation souris/clavier, sauvegardes, stockage, dépannage).
- Mise à jour de `PLAN.md` : arborescence avec `js/config.js` et `js/ui.js`, architecture, comportement réel du stockage `file://`.
- Mise à jour du présent journal.

### 2026-12-18 16:25 — Thème « Cyberpunk Froum »

- Analyse du thème fourni dans `Cyberpunk-Froum/Theme Web` : tokens (`tokens.css`), polices Orbitron / Rajdhani / Share Tech Mono, composants, effets (chanfreins, scanlines, grille, halos) et démos.
- Polices copiées localement dans `assets/fonts/` avec leurs licences `OFL-*.txt` (Orbitron Regular/Medium/Bold/Black, Rajdhani Regular/Medium/SemiBold/Bold, Share Tech Mono Regular) : aucune ressource externe, aucune requête réseau.
- Tokens du thème copiés dans `css/cp-tokens.css` (générés depuis `design/tokens.json` du thème, non modifiés).
- Création d'une couche de thème dédiée `css/cyberpunk.css`, chargée après `css/style.css` : `@font-face` locaux, alias des variables de Carnet vers les tokens Cyberpunk Froum, puis restylage de tous les composants (barre latérale, en-têtes, cartes, boutons chanfreinés à bordure interne, statistiques, listes, tâches, tags, filtres, champs, paramètres, dialogues, confirmations, notifications, états vides, mobile).
- `index.html` : `color-scheme` sombre, favicon assorti, chargement de `cp-tokens.css` et `cyberpunk.css`. Aucun changement dans `js/app.js`, `js/ui.js`, `js/state.js`, `js/store.js`, `js/backup.js`, `js/config.js` : structure HTML, classes, identifiants, accessibilité et logique inchangés.
- Thème sombre par défaut (cohérent avec le thème fourni), scanlines discrètes en surimpression non bloquante, `prefers-reduced-motion` respecté, styles d'impression neutralisés.
- `node --check` passe sur les six fichiers JavaScript ; aucune URL externe dans le CSS ou le HTML (hors espaces de noms SVG inline).
- Suite fonctionnelle complète relancée après thème sur Firefox 162.0 headless en `file://` : **155/155** vérifications réussies (`test_flow.py` 21/21, `test_export.py` 10/10, `test_ordering.py` 19/19, `test_search.py` 40/40, `test_import.py` 49/49, `test_final.py` 16/16), y compris absence de débordement horizontal sur les 5 écrans mobiles.
- Captures mises à jour dans `/tmp/opencode/carnet-test/shots/` : tableau de bord vide et rempli, vue liste, tags, dialogue de tag, recherche et filtres, toutes les tâches, dialogue de tâche, paramètres, confirmation d'import, mobile (tableau de bord, liste, recherche). Contrôle visuel effectué sur ces captures.
- Documentation mise à jour : arborescence, contraintes et critères de recette dans `PLAN.md` ; contenu du dossier, thème et remarques de version dans `README.txt`.

### 2026-12-18 16:51 — Graphique d'activité sur le tableau de bord

- Ajout sur le tableau de bord, entre les statistiques et les listes, d'un graphique d'activité inspiré de GitHub : 53 colonnes (semaines, lundi → dimanche) × 7 cases, soit 365 jours sur 12 mois glissants, plus les cases hors période grisées.
- Alimentation par les tâches actuellement terminées (`fait === true`) et leur `doneAt`, regroupées par jour **local** (les dates ISO UTC sont converties dans le fuseau de la machine) ; tâches non faites, dates invalides, future et veille de période exclues.
- Intensité relative en 5 niveaux (0 à 4, calculée par rapport au maximum journalier) ; palette cyan du thème Cyberpunk Froum, case la plus intense luminescente. Résumé « N tâches terminées au cours des 12 derniers mois », nombre de jours actifs, meilleur jour daté en français, infobulles par case (`title`), nom accessible global (`role="img"` + `aria-label`). Légende « Moins → Plus ».
- Implémentation : `buildActivityHeatmap()` et `renderActivityHeatmap()` dans `js/ui.js` (fonction pure exportée pour les tests), styles dans `css/cyberpunk.css` (section « Tableau de bord : graphique d'activité »), `js/app.js` positionne le défilement sur les semaines récentes à l'affichage et le maintient lors d'un redimensionnement tant que l'utilisateur n'a pas remonté le temps.
- Responsive : sur desktop, la grille tient dans la carte ; sur mobile 390 px, débordement limité au conteneur `.heatmap-scroll` (défilement horizontal interne), aucun débordement de page.
- Nouvelle suite `test_activity.py` (19/19) : emplacement/grille vide, calcul pur (période, exclusions, intensités, libellés), import d'une sauvegarde datée, cocher/décocher une tâche met à jour le graphique, mobile 390 px (pas de débordement, défilement interne calé sur les semaines récentes). Captures `25-activity-dashboard.png`, `26-activity-mobile.png`.
- Chaîne fonctionnelle complète relancée après ces modifications sur Firefox 162.0 headless en `file://` : **155/155** + 19/19 activité, aucun test en échec. Documentation (`PLAN.md`, `README.txt`, `PROGRESSION.md`) actualisée.

## Points de vigilance

- Validation finale à rejouer sur Firefox 140.7 ESR : les tests locaux utilisent le Firefox disponible (162.0). Le comportement du stockage `file://` (partagé par profil) y est à confirmer ; l'export/import reste le moyen fiable de transfert.
- Le glisser-déposer a été validé dans Firefox via des `DragEvent` synthétiques complets (avec `DataTransfer`, indicateurs visuels, dépôt, nettoyage et focus). La simulation de glisser souris par WebDriver BiDi en mode headless déclenche bien `dragstart`/`dragover` mais pas `drop` (limite connue de la simulation, pas un test manuel à la souris) : un essai manuel à la souris dans Firefox 140.7 ESR est recommandé avant livraison.
- Le nom `todo-sauvegarde.json` est fixe ; pour l'enregistrer directement dans le dossier de Carnet, le réglage Firefox « Toujours demander où enregistrer les fichiers » doit être activé.
- Le stockage `file://` est partagé par tout le profil Firefox : ne pas ouvrir de fichiers HTML non fiables dans le même profil, ni utiliser la navigation privée.
- L'import remplace la totalité des données ; un fichier invalide est refusé sans toucher à la base (vérifié).
