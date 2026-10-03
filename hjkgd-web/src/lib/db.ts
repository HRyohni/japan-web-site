import 'server-only';

import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * SQLite via Node's built-in driver - no native module to compile.
 * The whole site runs off one file under data/, so a backup is a file copy.
 */

/**
 * Where the database and uploads live.
 *
 * In production this points outside the project (e.g. /var/lib/hjkgd) so a
 * deploy can never overwrite it. It must NOT be a symlink inside the project:
 * the bundler walks the project tree at build time, follows the link out of
 * the root and fails with "leaves the filesystem root".
 */
const DATA_DIR = process.env.HJKGD_DATA_DIR
  ? path.resolve(process.env.HJKGD_DATA_DIR)
  : path.join(process.cwd(), 'data');

export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_PATH = path.join(DATA_DIR, 'hjkgd.db');

/**
 * Localised text is stored as a JSON object keyed by locale, so adding a
 * language never means adding columns.
 */
const MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: '001_init',
    sql: `
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name          TEXT NOT NULL DEFAULT '',
      role          TEXT NOT NULL DEFAULT 'editor',
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      filename      TEXT NOT NULL UNIQUE,
      original_name TEXT NOT NULL DEFAULT '',
      mime          TEXT NOT NULL DEFAULT '',
      size          INTEGER NOT NULL DEFAULT 0,
      alt           TEXT NOT NULL DEFAULT '{}',
      created_at    TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS posts (
      id           INTEGER PRIMARY KEY AUTOINCREMENT,
      slug         TEXT NOT NULL UNIQUE,
      division     TEXT NOT NULL DEFAULT 'kulturno',
      category     TEXT NOT NULL DEFAULT 'vijesti',
      status       TEXT NOT NULL DEFAULT 'draft',
      published_at TEXT,
      cover_id     INTEGER REFERENCES media(id) ON DELETE SET NULL,
      title        TEXT NOT NULL DEFAULT '{}',
      excerpt      TEXT NOT NULL DEFAULT '{}',
      body         TEXT NOT NULL DEFAULT '{}',
      tags         TEXT NOT NULL DEFAULT '[]',
      source_url   TEXT NOT NULL DEFAULT '',
      created_at   TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS posts_division_idx ON posts(division, status, published_at DESC);

    CREATE TABLE IF NOT EXISTS pages (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      slug       TEXT NOT NULL,
      division   TEXT NOT NULL DEFAULT 'kulturno',
      status     TEXT NOT NULL DEFAULT 'draft',
      title      TEXT NOT NULL DEFAULT '{}',
      blocks     TEXT NOT NULL DEFAULT '[]',
      seo        TEXT NOT NULL DEFAULT '{}',
      nav_order  INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(division, slug)
    );

    CREATE TABLE IF NOT EXISTS sections (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      slug        TEXT NOT NULL UNIQUE,
      division    TEXT NOT NULL DEFAULT 'kulturno',
      name        TEXT NOT NULL DEFAULT '{}',
      lead        TEXT NOT NULL DEFAULT '',
      lead_role   TEXT NOT NULL DEFAULT '{}',
      body        TEXT NOT NULL DEFAULT '{}',
      order_index INTEGER NOT NULL DEFAULT 0,
      status      TEXT NOT NULL DEFAULT 'published'
    );

    CREATE TABLE IF NOT EXISTS publications (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      year        INTEGER,
      title       TEXT NOT NULL DEFAULT '{}',
      file_url    TEXT NOT NULL DEFAULT '',
      note        TEXT NOT NULL DEFAULT '{}',
      order_index INTEGER NOT NULL DEFAULT 0,
      status      TEXT NOT NULL DEFAULT 'published'
    );

    CREATE TABLE IF NOT EXISTS links (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      group_name  TEXT NOT NULL DEFAULT 'general',
      title       TEXT NOT NULL DEFAULT '{}',
      url         TEXT NOT NULL DEFAULT '',
      address     TEXT NOT NULL DEFAULT '',
      phone       TEXT NOT NULL DEFAULT '',
      fax         TEXT NOT NULL DEFAULT '',
      email       TEXT NOT NULL DEFAULT '',
      order_index INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS settings (
      key   TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '{}'
    );
    `,
  },
  {
    // Zajednicke stranice ("site") pojavljuju se u glavnom izborniku. Stranica
    // koja tamo ne treba stajati — npr. odredisna za jednu akciju — iskljuci se
    // ovom zastavicom. Zadano je 1, pa nova stranica bude vidljiva sama od sebe.
    id: '002_pages_in_nav',
    sql: `ALTER TABLE pages ADD COLUMN in_nav INTEGER NOT NULL DEFAULT 1;`,
  },
  {
    // Sekcije su preimenovane u odjele, pa im se promijenila i javna adresa.
    // Linkovi spremljeni prije toga rade i dalje, preko preusmjeravanja u
    // next.config.mjs, ali ih birac odredista ne bi prepoznao i nudio bi ih
    // kao rucni unos. Zato se prepisu na novu adresu.
    id: '003_sekcije_u_odjele',
    sql: `UPDATE pages
            SET blocks = REPLACE(blocks, '/sekcije/', '/odjeli/')
          WHERE blocks LIKE '%/sekcije/%';
          UPDATE links
            SET url = REPLACE(url, '/sekcije/', '/odjeli/')
          WHERE url LIKE '%/sekcije/%';`,
  },
];

let db: DatabaseSync | null = null;

function migrate(conn: DatabaseSync) {
  conn.exec(`CREATE TABLE IF NOT EXISTS _migrations (
    id TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`);
  const applied = new Set(
    conn
      .prepare('SELECT id FROM _migrations')
      .all()
      .map((r) => String((r as { id: string }).id)),
  );
  for (const m of MIGRATIONS) {
    if (applied.has(m.id)) continue;
    conn.exec(m.sql);
    conn.prepare('INSERT INTO _migrations (id) VALUES (?)').run(m.id);
  }
}

export function getDb(): DatabaseSync {
  if (db) return db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const conn = new DatabaseSync(DB_PATH);
  conn.exec('PRAGMA journal_mode = WAL;');
  conn.exec('PRAGMA foreign_keys = ON;');
  migrate(conn);
  db = conn;
  return db;
}

/* ---------- JSON helpers ---------------------------------------------- */

/** Parse a JSON text column, returning `fallback` on anything unexpected. */
export function json<T>(raw: unknown, fallback: T): T {
  if (raw == null) return fallback;
  if (typeof raw === 'object') return raw as T;
  try {
    const parsed = JSON.parse(String(raw));
    return parsed == null ? fallback : (parsed as T);
  } catch {
    return fallback;
  }
}

export function stringify(value: unknown): string {
  return JSON.stringify(value ?? null);
}

export function nowIso(): string {
  return new Date().toISOString();
}
