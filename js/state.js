(function (global) {
  'use strict';

  const Config = global.Todo.Config;
  const Store = global.Todo.Store;
  const LIMITS = Config.LIMITS;
  const PALETTE = Config.TAG_COLORS;

  let data = emptyData();
  let queue = Promise.resolve();
  let changeHandler = null;

  function emptyData() {
    return { lists: [], tasks: [], tags: [] };
  }

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function normalizeData(raw) {
    const source = raw || {};
    return {
      lists: Array.isArray(source.lists) ? source.lists : [],
      tasks: Array.isArray(source.tasks) ? source.tasks : [],
      tags: Array.isArray(source.tags) ? source.tags : []
    };
  }

  function enqueue(task) {
    const run = queue.then(task, task);
    queue = run.then(function () {}, function () {});
    return run;
  }

  function byPosition(a, b) {
    return (a.position - b.position) || a.id.localeCompare(b.id);
  }

  function orderedListsFrom(items) {
    return items.slice().sort(byPosition);
  }

  function orderedTagsFrom(items) {
    return items.slice().sort(byPosition);
  }

  function tasksForListFrom(items, listId) {
    return items.filter(function (task) { return task.listId === listId; }).sort(byPosition);
  }

  function signature(source) {
    function byId(a, b) { return a.id.localeCompare(b.id); }
    return JSON.stringify({
      lists: source.lists.slice().sort(byId),
      tasks: source.tasks.slice().sort(byId),
      tags: source.tags.slice().sort(byId)
    });
  }

  function diffData(before, after) {
    const ops = {
      lists: { put: [], delete: [] },
      tasks: { put: [], delete: [] },
      tags: { put: [], delete: [] }
    };
    let changed = false;

    ['lists', 'tasks', 'tags'].forEach(function (name) {
      const previous = new Map();
      before[name].forEach(function (record) {
        previous.set(record.id, JSON.stringify(record));
      });
      const current = new Map();
      after[name].forEach(function (record) {
        current.set(record.id, record);
        if (previous.get(record.id) !== JSON.stringify(record)) {
          ops[name].put.push(record);
          changed = true;
        }
      });
      previous.forEach(function (value, id) {
        if (!current.has(id)) {
          ops[name].delete.push(id);
          changed = true;
        }
      });
    });

    return { changed: changed, ops: ops };
  }

  function notify() {
    if (typeof changeHandler === 'function') {
      try {
        changeHandler();
      } catch (error) {
        global.console.error('Notification de changement impossible :', error);
      }
    }
  }

  async function commit(mutator) {
    const draft = clone(data);
    const result = await mutator(draft);
    const changes = diffData(data, draft);
    if (changes.changed) {
      await Store.applyChanges(changes.ops);
      data = draft;
      notify();
    }
    return result;
  }

  function newId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      try { return global.crypto.randomUUID(); } catch (error) { /* contexte non sécurisé */ }
    }
    return 'id-' + Date.now().toString(36) + '-' +
      Math.random().toString(36).slice(2, 10) +
      Math.random().toString(36).slice(2, 6);
  }

  function nextPosition(items) {
    let max = -1;
    items.forEach(function (item) {
      if (typeof item.position === 'number' && item.position > max) { max = item.position; }
    });
    return max + 1;
  }

  function compactListPositions(draft) {
    orderedListsFrom(draft.lists).forEach(function (list, index) { list.position = index; });
  }

  function compactTagPositions(draft) {
    orderedTagsFrom(draft.tags).forEach(function (tag, index) { tag.position = index; });
  }

  function compactTasksInList(draft, listId) {
    tasksForListFrom(draft.tasks, listId).forEach(function (task, index) { task.position = index; });
  }

  function cleanListName(value) {
    const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
    if (name === '') { throw new Error('Le nom de la liste est obligatoire.'); }
    if (name.length > LIMITS.listName) {
      throw new Error('Le nom de la liste ne doit pas dépasser ' + LIMITS.listName + ' caractères.');
    }
    return name;
  }

  function cleanTaskTitle(value) {
    const title = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
    if (title === '') { throw new Error('Le titre de la tâche est obligatoire.'); }
    if (title.length > LIMITS.taskTitle) {
      throw new Error('Le titre de la tâche ne doit pas dépasser ' + LIMITS.taskTitle + ' caractères.');
    }
    return title;
  }

  function cleanDescription(value) {
    const description = typeof value === 'string' ? value.replace(/\r\n?/g, '\n') : '';
    if (description.length > LIMITS.taskDescription) {
      throw new Error('La description ne doit pas dépasser ' + LIMITS.taskDescription + ' caractères.');
    }
    return description;
  }

  function cleanTagName(value) {
    const name = typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
    if (name === '') { throw new Error('Le nom du tag est obligatoire.'); }
    if (name.length > LIMITS.tagName) {
      throw new Error('Le nom du tag ne doit pas dépasser ' + LIMITS.tagName + ' caractères.');
    }
    return name;
  }

  function cleanColor(value) {
    if (typeof value !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(value)) {
      throw new Error('La couleur du tag est invalide.');
    }
    return value.toLowerCase();
  }

  function ensureUniqueTagName(draft, name, excludedId) {
    const folded = name.toLocaleLowerCase('fr');
    const duplicate = draft.tags.some(function (tag) {
      return tag.id !== excludedId && tag.name.toLocaleLowerCase('fr') === folded;
    });
    if (duplicate) { throw new Error('Un tag nommé « ' + name + ' » existe déjà.'); }
  }

  function cleanTaskTagIds(draft, value) {
    if (!Array.isArray(value)) { throw new Error('Les tags de la tâche sont invalides.'); }
    const result = [];
    value.forEach(function (tagId) {
      const exists = draft.tags.some(function (tag) { return tag.id === tagId; });
      if (!exists) { throw new Error("Un des tags sélectionnés n'existe plus."); }
      if (result.indexOf(tagId) === -1) { result.push(tagId); }
    });
    return result;
  }

  function nextTagColor(draft) {
    return PALETTE[draft.tags.length % PALETTE.length];
  }

  function applyListReorder(draft, dragId, targetId, placement) {
    if (dragId === targetId) { return false; }
    const ordered = orderedListsFrom(draft.lists);
    const dragged = ordered.find(function (list) { return list.id === dragId; });
    const target = ordered.find(function (list) { return list.id === targetId; });
    if (!dragged || !target) { throw new Error("Cette liste n'existe plus."); }

    const next = ordered.filter(function (list) { return list.id !== dragId; });
    const targetIndex = next.findIndex(function (list) { return list.id === targetId; });
    next.splice(targetIndex + (placement === 'after' ? 1 : 0), 0, dragged);

    const unchanged = next.every(function (list, index) { return ordered[index].id === list.id; });
    if (unchanged) { return false; }

    next.forEach(function (list, index) { list.position = index; });
    return true;
  }

  function applyTaskReorder(draft, dragId, targetId, placement) {
    if (dragId === targetId) { return false; }
    const dragged = draft.tasks.find(function (task) { return task.id === dragId; });
    const target = draft.tasks.find(function (task) { return task.id === targetId; });
    if (!dragged || !target) { throw new Error("Cette tâche n'existe plus."); }
    if (dragged.listId !== target.listId || dragged.fait !== target.fait) { return false; }

    const ordered = tasksForListFrom(draft.tasks, dragged.listId);
    const next = ordered.filter(function (task) { return task.id !== dragId; });
    const targetIndex = next.findIndex(function (task) { return task.id === targetId; });
    next.splice(targetIndex + (placement === 'after' ? 1 : 0), 0, dragged);

    const unchanged = next.every(function (task, index) { return ordered[index].id === task.id; });
    if (unchanged) { return false; }

    next.forEach(function (task, index) { task.position = index; });
    return true;
  }

  async function init() {
    await Store.open();
    data = normalizeData(await Store.readAll());
  }

  function setOnChange(handler) {
    changeHandler = handler;
  }

  async function reloadFromStore() {
    return enqueue(async function () {
      const next = normalizeData(await Store.readAll());
      if (signature(next) === signature(data)) { return false; }
      data = next;
      return true;
    });
  }

  function getLists() {
    return orderedListsFrom(data.lists);
  }

  function getTags() {
    return orderedTagsFrom(data.tags);
  }

  function getTasksForList(listId) {
    return tasksForListFrom(data.tasks, listId);
  }

  function getAllTasksOrdered() {
    const result = [];
    getLists().forEach(function (list) {
      result.push.apply(result, tasksForListFrom(data.tasks, list.id));
    });
    return result;
  }

  function getList(id) {
    return data.lists.find(function (list) { return list.id === id; }) || null;
  }

  function getTask(id) {
    return data.tasks.find(function (task) { return task.id === id; }) || null;
  }

  function getTag(id) {
    return data.tags.find(function (tag) { return tag.id === id; }) || null;
  }

  function getStats() {
    const done = data.tasks.filter(function (task) { return task.fait; }).length;
    return {
      listCount: data.lists.length,
      taskCount: data.tasks.length,
      tagCount: data.tags.length,
      doneCount: done,
      pendingCount: data.tasks.length - done
    };
  }

  function snapshot() {
    return { lists: getLists(), tasks: getAllTasksOrdered(), tags: getTags() };
  }

  function createList(name) {
    return enqueue(function () {
      return commit(function (draft) {
        const list = {
          id: newId(),
          name: cleanListName(name),
          position: nextPosition(draft.lists)
        };
        draft.lists.push(list);
        return list;
      });
    });
  }

  function updateList(id, name) {
    return enqueue(function () {
      return commit(function (draft) {
        const list = draft.lists.find(function (item) { return item.id === id; });
        if (!list) { throw new Error("Cette liste n'existe plus."); }
        list.name = cleanListName(name);
        return list;
      });
    });
  }

  function deleteList(id) {
    return enqueue(function () {
      return commit(function (draft) {
        const list = draft.lists.find(function (item) { return item.id === id; });
        if (!list) { throw new Error("Cette liste n'existe plus."); }
        const removed = draft.tasks.filter(function (task) { return task.listId === id; }).length;
        draft.lists = draft.lists.filter(function (item) { return item.id !== id; });
        draft.tasks = draft.tasks.filter(function (task) { return task.listId !== id; });
        compactListPositions(draft);
        return removed;
      });
    });
  }

  function reorderListRelative(dragId, targetId, placement) {
    return enqueue(function () {
      return commit(function (draft) {
        return applyListReorder(draft, dragId, targetId, placement === 'after' ? 'after' : 'before');
      });
    });
  }

  function moveListBy(id, offset) {
    return enqueue(function () {
      return commit(function (draft) {
        const ordered = orderedListsFrom(draft.lists);
        const index = ordered.findIndex(function (list) { return list.id === id; });
        if (index === -1) { throw new Error("Cette liste n'existe plus."); }
        const neighbor = ordered[index + offset];
        if (!neighbor) { return false; }
        return applyListReorder(draft, id, neighbor.id, offset < 0 ? 'before' : 'after');
      });
    });
  }

  function createTask(listId, fields) {
    const input = fields || {};
    return enqueue(function () {
      return commit(function (draft) {
        const list = draft.lists.find(function (item) { return item.id === listId; });
        if (!list) { throw new Error("Cette liste n'existe plus."); }
        const isDone = input.fait === true;
        const task = {
          id: newId(),
          listId: listId,
          title: cleanTaskTitle(input.title),
          description: cleanDescription(input.description === undefined ? '' : input.description),
          fait: isDone,
          doneAt: isDone ? new Date().toISOString() : null,
          tagIds: cleanTaskTagIds(draft, input.tagIds === undefined ? [] : input.tagIds),
          position: nextPosition(draft.tasks.filter(function (item) { return item.listId === listId; }))
        };
        draft.tasks.push(task);
        return task;
      });
    });
  }

  function updateTask(id, fields) {
    const input = fields || {};
    return enqueue(function () {
      return commit(function (draft) {
        const task = draft.tasks.find(function (item) { return item.id === id; });
        if (!task) { throw new Error("Cette tâche n'existe plus."); }

        if (Object.prototype.hasOwnProperty.call(input, 'title')) {
          task.title = cleanTaskTitle(input.title);
        }
        if (Object.prototype.hasOwnProperty.call(input, 'description')) {
          task.description = cleanDescription(input.description);
        }
        if (Object.prototype.hasOwnProperty.call(input, 'tagIds')) {
          task.tagIds = cleanTaskTagIds(draft, input.tagIds);
        }
        if (Object.prototype.hasOwnProperty.call(input, 'listId') && input.listId !== task.listId) {
          const targetList = draft.lists.find(function (item) { return item.id === input.listId; });
          if (!targetList) { throw new Error("La liste de destination n'existe plus."); }
          const oldListId = task.listId;
          task.listId = targetList.id;
          task.position = nextPosition(draft.tasks.filter(function (item) {
            return item.listId === targetList.id && item.id !== task.id;
          }));
          compactTasksInList(draft, oldListId);
        }
        if (Object.prototype.hasOwnProperty.call(input, 'fait')) {
          const nextDone = input.fait === true;
          if (nextDone !== task.fait) {
            task.fait = nextDone;
            task.doneAt = nextDone ? new Date().toISOString() : null;
          }
        }
        return task;
      });
    });
  }

  function toggleTask(id) {
    return enqueue(function () {
      return commit(function (draft) {
        const task = draft.tasks.find(function (item) { return item.id === id; });
        if (!task) { throw new Error("Cette tâche n'existe plus."); }
        task.fait = !task.fait;
        task.doneAt = task.fait ? new Date().toISOString() : null;
        return task;
      });
    });
  }

  function deleteTask(id) {
    return enqueue(function () {
      return commit(function (draft) {
        const task = draft.tasks.find(function (item) { return item.id === id; });
        if (!task) { throw new Error("Cette tâche n'existe plus."); }
        draft.tasks = draft.tasks.filter(function (item) { return item.id !== id; });
        compactTasksInList(draft, task.listId);
        return task;
      });
    });
  }

  function reorderTaskRelative(dragId, targetId, placement) {
    return enqueue(function () {
      return commit(function (draft) {
        return applyTaskReorder(draft, dragId, targetId, placement === 'after' ? 'after' : 'before');
      });
    });
  }

  function moveTaskBy(id, offset) {
    return enqueue(function () {
      return commit(function (draft) {
        const task = draft.tasks.find(function (item) { return item.id === id; });
        if (!task) { throw new Error("Cette tâche n'existe plus."); }
        const ordered = tasksForListFrom(draft.tasks, task.listId);
        const section = ordered.filter(function (item) { return item.fait === task.fait; });
        const index = section.findIndex(function (item) { return item.id === id; });
        const neighbor = section[index + offset];
        if (!neighbor) { return false; }
        return applyTaskReorder(draft, id, neighbor.id, offset < 0 ? 'before' : 'after');
      });
    });
  }

  function createTag(name, color) {
    return enqueue(function () {
      return commit(function (draft) {
        const cleanName = cleanTagName(name);
        ensureUniqueTagName(draft, cleanName, null);
        const tag = {
          id: newId(),
          name: cleanName,
          color: color === undefined || color === null || color === '' ? nextTagColor(draft) : cleanColor(color),
          position: nextPosition(draft.tags)
        };
        draft.tags.push(tag);
        return tag;
      });
    });
  }

  function updateTag(id, name, color) {
    return enqueue(function () {
      return commit(function (draft) {
        const tag = draft.tags.find(function (item) { return item.id === id; });
        if (!tag) { throw new Error("Ce tag n'existe plus."); }
        const cleanName = cleanTagName(name);
        ensureUniqueTagName(draft, cleanName, id);
        tag.name = cleanName;
        tag.color = cleanColor(color);
        return tag;
      });
    });
  }

  function deleteTag(id) {
    return enqueue(function () {
      return commit(function (draft) {
        const tag = draft.tags.find(function (item) { return item.id === id; });
        if (!tag) { throw new Error("Ce tag n'existe plus."); }
        let affected = 0;
        draft.tasks.forEach(function (task) {
          if (task.tagIds.indexOf(id) !== -1) {
            task.tagIds = task.tagIds.filter(function (tagId) { return tagId !== id; });
            affected += 1;
          }
        });
        draft.tags = draft.tags.filter(function (item) { return item.id !== id; });
        compactTagPositions(draft);
        return affected;
      });
    });
  }

  function replaceAllFromImport(imported) {
    return enqueue(async function () {
      const next = normalizeData(clone(imported));
      await Store.replaceAll(next);
      data = next;
      notify();
      return getStats();
    });
  }

  function resetAll() {
    return enqueue(async function () {
      const next = emptyData();
      await Store.replaceAll(next);
      data = next;
      notify();
      return true;
    });
  }

  global.Todo.State = {
    init: init,
    setOnChange: setOnChange,
    reloadFromStore: reloadFromStore,
    getLists: getLists,
    getTags: getTags,
    getTasksForList: getTasksForList,
    getAllTasksOrdered: getAllTasksOrdered,
    getList: getList,
    getTask: getTask,
    getTag: getTag,
    getStats: getStats,
    snapshot: snapshot,
    createList: createList,
    updateList: updateList,
    deleteList: deleteList,
    reorderListRelative: reorderListRelative,
    moveListBy: moveListBy,
    createTask: createTask,
    updateTask: updateTask,
    toggleTask: toggleTask,
    deleteTask: deleteTask,
    reorderTaskRelative: reorderTaskRelative,
    moveTaskBy: moveTaskBy,
    createTag: createTag,
    updateTag: updateTag,
    deleteTag: deleteTag,
    replaceAllFromImport: replaceAllFromImport,
    resetAll: resetAll
  };
})(window);
