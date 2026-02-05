import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '..', 'data');
const dbPath = path.join(dataDir, 'chat.db');

// Ensure data directory exists
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    conversation_id TEXT NOT NULL,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (conversation_id) REFERENCES conversations(id)
  );

  CREATE INDEX IF NOT EXISTS idx_messages_conversation_id ON messages(conversation_id);
`);

export interface Message {
  id?: number;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at?: string;
}

export interface Conversation {
  id: string;
  created_at: string;
  updated_at: string;
}

export function createConversation(id: string): Conversation {
  const stmt = db.prepare(
    'INSERT INTO conversations (id) VALUES (?) RETURNING id, created_at, updated_at'
  );
  return stmt.get(id) as Conversation;
}

export function getConversation(id: string): Conversation | undefined {
  const stmt = db.prepare('SELECT * FROM conversations WHERE id = ?');
  return stmt.get(id) as Conversation | undefined;
}

export function deleteConversation(id: string): void {
  const deleteMessages = db.prepare('DELETE FROM messages WHERE conversation_id = ?');
  const deleteConv = db.prepare('DELETE FROM conversations WHERE id = ?');

  const deleteTransaction = db.transaction(() => {
    deleteMessages.run(id);
    deleteConv.run(id);
  });

  deleteTransaction();
}

export function deleteAllConversations(): number {
  const deleteMessages = db.prepare('DELETE FROM messages');
  const deleteConvs = db.prepare('DELETE FROM conversations');

  const deleteTransaction = db.transaction(() => {
    deleteMessages.run();
    const result = deleteConvs.run();
    return result.changes;
  });

  return deleteTransaction();
}

export function addMessage(message: Omit<Message, 'id' | 'created_at'>): Message {
  const stmt = db.prepare('INSERT INTO messages (conversation_id, role, content) VALUES (?, ?, ?)');
  const result = stmt.run(message.conversation_id, message.role, message.content);

  const updateConv = db.prepare(
    'UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?'
  );
  updateConv.run(message.conversation_id);

  return {
    id: result.lastInsertRowid as number,
    ...message,
  };
}

export function getMessages(conversationId: string): Message[] {
  const stmt = db.prepare(
    'SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC'
  );
  return stmt.all(conversationId) as Message[];
}

export interface ConversationWithPreview extends Conversation {
  preview: string | null;
}

export function getAllConversationsWithPreview(): ConversationWithPreview[] {
  const stmt = db.prepare(`
    SELECT
      c.id, c.created_at, c.updated_at,
      (SELECT content FROM messages m
       WHERE m.conversation_id = c.id AND m.role = 'user'
       ORDER BY m.created_at ASC LIMIT 1) as preview
    FROM conversations c
    ORDER BY c.updated_at DESC
  `);
  return stmt.all() as ConversationWithPreview[];
}

export default db;
