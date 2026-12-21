/**
 * blank
 *
 * @file        deploy/backup.mjs
 * @description The backup of the SQLite database: a copy every day, encrypted as openssl enc does, kept as DEP-07 says (7 daily, 4 weekly, 6 monthly).
 * @author      Example Author <example@example.com>
 * @copyright   Copyright (c) 2026 Example Author
 * @license     UNLICENSED
 */

import { createCipheriv, pbkdf2Sync, randomBytes } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const passphrase = process.env.BACKUP_PASSPHRASE;
if (!passphrase) throw new Error('Set BACKUP_PASSPHRASE in .env.production');
const source = process.env.DATABASE_URL ?? '/app/data/app.db';
const interval = Number(process.env.BACKUP_INTERVAL_SECONDS ?? 86400) * 1000;

/** What `openssl enc -aes-256-cbc -pbkdf2 -iter 600000 -salt` writes: "Salted__", 8 bytes of salt, and the cipher text. */
function encrypt(bytes) {
  const salt = randomBytes(8);
  const material = pbkdf2Sync(passphrase, salt, 600000, 48, 'sha256');
  const cipher = createCipheriv('aes-256-cbc', material.subarray(0, 32), material.subarray(32));
  return Buffer.concat([Buffer.from('Salted__'), salt, cipher.update(bytes), cipher.final()]);
}

/** The newest 7 daily files, the first 4 Sundays and the first 6 first days of a month. */
function prune() {
  const files = readdirSync('/backups').filter((name) => name.endsWith('.dump.enc')).sort().reverse();
  const dateOf = (name) => name.match(/-(\d{4}-\d{2}-\d{2})\.dump\.enc$/)?.[1] ?? '';
  const keep = new Set(files.slice(0, 7));
  for (const name of files.filter((file) => new Date(`${dateOf(file)}T00:00:00Z`).getUTCDay() === 0).slice(0, 4)) keep.add(name);
  for (const name of files.filter((file) => dateOf(file).endsWith('-01')).slice(0, 6)) keep.add(name);
  for (const name of files) if (!keep.has(name)) rmSync(`/backups/${name}`);
}

for (;;) {
  const day = new Date().toISOString().slice(0, 10);
  const target = `/backups/sqlite-${day}.dump.enc`;
  if (!existsSync(source)) throw new Error(`There is no database at ${source}`);
  // A consistent copy, whatever the writers do meanwhile.
  const copy = `/tmp/backup-${day}.db`;
  rmSync(copy, { force: true });
  new DatabaseSync(source).exec(`VACUUM INTO '${copy}'`);
  writeFileSync(`${target}.partial`, encrypt(readFileSync(copy)));
  renameSync(`${target}.partial`, target);
  rmSync(copy);
  prune();
  console.log(`backup ${target} done`);
  if (process.env.BACKUP_ONCE) break;
  await new Promise((resolve) => setTimeout(resolve, interval));
}
