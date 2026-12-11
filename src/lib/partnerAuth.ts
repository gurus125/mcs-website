import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, eq, gt, lt, ne } from 'drizzle-orm';
import { db, schema } from '@/db';
import { randomToken, sha256 } from '@/docklock/server/crypto';

// Sign-in for institute partners. Kept apart from staff and seafarer sign-in on purpose:
// a partner account can only ever see and change its own institute.

export const PARTNER_COOKIE = 'mcs_partner';
const SESSION_DAYS = 14;

export async function createPartnerSession(accountId: string) {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86400_000);
  await db.insert(schema.partnerSessions).values({ accountId, tokenHash: sha256(token), expiresAt });
  await db.delete(schema.partnerSessions).where(and(eq(schema.partnerSessions.accountId, accountId), lt(schema.partnerSessions.expiresAt, new Date())));
  cookies().set(PARTNER_COOKIE, token, {
    httpOnly: true, sameSite: 'lax', path: '/', expires: expiresAt,
    secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1',
  });
}

export async function destroyPartnerSession() {
  const token = cookies().get(PARTNER_COOKIE)?.value;
  if (token) await db.delete(schema.partnerSessions).where(eq(schema.partnerSessions.tokenHash, sha256(token)));
  cookies().delete(PARTNER_COOKIE);
}

/** Signs the account out everywhere (password changed, account disabled). */
export async function destroyAllPartnerSessions(accountId: string) {
  await db.delete(schema.partnerSessions).where(eq(schema.partnerSessions.accountId, accountId));
}

/** The signed-in partner account and the institute it manages (if approved). Disabled accounts count as signed out. Cached per request. */
export const currentPartner = cache(async () => {
  const token = cookies().get(PARTNER_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const row = await db
    .select({ account: schema.partnerAccounts, institute: schema.institutes })
    .from(schema.partnerSessions)
    .innerJoin(schema.partnerAccounts, eq(schema.partnerAccounts.id, schema.partnerSessions.accountId))
    .leftJoin(schema.institutes, eq(schema.institutes.id, schema.partnerAccounts.instituteId))
    .where(and(eq(schema.partnerSessions.tokenHash, sha256(token)), gt(schema.partnerSessions.expiresAt, new Date()), ne(schema.partnerAccounts.status, 'DISABLED')))
    .get();
  return row ?? null;
});

export type Partner = NonNullable<Awaited<ReturnType<typeof currentPartner>>>;
export type ActivePartner = Partner & { institute: schema.Institute };

/** Approved and linked to an institute: the only state in which the portal can change anything. */
export const isActivePartner = (p: Partner): p is ActivePartner => p.account.status === 'APPROVED' && !!p.institute;

/** For portal pages and actions. Signed-out visitors go to sign-in; accounts still under review go to the portal home, which explains. */
export async function requirePartner(): Promise<ActivePartner> {
  const p = await currentPartner();
  if (!p) redirect('/partners/login');
  if (!isActivePartner(p)) redirect('/partners');
  return p;
}

/** The offering, if it belongs to this partner's institute. Every portal change goes through a check like this. */
export async function ownOffering(p: ActivePartner, offeringId: string) {
  const o = await db.query.offerings.findFirst({ where: (t, { eq }) => eq(t.id, offeringId), with: { courseType: true } });
  return o && o.instituteId === p.institute.id ? o : null;
}
