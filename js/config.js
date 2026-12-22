(function (global) {
  'use strict';

  global.Todo = global.Todo || {};

  global.Todo.Config = {
    APP_NAME: 'Carnet',
    APP_ID: 'todo-locale',
    DB_NAME: 'todo-locale-db',
    DB_VERSION: 1,
    BACKUP_FILENAME: 'todo-sauvegarde.json',
    BACKUP_VERSION: 1,
    MAX_IMPORT_BYTES: 20 * 1024 * 1024,
    CHANNEL_NAME: 'todo-locale-sync',
    LIMITS: {
      listName: 60,
      tagName: 24,
      taskTitle: 160,
      taskDescription: 5000
    },
    TAG_COLORS: [
      '#b5483a',
      '#c06a1b',
      '#a57a10',
      '#2f7d4f',
      '#1d7a6a',
      '#2f6da3',
      '#4f5fae',
      '#7a4d9e',
      '#b0467a',
      '#5f6b66'
    ],
    LIST_COLORS: [
      '#2f7d4f',
      '#2f6da3',
      '#7a4d9e',
      '#c06a1b',
      '#1d7a6a',
      '#4f5fae',
      '#b5483a',
      '#a57a10'
    ]
  };
})(window);
