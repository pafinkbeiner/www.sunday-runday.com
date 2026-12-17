import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export type Database = DatabaseSync;

// Schema changes, applied in order. Each entry runs exactly once per database;
// the number of applied entries is stored in SQLite's user_version.
// Only ever append new entries: never edit or reorder ones that have shipped.
//
// Example for a later entry (e.g. for the Garmin integration):
//   `CREATE TABLE members (
//      id INTEGER PRIMARY KEY,
//      name TEXT NOT NULL,
//      created_at TEXT NOT NULL DEFAULT (datetime('now'))
//    ) STRICT;`
const migrations: readonly string[] = [
  // 1: Whether the run of a division takes place on a given Sunday. Without a
  // row it takes place as usual; a row is only needed to cancel a run (or to
  // add a note).
  `CREATE TABLE run_status (
     division TEXT NOT NULL,
     date TEXT NOT NULL,
     status TEXT NOT NULL CHECK (status IN ('findet-statt', 'faellt-aus')),
     note TEXT,
     updated_at TEXT NOT NULL DEFAULT (datetime('now')),
     PRIMARY KEY (division, date)
   ) STRICT;`
];

function migrate(db: DatabaseSync): void {
  const row = db.prepare('PRAGMA user_version').get() as { user_version: number };
  const current = row.user_version;
  if (current > migrations.length) {
    throw new Error(
      `Die Datenbank hat Schema-Version ${current}, dieser Code kennt nur ${migrations.length}. ` +
      'Läuft eine ältere Version des Backends?'
    );
  }
  for (let version = current; version < migrations.length; version++) {
    db.exec('BEGIN');
    try {
      db.exec(migrations[version]!);
      db.exec(`PRAGMA user_version = ${version + 1}`);
      db.exec('COMMIT');
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
}

export function openDatabase(file: string): Database {
  mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;
  `);
  migrate(db);
  return db;
}
