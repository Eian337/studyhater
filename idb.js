// 기기 안 저장소(IndexedDB). 자료(pack) 사본과 문제별 필기를 보관합니다.
// Planerr와 같은 주소(eian337.github.io)를 쓰므로 이름을 'studyhater'로 따로 둡니다.
const DB_NAME = 'studyhater';
let dbp = null;

function open() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, 1);
    r.onupgradeneeded = () => {
      const db = r.result;
      if (!db.objectStoreNames.contains('packs')) db.createObjectStore('packs');
      if (!db.objectStoreNames.contains('ink')) db.createObjectStore('ink');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}

function tx(store, mode, fn) {
  return open().then(db => new Promise((res, rej) => {
    const t = db.transaction(store, mode), s = t.objectStore(store);
    const out = fn(s);
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  }));
}

export const idb = {
  get: (store, key) => tx(store, 'readonly', s => s.get(key)),
  set: (store, key, val) => tx(store, 'readwrite', s => s.put(val, key)),
  del: (store, key) => tx(store, 'readwrite', s => s.delete(key)),
  keys: store => tx(store, 'readonly', s => s.getAllKeys()),
  clear: store => tx(store, 'readwrite', s => s.clear()),
};
