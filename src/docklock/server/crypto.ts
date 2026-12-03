import 'server-only';
import { createHash, randomBytes } from 'node:crypto';

/** 256-bit random token, URL-safe. Used for sessions, password resets and share links. */
export const randomToken = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');
