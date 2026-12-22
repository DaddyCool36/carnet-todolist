(function (global) {
  'use strict';

  const Config = global.Todo.Config;
  const State = global.Todo.State;
  const LIMITS = Config.LIMITS;

  const TAG_COLOR_NAMES = [
    'Rouge', 'Orange', 'Ambre', 'Vert', 'Émeraude',
    'Bleu', 'Indigo', 'Violet', 'Rose', 'Gris'
  ];

  const ICONS = {
    dashboard: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.8"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.8"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.8"/>',
    tasks: '<path d="M3.5 6.5 5 8l2.5-2.7M3.5 12.5 5 14l2.5-2.7M3.5 18.5 5 20l2.5-2.7M11 6.5h9.5M11 12.5h9.5M11 18.5h9.5"/>',
    tag: '<path d="M20.4 13.4 13.4 20.4a2 2 0 0 1-2.8 0L3 12.8V3h9.8l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.6" cy="7.6" r="1.4"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4.2-4.2"/>',
    settings: '<path d="M4 7h8M16 7h4M4 12h2M10 12h10M4 17h11M19 17h1"/><circle cx="14" cy="7" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    grip: '<circle cx="9" cy="6" r="1.35" fill="currentColor" stroke="none"/><circle cx="15" cy="6" r="1.35" fill="currentColor" stroke="none"/><circle cx="9" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="15" cy="12" r="1.35" fill="currentColor" stroke="none"/><circle cx="9" cy="18" r="1.35" fill="currentColor" stroke="none"/><circle cx="15" cy="18" r="1.35" fill="currentColor" stroke="none"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
    trash: '<path d="M3.5 6.5h17M9 6.5V4.2h6v2.3M18.5 6.5l-1 13.2h-11l-1-13.2M10 10.8v5.2M14 10.8v5.2"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    check: '<path d="m5 12.5 4.3 4.3L19 7"/>',
    checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.2 12.4 2.7 2.7 5-5.3"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 1.9"/>',
    inbox: '<path d="M4 13h4l1.6 2.6h4.8L16 13h4"/><path d="M5.2 5h13.6l2.2 7v5.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5V12Z"/>',
    list: '<rect x="4" y="3.5" width="16" height="17" rx="2.5"/><path d="M8 8.5h8M8 12h8M8 15.5h5"/>',
    folder: '<path d="M3 7.5A2.5 2.5 0 0 1 5.5 5h3.7l2 2.2h7.3A2.5 2.5 0 0 1 21 9.7v7.8a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 17.5Z"/>',
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
    alert: '<path d="M12 8v5M12 17h.01"/><path d="M10.3 3.9 2.6 17.3A1.8 1.8 0 0 0 4.2 20h15.6a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a2 2 0 0 0-3.4 0Z"/>',
    arrowRight: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
    upload: '<path d="M12 16V5M7.5 9.5 12 5l4.5 4.5M5 20h14"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>'
  };

  const ESCAPES = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };

  const DATE_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long',
    timeStyle: 'short'
  });

  const DAY_FORMATTER = new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'long'
  });

  const MONTH_SHORT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const ACTIVITY_DAYS = 365;
  const ACTIVITY_WEEKS = 53;

  function h(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (character) {
      return ESCAPES[character];
    });
  }

  function icon(name, extraClass) {
    return '<svg class="icon' + (extraClass ? ' ' + extraClass : '') +
      '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + (ICONS[name] || '') + '</svg>';
  }

  function plural(count, singular, pluralForm) {
    return count > 1 ? pluralForm : singular;
  }

  function countLabel(count, singular, pluralForm) {
    return count + ' ' + plural(count, singular, pluralForm || singular + 's');
  }

  function formatDateTime(iso) {
    const date = new Date(iso);
    if (!Number.isFinite(date.getTime())) { return 'date inconnue'; }
    return DATE_FORMATTER.format(date);
  }

  function normalizeText(value) {
    return String(value || '')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
  }

  function initialOf(name) {
    const characters = Array.from(String(name || '').trim());
    return (characters[0] || '?').toLocaleUpperCase('fr');
  }

  function buildListColorMap(lists) {
    const map = new Map();
    lists.forEach(function (list, index) {
      map.set(list.id, Config.LIST_COLORS[index % Config.LIST_COLORS.length]);
    });
    return map;
  }

  function viewHead(options) {
    return '<header class="view-head">' +
      '<div class="view-head-text">' +
        (options.eyebrow ? '<p class="eyebrow">' + h(options.eyebrow) + '</p>' : '') +
        '<h1 class="view-title" id="view-title" tabindex="-1">' + (options.titleHtml || h(options.title)) + '</h1>' +
        (options.description ? '<p class="view-desc">' + h(options.description) + '</p>' : '') +
      '</div>' +
      (options.actions ? '<div class="view-actions">' + options.actions + '</div>' : '') +
    '</header>';
  }

  function renderEmptyState(options) {
    return '<div class="empty-state' + (options.compact ? ' empty-state-compact' : '') + ' card">' +
      '<span class="empty-icon" aria-hidden="true">' + icon(options.iconName || 'inbox') + '</span>' +
      '<h2>' + h(options.title) + '</h2>' +
      '<p>' + h(options.text) + '</p>' +
      (options.actions ? '<div class="empty-actions">' + options.actions + '</div>' : '') +
    '</div>';
  }

  function renderShell() {
    return (
      '<div class="sidebar-backdrop" data-action="close-nav" aria-hidden="true"></div>' +
      '<aside class="sidebar" id="sidebar" aria-label="Navigation latérale">' +
        '<div class="brand-row">' +
          '<a class="brand" href="#/tableau" aria-label="Carnet, aller au tableau de bord">' +
            '<span class="brand-mark" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg>' +
            '</span>' +
            '<span class="brand-text"><span class="brand-name">Carnet</span><span class="brand-sub">Listes &amp; tâches locales</span></span>' +
          '</a>' +
          '<button type="button" class="icon-btn sidebar-close" data-action="close-nav" aria-label="Fermer le menu">' + icon('x') + '</button>' +
        '</div>' +
        '<nav class="nav" aria-label="Navigation principale">' +
          '<p class="nav-label">Espace de travail</p>' +
          '<a class="nav-link" data-nav="dashboard" href="#/tableau">' + icon('dashboard') + '<span>Tableau de bord</span></a>' +
          '<a class="nav-link" data-nav="tasks" href="#/taches">' + icon('tasks') + '<span>Toutes les tâches</span></a>' +
          '<a class="nav-link" data-nav="tags" href="#/tags">' + icon('tag') + '<span>Tags</span></a>' +
          '<a class="nav-link" data-nav="search" href="#/recherche">' + icon('search') + '<span>Recherche et filtres</span></a>' +
          '<div class="nav-label nav-label-lists"><span>Mes listes</span>' +
            '<button type="button" class="nav-add" data-action="new-list" aria-label="Nouvelle liste" title="Nouvelle liste">' + icon('plus') + '</button>' +
          '</div>' +
          '<div class="sidebar-lists" id="sidebar-lists"></div>' +
        '</nav>' +
        '<div class="sidebar-foot">' +
          '<p class="sidebar-foot-main"><span class="local-dot" aria-hidden="true"></span>100 % local · IndexedDB</p>' +
          '<p class="sidebar-foot-sub">Aucune donnée ne quitte ce Firefox.</p>' +
          '<a class="nav-link nav-link-settings" data-nav="settings" href="#/parametres">' + icon('settings') + '<span>Paramètres et sauvegardes</span></a>' +
        '</div>' +
      '</aside>' +
      '<div class="workspace">' +
        '<header class="mobile-bar">' +
          '<button type="button" class="icon-btn" id="nav-toggle" data-action="toggle-nav" aria-label="Ouvrir le menu" aria-controls="sidebar" aria-expanded="false">' + icon('menu') + '</button>' +
          '<a class="brand brand-mobile" href="#/tableau" aria-label="Carnet, aller au tableau de bord">' +
            '<span class="brand-mark brand-mark-small" aria-hidden="true">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.2 4.2L19 6.8"/></svg>' +
            '</span>' +
            '<span class="brand-name">Carnet</span>' +
          '</a>' +
          '<button type="button" class="icon-btn" data-action="new-task" aria-label="Nouvelle tâche" title="Nouvelle tâche">' + icon('plus') + '</button>' +
        '</header>' +
        '<main id="main" class="main" tabindex="-1"></main>' +
      '</div>'
    );
  }

  function renderSidebarLists(lists, activeListId) {
    if (!lists.length) {
      return '<p class="sidebar-empty">Aucune liste pour l’instant.</p>';
    }
    return lists.map(function (list, index) {
      const color = Config.LIST_COLORS[index % Config.LIST_COLORS.length];
      const pending = State.getTasksForList(list.id).filter(function (task) { return !task.fait; }).length;
      const active = list.id === activeListId;
      return '<a class="sidebar-list-link' + (active ? ' is-active' : '') + '" href="#/liste/' + encodeURIComponent(list.id) + '"' +
        ' data-sidebar-list-id="' + h(list.id) + '"' + (active ? ' aria-current="page"' : '') + ' title="' + h(list.name) + '">' +
        '<span class="sidebar-list-dot" style="--list-color:' + color + '" aria-hidden="true">' + h(initialOf(list.name)) + '</span>' +
        '<span class="sidebar-list-name">' + h(list.name) + '</span>' +
        (pending ? '<span class="sidebar-list-count" aria-label="' + pending + ' à faire">' + pending + '</span>' : '') +
      '</a>';
    }).join('');
  }

  function renderTagChip(tag) {
    return '<span class="tag-chip" style="--tag-color:' + tag.color + '">' +
      '<span class="tag-dot" aria-hidden="true"></span>' + h(tag.name) +
    '</span>';
  }

  function renderTaskRow(task, options) {
    const opts = options || {};
    const palette = opts.palette || new Map();
    const tags = task.tagIds.map(function (tagId) { return State.getTag(tagId); }).filter(Boolean);
    const list = opts.showList ? State.getList(task.listId) : null;
    const doneAttribute = task.fait ? 'true' : 'false';
    const title = task.title;
    const descriptionText = task.description.trim();
    const descriptionPreview = descriptionText.length > 280
      ? descriptionText.slice(0, 280).trimEnd() + '…'
      : descriptionText;

    const metaParts = [];
    if (list) {
      const listColor = palette.get(list.id) || Config.LIST_COLORS[0];
      metaParts.push(
        '<span class="task-list-badge"><span class="mini-dot" style="--list-color:' + listColor + '" aria-hidden="true"></span>' +
        h(list.name) + '</span>'
      );
    }
    tags.forEach(function (tag) { metaParts.push(renderTagChip(tag)); });
    if (task.fait && task.doneAt) {
      metaParts.push(
        '<span class="done-date">' + icon('checkCircle') +
        '<span>Terminée le ' + h(formatDateTime(task.doneAt)) + '</span></span>'
      );
    }

    const dragHandle = opts.drag
      ? '<button type="button" class="drag-handle" draggable="true" data-drag="task" data-id="' + h(task.id) +
        '" data-list-id="' + h(task.listId) + '" data-done="' + doneAttribute + '" aria-label="' +
        h('Déplacer la tâche « ' + title + ' »') + '" title="Glisser pour déplacer · Alt + ↑/↓ au clavier">' +
        icon('grip') + '</button>'
      : '';

    return '<article class="task-row' + (task.fait ? ' is-done' : '') + '" data-task-id="' + h(task.id) +
      '" data-list-id="' + h(task.listId) + '" data-done="' + doneAttribute + '">' +
      dragHandle +
      '<input class="task-check" type="checkbox" data-toggle-task data-id="' + h(task.id) + '"' +
        (task.fait ? ' checked' : '') + ' aria-label="' +
        h((task.fait ? 'Marquer comme à faire' : 'Marquer comme terminée') + ' : ' + title) + '">' +
      '<div class="task-body">' +
        '<button type="button" class="task-title-btn" data-action="edit-task" data-id="' + h(task.id) + '" title="Modifier la tâche">' +
          h(title) + '</button>' +
        (descriptionPreview ? '<p class="task-desc">' + h(descriptionPreview) + '</p>' : '') +
        (metaParts.length ? '<div class="task-meta">' + metaParts.join('') + '</div>' : '') +
      '</div>' +
      '<div class="task-actions">' +
        '<button type="button" class="icon-btn icon-btn-small icon-btn-danger" data-action="delete-task" data-id="' + h(task.id) +
        '" aria-label="' + h('Supprimer la tâche « ' + title + ' »') + '" title="Supprimer">' + icon('trash') + '</button>' +
      '</div>' +
    '</article>';
  }

  function renderListCard(list, color) {
    const tasks = State.getTasksForList(list.id);
    const done = tasks.filter(function (task) { return task.fait; }).length;
    const pending = tasks.length - done;
    const rate = tasks.length ? Math.round((done * 100) / tasks.length) : 0;

    return '<article class="list-card card" data-list-id="' + h(list.id) + '" style="--list-color:' + color + '">' +
      '<header class="list-card-head">' +
        '<span class="list-badge" aria-hidden="true">' + h(initialOf(list.name)) + '</span>' +
        '<div class="list-card-title">' +
          '<h3><a href="#/liste/' + encodeURIComponent(list.id) + '" class="list-link" data-list-link data-list-id="' +
            h(list.id) + '">' + h(list.name) + '</a></h3>' +
          '<p>' + (tasks.length ? pending + ' à faire · ' + countLabel(done, 'terminée', 'terminées') : 'Aucune tâche') + '</p>' +
        '</div>' +
        '<button type="button" class="drag-handle" draggable="true" data-drag="list" data-id="' + h(list.id) +
          '" aria-label="' + h('Déplacer la liste « ' + list.name + ' »') +
          '" title="Glisser pour déplacer · Alt + flèches au clavier">' + icon('grip') + '</button>' +
      '</header>' +
      '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + rate +
        '" aria-label="' + h('Progression de la liste « ' + list.name + ' »') + '"><span style="width:' + rate + '%"></span></div>' +
      '<p class="list-card-meta">' +
        (tasks.length
          ? done + ' ' + plural(done, 'terminée', 'terminées') + ' sur ' + tasks.length
          : 'Ajoutez une tâche pour démarrer.') +
      '</p>' +
      '<form class="quick-add quick-add-card" data-quick-add data-list-id="' + h(list.id) + '" novalidate>' +
        '<input type="text" name="title" maxlength="' + LIMITS.taskTitle + '" autocomplete="off" placeholder="Ajouter une tâche…" aria-label="' +
          h('Ajouter une tâche à la liste « ' + list.name + ' »') + '" data-quick-input>' +
        '<button type="submit" class="quick-add-btn" aria-label="' + h('Ajouter à la liste « ' + list.name + ' »') +
          '" title="Ajouter">' + icon('plus') + '</button>' +
      '</form>' +
      '<footer class="list-card-actions">' +
        '<a class="text-link" href="#/liste/' + encodeURIComponent(list.id) + '"><span>Ouvrir la liste</span>' + icon('arrowRight') + '</a>' +
        '<div class="card-tools">' +
          '<button type="button" class="icon-btn icon-btn-small" data-action="edit-list" data-id="' + h(list.id) +
            '" aria-label="' + h('Renommer la liste « ' + list.name + ' »') + '" title="Renommer">' + icon('pencil') + '</button>' +
          '<button type="button" class="icon-btn icon-btn-small icon-btn-danger" data-action="delete-list" data-id="' + h(list.id) +
            '" aria-label="' + h('Supprimer la liste « ' + list.name + ' »') + '" title="Supprimer">' + icon('trash') + '</button>' +
        '</div>' +
      '</footer>' +
    '</article>';
  }

  function startOfLocalDay(date) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  function addLocalDays(date, days) {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
  }

  function localDayKey(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  /* Regroupe les tâches terminées par jour local sur les 12 derniers mois.
     Retourne 53 semaines de 7 cases (lundi → dimanche), la dernière colonne
     correspondant à la semaine en cours. */
  function buildActivityHeatmap(tasks, referenceDate) {
    const base = referenceDate instanceof Date && Number.isFinite(referenceDate.getTime()) ? referenceDate : new Date();
    const today = startOfLocalDay(base);
    const startDate = addLocalDays(today, -(ACTIVITY_DAYS - 1));
    const startWeekday = (startDate.getDay() + 6) % 7;
    const gridStart = addLocalDays(startDate, -startWeekday);

    const counts = new Map();
    (tasks || []).forEach(function (task) {
      if (!task || task.fait !== true || typeof task.doneAt !== 'string') { return; }
      const done = new Date(task.doneAt);
      if (!Number.isFinite(done.getTime())) { return; }
      const key = localDayKey(done);
      counts.set(key, (counts.get(key) || 0) + 1);
    });

    const weeks = [];
    const monthLabels = [];
    let total = 0;
    let activeDays = 0;
    let maxCount = 0;
    let best = null;

    for (let weekIndex = 0; weekIndex < ACTIVITY_WEEKS; weekIndex += 1) {
      const week = [];
      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        const date = addLocalDays(gridStart, weekIndex * 7 + dayIndex);
        const inRange = date >= startDate && date <= today;
        const key = localDayKey(date);
        const count = inRange ? (counts.get(key) || 0) : 0;
        if (inRange) {
          total += count;
          if (count > 0) {
            activeDays += 1;
            if (count > maxCount) { maxCount = count; }
            if (!best || count > best.count) { best = { key: key, date: date, count: count }; }
          }
        }
        week.push({ key: key, date: date, count: count, inRange: inRange, level: 0 });
      }
      weeks.push(week);

      let label = '';
      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        if (week[dayIndex].inRange && week[dayIndex].date.getDate() === 1) {
          label = MONTH_SHORT[week[dayIndex].date.getMonth()];
          break;
        }
      }
      monthLabels.push(label);
    }

    if (!monthLabels[0]) {
      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        if (weeks[0][dayIndex].inRange) {
          monthLabels[0] = MONTH_SHORT[weeks[0][dayIndex].date.getMonth()];
          break;
        }
      }
    }

    weeks.forEach(function (week) {
      week.forEach(function (cell) {
        if (!cell.inRange) { cell.level = 0; return; }
        cell.level = cell.count === 0 ? 0 : Math.max(1, Math.ceil((cell.count / maxCount) * 4));
      });
    });

    return {
      weeks: weeks,
      monthLabels: monthLabels,
      total: total,
      activeDays: activeDays,
      maxCount: maxCount,
      best: best,
      startDate: startDate,
      endDate: today
    };
  }

  function renderActivityHeatmap(tasks, referenceDate) {
    const activity = buildActivityHeatmap(tasks, referenceDate);
    const totalLabel = countLabel(activity.total, 'tâche terminée', 'tâches terminées');
    const activeDaysLabel = countLabel(activity.activeDays, 'jour actif', 'jours actifs');
    const bestText = activity.best
      ? 'Meilleur jour : ' + activity.best.count + ' ' + plural(activity.best.count, 'tâche', 'tâches') +
        ' le ' + DAY_FORMATTER.format(activity.best.date)
      : 'Aucune tâche terminée sur la période';

    const cellsHtml = activity.weeks.map(function (week) {
      return week.map(function (cell) {
        if (!cell.inRange) {
          return '<span class="heatmap-cell is-outside" aria-hidden="true"></span>';
        }
        const label = DAY_FORMATTER.format(cell.date) + ' : ' + countLabel(cell.count, 'tâche terminée', 'tâches terminées');
        return '<span class="heatmap-cell heatmap-level-' + cell.level + '" data-date="' + h(cell.key) +
          '" data-count="' + cell.count + '" title="' + h(label) + '"></span>';
      }).join('');
    }).join('');

    const monthsHtml = activity.monthLabels.map(function (label) {
      return '<span>' + (label ? h(label) : '') + '</span>';
    }).join('');

    const weekdaysHtml = ['lun.', '', 'mer.', '', 'ven.', '', ''].map(function (label) {
      return '<span>' + h(label) + '</span>';
    }).join('');

    const ariaLabel = 'Graphique des tâches terminées par jour sur les 12 derniers mois : ' + totalLabel +
      ', ' + activeDaysLabel + '. Chaque case représente une journée ; plus la couleur est intense, plus de tâches ont été terminées ce jour-là.';

    return (
      '<section class="dashboard-activity" aria-labelledby="activity-title">' +
        '<div class="section-heading activity-heading">' +
          '<div>' +
            '<h2 class="section-heading-title" id="activity-title">Activité</h2>' +
            '<p class="section-heading-desc">Une case par jour : plus vous terminez de tâches, plus la case est lumineuse.</p>' +
          '</div>' +
        '</div>' +
        '<article class="activity-panel card">' +
          '<header class="activity-head">' +
            '<p class="activity-summary"><strong>' + activity.total + '</strong> ' +
              h(plural(activity.total, 'tâche terminée', 'tâches terminées')) + ' au cours des 12 derniers mois</p>' +
            '<p class="activity-meta">' + h(activeDaysLabel) + ' · ' + h(bestText) + '</p>' +
          '</header>' +
          '<div class="heatmap-scroll" role="region" aria-label="Graphique d’activité sur les 12 derniers mois">' +
            '<figure class="heatmap" role="img" aria-label="' + h(ariaLabel) + '">' +
              '<div class="heatmap-months" aria-hidden="true">' +
                '<span class="heatmap-months-spacer"></span>' +
                '<div class="heatmap-month-labels">' + monthsHtml + '</div>' +
              '</div>' +
              '<div class="heatmap-body">' +
                '<div class="heatmap-weekdays" aria-hidden="true">' + weekdaysHtml + '</div>' +
                '<div class="heatmap-grid" aria-hidden="true">' + cellsHtml + '</div>' +
              '</div>' +
            '</figure>' +
          '</div>' +
          '<footer class="heatmap-foot">' +
            '<p class="heatmap-note">Chaque case correspond à un jour ; les tâches comptées sont celles actuellement marquées comme terminées, à leur date de réalisation.</p>' +
            '<div class="heatmap-legend" aria-hidden="true">' +
              '<span>Moins</span>' +
              '<span class="heatmap-cell heatmap-level-0"></span>' +
              '<span class="heatmap-cell heatmap-level-1"></span>' +
              '<span class="heatmap-cell heatmap-level-2"></span>' +
              '<span class="heatmap-cell heatmap-level-3"></span>' +
              '<span class="heatmap-cell heatmap-level-4"></span>' +
              '<span>Plus</span>' +
            '</div>' +
          '</footer>' +
        '</article>' +
      '</section>'
    );
  }

  function renderDashboard() {
    const stats = State.getStats();
    const lists = State.getLists();
    const colors = buildListColorMap(lists);
    const rate = stats.taskCount ? Math.round((stats.doneCount * 100) / stats.taskCount) : 0;

    const head = viewHead({
      eyebrow: 'Vue d’ensemble',
      title: 'Tableau de bord',
      description: stats.taskCount
        ? countLabel(stats.pendingCount, 'tâche') + ' à faire, ' + countLabel(stats.doneCount, 'terminée', 'terminées') +
          ' sur ' + countLabel(stats.taskCount, 'tâche') + ' au total.'
        : 'Créez vos listes, ajoutez vos tâches et avancez à votre rythme.',
      actions: '<button type="button" class="btn btn-primary" data-action="new-list">' + icon('plus') +
        '<span>Nouvelle liste</span></button>'
    });

    const statsHtml =
      '<section class="stats-grid" aria-label="Statistiques globales">' +
        '<article class="stat-card card">' +
          '<span class="stat-icon" aria-hidden="true">' + icon('list') + '</span>' +
          '<p class="stat-label">Listes</p>' +
          '<p class="stat-value">' + stats.listCount + '</p>' +
          '<p class="stat-detail">pour organiser vos tâches</p>' +
        '</article>' +
        '<article class="stat-card card">' +
          '<span class="stat-icon" aria-hidden="true">' + icon('clock') + '</span>' +
          '<p class="stat-label">À faire</p>' +
          '<p class="stat-value">' + stats.pendingCount + '</p>' +
          '<p class="stat-detail">tâches en attente</p>' +
        '</article>' +
        '<article class="stat-card card">' +
          '<span class="stat-icon stat-icon-done" aria-hidden="true">' + icon('checkCircle') + '</span>' +
          '<p class="stat-label">Terminées</p>' +
          '<p class="stat-value">' + stats.doneCount + '</p>' +
          '<p class="stat-detail">tâches accomplies</p>' +
        '</article>' +
        '<article class="stat-card stat-card-progress card">' +
          '<div class="stat-progress-head">' +
            '<div><p class="stat-label">Progression</p><p class="stat-value">' + rate + ' %</p></div>' +
            '<span class="stat-icon" aria-hidden="true">' + icon('dashboard') + '</span>' +
          '</div>' +
          '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + rate +
            '" aria-label="Progression globale"><span style="width:' + rate + '%"></span></div>' +
          '<p class="stat-detail">' +
            (stats.taskCount
              ? stats.doneCount + ' ' + plural(stats.doneCount, 'terminée', 'terminées') + ' sur ' + stats.taskCount
              : 'Aucune tâche pour l’instant') +
          '</p>' +
        '</article>' +
      '</section>';

    let listsHtml;
    if (!lists.length) {
      listsHtml = renderEmptyState({
        iconName: 'inbox',
        title: 'Votre carnet est encore vierge',
        text: 'Créez une première liste pour y ranger vos tâches : courses, projet, maison… Vous pourrez en ajouter autant que vous voulez.',
        actions: '<button type="button" class="btn btn-primary" data-action="new-list">' + icon('plus') +
          '<span>Créer une première liste</span></button>'
      });
    } else {
      const cards = lists.map(function (list) { return renderListCard(list, colors.get(list.id)); }).join('');
      listsHtml =
        '<div class="section-heading">' +
          '<div>' +
            '<h2 class="section-heading-title">Mes listes</h2>' +
            '<p class="section-heading-desc">' +
              (lists.length > 1
                ? 'Glissez les cartes pour les réordonner, ou utilisez Alt + flèches sur leur poignée.'
                : 'Vos listes sont indépendantes : organisez-les comme vous le souhaitez.') +
            '</p>' +
          '</div>' +
        '</div>' +
        '<div class="list-grid">' + cards + '</div>';
    }

    const activityHtml = renderActivityHeatmap(State.getAllTasksOrdered());

    return head + statsHtml + activityHtml + '<section class="dashboard-lists" aria-label="Mes listes">' + listsHtml + '</section>';
  }

  function renderListTaskSection(listId, section, tasks, colors, emptyText) {
    const isDone = section === 'done';
    const title = isDone ? 'Terminées' : 'À faire';
    const rows = tasks.map(function (task) {
      return renderTaskRow(task, { drag: true, palette: colors });
    }).join('');

    return '<section class="task-section" data-task-section="' + section + '" aria-label="' + title + '">' +
      '<div class="section-head">' +
        '<h2 class="section-title">' + title + '<span class="count-pill">' + tasks.length + '</span></h2>' +
        (tasks.length > 1
          ? '<p class="section-hint">' + icon('grip') + '<span>Glisser pour réordonner</span></p>'
          : '') +
      '</div>' +
      (tasks.length
        ? '<div class="task-list card" data-task-list="' + h(listId) + '">' + rows + '</div>'
        : '<p class="section-empty">' + h(emptyText) + '</p>') +
    '</section>';
  }

  function renderListView(list) {
    const lists = State.getLists();
    const colors = buildListColorMap(lists);
    const color = colors.get(list.id) || Config.LIST_COLORS[0];
    const tasks = State.getTasksForList(list.id);
    const pending = tasks.filter(function (task) { return !task.fait; });
    const done = tasks.filter(function (task) { return task.fait; });

    const head = viewHead({
      eyebrow: 'Liste',
      titleHtml: '<span class="title-badge" style="--list-color:' + color + '" aria-hidden="true">' + h(initialOf(list.name)) +
        '</span><span>' + h(list.name) + '</span>',
      description: tasks.length
        ? pending.length + ' à faire · ' + countLabel(done.length, 'terminée', 'terminées') + ' sur ' + countLabel(tasks.length, 'tâche')
        : 'Aucune tâche pour le moment.',
      actions:
        '<button type="button" class="btn btn-secondary" data-action="edit-list" data-id="' + h(list.id) + '">' +
          icon('pencil') + '<span>Renommer</span></button>' +
        '<button type="button" class="btn btn-danger-ghost" data-action="delete-list" data-id="' + h(list.id) + '">' +
          icon('trash') + '<span>Supprimer</span></button>'
    });

    const quickAdd =
      '<form class="quick-add-panel card" data-quick-add data-list-id="' + h(list.id) + '" novalidate>' +
        '<span class="quick-add-panel-icon" aria-hidden="true">' + icon('plus') + '</span>' +
        '<input type="text" name="title" maxlength="' + LIMITS.taskTitle + '" autocomplete="off" placeholder="Ajouter une tâche à cette liste…" aria-label="' +
          h('Ajouter une tâche à la liste « ' + list.name + ' »') + '" data-quick-input>' +
        '<button type="submit" class="btn btn-primary"><span>Ajouter</span></button>' +
      '</form>' +
      '<p class="quick-add-hint">Appuyez sur Entrée pour ajouter. Ouvrez ensuite la tâche pour rédiger une description ou choisir des tags.</p>';

    let body;
    if (!tasks.length) {
      body = renderEmptyState({
        iconName: 'inbox',
        title: 'Cette liste est vide',
        text: 'Ajoutez une première tâche avec le champ ci-dessus. Cliquez ensuite sur son titre pour la détailler, la taguer ou la déplacer.',
        compact: true
      });
    } else {
      body =
        renderListTaskSection(
          list.id,
          'pending',
          pending,
          colors,
          'Aucune tâche à faire : tout est à jour dans cette liste.'
        ) +
        (done.length
          ? renderListTaskSection(list.id, 'done', done, colors, '')
          : '');
    }

    return head + quickAdd + '<div class="list-view-body">' + body + '</div>';
  }

  function renderTasksView() {
    const lists = State.getLists();
    const colors = buildListColorMap(lists);
    const stats = State.getStats();
    const groups = lists.map(function (list) {
      return { list: list, tasks: State.getTasksForList(list.id) };
    }).filter(function (group) { return group.tasks.length > 0; });

    const head = viewHead({
      eyebrow: 'Toutes les listes',
      title: 'Toutes les tâches',
      description: stats.taskCount
        ? countLabel(stats.taskCount, 'tâche répartie', 'tâches réparties') + ' dans ' + countLabel(groups.length, 'liste') + '.'
        : 'Retrouvez ici toutes vos tâches, liste par liste.',
      actions: lists.length
        ? '<button type="button" class="btn btn-primary" data-action="new-task">' + icon('plus') + '<span>Nouvelle tâche</span></button>'
        : ''
    });

    if (!lists.length) {
      return head + renderEmptyState({
        iconName: 'folder',
        title: 'Aucune liste pour l’instant',
        text: 'Les tâches se rangent dans des listes indépendantes. Créez votre première liste pour commencer.',
        actions: '<button type="button" class="btn btn-primary" data-action="new-list">' + icon('plus') +
          '<span>Créer une liste</span></button>'
      });
    }

    if (!groups.length) {
      return head + renderEmptyState({
        iconName: 'inbox',
        title: 'Aucune tâche pour l’instant',
        text: 'Ajoutez une tâche et choisissez la liste à laquelle elle appartient. Vous pourrez ensuite la retrouver ici.',
        actions: '<button type="button" class="btn btn-primary" data-action="new-task">' + icon('plus') +
          '<span>Nouvelle tâche</span></button>'
      });
    }

    const groupHtml = groups.map(function (group) {
      const pending = group.tasks.filter(function (task) { return !task.fait; });
      const done = group.tasks.filter(function (task) { return task.fait; });
      const ordered = pending.concat(done);
      return '<section class="task-group" aria-label="' + h('Liste ' + group.list.name) + '">' +
        '<header class="group-head">' +
          '<div class="group-head-main">' +
            '<span class="list-badge list-badge-small" style="--list-color:' + colors.get(group.list.id) + '" aria-hidden="true">' +
              h(initialOf(group.list.name)) + '</span>' +
            '<h2 class="group-title"><a href="#/liste/' + encodeURIComponent(group.list.id) + '">' + h(group.list.name) + '</a></h2>' +
            '<span class="group-counts">' + pending.length + ' à faire · ' + countLabel(done.length, 'terminée', 'terminées') + '</span>' +
          '</div>' +
          '<a class="text-link" href="#/liste/' + encodeURIComponent(group.list.id) + '"><span>Ouvrir</span>' + icon('arrowRight') + '</a>' +
        '</header>' +
        '<div class="task-list card">' +
          ordered.map(function (task) { return renderTaskRow(task, { palette: colors, showList: false }); }).join('') +
        '</div>' +
      '</section>';
    }).join('');

    return head + '<div class="task-groups">' + groupHtml + '</div>';
  }

  function renderTagsView() {
    const tags = State.getTags();
    const counts = new Map();
    tags.forEach(function (tag) {
      counts.set(tag.id, { total: 0, pending: 0, done: 0 });
    });
    State.getAllTasksOrdered().forEach(function (task) {
      task.tagIds.forEach(function (tagId) {
        const item = counts.get(tagId);
        if (item) {
          item.total += 1;
          if (task.fait) { item.done += 1; } else { item.pending += 1; }
        }
      });
    });

    const head = viewHead({
      eyebrow: 'Organisation',
      title: 'Tags',
      description: 'Regroupez vos tâches avec des tags colorés, utilisables dans toutes les listes.',
      actions: '<button type="button" class="btn btn-primary" data-action="new-tag">' + icon('plus') +
        '<span>Nouveau tag</span></button>'
    });

    if (!tags.length) {
      return head + renderEmptyState({
        iconName: 'tag',
        title: 'Aucun tag pour le moment',
        text: 'Créez un tag pour classer vos tâches par thème, lieu ou priorité. Vous pourrez l’ajouter à chaque tâche, dans n’importe quelle liste.',
        actions: '<button type="button" class="btn btn-primary" data-action="new-tag">' + icon('plus') +
          '<span>Créer un premier tag</span></button>'
      });
    }

    const cards = tags.map(function (tag) {
      const item = counts.get(tag.id);
      return '<article class="tag-card card" style="--tag-color:' + tag.color + '">' +
        '<div class="tag-card-head">' +
          '<button type="button" class="tag-card-name" data-action="filter-tag" data-id="' + h(tag.id) + '" data-tag-link' +
            ' title="' + h('Voir les tâches avec le tag « ' + tag.name + ' »') + '">' +
            '<span class="tag-swatch" aria-hidden="true"></span><span>' + h(tag.name) + '</span>' +
          '</button>' +
          '<div class="card-tools">' +
            '<button type="button" class="icon-btn icon-btn-small" data-action="edit-tag" data-id="' + h(tag.id) +
              '" aria-label="' + h('Modifier le tag « ' + tag.name + ' »') + '" title="Modifier">' + icon('pencil') + '</button>' +
            '<button type="button" class="icon-btn icon-btn-small icon-btn-danger" data-action="delete-tag" data-id="' + h(tag.id) +
              '" aria-label="' + h('Supprimer le tag « ' + tag.name + ' »') + '" title="Supprimer">' + icon('trash') + '</button>' +
          '</div>' +
        '</div>' +
        '<p class="tag-card-count">' + countLabel(item.total, 'tâche') + '</p>' +
        '<p class="tag-card-detail">' +
          (item.total
            ? item.pending + ' à faire · ' + countLabel(item.done, 'terminée', 'terminées')
            : 'Aucune tâche associée') +
        '</p>' +
        '<button type="button" class="text-link text-link-button" data-action="filter-tag" data-id="' + h(tag.id) + '">' +
          '<span>Voir les tâches</span>' + icon('arrowRight') + '</button>' +
      '</article>';
    }).join('');

    return head + '<div class="tag-grid">' + cards + '</div>';
  }

  function renderSearchView(filters) {
    const lists = State.getLists();
    const tags = State.getTags();

    const listOptions = '<option value="">Toutes les listes</option>' + lists.map(function (list) {
      return '<option value="' + h(list.id) + '"' + (filters.listId === list.id ? ' selected' : '') + '>' + h(list.name) + '</option>';
    }).join('');

    const statusOptions = [
      ['', 'Tous les états'],
      ['pending', 'À faire'],
      ['done', 'Terminées']
    ].map(function (entry) {
      return '<option value="' + entry[0] + '"' + (filters.status === entry[0] ? ' selected' : '') + '>' + entry[1] + '</option>';
    }).join('');

    const sortOptions = [
      ['manual', 'Ordre des listes'],
      ['title', 'Titre (A → Z)'],
      ['recent', 'Terminées récemment']
    ].map(function (entry) {
      return '<option value="' + entry[0] + '"' + (filters.sort === entry[0] ? ' selected' : '') + '>' + entry[1] + '</option>';
    }).join('');

    const tagModeOptions = [
      ['any', 'Au moins un des tags'],
      ['all', 'Tous les tags sélectionnés']
    ].map(function (entry) {
      return '<option value="' + entry[0] + '"' + (filters.tagMode === entry[0] ? ' selected' : '') + '>' + entry[1] + '</option>';
    }).join('');

    const tagChips = tags.length
      ? tags.map(function (tag) {
          const active = filters.tagIds.indexOf(tag.id) !== -1;
          return '<button type="button" class="filter-chip' + (active ? ' is-active' : '') + '" data-filter-tag data-id="' +
            h(tag.id) + '" aria-pressed="' + (active ? 'true' : 'false') + '" style="--tag-color:' + tag.color + '">' +
            '<span class="tag-dot" aria-hidden="true"></span><span>' + h(tag.name) + '</span>' +
            '<span class="filter-chip-check" aria-hidden="true">' + icon('check') + '</span></button>';
        }).join('')
      : '<p class="muted small">Aucun tag créé pour le moment.</p>';

    const head = viewHead({
      eyebrow: 'Explorer',
      title: 'Recherche et filtres',
      description: 'Croisez la recherche plein texte, la liste, l’état et les tags pour retrouver vos tâches.'
    });

    const panel =
      '<section class="filter-panel card" aria-label="Critères de recherche et filtres">' +
        '<div class="search-row">' +
          '<label class="search-box" for="search-query">' +
            '<span class="sr-only">Rechercher dans les titres et les descriptions</span>' +
            icon('search') +
            '<input id="search-query" type="search" autocomplete="off" placeholder="Rechercher un titre ou une description…" value="' +
              h(filters.query) + '">' +
          '</label>' +
          '<button type="button" class="btn btn-ghost" id="reset-filters" data-action="reset-filters">Réinitialiser</button>' +
        '</div>' +
        '<div class="filter-grid">' +
          '<label class="field" for="filter-list"><span class="field-label">Liste</span><select id="filter-list">' +
            listOptions + '</select></label>' +
          '<label class="field" for="filter-status"><span class="field-label">État</span><select id="filter-status">' +
            statusOptions + '</select></label>' +
          '<label class="field" for="filter-sort"><span class="field-label">Tri</span><select id="filter-sort">' +
            sortOptions + '</select></label>' +
          '<label class="field" id="filter-tag-mode-field" for="filter-tag-mode"' + (tags.length ? '' : ' hidden') +
            '><span class="field-label">Combinaison des tags</span><select id="filter-tag-mode"' +
            (filters.tagIds.length < 2 ? ' disabled' : '') + '>' + tagModeOptions + '</select></label>' +
        '</div>' +
        '<fieldset class="filter-tags-field">' +
          '<legend class="field-label">Filtrer par tags</legend>' +
          '<div class="filter-chips">' + tagChips + '</div>' +
        '</fieldset>' +
      '</section>';

    return head + panel + '<div id="search-results" class="search-results"></div>';
  }

  function filterTasks(filters, sourceTasks) {
    const source = sourceTasks || State.getAllTasksOrdered();
    const order = new Map();
    source.forEach(function (task, index) { order.set(task.id, index); });

    const terms = normalizeText(filters.query || '').trim().split(/\s+/).filter(Boolean);
    const selectedTags = filters.tagIds || [];

    const result = source.filter(function (task) {
      if (filters.listId && task.listId !== filters.listId) { return false; }
      if (filters.status === 'pending' && task.fait) { return false; }
      if (filters.status === 'done' && !task.fait) { return false; }

      if (terms.length) {
        const haystack = normalizeText(task.title + '\n' + task.description);
        const matchesAll = terms.every(function (term) { return haystack.indexOf(term) !== -1; });
        if (!matchesAll) { return false; }
      }

      if (selectedTags.length) {
        if (filters.tagMode === 'all') {
          const hasAll = selectedTags.every(function (tagId) { return task.tagIds.indexOf(tagId) !== -1; });
          if (!hasAll) { return false; }
        } else {
          const hasAny = selectedTags.some(function (tagId) { return task.tagIds.indexOf(tagId) !== -1; });
          if (!hasAny) { return false; }
        }
      }
      return true;
    });

    if (filters.sort === 'title') {
      result.sort(function (a, b) {
        return a.title.localeCompare(b.title, 'fr', { sensitivity: 'base', numeric: true }) ||
          order.get(a.id) - order.get(b.id);
      });
    } else if (filters.sort === 'recent') {
      result.sort(function (a, b) {
        const aDone = a.fait && a.doneAt;
        const bDone = b.fait && b.doneAt;
        if (aDone && bDone) {
          return (Date.parse(b.doneAt) - Date.parse(a.doneAt)) || (order.get(a.id) - order.get(b.id));
        }
        if (aDone) { return -1; }
        if (bDone) { return 1; }
        return order.get(a.id) - order.get(b.id);
      });
    }

    return result;
  }

  function renderSearchResults(tasks, options) {
    const opts = options || {};
    const active = !!opts.active;
    const colors = buildListColorMap(State.getLists());
    const countText = active
      ? countLabel(tasks.length, 'tâche trouvée', 'tâches trouvées')
      : countLabel(tasks.length, 'tâche', 'tâches');

    let html = '<div class="results-head">' +
      '<p class="results-count" id="search-count" role="status">' + h(countText) + '</p>' +
      (active ? '<button type="button" class="text-link text-link-button" data-action="reset-filters">' +
        '<span>Effacer les filtres</span></button>' : '') +
    '</div>';

    if (!tasks.length) {
      html += renderEmptyState({
        iconName: 'search',
        title: 'Aucune tâche trouvée',
        text: active
          ? 'Essayez d’élargir votre recherche ou d’effacer certains filtres.'
          : 'Ajoutez une tâche à une liste pour la voir apparaître ici.',
        compact: true
      });
    } else {
      html += '<div class="task-list card">' +
        tasks.map(function (task) {
          return renderTaskRow(task, { palette: colors, showList: true });
        }).join('') +
      '</div>';
    }

    return html;
  }

  function renderSettingsView() {
    const stats = State.getStats();
    const empty = stats.listCount === 0 && stats.taskCount === 0 && stats.tagCount === 0;

    const head = viewHead({
      eyebrow: 'Configuration',
      title: 'Paramètres et sauvegardes',
      description: 'Exportez, restaurez et surveillez le stockage local de votre carnet.'
    });

    return head +
      '<div class="settings-grid">' +
        '<section class="card settings-card" aria-labelledby="settings-export-title">' +
          '<span class="settings-icon" aria-hidden="true">' + icon('download') + '</span>' +
          '<h2 id="settings-export-title">Exporter la sauvegarde</h2>' +
          '<p>Crée un fichier JSON unique avec toutes vos listes, tâches, tags et dates de réalisation. Il permet de conserver une copie hors de Firefox ou de retrouver vos données dans un autre profil Firefox, après une réinstallation ou sur un autre ordinateur.</p>' +
          '<p class="file-chip">' + icon('list') + '<span>Nom fixe : <code>' + h(Config.BACKUP_FILENAME) + '</code></span></p>' +
          '<button type="button" class="btn btn-primary" data-action="export-backup">' + icon('download') +
            '<span>Exporter la sauvegarde</span></button>' +
          '<p class="settings-note">Pour enregistrer directement dans le dossier de Carnet et remplacer la sauvegarde précédente, activez « Toujours demander où enregistrer les fichiers » dans Firefox, puis choisissez ce dossier et confirmez le remplacement. Aucun historique n’est conservé.</p>' +
        '</section>' +

        '<section class="card settings-card" aria-labelledby="settings-import-title">' +
          '<span class="settings-icon" aria-hidden="true">' + icon('upload') + '</span>' +
          '<h2 id="settings-import-title">Importer une sauvegarde</h2>' +
          '<p>Restaure une sauvegarde exportée par Carnet. Le contenu du fichier est d’abord vérifié, puis un aperçu vous est présenté avant toute modification.</p>' +
          '<p class="settings-strong">Remplacement complet uniquement : les données actuelles sont écrasées, sans fusion.</p>' +
          '<button type="button" class="btn btn-secondary" data-action="import-backup">' + icon('upload') +
            '<span>Choisir un fichier JSON…</span></button>' +
          '<p class="settings-note">Format accepté : sauvegarde Carnet version ' + h(Config.BACKUP_VERSION) +
            ', ' + h(Config.MAX_IMPORT_BYTES / (1024 * 1024)) + ' Mo maximum.</p>' +
        '</section>' +

        '<section class="card settings-card" aria-labelledby="settings-storage-title">' +
          '<span class="settings-icon" aria-hidden="true">' + icon('database') + '</span>' +
          '<h2 id="settings-storage-title">Stockage local</h2>' +
          '<p>Vos données sont conservées dans la base IndexedDB <code>' + h(Config.DB_NAME) +
            '</code>, dans le profil de ce Firefox. Elles ne sont jamais envoyées sur Internet.</p>' +
          '<dl class="storage-stats">' +
            '<div><dt>Listes</dt><dd>' + stats.listCount + '</dd></div>' +
            '<div><dt>Tâches</dt><dd>' + stats.taskCount + '</dd></div>' +
            '<div><dt>Tags</dt><dd>' + stats.tagCount + '</dd></div>' +
          '</dl>' +
          '<div class="callout callout-warning">' + icon('alert') +
            '<p><strong>Vos données restent dans ce profil Firefox.</strong> Dans Firefox, le stockage local des pages ouvertes en <code>file://</code> est rattaché au profil : déplacer ou renommer le dossier Carnet conserve donc les données dans le même profil. En revanche, changer de profil Firefox, réinitialiser le navigateur ou supprimer les données de site peut les effacer : exportez régulièrement une sauvegarde.</p>' +
          '</div>' +
          '<p class="settings-note">N’utilisez pas Carnet dans une fenêtre de navigation privée : les données y sont effacées à la fermeture. Évitez aussi d’ouvrir d’autres fichiers HTML non fiables dans ce même profil, car ils partagent le stockage <code>file://</code>.</p>' +
        '</section>' +

        '<section class="card settings-card settings-danger" aria-labelledby="settings-reset-title">' +
          '<span class="settings-icon settings-icon-danger" aria-hidden="true">' + icon('trash') + '</span>' +
          '<h2 id="settings-reset-title">Effacer toutes les données</h2>' +
          '<p>Supprime définitivement toutes les listes, tâches et tags de la base locale. Cette action est irréversible.</p>' +
          '<button type="button" class="btn btn-danger-ghost" data-action="reset-all"' + (empty ? ' disabled' : '') + '>' +
            icon('trash') + '<span>Effacer toutes les données</span></button>' +
          '<p class="settings-note">Pensez à exporter une sauvegarde avant si vous pourriez avoir besoin de ces données.</p>' +
        '</section>' +
      '</div>' +
      '<p class="app-about">' + h(Config.APP_NAME) + ' · Version 1 · Application locale sans compte, sans serveur et sans réseau.</p>';
  }

  function renderTaskTagChecks(selectedIds) {
    const tags = State.getTags();
    if (!tags.length) {
      return '<p class="muted small tags-empty">Aucun tag pour le moment. Créez-en un ci-dessous.</p>';
    }
    const selected = selectedIds instanceof Set ? selectedIds : new Set(selectedIds || []);
    return tags.map(function (tag) {
      return '<label class="tag-check" style="--tag-color:' + tag.color + '">' +
        '<input type="checkbox" name="task-tag" value="' + h(tag.id) + '"' + (selected.has(tag.id) ? ' checked' : '') + '>' +
        '<span class="tag-dot" aria-hidden="true"></span><span class="tag-check-name">' + h(tag.name) + '</span>' +
      '</label>';
    }).join('');
  }

  function renderTagColorOptions(selectedColor) {
    const base = Config.TAG_COLORS.slice();
    let chosen = selectedColor ? String(selectedColor).toLowerCase() : base[State.getTags().length % base.length];
    if (!/^#[0-9a-f]{6}$/.test(chosen)) { chosen = base[0]; }
    const colors = base.indexOf(chosen) === -1 ? base.concat([chosen]) : base;

    return colors.map(function (color, index) {
      const label = index < TAG_COLOR_NAMES.length ? TAG_COLOR_NAMES[index] : 'Couleur actuelle';
      return '<label class="color-option" title="' + h(label) + '">' +
        '<input type="radio" name="tag-color" value="' + h(color) + '" aria-label="' + h(label) + '"' +
          (color === chosen ? ' checked' : '') + '>' +
        '<span class="color-swatch" style="background:' + h(color) + '" aria-hidden="true">' + icon('check') + '</span>' +
      '</label>';
    }).join('');
  }

  global.Todo.UI = {
    h: h,
    icon: icon,
    countLabel: countLabel,
    plural: plural,
    formatDateTime: formatDateTime,
    normalizeText: normalizeText,
    initialOf: initialOf,
    renderShell: renderShell,
    renderSidebarLists: renderSidebarLists,
    renderDashboard: renderDashboard,
    buildActivityHeatmap: buildActivityHeatmap,
    renderActivityHeatmap: renderActivityHeatmap,
    renderListView: renderListView,
    renderTasksView: renderTasksView,
    renderTagsView: renderTagsView,
    renderSearchView: renderSearchView,
    renderSearchResults: renderSearchResults,
    renderSettingsView: renderSettingsView,
    renderTaskTagChecks: renderTaskTagChecks,
    renderTagColorOptions: renderTagColorOptions,
    filterTasks: filterTasks
  };
})(window);
