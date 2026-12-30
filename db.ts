import * as SQLite from 'expo-sqlite';

export type Kind = 'habit' | 'task' | 'goal' | 'workout' | 'homework' | 'note';
export type Entry = {
  id: number; kind: Kind; title: string; detail: string; category: string;
  dueDate: string; done: number; priority: string; createdAt: string;
};

let database: SQLite.SQLiteDatabase | null = null;
export async function getDb() {
  if (!database) database = await SQLite.openDatabaseAsync('lifetrack.db');
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kind TEXT NOT NULL,
      title TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT '',
      dueDate TEXT NOT NULL DEFAULT '',
      done INTEGER NOT NULL DEFAULT 0,
      priority TEXT NOT NULL DEFAULT 'Normal',
      createdAt TEXT NOT NULL
    );
  `);
  return database;
}

export async function listEntries(kind?: Kind): Promise<Entry[]> {
  const db = await getDb();
  if (kind) return db.getAllAsync<Entry>('SELECT * FROM entries WHERE kind = ? ORDER BY done ASC, id DESC', kind);
  return db.getAllAsync<Entry>('SELECT * FROM entries ORDER BY id DESC');
}
export async function addEntry(data: Omit<Entry, 'id' | 'createdAt'>) {
  const db = await getDb();
  await db.runAsync(
    'INSERT INTO entries (kind,title,detail,category,dueDate,done,priority,createdAt) VALUES (?,?,?,?,?,?,?,?)',
    data.kind, data.title.trim(), data.detail, data.category, data.dueDate, data.done, data.priority, new Date().toISOString()
  );
}
export async function updateEntry(id: number, data: Partial<Entry>) {
  const db = await getDb();
  const current = (await db.getFirstAsync<Entry>('SELECT * FROM entries WHERE id = ?', id));
  if (!current) return;
  const next = { ...current, ...data };
  await db.runAsync(
    'UPDATE entries SET title=?,detail=?,category=?,dueDate=?,done=?,priority=? WHERE id=?',
    next.title, next.detail, next.category, next.dueDate, next.done, next.priority, id
  );
}
export async function deleteEntry(id: number) {
  const db = await getDb();
  await db.runAsync('DELETE FROM entries WHERE id = ?', id);
}
export async function clearAll() {
  const db = await getDb();
  await db.runAsync('DELETE FROM entries');
}
