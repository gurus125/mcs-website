// Backs up everything the site cannot recreate: the database, uploaded photos and private files (CVs, DockLock documents).
//   npm run backup
// Writes backups/<date_time>/ and keeps the newest BACKUP_KEEP copies (default 14). Safe while the website is running.
// These copies sit on the same server: also download one regularly, or turn on your hosting provider's snapshots.
import './env';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';

/** Folder name in India time (DOCKLOCK_TIMEZONE), e.g. 2026-12-14_02-30-00. */
function stamp() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: process.env.DOCKLOCK_TIMEZONE || 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}_${p.hour}-${p.minute}-${p.second}`;
}

export async function backup() {
  // Backups hold private CVs and documents: readable by this user only, whatever the server's default.
  const previous = process.umask(0o077);
  try { return await run(); } finally { process.umask(previous); }
}

async function run() {
  const root = path.resolve(process.env.BACKUP_DIR || './backups');
  const keep = Math.max(1, Number(process.env.BACKUP_KEEP) || 14);
  const dir = path.join(root, stamp());
  mkdirSync(dir, { recursive: true });

  const url = process.env.DATABASE_URL || 'file:./data/mcs.db';
  if (url.startsWith('file:')) {
    // VACUUM INTO writes a consistent copy even while the website is writing to the database.
    const client = createClient({ url });
    const target = path.join(dir, 'mcs.db');
    await client.execute({ sql: 'VACUUM INTO ?', args: [target] });
    client.close();
  } else {
    writeFileSync(path.join(dir, 'DATABASE-NOT-INCLUDED.txt'), 'The database is hosted (Turso/libSQL). Use its own backups.\n');
  }
  for (const [name, env, def] of [['uploads', 'UPLOAD_DIR', './uploads'], ['private-storage', 'PRIVATE_STORAGE_DIR', './private-storage']] as const) {
    const from = path.resolve(process.env[env] || def);
    if (existsSync(from)) cpSync(from, path.join(dir, name), { recursive: true });
  }

  const old = readdirSync(root).filter((d) => /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}$/.test(d) && statSync(path.join(root, d)).isDirectory()).sort();
  for (const d of old.slice(0, Math.max(0, old.length - keep))) rmSync(path.join(root, d), { recursive: true, force: true });
  return dir;
}

if (process.argv[1] && path.basename(process.argv[1]).startsWith('backup')) {
  backup().then((dir) => { console.log(`Backup saved: ${dir}`); process.exit(0); }).catch((e) => { console.error('Backup failed:', e.message || e); process.exit(1); });
}
