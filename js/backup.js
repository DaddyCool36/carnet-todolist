(function (global) {
  'use strict';

  const Config = global.Todo.Config;
  const LIMITS = Config.LIMITS;
  const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

  class BackupError extends Error {
    constructor(message) {
      super(message);
      this.name = 'BackupError';
    }
  }

  function invalid(message) {
    throw new BackupError(message);
  }

  function isObject(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function cleanSingleLine(value) {
    return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  }

  function readId(value, where) {
    if (typeof value !== 'string' || value.trim() === '' || value.length > 200) {
      invalid(where + ' : identifiant invalide.');
    }
    return value;
  }

  function readPosition(value, where) {
    if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
      invalid(where + ' : position invalide.');
    }
    return value;
  }

  function readName(value, max, label, where) {
    if (typeof value !== 'string') {
      invalid(where + ' : ' + label + ' manquant.');
    }
    const name = cleanSingleLine(value);
    if (name === '') {
      invalid(where + ' : ' + label + ' manquant.');
    }
    if (name.length > max) {
      invalid(where + ' : ' + label + ' trop long (' + max + ' caractères maximum).');
    }
    return name;
  }

  function buildBackup(snapshot) {
    return {
      application: Config.APP_ID,
      version: Config.BACKUP_VERSION,
      exportedAt: new Date().toISOString(),
      lists: (snapshot.lists || []).map(function (list) {
        return { id: list.id, name: list.name, position: list.position };
      }),
      tasks: (snapshot.tasks || []).map(function (task) {
        return {
          id: task.id,
          listId: task.listId,
          title: task.title,
          description: task.description,
          fait: task.fait,
          doneAt: task.doneAt,
          tagIds: task.tagIds.slice(),
          position: task.position
        };
      }),
      tags: (snapshot.tags || []).map(function (tag) {
        return { id: tag.id, name: tag.name, color: tag.color, position: tag.position };
      })
    };
  }

  function serializeBackup(snapshot) {
    return JSON.stringify(buildBackup(snapshot), null, 2) + '\n';
  }

  function downloadBackup(snapshot) {
    const backup = buildBackup(snapshot);
    const text = JSON.stringify(backup, null, 2) + '\n';
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = Config.BACKUP_FILENAME;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    global.setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    return backup;
  }

  function parseBackup(text) {
    if (typeof text !== 'string' || text.trim() === '') {
      invalid('Le fichier est vide.');
    }
    if (text.length > Config.MAX_IMPORT_BYTES) {
      invalid('Le fichier dépasse la taille maximale autorisée (20 Mo).');
    }

    let raw;
    try {
      raw = JSON.parse(text);
    } catch (error) {
      invalid("Le fichier n'est pas un JSON valide.");
    }

    if (!isObject(raw)) {
      invalid("Le fichier ne contient pas une sauvegarde de Carnet.");
    }
    if (raw.application !== Config.APP_ID) {
      invalid("Ce fichier n'est pas une sauvegarde de Carnet.");
    }
    if (typeof raw.version !== 'number' || !Number.isInteger(raw.version)) {
      invalid('Version de sauvegarde invalide.');
    }
    if (raw.version > Config.BACKUP_VERSION) {
      invalid(
        'Cette sauvegarde utilise une version plus récente (version ' + raw.version +
        ') que cette application (version ' + Config.BACKUP_VERSION + ').'
      );
    }
    if (raw.version !== Config.BACKUP_VERSION) {
      invalid('Version de sauvegarde non prise en charge (version ' + raw.version + ').');
    }
    if (typeof raw.exportedAt !== 'string' || !Number.isFinite(Date.parse(raw.exportedAt))) {
      invalid("La date d'export de la sauvegarde est invalide.");
    }

    if (!Array.isArray(raw.lists) || !Array.isArray(raw.tasks) || !Array.isArray(raw.tags)) {
      invalid('Sauvegarde incomplète : les listes, tâches ou tags sont absents.');
    }

    const lists = [];
    const listIds = new Set();
    raw.lists.forEach(function (source, index) {
      const where = 'Liste ' + (index + 1);
      if (!isObject(source)) { invalid(where + ' : format invalide.'); }
      const item = {
        id: readId(source.id, where),
        name: readName(source.name, LIMITS.listName, 'nom', where),
        position: readPosition(source.position, where)
      };
      if (listIds.has(item.id)) { invalid(where + ' : identifiant en double.'); }
      listIds.add(item.id);
      lists.push(item);
    });

    const tags = [];
    const tagIds = new Set();
    const tagNames = new Set();
    raw.tags.forEach(function (source, index) {
      const where = 'Tag ' + (index + 1);
      if (!isObject(source)) { invalid(where + ' : format invalide.'); }
      const item = {
        id: readId(source.id, where),
        name: readName(source.name, LIMITS.tagName, 'nom', where),
        color: typeof source.color === 'string' && HEX_COLOR.test(source.color)
          ? source.color.toLowerCase()
          : null,
        position: readPosition(source.position, where)
      };
      if (item.color === null) { invalid(where + ' : couleur invalide.'); }
      if (tagIds.has(item.id)) { invalid(where + ' : identifiant en double.'); }
      const folded = item.name.toLocaleLowerCase('fr');
      if (tagNames.has(folded)) { invalid(where + ' : ce nom de tag existe déjà.'); }
      tagIds.add(item.id);
      tagNames.add(folded);
      tags.push(item);
    });

    const tasks = [];
    const taskIds = new Set();
    let doneCount = 0;
    raw.tasks.forEach(function (source, index) {
      const where = 'Tâche ' + (index + 1);
      if (!isObject(source)) { invalid(where + ' : format invalide.'); }

      const id = readId(source.id, where);
      if (taskIds.has(id)) { invalid(where + ' : identifiant en double.'); }

      if (typeof source.listId !== 'string' || !listIds.has(source.listId)) {
        invalid(where + ' : liste introuvable.');
      }
      const title = readName(source.title, LIMITS.taskTitle, 'titre', where);
      if (typeof source.description !== 'string') {
        invalid(where + ' : description invalide.');
      }
      const description = source.description.replace(/\r\n?/g, '\n');
      if (description.length > LIMITS.taskDescription) {
        invalid(where + ' : description trop longue (' + LIMITS.taskDescription + ' caractères maximum).');
      }
      if (typeof source.fait !== 'boolean') {
        invalid(where + ' : état « fait » invalide.');
      }

      let doneAt = null;
      if (source.fait) {
        if (typeof source.doneAt !== 'string' || !Number.isFinite(Date.parse(source.doneAt))) {
          invalid(where + ' : date de réalisation manquante ou invalide.');
        }
        doneAt = new Date(source.doneAt).toISOString();
        doneCount += 1;
      } else if (source.doneAt !== null && source.doneAt !== undefined) {
        invalid(where + ' : une tâche non terminée ne doit pas avoir de date de réalisation.');
      }

      if (!Array.isArray(source.tagIds)) {
        invalid(where + ' : tags invalides.');
      }
      const taskTagIds = [];
      const seenTags = new Set();
      source.tagIds.forEach(function (tagId) {
        if (typeof tagId !== 'string' || !tagIds.has(tagId)) {
          invalid(where + ' : tag introuvable.');
        }
        if (!seenTags.has(tagId)) {
          seenTags.add(tagId);
          taskTagIds.push(tagId);
        }
      });

      taskIds.add(id);
      tasks.push({
        id: id,
        listId: source.listId,
        title: title,
        description: description,
        fait: source.fait,
        doneAt: doneAt,
        tagIds: taskTagIds,
        position: readPosition(source.position, where)
      });
    });

    return {
      data: { lists: lists, tasks: tasks, tags: tags },
      summary: {
        exportedAt: new Date(raw.exportedAt).toISOString(),
        listCount: lists.length,
        taskCount: tasks.length,
        tagCount: tags.length,
        doneCount: doneCount,
        pendingCount: tasks.length - doneCount
      }
    };
  }

  global.Todo.Backup = {
    BackupError: BackupError,
    buildBackup: buildBackup,
    serializeBackup: serializeBackup,
    downloadBackup: downloadBackup,
    parseBackup: parseBackup
  };
})(window);
