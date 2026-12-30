import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { beforeEach } from 'vitest';

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
  localStorage.clear();
  document.head.innerHTML = '<meta name="theme-color" content="#000000">';
  document.body.innerHTML = '<div id="app"></div>';
  document.documentElement.dataset.theme = 'professional';
});
