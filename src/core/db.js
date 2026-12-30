/** One object store holding one document, so every change is a single atomic transaction. */
const STORE = 'kv';
const KEY = 'doc';

export function openDb(name, idb = globalThis.indexedDB) {
  return new Promise((resolve, reject) => {
    const request = idb.open(name, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE);
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    request.onerror = () => reject(request.error);
  });
}

/**
 * Reads the document and, when `change` is given, writes what it returns, all in one
 * transaction. Two tabs can therefore never overwrite each other.
 */
export function transact(db, change) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, change ? 'readwrite' : 'readonly');
    const store = tx.objectStore(STORE);
    const read = store.get(KEY);
    let result;
    let failure;
    read.onsuccess = () => {
      try {
        result = change ? change(read.result) : read.result;
        if (change) store.put(result, KEY);
      } catch (error) {
        failure = error;
        tx.abort();
      }
    };
    tx.oncomplete = () => resolve(result);
    tx.onabort = () => reject(failure ?? tx.error);
  });
}
