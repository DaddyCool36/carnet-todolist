(function (global) {
  'use strict';

  const Config = global.Todo.Config;
  const STORES = ['lists', 'tasks', 'tags'];
  let db = null;

  function open() {
    return new Promise(function (resolve, reject) {
      if (!('indexedDB' in global)) {
        reject(new Error("IndexedDB n'est pas disponible dans ce navigateur."));
        return;
      }

      let request;
      try {
        request = global.indexedDB.open(Config.DB_NAME, Config.DB_VERSION);
      } catch (error) {
        reject(error);
        return;
      }

      request.onupgradeneeded = function () {
        const database = request.result;
        STORES.forEach(function (name) {
          if (!database.objectStoreNames.contains(name)) {
            const store = database.createObjectStore(name, { keyPath: 'id' });
            if (name === 'tasks') {
              store.createIndex('by-list', 'listId', { unique: false });
            }
          }
        });
      };

      request.onblocked = function () {
        reject(new Error(
          "La base locale est occupée par un autre onglet. Fermez les autres onglets de Carnet puis rechargez la page."
        ));
      };

      request.onerror = function () {
        reject(request.error || new Error("Impossible d'ouvrir la base locale."));
      };

      request.onsuccess = function () {
        db = request.result;
        db.onversionchange = function () {
          try { db.close(); } catch (error) { /* déjà fermée */ }
          db = null;
        };
        resolve();
      };
    });
  }

  function readAll() {
    return new Promise(function (resolve, reject) {
      if (!db) {
        reject(new Error("La base locale n'est pas ouverte."));
        return;
      }

      let tx;
      try {
        tx = db.transaction(STORES, 'readonly');
      } catch (error) {
        reject(error);
        return;
      }

      const result = { lists: [], tasks: [], tags: [] };
      tx.oncomplete = function () { resolve(result); };
      tx.onerror = function () { reject(tx.error || new Error('Lecture de la base impossible.')); };
      tx.onabort = function () { reject(tx.error || new Error('Lecture de la base interrompue.')); };

      STORES.forEach(function (name) {
        const request = tx.objectStore(name).getAll();
        request.onsuccess = function () { result[name] = request.result || []; };
      });
    });
  }

  function applyChanges(changes) {
    return new Promise(function (resolve, reject) {
      if (!db) {
        reject(new Error("La base locale n'est pas ouverte."));
        return;
      }

      let tx;
      try {
        tx = db.transaction(STORES, 'readwrite');
      } catch (error) {
        reject(error);
        return;
      }

      let settled = false;
      function fail(error) {
        if (settled) { return; }
        settled = true;
        reject(error || new Error("L'enregistrement dans la base locale a échoué."));
      }

      tx.oncomplete = function () {
        if (settled) { return; }
        settled = true;
        resolve();
      };
      tx.onerror = function () { fail(tx.error); };
      tx.onabort = function () { fail(tx.error); };

      try {
        STORES.forEach(function (name) {
          const store = tx.objectStore(name);
          const ops = (changes && changes[name]) || {};
          (ops.delete || []).forEach(function (id) { store.delete(id); });
          (ops.put || []).forEach(function (record) { store.put(record); });
        });
      } catch (error) {
        try { tx.abort(); } catch (abortError) { /* transaction déjà terminée */ }
        fail(error);
      }
    });
  }

  function replaceAll(data) {
    return new Promise(function (resolve, reject) {
      if (!db) {
        reject(new Error("La base locale n'est pas ouverte."));
        return;
      }

      let tx;
      try {
        tx = db.transaction(STORES, 'readwrite');
      } catch (error) {
        reject(error);
        return;
      }

      let settled = false;
      function fail(error) {
        if (settled) { return; }
        settled = true;
        reject(error || new Error("Le remplacement des données a échoué."));
      }

      tx.oncomplete = function () {
        if (settled) { return; }
        settled = true;
        resolve();
      };
      tx.onerror = function () { fail(tx.error); };
      tx.onabort = function () { fail(tx.error); };

      try {
        STORES.forEach(function (name) {
          const store = tx.objectStore(name);
          store.clear();
          (data[name] || []).forEach(function (record) { store.put(record); });
        });
      } catch (error) {
        try { tx.abort(); } catch (abortError) { /* transaction déjà terminée */ }
        fail(error);
      }
    });
  }

  function close() {
    if (db) {
      try { db.close(); } catch (error) { /* déjà fermée */ }
      db = null;
    }
  }

  global.Todo.Store = {
    open: open,
    readAll: readAll,
    applyChanges: applyChanges,
    replaceAll: replaceAll,
    close: close
  };
})(window);
