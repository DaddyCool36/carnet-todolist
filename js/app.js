(function (global) {
  'use strict';

  const Config = global.Todo.Config;
  const State = global.Todo.State;
  const Backup = global.Todo.Backup;
  const UI = global.Todo.UI;
  const document = global.document;
  const h = UI.h;
  const icon = UI.icon;

  const els = {};
  let filters = defaultFilters();
  let listDialogState = null;
  let tagDialogState = null;
  let taskDialogState = null;
  let taskInlineTagCreated = false;
  let taskDialogClosingWithRender = false;
  let confirmResolver = null;
  let importBusy = false;
  let orderingBusy = false;
  let pendingExternalSync = false;
  let heatmapPinnedToEnd = true;
  let channel = null;
  let dragState = null;
  const pendingToggles = new Set();
  const tabId = 'tab-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 9);

  /* ------------------------------------------------------------------ */
  /* Utilitaires et notifications                                        */
  /* ------------------------------------------------------------------ */

  function defaultFilters() {
    return { query: '', listId: '', status: '', tagIds: [], tagMode: 'any', sort: 'manual' };
  }

  function resetFilters() {
    filters = defaultFilters();
  }

  function anyDialogOpen() {
    return !!document.querySelector('dialog[open]');
  }

  function showToast(message, options) {
    const opts = Object.assign({ type: 'success' }, options || {});
    if (!els.toasts) { return; }
    while (els.toasts.children.length >= 4) {
      els.toasts.firstElementChild.remove();
    }

    const toast = document.createElement('div');
    toast.className = 'toast toast-' + opts.type;
    const iconName = opts.type === 'error' ? 'alert' : (opts.type === 'info' ? 'info' : 'checkCircle');

    const iconSpan = document.createElement('span');
    iconSpan.className = 'toast-icon';
    iconSpan.setAttribute('aria-hidden', 'true');
    iconSpan.innerHTML = icon(iconName);

    const text = document.createElement('span');
    text.className = 'toast-text';
    text.textContent = message;

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'toast-close';
    close.setAttribute('aria-label', 'Fermer la notification');
    close.innerHTML = icon('x');

    toast.appendChild(iconSpan);
    toast.appendChild(text);
    toast.appendChild(close);
    els.toasts.appendChild(toast);

    const duration = opts.duration || (opts.type === 'error' ? 6500 : 3600);
    let removed = false;
    function dismiss() {
      if (removed) { return; }
      removed = true;
      global.clearTimeout(timer);
      toast.classList.add('is-leaving');
      global.setTimeout(function () { toast.remove(); }, 180);
    }
    const timer = global.setTimeout(dismiss, duration);
    close.addEventListener('click', dismiss);
  }

  function announce(message) {
    if (!els.announcer) { return; }
    els.announcer.textContent = '';
    global.setTimeout(function () { els.announcer.textContent = message; }, 30);
  }

  function showFieldError(errorEl, inputEl, message) {
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
      inputEl.focus();
    }
  }

  function clearFieldError(errorEl, inputEl) {
    if (errorEl) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    }
    if (inputEl) {
      inputEl.removeAttribute('aria-invalid');
    }
  }

  function setButtonBusy(button, busy, busyLabel) {
    if (!button) { return; }
    if (busy) {
      if (button.dataset.idleLabel === undefined) {
        button.dataset.idleLabel = button.textContent;
      }
      button.textContent = busyLabel || 'Enregistrement…';
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
    } else {
      if (button.dataset.idleLabel !== undefined) {
        button.textContent = button.dataset.idleLabel;
        delete button.dataset.idleLabel;
      }
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  }

  /* ------------------------------------------------------------------ */
  /* Dialogues natifs                                                    */
  /* ------------------------------------------------------------------ */

  function openModal(dialog) {
    if (dialog && !dialog.open) {
      try { dialog.showModal(); } catch (error) { dialog.setAttribute('open', ''); }
    }
  }

  function closeModal(dialog) {
    if (dialog && dialog.open) {
      try { dialog.close(); } catch (error) { dialog.removeAttribute('open'); }
    }
  }

  function setConfirmContent(options) {
    const opts = options || {};
    const danger = opts.tone === 'danger';
    const showCancel = opts.showCancel !== false;

    els.confirmTitle.textContent = opts.title || 'Confirmer';
    els.confirmMessage.replaceChildren();
    if (opts.message instanceof Node) {
      els.confirmMessage.appendChild(opts.message);
    } else {
      const paragraph = document.createElement('p');
      paragraph.textContent = opts.message || '';
      els.confirmMessage.appendChild(paragraph);
    }
    els.confirmCancel.hidden = !showCancel;
    els.confirmCancel.textContent = opts.cancelLabel || 'Annuler';
    els.confirmOk.textContent = opts.okLabel || 'Confirmer';
    els.confirmOk.className = 'btn ' + (danger ? 'btn-danger' : 'btn-primary');
    els.dialogConfirm.dataset.tone = danger ? 'danger' : 'default';
  }

  function finishConfirm(value) {
    const resolver = confirmResolver;
    confirmResolver = null;
    closeModal(els.dialogConfirm);
    if (resolver) { resolver(value); }
  }

  function askConfirm(options) {
    if (confirmResolver) { finishConfirm(false); }
    return new Promise(function (resolve) {
      confirmResolver = resolve;
      setConfirmContent(options);
      openModal(els.dialogConfirm);
    });
  }

  function showMessageDialog(title, message) {
    return askConfirm({
      title: title,
      message: message,
      okLabel: 'Fermer',
      showCancel: false,
      tone: 'default'
    });
  }

  function handleAnyDialogClosed() {
    global.setTimeout(function () {
      if (anyDialogOpen()) { return; }
      pendingExternalSync = false;
      syncFromStore();
    }, 0);
  }

  /* --- Liste --------------------------------------------------------- */

  function openListDialog(list) {
    listDialogState = { id: list ? list.id : null };
    els.dialogListTitle.textContent = list ? 'Renommer la liste' : 'Nouvelle liste';
    els.listSubmit.textContent = list ? 'Enregistrer' : 'Créer la liste';
    els.listName.value = list ? list.name : '';
    clearFieldError(els.listError, els.listName);
    openModal(els.dialogList);
    els.listName.focus();
    if (list) { els.listName.select(); }
  }

  async function handleListSubmit(event) {
    event.preventDefault();
    if (els.listSubmit.disabled) { return; }
    const current = listDialogState || { id: null };
    clearFieldError(els.listError, els.listName);
    setButtonBusy(els.listSubmit, true, current.id ? 'Enregistrement…' : 'Création…');
    try {
      let savedId;
      if (current.id) {
        const updated = await State.updateList(current.id, els.listName.value);
        savedId = updated.id;
        showToast('Liste renommée.');
      } else {
        const created = await State.createList(els.listName.value);
        savedId = created.id;
        showToast('Liste « ' + created.name + ' » créée.');
      }
      closeModal(els.dialogList);
      renderAll({ focus: { type: 'list-link', id: savedId } });
    } catch (error) {
      showFieldError(els.listError, els.listName, error.message);
    } finally {
      setButtonBusy(els.listSubmit, false);
    }
  }

  /* --- Tag ----------------------------------------------------------- */

  function openTagDialog(tag) {
    tagDialogState = { id: tag ? tag.id : null };
    els.dialogTagTitle.textContent = tag ? 'Modifier le tag' : 'Nouveau tag';
    els.tagSubmit.textContent = tag ? 'Enregistrer' : 'Créer le tag';
    els.tagName.value = tag ? tag.name : '';
    els.tagColors.innerHTML = UI.renderTagColorOptions(tag ? tag.color : null);
    clearFieldError(els.tagError, els.tagName);
    openModal(els.dialogTag);
    els.tagName.focus();
    if (tag) { els.tagName.select(); }
  }

  async function handleTagSubmit(event) {
    event.preventDefault();
    if (els.tagSubmit.disabled) { return; }
    const current = tagDialogState || { id: null };
    const colorInput = els.formTag.querySelector('input[name="tag-color"]:checked');
    clearFieldError(els.tagError, els.tagName);

    if (!colorInput) {
      showFieldError(els.tagError, els.tagName, 'Choisissez une couleur pour le tag.');
      return;
    }

    setButtonBusy(els.tagSubmit, true, current.id ? 'Enregistrement…' : 'Création…');
    try {
      let saved;
      if (current.id) {
        saved = await State.updateTag(current.id, els.tagName.value, colorInput.value);
        showToast('Tag modifié.');
      } else {
        saved = await State.createTag(els.tagName.value, colorInput.value);
        showToast('Tag « ' + saved.name + ' » créé.');
      }
      closeModal(els.dialogTag);
      renderAll({ focus: { type: 'tag-link', id: saved.id } });
    } catch (error) {
      showFieldError(els.tagError, els.tagName, error.message);
    } finally {
      setButtonBusy(els.tagSubmit, false);
    }
  }

  /* --- Tâche --------------------------------------------------------- */

  function selectedTaskTagIds() {
    return Array.from(els.taskTags.querySelectorAll('input[name="task-tag"]:checked')).map(function (input) {
      return input.value;
    });
  }

  function openTaskDialog(options) {
    const opts = options || {};
    const task = opts.taskId ? State.getTask(opts.taskId) : null;
    if (opts.taskId && !task) {
      showToast("Cette tâche n'existe plus.", { type: 'error' });
      renderAll();
      return;
    }

    const lists = State.getLists();
    if (!lists.length) {
      showToast("Créez d'abord une liste avant d'ajouter une tâche.", { type: 'info' });
      return;
    }

    taskDialogState = task ? { mode: 'edit', id: task.id } : { mode: 'create', id: null };
    taskInlineTagCreated = false;
    els.dialogTaskTitle.textContent = task ? 'Modifier la tâche' : 'Nouvelle tâche';
    els.taskSubmit.textContent = task ? 'Enregistrer' : 'Ajouter la tâche';
    els.taskDelete.hidden = !task;
    els.taskDelete.disabled = false;
    els.taskTitle.value = task ? task.title : '';
    els.taskDescription.value = task ? task.description : '';
    els.taskDone.checked = task ? task.fait : false;

    els.taskList.innerHTML = lists.map(function (list) {
      return '<option value="' + h(list.id) + '">' + h(list.name) + '</option>';
    }).join('');

    let targetListId = task ? task.listId : (opts.listId && State.getList(opts.listId) ? opts.listId : lists[0].id);
    if (!State.getList(targetListId)) { targetListId = lists[0].id; }
    els.taskList.value = targetListId;

    els.taskTags.innerHTML = UI.renderTaskTagChecks(new Set(task ? task.tagIds : []));
    els.taskNewTag.value = '';
    clearFieldError(els.taskNewTagError, els.taskNewTag);
    clearFieldError(els.taskError, els.taskTitle);
    els.taskSubmit.disabled = false;
    delete els.taskSubmit.dataset.idleLabel;

    openModal(els.dialogTask);
    els.taskTitle.focus();
    if (task) { els.taskTitle.select(); }
  }

  async function handleTaskSubmit(event) {
    event.preventDefault();
    if (els.taskSubmit.disabled) { return; }
    const current = taskDialogState || { mode: 'create', id: null };
    const payload = {
      title: els.taskTitle.value,
      description: els.taskDescription.value,
      listId: els.taskList.value,
      fait: els.taskDone.checked,
      tagIds: selectedTaskTagIds()
    };

    clearFieldError(els.taskError, els.taskTitle);
    setButtonBusy(els.taskSubmit, true, current.mode === 'edit' ? 'Enregistrement…' : 'Ajout…');
    try {
      let focusId;
      if (current.mode === 'edit') {
        const updated = await State.updateTask(current.id, payload);
        focusId = updated.id;
        showToast('Tâche enregistrée.');
      } else {
        const created = await State.createTask(payload.listId, payload);
        focusId = created.id;
        showToast('Tâche ajoutée.');
      }
      taskDialogClosingWithRender = true;
      closeModal(els.dialogTask);
      renderAll({ focus: { type: 'task-title', id: focusId } });
    } catch (error) {
      taskDialogClosingWithRender = false;
      showFieldError(els.taskError, els.taskTitle, error.message);
    } finally {
      setButtonBusy(els.taskSubmit, false);
    }
  }

  async function handleCreateTagInline() {
    if (els.taskNewTagBtn.disabled) { return; }
    clearFieldError(els.taskNewTagError, els.taskNewTag);
    setButtonBusy(els.taskNewTagBtn, true, 'Création…');
    try {
      const tag = await State.createTag(els.taskNewTag.value);
      const selected = selectedTaskTagIds();
      if (selected.indexOf(tag.id) === -1) { selected.push(tag.id); }
      els.taskTags.innerHTML = UI.renderTaskTagChecks(new Set(selected));
      els.taskNewTag.value = '';
      taskInlineTagCreated = true;
      announce('Tag « ' + tag.name + ' » créé et sélectionné.');
      els.taskNewTag.focus();
    } catch (error) {
      showFieldError(els.taskNewTagError, els.taskNewTag, error.message);
    } finally {
      setButtonBusy(els.taskNewTagBtn, false);
    }
  }

  async function handleTaskDialogDelete() {
    if (!taskDialogState || taskDialogState.mode !== 'edit' || els.taskDelete.disabled) { return; }
    const id = taskDialogState.id;
    els.taskDelete.disabled = true;
    try {
      const deleted = await confirmAndDeleteTask(id);
      if (deleted) {
        taskDialogClosingWithRender = true;
        closeModal(els.dialogTask);
        showToast('Tâche supprimée.');
        renderAll({ focus: { type: 'view-title' } });
      }
    } catch (error) {
      taskDialogClosingWithRender = false;
      showToast(error.message, { type: 'error' });
    } finally {
      els.taskDelete.disabled = false;
    }
  }

  /* --- Initialisation des dialogues --------------------------------- */

  function initDialogs() {
    els.dialogs = [els.dialogList, els.dialogTag, els.dialogTask, els.dialogConfirm];
    els.dialogs.forEach(function (dialog) {
      dialog.querySelectorAll('[data-close-dialog]').forEach(function (button) {
        button.addEventListener('click', function () { closeModal(dialog); });
      });
      dialog.addEventListener('close', handleAnyDialogClosed);
    });

    els.dialogTask.addEventListener('close', function () {
      const shouldRefresh = taskInlineTagCreated && !taskDialogClosingWithRender;
      taskInlineTagCreated = false;
      taskDialogClosingWithRender = false;
      if (shouldRefresh) { renderAll(); }
    });

    els.formList.addEventListener('submit', handleListSubmit);
    els.formTag.addEventListener('submit', handleTagSubmit);
    els.formTask.addEventListener('submit', handleTaskSubmit);

    els.listName.addEventListener('input', function () { clearFieldError(els.listError, els.listName); });
    els.tagName.addEventListener('input', function () { clearFieldError(els.tagError, els.tagName); });
    els.taskTitle.addEventListener('input', function () { clearFieldError(els.taskError, els.taskTitle); });
    els.taskNewTag.addEventListener('input', function () { clearFieldError(els.taskNewTagError, els.taskNewTag); });

    els.taskNewTagBtn.addEventListener('click', handleCreateTagInline);
    els.taskNewTag.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        handleCreateTagInline();
      }
    });
    els.taskDelete.addEventListener('click', handleTaskDialogDelete);

    els.confirmOk.addEventListener('click', function () { finishConfirm(true); });
    els.confirmCancel.addEventListener('click', function () { finishConfirm(false); });
    els.dialogConfirm.addEventListener('cancel', function (event) {
      event.preventDefault();
      finishConfirm(false);
    });
    els.dialogConfirm.addEventListener('close', function () {
      if (confirmResolver) {
        const resolver = confirmResolver;
        confirmResolver = null;
        resolver(false);
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Navigation et rendu                                                 */
  /* ------------------------------------------------------------------ */

  function parseRoute() {
    let raw = String(global.location.hash || '').replace(/^#\/?/, '');
    raw = raw.split('?')[0];
    const parts = raw.split('/').filter(Boolean).map(function (part) {
      try { return decodeURIComponent(part); } catch (error) { return part; }
    });

    if (!parts.length || parts[0] === 'tableau') { return { name: 'dashboard' }; }
    if (parts[0] === 'taches') { return { name: 'tasks' }; }
    if (parts[0] === 'tags') { return { name: 'tags' }; }
    if (parts[0] === 'recherche') { return { name: 'search' }; }
    if (parts[0] === 'parametres') { return { name: 'settings' }; }
    if (parts[0] === 'liste' && parts[1]) { return { name: 'list', id: parts[1] }; }
    return { name: 'dashboard' };
  }

  function currentRouteListId() {
    const route = parseRoute();
    return route.name === 'list' ? route.id : null;
  }

  function replaceHash(hash) {
    try {
      global.history.replaceState(null, '', hash);
      return true;
    } catch (error) {
      return false;
    }
  }

  function goTo(hash) {
    if (global.location.hash === hash) {
      renderAll({ scrollTop: true, focusHeading: true });
      return;
    }
    if (replaceHash(hash)) {
      renderAll({ scrollTop: true, focusHeading: true });
    } else {
      global.location.hash = hash;
    }
  }

  function renderSidebar(route) {
    const lists = State.getLists();
    els.sidebarLists.innerHTML = UI.renderSidebarLists(lists, route.name === 'list' ? route.id : null);
    document.querySelectorAll('[data-nav]').forEach(function (link) {
      const active = link.dataset.nav === route.name;
      if (active) {
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('is-active');
        link.removeAttribute('aria-current');
      }
    });
  }

  function renderView(route) {
    let html = '';
    let title = Config.APP_NAME;

    switch (route.name) {
      case 'dashboard':
        html = UI.renderDashboard();
        title = 'Tableau de bord';
        break;
      case 'list': {
        const list = State.getList(route.id);
        if (list) {
          html = UI.renderListView(list);
          title = list.name;
        }
        break;
      }
      case 'tasks':
        html = UI.renderTasksView();
        title = 'Toutes les tâches';
        break;
      case 'tags':
        html = UI.renderTagsView();
        title = 'Tags';
        break;
      case 'search':
        html = UI.renderSearchView(filters);
        title = 'Recherche et filtres';
        break;
      case 'settings':
        html = UI.renderSettingsView();
        title = 'Paramètres et sauvegardes';
        break;
      default:
        html = UI.renderDashboard();
        title = 'Tableau de bord';
    }

    els.main.innerHTML = html;
    document.title = title + ' — ' + Config.APP_NAME;
    if (route.name === 'dashboard') {
      const heatmapScroll = els.main.querySelector('.heatmap-scroll');
      if (heatmapScroll) {
        heatmapPinnedToEnd = true;
        heatmapScroll.scrollLeft = heatmapScroll.scrollWidth;
        heatmapScroll.addEventListener('scroll', function () {
          heatmapPinnedToEnd = heatmapScroll.scrollLeft + heatmapScroll.clientWidth >= heatmapScroll.scrollWidth - 2;
        });
      }
    }
    if (route.name === 'search') { updateSearchResults(); }
  }

  function findIn(root, selector, dataKey, value) {
    if (!root) { return null; }
    const nodes = root.querySelectorAll(selector);
    for (let index = 0; index < nodes.length; index += 1) {
      if (nodes[index].dataset[dataKey] === value) { return nodes[index]; }
    }
    return null;
  }

  function applyFocusDescriptor(focus) {
    if (!focus) { return; }
    let target = null;

    if (focus.type === 'view-title') {
      target = document.getElementById('view-title');
    } else if (focus.type === 'task-title') {
      target = findIn(els.main, '[data-action="edit-task"]', 'id', focus.id);
    } else if (focus.type === 'task-toggle') {
      target = findIn(els.main, '[data-toggle-task]', 'id', focus.id);
    } else if (focus.type === 'task-handle') {
      target = findIn(els.main, '[data-drag="task"]', 'id', focus.id);
    } else if (focus.type === 'list-link') {
      target = findIn(els.main, '[data-list-link]', 'listId', focus.id) ||
        findIn(document.getElementById('sidebar'), '[data-sidebar-list-id]', 'sidebarListId', focus.id);
    } else if (focus.type === 'list-handle') {
      target = findIn(els.main, '[data-drag="list"]', 'id', focus.id);
    } else if (focus.type === 'tag-link') {
      target = findIn(els.main, '[data-tag-link]', 'id', focus.id);
    } else if (focus.type === 'quick') {
      const form = findIn(els.main, '[data-quick-add]', 'listId', focus.listId);
      if (form) { target = form.querySelector('input'); }
    } else if (focus.type === 'search-query') {
      target = document.getElementById('search-query');
    }

    if (!target) { target = document.getElementById('view-title'); }
    if (target) { target.focus({ preventScroll: false }); }
  }

  function renderAll(options) {
    const opts = options || {};
    let route = parseRoute();

    if (route.name === 'list' && !State.getList(route.id)) {
      replaceHash('#/tableau');
      route = { name: 'dashboard' };
      showToast("Cette liste n'existe plus.", { type: 'info' });
    }

    if (route.name === 'search') { sanitizeFilters(); }
    renderSidebar(route);
    renderView(route);

    if (opts.scrollTop) { global.scrollTo(0, 0); }

    if (opts.focus) {
      applyFocusDescriptor(opts.focus);
    } else if (opts.focusHeading) {
      const titleEl = document.getElementById('view-title');
      if (titleEl) { titleEl.focus({ preventScroll: true }); }
    }
  }

  /* ------------------------------------------------------------------ */
  /* Recherche et filtres                                                */
  /* ------------------------------------------------------------------ */

  function sanitizeFilters() {
    let changed = false;

    if (typeof filters.query !== 'string') { filters.query = ''; changed = true; }
    if (filters.listId && !State.getList(filters.listId)) { filters.listId = ''; changed = true; }
    if (['', 'pending', 'done'].indexOf(filters.status) === -1) { filters.status = ''; changed = true; }
    if (['manual', 'title', 'recent'].indexOf(filters.sort) === -1) { filters.sort = 'manual'; changed = true; }
    if (filters.tagMode !== 'any' && filters.tagMode !== 'all') { filters.tagMode = 'any'; changed = true; }

    if (!Array.isArray(filters.tagIds)) {
      filters.tagIds = [];
      changed = true;
    }
    const validTags = [];
    filters.tagIds.forEach(function (tagId) {
      if (State.getTag(tagId) && validTags.indexOf(tagId) === -1) {
        validTags.push(tagId);
      } else {
        changed = true;
      }
    });
    filters.tagIds = validTags;
    return changed;
  }

  function hasActiveFilters() {
    return !!(filters.query.trim() || filters.listId || filters.status || filters.tagIds.length ||
      filters.sort !== 'manual');
  }

  function updateSearchResults() {
    const container = document.getElementById('search-results');
    if (!container) { return; }

    sanitizeFilters();

    const modeSelect = document.getElementById('filter-tag-mode');
    if (modeSelect) {
      const disabled = filters.tagIds.length < 2;
      modeSelect.disabled = disabled;
      if (disabled) {
        filters.tagMode = 'any';
        modeSelect.value = 'any';
      }
    }

    const tasks = UI.filterTasks(filters);
    container.innerHTML = UI.renderSearchResults(tasks, { active: hasActiveFilters() });

    const resetButton = document.getElementById('reset-filters');
    if (resetButton) { resetButton.disabled = !hasActiveFilters(); }
  }

  function toggleFilterTag(button) {
    const tagId = button.dataset.id;
    if (!tagId || !State.getTag(tagId)) {
      sanitizeFilters();
      renderAll();
      return;
    }
    const index = filters.tagIds.indexOf(tagId);
    if (index === -1) {
      filters.tagIds.push(tagId);
    } else {
      filters.tagIds.splice(index, 1);
    }
    const active = filters.tagIds.indexOf(tagId) !== -1;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', active ? 'true' : 'false');
    updateSearchResults();
  }

  /* ------------------------------------------------------------------ */
  /* Actions sur les tâches, listes et tags                              */
  /* ------------------------------------------------------------------ */

  async function handleToggleTask(checkbox) {
    const id = checkbox.dataset.id;
    if (!id || pendingToggles.has(id)) { return; }
    pendingToggles.add(id);
    checkbox.disabled = true;

    try {
      const task = await State.toggleTask(id);
      announce(task.fait
        ? 'Tâche terminée le ' + UI.formatDateTime(task.doneAt) + '.'
        : 'Tâche marquée comme à faire.');
      renderAll({ focus: { type: 'task-toggle', id: id } });
    } catch (error) {
      showToast(error.message, { type: 'error' });
      renderAll();
    } finally {
      pendingToggles.delete(id);
    }
  }

  async function handleQuickAdd(form) {
    const input = form.querySelector('input[data-quick-input]');
    if (!input) { return; }
    if (!input.value.trim()) {
      input.focus();
      announce('Saisissez un titre de tâche.');
      return;
    }
    if (form.dataset.busy === '1') { return; }

    const listId = form.dataset.listId;
    form.dataset.busy = '1';
    input.readOnly = true;
    try {
      const task = await State.createTask(listId, { title: input.value });
      announce('Tâche « ' + task.title + ' » ajoutée.');
      renderAll({ focus: { type: 'quick', listId: listId } });
    } catch (error) {
      showToast(error.message, { type: 'error' });
      input.focus();
    } finally {
      form.dataset.busy = '0';
      if (input.isConnected) { input.readOnly = false; }
    }
  }

  async function confirmAndDeleteTask(id) {
    const task = State.getTask(id);
    if (!task) { throw new Error("Cette tâche n'existe plus."); }

    const confirmed = await askConfirm({
      title: 'Supprimer cette tâche ?',
      message: 'La tâche « ' + task.title + ' » sera définitivement supprimée.',
      okLabel: 'Supprimer la tâche',
      cancelLabel: 'Annuler',
      tone: 'danger'
    });
    if (!confirmed) { return false; }

    await State.deleteTask(id);
    return true;
  }

  async function handleDeleteTaskFromRow(id) {
    try {
      const deleted = await confirmAndDeleteTask(id);
      if (!deleted) { return; }
      showToast('Tâche supprimée.');
      renderAll({ focus: { type: 'view-title' } });
    } catch (error) {
      showToast(error.message, { type: 'error' });
      renderAll();
    }
  }

  async function handleDeleteList(id) {
    const list = State.getList(id);
    if (!list) {
      showToast("Cette liste n'existe plus.", { type: 'error' });
      renderAll();
      return;
    }

    const count = State.getTasksForList(id).length;
    let message;
    if (count === 0) {
      message = 'La liste « ' + list.name + ' » sera définitivement supprimée.';
    } else if (count === 1) {
      message = 'La liste « ' + list.name + ' » et sa tâche seront définitivement supprimées.';
    } else {
      message = 'La liste « ' + list.name + ' » et ses ' + count + ' tâches seront définitivement supprimées.';
    }

    const confirmed = await askConfirm({
      title: 'Supprimer cette liste ?',
      message: message,
      okLabel: 'Supprimer la liste',
      cancelLabel: 'Annuler',
      tone: 'danger'
    });
    if (!confirmed) { return; }

    const route = parseRoute();
    const wasCurrentList = route.name === 'list' && route.id === id;

    try {
      const removed = await State.deleteList(id);
      showToast(removed
        ? 'Liste supprimée avec ' + UI.countLabel(removed, 'tâche') + '.'
        : 'Liste supprimée.');
      if (wasCurrentList) {
        goTo('#/tableau');
      } else {
        renderAll({ focus: { type: 'view-title' } });
      }
    } catch (error) {
      showToast(error.message, { type: 'error' });
      renderAll();
    }
  }

  async function handleDeleteTag(id) {
    const tag = State.getTag(id);
    if (!tag) {
      showToast("Ce tag n'existe plus.", { type: 'error' });
      renderAll();
      return;
    }

    let affected = 0;
    State.getAllTasksOrdered().forEach(function (task) {
      if (task.tagIds.indexOf(id) !== -1) { affected += 1; }
    });

    const message = affected
      ? 'Le tag « ' + tag.name + ' » sera supprimé et retiré de ' + UI.countLabel(affected, 'tâche') +
        '. Les tâches elles-mêmes ne seront pas supprimées.'
      : 'Le tag « ' + tag.name + ' » sera supprimé. Aucune tâche ne l’utilise actuellement.';

    const confirmed = await askConfirm({
      title: 'Supprimer ce tag ?',
      message: message,
      okLabel: 'Supprimer le tag',
      cancelLabel: 'Annuler',
      tone: 'danger'
    });
    if (!confirmed) { return; }

    try {
      await State.deleteTag(id);
      showToast(affected
        ? 'Tag supprimé et retiré de ' + UI.countLabel(affected, 'tâche') + '.'
        : 'Tag supprimé.');
      renderAll({ focus: { type: 'view-title' } });
    } catch (error) {
      showToast(error.message, { type: 'error' });
      renderAll();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Export, import et effacement                                        */
  /* ------------------------------------------------------------------ */

  function handleExport() {
    try {
      Backup.downloadBackup(State.snapshot());
      showToast('Sauvegarde exportée sous ' + Config.BACKUP_FILENAME + '.', { type: 'success' });
    } catch (error) {
      showToast("L'export de la sauvegarde a échoué : " + error.message, { type: 'error' });
    }
  }

  function buildImportSummary(result) {
    const fragment = document.createDocumentFragment();
    const summary = result.summary;
    const current = State.getStats();

    const first = document.createElement('p');
    first.textContent = 'Sauvegarde du ' + UI.formatDateTime(summary.exportedAt) + '.';

    const list = document.createElement('ul');
    list.className = 'confirm-list';
    [
      UI.countLabel(summary.listCount, 'liste'),
      UI.countLabel(summary.taskCount, 'tâche') + ' (' + UI.countLabel(summary.doneCount, 'terminée', 'terminées') +
        ', ' + summary.pendingCount + ' à faire)',
      UI.countLabel(summary.tagCount, 'tag')
    ].forEach(function (line) {
      const item = document.createElement('li');
      item.textContent = line;
      list.appendChild(item);
    });

    const warning = document.createElement('p');
    warning.className = 'confirm-warning';
    warning.textContent = 'Toutes les données actuelles (' + UI.countLabel(current.listCount, 'liste') + ', ' +
      UI.countLabel(current.taskCount, 'tâche') + ', ' + UI.countLabel(current.tagCount, 'tag') +
      ') seront définitivement remplacées.';

    fragment.appendChild(first);
    fragment.appendChild(list);
    fragment.appendChild(warning);
    return fragment;
  }

  async function handleImportFile(file) {
    if (importBusy || !file) { return; }
    importBusy = true;

    try {
      if (file.size > Config.MAX_IMPORT_BYTES) {
        await showMessageDialog('Import impossible', 'Le fichier dépasse la taille maximale autorisée (20 Mo).');
        return;
      }

      let text;
      try {
        text = await file.text();
      } catch (error) {
        await showMessageDialog('Import impossible', 'Impossible de lire le fichier sélectionné.');
        return;
      }

      let result;
      try {
        result = Backup.parseBackup(text);
      } catch (error) {
        await showMessageDialog(
          'Import impossible',
          error && error.message ? error.message : "Ce fichier n'est pas une sauvegarde valide."
        );
        return;
      }

      const confirmed = await askConfirm({
        title: 'Remplacer toutes les données ?',
        message: buildImportSummary(result),
        okLabel: 'Remplacer mes données',
        cancelLabel: 'Annuler',
        tone: 'danger'
      });
      if (!confirmed) { return; }

      try {
        await State.replaceAllFromImport(result.data);
      } catch (error) {
        await showMessageDialog(
          'Import impossible',
          "L'enregistrement des données importées a échoué : " + error.message +
          ' La base actuelle n’a pas été modifiée.'
        );
        return;
      }

      resetFilters();
      const stats = State.getStats();
      goTo('#/tableau');
      showToast(
        'Sauvegarde importée : ' + UI.countLabel(stats.listCount, 'liste') + ', ' +
        UI.countLabel(stats.taskCount, 'tâche') + ' et ' + UI.countLabel(stats.tagCount, 'tag') + '.',
        { type: 'success' }
      );
      announce('Sauvegarde importée.');
    } finally {
      importBusy = false;
    }
  }

  async function handleResetAll() {
    const stats = State.getStats();
    if (!stats.listCount && !stats.taskCount && !stats.tagCount) { return; }

    const confirmed = await askConfirm({
      title: 'Effacer toutes les données ?',
      message: 'Toutes les données de ce carnet seront définitivement supprimées de ce Firefox : ' +
        UI.countLabel(stats.listCount, 'liste') + ', ' + UI.countLabel(stats.taskCount, 'tâche') + ' et ' +
        UI.countLabel(stats.tagCount, 'tag') + '. Cette action est irréversible.',
      okLabel: 'Tout effacer',
      cancelLabel: 'Annuler',
      tone: 'danger'
    });
    if (!confirmed) { return; }

    try {
      await State.resetAll();
      resetFilters();
      goTo('#/tableau');
      showToast('Toutes les données ont été effacées.', { type: 'success' });
      announce('Toutes les données ont été effacées.');
    } catch (error) {
      showToast("L'effacement a échoué : " + error.message, { type: 'error' });
    }
  }

  /* ------------------------------------------------------------------ */
  /* Navigation mobile                                                   */
  /* ------------------------------------------------------------------ */

  function openMobileNav() {
    document.body.classList.add('nav-open');
    if (els.navToggle) { els.navToggle.setAttribute('aria-expanded', 'true'); }
    const sidebar = document.getElementById('sidebar');
    const closeButton = sidebar ? sidebar.querySelector('.sidebar-close') : null;
    if (closeButton) { closeButton.focus(); }
  }

  function closeMobileNav(restoreFocus) {
    if (!document.body.classList.contains('nav-open')) { return; }
    document.body.classList.remove('nav-open');
    if (els.navToggle) {
      els.navToggle.setAttribute('aria-expanded', 'false');
      if (restoreFocus) { els.navToggle.focus(); }
    }
  }

  function toggleMobileNav() {
    if (document.body.classList.contains('nav-open')) {
      closeMobileNav(true);
    } else {
      openMobileNav();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Réorganisation au clavier                                           */
  /* ------------------------------------------------------------------ */

  async function moveTaskWithKeyboard(id, offset) {
    if (orderingBusy) { return; }
    orderingBusy = true;
    try {
      const changed = await State.moveTaskBy(id, offset);
      if (changed) {
        announce(offset < 0 ? 'Tâche déplacée vers le haut.' : 'Tâche déplacée vers le bas.');
        renderAll({ focus: { type: 'task-handle', id: id } });
      } else {
        announce(offset < 0
          ? 'La tâche est déjà en première position.'
          : 'La tâche est déjà en dernière position.');
      }
    } catch (error) {
      showToast(error.message, { type: 'error' });
      renderAll();
    } finally {
      orderingBusy = false;
    }
  }

  async function moveListWithKeyboard(id, offset) {
    if (orderingBusy) { return; }
    orderingBusy = true;
    try {
      const changed = await State.moveListBy(id, offset);
      if (changed) {
        announce(offset < 0 ? 'Liste déplacée vers la gauche ou le haut.' : 'Liste déplacée vers la droite ou le bas.');
        renderAll({ focus: { type: 'list-handle', id: id } });
      } else {
        announce(offset < 0
          ? 'La liste est déjà en première position.'
          : 'La liste est déjà en dernière position.');
      }
    } catch (error) {
      showToast(error.message, { type: 'error' });
      renderAll();
    } finally {
      orderingBusy = false;
    }
  }

  function handleDocumentKeydown(event) {
    if (event.key === 'Escape' && document.body.classList.contains('nav-open')) {
      closeMobileNav(true);
      return;
    }
    if (!event.altKey || event.ctrlKey || event.metaKey) { return; }

    const target = event.target instanceof Element ? event.target : null;
    const handle = target ? target.closest('[data-drag]') : null;
    if (!handle) { return; }

    if (handle.dataset.drag === 'task') {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') { return; }
      event.preventDefault();
      moveTaskWithKeyboard(handle.dataset.id, event.key === 'ArrowUp' ? -1 : 1);
    } else if (handle.dataset.drag === 'list') {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(event.key) === -1) { return; }
      event.preventDefault();
      const delta = (event.key === 'ArrowUp' || event.key === 'ArrowLeft') ? -1 : 1;
      moveListWithKeyboard(handle.dataset.id, delta);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Glisser-déposer natif                                               */
  /* ------------------------------------------------------------------ */

  function clearDropIndicators() {
    document.querySelectorAll('.drop-before, .drop-after').forEach(function (element) {
      element.classList.remove('drop-before', 'drop-after');
    });
  }

  function resetDropTarget() {
    if (dragState) {
      dragState.target = null;
      dragState.placement = null;
    }
    clearDropIndicators();
  }

  function getDropPlacement(target, event, axis) {
    const rect = target.getBoundingClientRect();
    if (axis === 'x') {
      return event.clientX < rect.left + rect.width / 2 ? 'before' : 'after';
    }
    return event.clientY < rect.top + rect.height / 2 ? 'before' : 'after';
  }

  function handleDragStart(event) {
    const target = event.target instanceof Element ? event.target : null;
    const handle = target ? target.closest('[data-drag]') : null;
    if (!handle) { return; }
    if (anyDialogOpen()) {
      event.preventDefault();
      return;
    }

    const type = handle.dataset.drag;
    const container = type === 'task' ? handle.closest('.task-row') : handle.closest('.list-card');
    if (!container) {
      event.preventDefault();
      return;
    }

    dragState = {
      type: type,
      id: handle.dataset.id,
      listId: handle.dataset.listId || '',
      done: handle.dataset.done || '',
      container: container,
      target: null,
      placement: null
    };

    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      try { event.dataTransfer.setData('text/plain', handle.dataset.id); } catch (error) { /* ignoré */ }
      try { event.dataTransfer.setDragImage(container, 24, 24); } catch (error) { /* ignoré */ }
    }

    const current = dragState;
    global.setTimeout(function () {
      if (dragState === current) {
        container.classList.add('is-dragging');
        document.body.classList.add('drag-active');
      }
    }, 0);
  }

  function handleDragOver(event) {
    if (!dragState) { return; }
    const targetNode = event.target instanceof Element ? event.target : null;
    if (!targetNode) {
      resetDropTarget();
      return;
    }

    let target = null;
    let axis = 'y';

    if (dragState.type === 'task') {
      target = targetNode.closest('.task-row[data-task-id]');
      if (!target || target.dataset.taskId === dragState.id ||
          target.dataset.listId !== dragState.listId || target.dataset.done !== dragState.done) {
        resetDropTarget();
        return;
      }
    } else {
      target = targetNode.closest('.list-card[data-list-id]');
      if (!target || target.dataset.listId === dragState.id) {
        resetDropTarget();
        return;
      }
      axis = 'x';
    }

    const placement = getDropPlacement(target, event, axis);
    event.preventDefault();
    if (event.dataTransfer) {
      try { event.dataTransfer.dropEffect = 'move'; } catch (error) { /* ignoré */ }
    }

    if (dragState.target !== target || dragState.placement !== placement) {
      clearDropIndicators();
      dragState.target = target;
      dragState.placement = placement;
      target.classList.add(placement === 'before' ? 'drop-before' : 'drop-after');
    }
  }

  async function handleDrop(event) {
    if (!dragState) { return; }
    const state = dragState;
    const target = state.target;
    const placement = state.placement;

    event.preventDefault();
    dragState = null;
    clearDropIndicators();
    state.container.classList.remove('is-dragging');
    document.body.classList.remove('drag-active');

    if (!target || !placement) { return; }

    try {
      if (state.type === 'task') {
        const changed = await State.reorderTaskRelative(state.id, target.dataset.taskId, placement);
        if (changed) {
          announce('Tâche déplacée.');
          renderAll({ focus: { type: 'task-handle', id: state.id } });
        }
      } else {
        const changed = await State.reorderListRelative(state.id, target.dataset.listId, placement);
        if (changed) {
          announce('Liste déplacée.');
          renderAll({ focus: { type: 'list-handle', id: state.id } });
        }
      }
    } catch (error) {
      showToast(error.message, { type: 'error' });
      renderAll();
    }
  }

  function handleDragEnd() {
    if (!dragState) { return; }
    if (dragState.container) { dragState.container.classList.remove('is-dragging'); }
    document.body.classList.remove('drag-active');
    dragState = null;
    clearDropIndicators();
  }

  /* ------------------------------------------------------------------ */
  /* Synchronisation entre onglets                                       */
  /* ------------------------------------------------------------------ */

  function initChannel() {
    if (!('BroadcastChannel' in global)) { return; }
    try {
      channel = new global.BroadcastChannel(Config.CHANNEL_NAME);
      channel.addEventListener('message', function (event) {
        const data = event.data;
        if (!data || data.source === tabId) { return; }
        handleExternalChange();
      });
    } catch (error) {
      channel = null;
    }
  }

  function broadcastChange() {
    if (!channel) { return; }
    try {
      channel.postMessage({ source: tabId, at: Date.now() });
    } catch (error) { /* ignoré */ }
  }

  function handleExternalChange() {
    if (anyDialogOpen()) {
      pendingExternalSync = true;
      return;
    }
    syncFromStore();
  }

  async function syncFromStore() {
    if (anyDialogOpen()) {
      pendingExternalSync = true;
      return;
    }
    try {
      const changed = await State.reloadFromStore();
      if (changed) {
        sanitizeFilters();
        renderAll();
        showToast('Données actualisées depuis un autre onglet.', { type: 'info' });
        announce('Données actualisées depuis un autre onglet.');
      }
      pendingExternalSync = false;
    } catch (error) {
      global.console.error('Synchronisation impossible :', error);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Événements globaux                                                  */
  /* ------------------------------------------------------------------ */

  function handleDocumentClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) { return; }

    const chip = target.closest('[data-filter-tag]');
    if (chip) {
      toggleFilterTag(chip);
      return;
    }

    const actionEl = target.closest('[data-action]');
    if (!actionEl) { return; }
    const action = actionEl.dataset.action;
    const id = actionEl.dataset.id || '';

    switch (action) {
      case 'toggle-nav':
        toggleMobileNav();
        break;

      case 'close-nav':
        closeMobileNav(true);
        break;

      case 'new-list':
        openListDialog(null);
        break;

      case 'edit-list': {
        const list = State.getList(id);
        if (!list) {
          showToast("Cette liste n'existe plus.", { type: 'error' });
          renderAll();
          break;
        }
        openListDialog(list);
        break;
      }

      case 'delete-list':
        handleDeleteList(id);
        break;

      case 'new-task':
        openTaskDialog({ listId: currentRouteListId() });
        break;

      case 'edit-task':
        openTaskDialog({ taskId: id });
        break;

      case 'delete-task':
        handleDeleteTaskFromRow(id);
        break;

      case 'new-tag':
        openTagDialog(null);
        break;

      case 'edit-tag': {
        const tag = State.getTag(id);
        if (!tag) {
          showToast("Ce tag n'existe plus.", { type: 'error' });
          renderAll();
          break;
        }
        openTagDialog(tag);
        break;
      }

      case 'delete-tag':
        handleDeleteTag(id);
        break;

      case 'filter-tag': {
        const tag = State.getTag(id);
        if (!tag) {
          showToast("Ce tag n'existe plus.", { type: 'error' });
          renderAll();
          break;
        }
        filters = defaultFilters();
        filters.tagIds = [tag.id];
        if (parseRoute().name === 'search') {
          renderAll({ focus: { type: 'search-query' } });
        } else {
          global.location.hash = '#/recherche';
        }
        break;
      }

      case 'reset-filters':
        filters = defaultFilters();
        if (parseRoute().name === 'search') {
          renderAll({ focus: { type: 'search-query' } });
        }
        break;

      case 'export-backup':
        handleExport();
        break;

      case 'import-backup':
        els.importFile.value = '';
        els.importFile.click();
        break;

      case 'reset-all':
        handleResetAll();
        break;

      default:
        break;
    }
  }

  function handleDocumentChange(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) { return; }

    if (target.matches('[data-toggle-task]')) {
      handleToggleTask(target);
      return;
    }

    switch (target.id) {
      case 'filter-list':
        filters.listId = target.value;
        updateSearchResults();
        break;
      case 'filter-status':
        filters.status = target.value;
        updateSearchResults();
        break;
      case 'filter-sort':
        filters.sort = target.value;
        updateSearchResults();
        break;
      case 'filter-tag-mode':
        filters.tagMode = target.value === 'all' ? 'all' : 'any';
        updateSearchResults();
        break;
      default:
        break;
    }
  }

  function handleDocumentInput(event) {
    const target = event.target;
    if (target instanceof Element && target.id === 'search-query') {
      filters.query = target.value;
      updateSearchResults();
    }
  }

  function handleDocumentSubmit(event) {
    const target = event.target instanceof Element ? event.target : null;
    const form = target ? target.closest('[data-quick-add]') : null;
    if (!form) { return; }
    event.preventDefault();
    handleQuickAdd(form);
  }

  function handleImportFileChange() {
    const file = els.importFile.files && els.importFile.files[0];
    els.importFile.value = '';
    if (file) { handleImportFile(file); }
  }

  function bindEvents() {
    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('change', handleDocumentChange);
    document.addEventListener('input', handleDocumentInput);
    document.addEventListener('submit', handleDocumentSubmit);
    document.addEventListener('keydown', handleDocumentKeydown);
    document.addEventListener('dragstart', handleDragStart);
    document.addEventListener('dragover', handleDragOver);
    document.addEventListener('drop', handleDrop);
    document.addEventListener('dragend', handleDragEnd);
    els.importFile.addEventListener('change', handleImportFileChange);

    global.addEventListener('hashchange', function () {
      closeMobileNav(false);
      renderAll({ scrollTop: true, focusHeading: true });
    });

    global.addEventListener('focus', function () {
      if (anyDialogOpen()) {
        pendingExternalSync = true;
        return;
      }
      syncFromStore();
    });

    global.addEventListener('resize', function () {
      if (global.innerWidth > 960 && document.body.classList.contains('nav-open')) {
        closeMobileNav(false);
      }
      if (heatmapPinnedToEnd && els.main) {
        const heatmapScroll = els.main.querySelector('.heatmap-scroll');
        if (heatmapScroll) { heatmapScroll.scrollLeft = heatmapScroll.scrollWidth; }
      }
    });
  }

  /* ------------------------------------------------------------------ */
  /* Démarrage                                                           */
  /* ------------------------------------------------------------------ */

  function cacheStaticElements() {
    els.app = document.getElementById('app');
    els.toasts = document.getElementById('toasts');
    els.announcer = document.getElementById('sr-announcer');
    els.importFile = document.getElementById('import-file');

    els.dialogList = document.getElementById('dialog-list');
    els.formList = document.getElementById('form-list');
    els.dialogListTitle = document.getElementById('dialog-list-title');
    els.listName = document.getElementById('list-name');
    els.listError = document.getElementById('list-error');
    els.listSubmit = document.getElementById('list-submit');

    els.dialogTag = document.getElementById('dialog-tag');
    els.formTag = document.getElementById('form-tag');
    els.dialogTagTitle = document.getElementById('dialog-tag-title');
    els.tagName = document.getElementById('tag-name');
    els.tagColors = document.getElementById('tag-colors');
    els.tagError = document.getElementById('tag-error');
    els.tagSubmit = document.getElementById('tag-submit');

    els.dialogTask = document.getElementById('dialog-task');
    els.formTask = document.getElementById('form-task');
    els.dialogTaskTitle = document.getElementById('dialog-task-title');
    els.taskTitle = document.getElementById('task-title');
    els.taskDescription = document.getElementById('task-description');
    els.taskList = document.getElementById('task-list');
    els.taskDone = document.getElementById('task-done');
    els.taskTags = document.getElementById('task-tags');
    els.taskNewTag = document.getElementById('task-new-tag');
    els.taskNewTagBtn = document.getElementById('task-new-tag-btn');
    els.taskNewTagError = document.getElementById('task-new-tag-error');
    els.taskError = document.getElementById('task-error');
    els.taskDelete = document.getElementById('task-delete');
    els.taskSubmit = document.getElementById('task-submit');

    els.dialogConfirm = document.getElementById('dialog-confirm');
    els.confirmTitle = document.getElementById('confirm-title');
    els.confirmMessage = document.getElementById('confirm-message');
    els.confirmCancel = document.getElementById('confirm-cancel');
    els.confirmOk = document.getElementById('confirm-ok');
  }

  function renderFatalError(error) {
    if (!els.app) { return; }
    const wrapper = document.createElement('div');
    wrapper.className = 'fatal';

    const card = document.createElement('div');
    card.className = 'fatal-card card';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'fatal-icon';
    iconWrap.setAttribute('aria-hidden', 'true');
    iconWrap.innerHTML = icon('alert');

    const title = document.createElement('h1');
    title.textContent = "Impossible d'ouvrir la base locale";

    const paragraph = document.createElement('p');
    paragraph.textContent = "Carnet n'a pas pu accéder à IndexedDB dans ce Firefox. " +
      (error && error.message ? error.message : '');

    const list = document.createElement('ul');
    [
      "N'utilisez pas une fenêtre de navigation privée.",
      "Vérifiez qu'IndexedDB n'est pas désactivé dans les réglages de Firefox.",
      'Fermez les autres onglets de Carnet puis rechargez la page.'
    ].forEach(function (line) {
      const item = document.createElement('li');
      item.textContent = line;
      list.appendChild(item);
    });

    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'btn btn-primary';
    retry.textContent = 'Réessayer';
    retry.addEventListener('click', function () { global.location.reload(); });

    card.appendChild(iconWrap);
    card.appendChild(title);
    card.appendChild(paragraph);
    card.appendChild(list);
    card.appendChild(retry);
    wrapper.appendChild(card);
    els.app.replaceChildren(wrapper);
    document.title = 'Base locale indisponible — ' + Config.APP_NAME;
  }

  async function init() {
    cacheStaticElements();

    try {
      await State.init();
    } catch (error) {
      renderFatalError(error);
      return;
    }

    els.app.innerHTML = UI.renderShell();
    els.main = document.getElementById('main');
    els.sidebarLists = document.getElementById('sidebar-lists');
    els.navToggle = document.getElementById('nav-toggle');

    initDialogs();
    initChannel();
    State.setOnChange(broadcastChange);
    bindEvents();
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
