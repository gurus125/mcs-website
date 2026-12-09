import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, eq, gt, lt } from 'drizzle-orm';
import { db, schema } from '@/db';
import { randomToken, sha256 } from './crypto';
import { emailConfigured } from './mailer';
import { DL_BASE } from '../config';

export const DL_COOKIE = 'dl_session';
const SESSION_DAYS = 30;

export async function createSession(userId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.insert(schema.dlSessions).values({ userId, tokenHash: sha256(token), expiresAt });
  // Opportunistic clean-up of this user's expired sessions.
  await db.delete(schema.dlSessions).where(and(eq(schema.dlSessions.userId, userId), lt(schema.dlSessions.expiresAt, new Date())));
  cookies().set(DL_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', path: '/', expires: expiresAt,
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1',
  });
}

export async function destroySession() {
  const token = cookies().get(DL_COOKIE)?.value;
  if (token) await db.delete(schema.dlSessions).where(eq(schema.dlSessions.tokenHash, sha256(token)));
  cookies().delete(DL_COOKIE);
}

export async function destroyAllSessions(userId: string) {
  await db.delete(schema.dlSessions).where(eq(schema.dlSessions.userId, userId));
}

/** The signed-in seafarer (validated against the database), or null. Cached per request. */
export const currentSeafarer = cache(async () => {
  const token = cookies().get(DL_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const row = await db
    .select({ id: schema.dlUsers.id, email: schema.dlUsers.email, emailVerifiedAt: schema.dlUsers.emailVerifiedAt, profile: schema.dlProfiles })
    .from(schema.dlSessions)
    .innerJoin(schema.dlUsers, eq(schema.dlUsers.id, schema.dlSessions.userId))
    .leftJoin(schema.dlProfiles, eq(schema.dlProfiles.userId, schema.dlUsers.id))
    .where(and(eq(schema.dlSessions.tokenHash, sha256(token)), gt(schema.dlSessions.expiresAt, new Date())))
    .get();
  return row ?? null;
});

export type Seafarer = NonNullable<Awaited<ReturnType<typeof currentSeafarer>>>;

/**
 * True while an account still has to confirm its email address before the wallet opens. Only a site that can
 * send email asks for this: without an email provider nobody could confirm, so DockLock works as before.
 */
export const needsEmailVerification = (s: { emailVerifiedAt: Date | null }) => emailConfigured() && !s.emailVerifiedAt;

/** For pages/actions that need a signed-in seafarer with a confirmed email. Redirects to login or the confirm page otherwise. */
export async function requireSeafarer(opts: { allowNotOnboarded?: boolean } = {}) {
  const s = await currentSeafarer();
  if (!s) redirect(`${DL_BASE}/login`);
  if (needsEmailVerification(s)) redirect(`${DL_BASE}/verify-email`);
  if (!opts.allowNotOnboarded && !s.profile?.onboardedAt) redirect(`${DL_BASE}/onboarding`);
  return s;
}
