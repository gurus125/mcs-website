import 'server-only';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

/**
 * Private file storage for DockLock. Files live OUTSIDE the public web folder and are only ever
 * returned by route handlers that have checked ownership (or a valid share link).
 * Keys look like `<userId>/<random-uuid>.<ext>` and are never sent to the browser.
 */
export const PRIVATE_ROOT = path.resolve(process.env.PRIVATE_STORAGE_DIR || './private-storage');

const KEY_RE = /^[0-9a-f-]{36}\/(docs|avatars)\/[0-9a-f-]{36}\.(pdf|jpg|png)$/;

function resolveKey(key: string) {
  if (!KEY_RE.test(key)) throw new Error('Invalid storage key');
  const full = path.join(PRIVATE_ROOT, key);
  if (!full.startsWith(PRIVATE_ROOT + path.sep)) throw new Error('Invalid storage key');
  return full;
}

export async function putFile(userId: string, kind: 'docs' | 'avatars', ext: string, bytes: Uint8Array) {
  const key = `${userId}/${kind}/${crypto.randomUUID()}.${ext}`;
  const full = resolveKey(key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes, { mode: 0o600 });
  return key;
}

export const getFile = (key: string) => readFile(resolveKey(key));

export async function deleteFile(key: string | null | undefined) {
  if (!key) return;
  try { await rm(resolveKey(key), { force: true }); } catch { /* already gone */ }
}

export async function deleteUserFiles(userId: string) {
  if (!/^[0-9a-f-]{36}$/.test(userId)) return;
  await rm(path.join(PRIVATE_ROOT, userId), { recursive: true, force: true });
}
