CARNET — listes de tâches locales
=================================

Carnet est une application personnelle de gestion de tâches qui tient
entièrement dans ce dossier. Elle ne s'installe pas, n'utilise ni serveur,
ni compte, ni connexion Internet, et n'envoie aucune donnée à l'extérieur.


1. OUVRIR CARNET
----------------

- Navigateur prévu : Firefox 140.7 ESR (ou plus récent).
- Double-cliquez sur le fichier « index.html » de ce dossier. Carnet s'ouvre
  en local (adresse commençant par file://), sans serveur ni installation.
- Laissez JavaScript activé : l'application en a besoin pour fonctionner.
- Vous pouvez créer un raccourci ou un marque-page vers ce fichier.
- N'ouvrez pas Carnet dans une fenêtre de navigation privée : Firefox y efface
  les données à la fermeture.
- Évitez d'ouvrir d'autres fichiers HTML non fiables dans le même profil
  Firefox : en file://, le stockage local est rattaché au profil.


2. CONTENU DU DOSSIER
---------------------

  index.html            page d'entrée de l'application
  assets/fonts/         polices locales Orbitron, Rajdhani, Share Tech Mono
                        et leurs licences OFL (OFL-*.txt)
  css/style.css         structure, composants et responsive
  css/cp-tokens.css     tokens du thème Cyberpunk Froum
  css/cyberpunk.css     thème Cyberpunk Froum (polices locales, surcharges)
  js/config.js          constantes et palettes de couleurs
  js/store.js           stockage IndexedDB
  js/state.js           règles métier et état en mémoire
  js/backup.js          export et validation des sauvegardes JSON
  js/ui.js              rendu des écrans
  js/app.js             navigation, dialogues, glisser-déposer, événements
  README.txt            ce mode d'emploi
  PLAN.md               plan de réalisation
  PROGRESSION.md        journal de progression

Aucun fichier n'a besoin d'être installé ni copié ailleurs. Ne modifiez pas
les fichiers du dossier à la main.


3. PREMIER DÉMARRAGE
--------------------

Au premier lancement, la base est vide. Créez une première liste avec le
bouton « Nouvelle liste » (ou le + à côté de « Mes listes »), puis ajoutez
des tâches :

- ajout rapide : champ « Ajouter une tâche… » sur une carte de liste ou en
  haut de la vue d'une liste, validation par Entrée ou par le bouton + ;
- fiche complète : bouton « Nouvelle tâche » ou clic sur le titre d'une
  tâche pour renseigner un titre, une description sur plusieurs lignes, la
  liste, l'état terminé et plusieurs tags.

Les listes sont indépendantes : chacune a ses propres tâches.


4. ÉCRANS
---------

Tableau de bord
  Statistiques globales (listes, tâches à faire, tâches terminées,
  progression), cartes des listes avec leur avancement, ajout rapide,
  renommage, suppression et réorganisation des listes.
  Un graphique d'activité « façon GitHub » occupe un emplacement dédié :
  une case par jour sur les 12 derniers mois (53 semaines), colorée selon
  le nombre de tâches terminées ce jour-là (d'après leur date de
  réalisation). Le résumé indique le total de tâches terminées, le nombre
  de jours actifs et le meilleur jour ; la légende va de « Moins » à
  « Plus ». Sur fenêtre étroite, le graphique défile horizontalement et
  s'ouvre sur les semaines les plus récentes. Seules les tâches encore
  marquées comme terminées sont comptées ; décocher une tâche retire sa
  contribution.

Vue d'une liste
  Deux sections : « À faire » et « Terminées ». Ajout rapide, modification,
  suppression, réorganisation des tâches à l'intérieur de chaque section.
  Les tâches terminées affichent leur date et heure de réalisation.

Toutes les tâches
  Toutes les tâches regroupées par liste, avec état, tags, liste d'origine
  et date de réalisation pour les tâches terminées.

Tags
  Création, renommage, choix de la couleur, suppression et compteur d'usage.
  Le bouton « Voir les tâches » ouvre la recherche filtrée sur ce tag.
  Les noms de tags sont uniques sans tenir compte des majuscules/minuscules.
  Supprimer un tag le retire des tâches concernées sans supprimer celles-ci.

Recherche et filtres
  Recherche plein texte dans le titre et la description, insensible à la
  casse et aux accents. Filtres par liste, par état (à faire / terminées) et
  par tags (au moins un des tags choisis, ou tous). Tris disponibles : ordre
  des listes, titre A → Z, terminées récemment. Le bouton « Réinitialiser »
  efface la recherche et tous les filtres.

Paramètres et sauvegardes
  Export manuel, import avec aperçu, informations de stockage local et
  effacement complet de la base.


5. TÂCHES, DATES ET TAGS
------------------------

- Cocher une tâche enregistre automatiquement une date de réalisation
  (date et heure courantes, stockée en UTC et affichée à l'heure locale).
- Décocher la tâche efface cette date.
- Dans la fiche d'une tâche, cocher « Tâche terminée » fait de même.
- Une tâche peut porter plusieurs tags. Un tag peut être créé directement
  depuis la fiche d'une tâche avec le champ « Créer un tag et l'ajouter… ».
- Couleurs : palette de 10 couleurs pour les tags ; une couleur personnalisée
  présente dans une sauvegarde importée est conservée.
- Supprimer une liste supprime aussi ses tâches, après confirmation.
- Supprimer une tâche ou un tag demande confirmation. Un message annule
  toujours l'action.
- Longueurs maximales : nom de liste 60 caractères, nom de tag 24,
  titre de tâche 160, description 5 000.


6. RÉORGANISER (SOURIS OU CLAVIER)
----------------------------------

Listes (tableau de bord)
  Faites glisser une carte de liste à l'aide de sa poignée (icône de points)
  et déposez-la avant ou après une autre carte. Une barre colorée indique
  la position d'arrivée.
  Au clavier : placez le focus sur la poignée (Tab), puis Alt + Flèche
  gauche/droite (ou haut/bas) pour déplacer la liste d'une position.

Tâches (vue d'une liste)
  Faites glisser une tâche par sa poignée et déposez-la avant ou après une
  autre tâche de la même section (à faire ou terminées). Le passage d'une
  section à l'autre par glisser-déposer n'est pas permis : utilisez la case
  à cocher. Utilisez la poignée, le reste de la ligne sert au clic d'édition.
  Au clavier : focus sur la poignée, puis Alt + Flèche haut/bas pour
  déplacer la tâche d'une position dans sa section.

Le focus clavier reste sur la poignée après un déplacement et un message
est annoncé aux lecteurs d'écran.


7. SAUVEGARDES JSON
-------------------

Exporter
  Paramètres et sauvegardes → « Exporter la sauvegarde ».
  Le fichier porte toujours le nom fixe « todo-sauvegarde.json ». Il contient
  toutes les listes, tâches, tags et dates de réalisation. Il n'y a ni
  historique, ni nom daté, ni copie automatique : la sauvegarde est manuelle.

  Pour l'enregistrer directement dans ce dossier et remplacer la précédente :
  dans Firefox, activez « Toujours demander où enregistrer les fichiers »
  (Paramètres → Général → Téléchargements), choisissez ce dossier lors de
  l'export, puis confirmez le remplacement. Selon la configuration de
  Firefox, le fichier peut sinon arriver dans votre dossier Téléchargements.

Importer
  Paramètres et sauvegardes → « Choisir un fichier JSON… ».
  L'import est un remplacement complet : toutes les données actuelles sont
  écrasées, sans fusion. Avant toute modification, Carnet vérifie le fichier
  (JSON valide, application « todo-locale », version 1, identifiants et
  références cohérents, dates de réalisation cohérentes, 20 Mo maximum), puis
  affiche un aperçu avec le nombre de listes, tâches et tags et un
  avertissement. Vous pouvez annuler ; rien n'est modifié tant que vous
  n'avez pas confirmé « Remplacer mes données ».
  Un fichier invalide affiche un message d'erreur et ne modifie jamais la
  base. Le remplacement est réalisé en une seule transaction IndexedDB.

Format du fichier
  {
    "application": "todo-locale",
    "version": 1,
    "exportedAt": "2026-12-18T14:00:00.000Z",
    "lists": [ ... ],
    "tasks": [ ... ],
    "tags": [ ... ]
  }

Effacer toutes les données
  Paramètres et sauvegardes → « Effacer toutes les données ». Une
  confirmation indique le nombre de listes, tâches et tags concernés. Cette
  action est irréversible : exportez d'abord une sauvegarde si nécessaire.


8. STOCKAGE ET LIMITES
----------------------

- Les données sont stockées dans IndexedDB, base « todo-locale-db », dans le
  profil de ce Firefox. Elles ne quittent jamais votre ordinateur.
- Dans Firefox, les pages ouvertes en file:// partagent le stockage local du
  profil : déplacer ou renommer le dossier Carnet conserve donc les données
  dans le même profil (comportement vérifié sur Firefox 162.0 ; à confirmer
  sur votre version 140.7 ESR). Un autre profil Firefox, une réinitialisation
  du navigateur, une fenêtre privée ou la suppression des données de site
  repartent d'une base vide : utilisez l'export/import pour transférer ou
  restaurer vos données.
- Deux onglets de Carnet ouverts en même temps se synchronisent : une
  modification faite dans l'un est répercutée dans l'autre (un message
  « Données actualisées depuis un autre onglet » s'affiche).
- Si Firefox refuse IndexedDB (stockage désactivé ou corrompu), Carnet
  affiche un écran d'erreur explicite sans perdre silencieusement vos
  données antérieures.


9. CLAVIER, ACCESSIBILITÉ, AFFICHAGE
------------------------------------

- Toute l'interface se parcourt avec Tab / Maj+Tab ; le lien « Aller au
  contenu » apparaît au premier Tab.
- Échap ferme un dialogue ouvert ou le menu latéral sur petit écran.
- Alt + flèches sur une poignée déplace listes et tâches (voir section 6).
- Les dialogues sont des <dialog> natifs, les boutons icônes ont un nom
  accessible, les messages et déplacements sont annoncés dans une zone
  dédiée aux lecteurs d'écran.
- L'affichage s'adapte aux fenêtres étroites : menu coulissant sur mobile,
  grilles sur une colonne, aucune largeur excessive.
- L'application utilise le thème sombre « Cyberpunk Froum » (fond noir
  bleuté, accents cyan, rouge et jaune, polices Orbitron, Rajdhani et
  Share Tech Mono). Les polices sont stockées dans assets/fonts/ : aucune
  connexion Internet n'est nécessaire. Le thème reste lisible avec les
  réglages Firefox clair comme sombre, et les animations sont réduites si
  « Réduire les animations » est activé dans Firefox.
- Aucune donnée saisie n'est interprétée comme du HTML : les caractères
  spéciaux sont affichés littéralement.


10. DÉPANNAGE
-------------

- « JavaScript est nécessaire » : autorisez JavaScript pour les fichiers
  locaux, ou vérifiez que vous avez bien ouvert index.html.
- La base semble vide après un changement de Firefox : vérifiez que vous
  utilisez le même profil Firefox et la même copie du dossier. Sinon,
  importez votre fichier todo-sauvegarde.json.
- Un import est refusé : lisez le message affiché (fichier tronqué, autre
  application, version plus récente, référence manquante, date incohérente,
  fichier trop volumineux). La base actuelle reste intacte.
- Pour repartir de zéro : « Effacer toutes les données » dans les paramètres,
  ou supprimez la base todo-locale-db dans les données de site de Firefox.


11. REMARQUES DE VERSION
------------------------

- Version 1 de Carnet, habillée du thème « Cyberpunk Froum » (polices
  Orbitron, Rajdhani et Share Tech Mono sous licence SIL Open Font License,
  voir assets/fonts/OFL-*.txt).
- Tests fonctionnels automatisés réalisés en file:// avec Firefox 162.0
  (mode sans interface, WebDriver BiDi) : création, édition, dates de
  réalisation, réorganisation clavier et glisser-déposer, recherche et
  filtres, tags, export, import valide et invalide, effacement, persistance
  après redémarrage, synchronisation entre onglets, graphique d'activité
  (calcul, mise à jour au cochage/décochage, mobile), affichage mobile,
  captures du thème Cyberpunk Froum (bureau, dialogues, mobile). La recette
  finale reste à rejouer sur Firefox 140.7 ESR.
