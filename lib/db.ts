import "server-only";
import { mkdirSync } from "node:fs";
import { createClient, type Client, type InValue } from "@libsql/client";
import { seed } from "./seed";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS categories (id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS collections (id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, show_home INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY, slug TEXT UNIQUE NOT NULL, name TEXT NOT NULL, price INTEGER NOT NULL,
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    collection_id INTEGER REFERENCES collections(id) ON DELETE SET NULL,
    short TEXT NOT NULL DEFAULT '', description TEXT NOT NULL DEFAULT '', care TEXT NOT NULL DEFAULT '',
    sizes TEXT NOT NULL DEFAULT '[]', images TEXT NOT NULL DEFAULT '[]',
    video TEXT NOT NULL DEFAULT '', instagram TEXT NOT NULL DEFAULT '',
    best_seller INTEGER NOT NULL DEFAULT 0, new_arrival INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active', sort INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, mime TEXT NOT NULL, data BLOB NOT NULL, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL, token TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT '', country TEXT NOT NULL DEFAULT '',
    note TEXT NOT NULL DEFAULT '', admin_note TEXT NOT NULL DEFAULT '', items TEXT NOT NULL,
    subtotal INTEGER NOT NULL, delivery INTEGER, total INTEGER NOT NULL,
    method TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending', paid_at TEXT, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id INTEGER PRIMARY KEY, ref TEXT UNIQUE NOT NULL, type TEXT NOT NULL, mode TEXT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL,
    phone TEXT NOT NULL, date TEXT NOT NULL, time TEXT NOT NULL, note TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL)`,
  `CREATE UNIQUE INDEX IF NOT EXISTS bookings_slot ON bookings(date, time) WHERE status != 'cancelled'`,
  `CREATE TABLE IF NOT EXISTS messages (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL, subject TEXT NOT NULL, body TEXT NOT NULL, read INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS subscribers (email TEXT PRIMARY KEY, created_at TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS faqs (id INTEGER PRIMARY KEY, question TEXT NOT NULL, answer TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS slides (id INTEGER PRIMARY KEY, eyebrow TEXT NOT NULL DEFAULT '', title TEXT NOT NULL, sub TEXT NOT NULL DEFAULT '', href TEXT NOT NULL DEFAULT '/shop', image TEXT NOT NULL, sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1)`,
  `CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hits (key TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS hits_key ON hits(key, at)`,
];

async function open(): Promise<Client> {
  const url = process.env.DATABASE_URL || "file:data/owalesman.db";
  if (url === "file:data/owalesman.db") mkdirSync("data", { recursive: true });
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  await client.batch(SCHEMA, "write");
  // Adds the columns that databases made before product videos do not have.
  const have = (await client.execute("PRAGMA table_info(products)")).rows.map((r) => r.name);
  for (const column of ["video", "instagram"]) {
    if (!have.includes(column)) await client.execute(`ALTER TABLE products ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`).catch((error) => {
      if (!/duplicate column/i.test(String(error))) throw error;
    });
  }
  const done = await client.execute("SELECT 1 FROM settings WHERE key = '_seeded'");
  if (!done.rows.length) {
    // One transaction: the marker's primary key stops a second seeding if two workers start together.
    await client.batch(["INSERT INTO settings (key, value) VALUES ('_seeded', '1')", ...seed()], "write").catch(async (error) => {
      const again = await client.execute("SELECT 1 FROM settings WHERE key = '_seeded'");
      if (!again.rows.length) throw error;
    });
  }
  return client;
}

const g = globalThis as unknown as { __db?: Promise<Client> };

export function db(): Promise<Client> {
  g.__db ??= open().catch((error) => {
    g.__db = undefined;
    throw error;
  });
  return g.__db;
}

export async function all<T>(sql: string, args: InValue[] = []): Promise<T[]> {
  const result = await (await db()).execute({ sql, args });
  // Plain objects, so rows can be passed to client components.
  return result.rows.map((row) => Object.fromEntries(result.columns.map((c, i) => [c, row[i]]))) as T[];
}

export async function one<T>(sql: string, args: InValue[] = []): Promise<T | undefined> {
  return (await all<T>(sql, args))[0];
}

export async function run(sql: string, args: InValue[] = []) {
  return (await db()).execute({ sql, args });
}

/** Allows `max` events per window. Returns false once the limit is passed. */
export async function allow(key: string, max: number, windowMs: number): Promise<boolean> {
  const now = Date.now();
  await run("DELETE FROM hits WHERE at < ?", [now - 86_400_000]);
  await run("INSERT INTO hits (key, at) VALUES (?, ?)", [key, now]);
  const row = await one<{ n: number }>("SELECT COUNT(*) AS n FROM hits WHERE key = ? AND at > ?", [key, now - windowMs]);
  return (row?.n ?? 0) <= max;
}
