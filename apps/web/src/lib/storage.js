// IndexedDB helpers using Dexie for storing chat data
import Dexie from 'dexie';

// Initialize Dexie database
const db = new Dexie('whatsappViewerDB');

// Define schema
db.version(1).stores({
  chats: '++id, timestamp'
});

export async function saveChat(chat) {
  const item = { ...chat, timestamp: chat.timestamp || Date.now() };
  const id = await db.chats.put(item);
  return { ...item, id };
}

export async function getAllChats() {
  return await db.chats.toArray();
}

export async function getChat(id) {
  return await db.chats.get(id);
}

export async function deleteChat(id) {
  await db.chats.delete(id);
}

export async function loadLastChat() {
  const chat = await db.chats
    .orderBy('timestamp')
    .reverse()
    .first();
  return chat || null;
}
