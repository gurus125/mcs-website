// Signed session token (works in middleware/edge and in Node).
import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'mcs_session';
export const SESSION_DAYS = 7;
export type SessionPayload = { uid: string; role: 'ADMIN' | 'STAFF' };

function key() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) throw new Error('AUTH_SECRET must be set to a random string of at least 32 characters.');
  return new TextEncoder().encode(s);
}

export async function signSession(p: SessionPayload) {
  return new SignJWT(p).setProtectedHeader({ alg: 'HS256' }).setIssuedAt().setExpirationTime(`${SESSION_DAYS}d`).sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionPayload | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    return { uid: String(payload.uid), role: payload.role === 'ADMIN' ? 'ADMIN' : 'STAFF' };
  } catch {
    return null;
  }
}
