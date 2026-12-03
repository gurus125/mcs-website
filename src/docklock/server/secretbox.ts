import 'server-only';
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

// AES-256-GCM with a key derived from SHARE_LINK_SECRET (or AUTH_SECRET). Used so the owner can re-copy
// a share link, while a leaked database alone cannot produce working links.
function key() {
  const s = process.env.SHARE_LINK_SECRET || process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error('SHARE_LINK_SECRET (or AUTH_SECRET) must be at least 32 characters.');
  return createHash('sha256').update('docklock-share-links:' + s).digest();
}

export function seal(plain: string) {
  const iv = randomBytes(12);
  const c = createCipheriv('aes-256-gcm', key(), iv);
  const enc = Buffer.concat([c.update(plain, 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64url')).join('.');
}

export function open(sealed: string | null | undefined): string | null {
  if (!sealed) return null;
  try {
    const [iv, tag, enc] = sealed.split('.').map((p) => Buffer.from(p, 'base64url'));
    const d = createDecipheriv('aes-256-gcm', key(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch {
    return null; // e.g. the secret was changed
  }
}
