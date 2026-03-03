// minimal IndexedDB helpers for storing chat data

const DB_NAME = 'whatsappViewerDB';
const DB_VERSION = 1;
const STORE_CHATS = 'chats';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_CHATS)) {
        const store = db.createObjectStore(STORE_CHATS, { keyPath: 'id', autoIncrement: true });
        store.createIndex('byDate', 'timestamp');
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveChat(chat) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CHATS, 'readwrite');
    const store = tx.objectStore(STORE_CHATS);
    const item = { ...chat, timestamp: chat.timestamp || Date.now() };
    store.put(item);
    tx.oncomplete = () => {
      db.close();
      resolve(item);
    };
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAllChats() {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CHATS, 'readonly');
    const store = tx.objectStore(STORE_CHATS);
    const req = store.getAll();
    req.onsuccess = () => {
      db.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getChat(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CHATS, 'readonly');
    const store = tx.objectStore(STORE_CHATS);
    const req = store.get(id);
    req.onsuccess = () => {
      db.close();
      resolve(req.result);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteChat(id) {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_CHATS, 'readwrite');
    const store = tx.objectStore(STORE_CHATS);
    const req = store.delete(id);
    req.onsuccess = () => {
      db.close();
      resolve();
    };
    req.onerror = () => reject(req.error);
  });
}

export async function loadLastChat() {
  const chats = await getAllChats();
  if (chats.length === 0) return null;
  // find latest by timestamp
  chats.sort((a,b)=>b.timestamp - a.timestamp);
  return chats[0];
}
