import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import bcrypt from 'bcryptjs';
import { and, eq, gt, isNull, lt, ne } from 'drizzle-orm';
import { db, schema } from '@/db';
import { randomToken, sha256 } from '@/docklock/server/crypto';
import { emailConfigured, sendEmail } from '@/docklock/server/mailer';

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

/* ───────── Forgotten password ───────── */

const RESET_MINUTES = 60;
const siteUrl = () => (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** False on a live site that cannot send email yet: the sign-in page then tells partners to phone instead. */
export const partnerResetByEmail = () => emailConfigured() || process.env.NODE_ENV !== 'production';

/** Emails a one-hour reset link if the address belongs to a partner account that is not switched off. Says nothing either way, so the form cannot be used to test which emails are registered. */
export async function requestPartnerReset(email: string) {
  const a = await db.query.partnerAccounts.findFirst({ where: eq(schema.partnerAccounts.email, email), columns: { id: true, email: true, name: true, status: true } });
  if (!a || a.status === 'DISABLED') return;
  const token = randomToken();
  await db.insert(schema.partnerPasswordResets).values({ accountId: a.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + RESET_MINUTES * 60_000) });
  await db.delete(schema.partnerPasswordResets).where(and(eq(schema.partnerPasswordResets.accountId, a.id), lt(schema.partnerPasswordResets.expiresAt, new Date())));
  const link = `${siteUrl()}/partners/reset-password?token=${token}`;
  const text = `Hello ${a.name},\n\nSomeone asked to reset the password for your institute partner account on Marine Consultancy Services.\n\nChoose a new password here (the link works once, for 1 hour):\n${link}\n\nIf you did not ask for this, ignore this email. Your password stays the same.\n\nMarine Consultancy Services`;
  const r = await sendEmail(a.email, 'Reset your partner portal password', text).catch(() => ({ sent: false }));
  if (!r.sent && process.env.NODE_ENV !== 'production') console.info(`\n[partners] DEV ONLY, email not configured. Password reset link:\n${link}\n`);
}

async function resetRow(token: string) {
  if (!token || token.length > 100) return null;
  const row = await db.query.partnerPasswordResets.findFirst({
    where: and(eq(schema.partnerPasswordResets.tokenHash, sha256(token)), isNull(schema.partnerPasswordResets.usedAt), gt(schema.partnerPasswordResets.expiresAt, new Date())),
  });
  return row ?? null;
}

export const partnerResetTokenValid = async (token: string) => Boolean(await resetRow(token));

/** Sets the new password, uses up every outstanding link, signs out every device and signs this one in. */
export async function resetPartnerPassword(token: string, password: string) {
  const row = await resetRow(token);
  if (!row) return { error: 'This reset link is invalid, already used or has expired. Please ask for a new one.' } as const;
  const a = await db.query.partnerAccounts.findFirst({ where: eq(schema.partnerAccounts.id, row.accountId), columns: { status: true } });
  if (!a || a.status === 'DISABLED') return { error: 'This account is switched off. Please contact Marine Consultancy Services.' } as const;
  await db.update(schema.partnerAccounts).set({ passwordHash: await bcrypt.hash(password, 12) }).where(eq(schema.partnerAccounts.id, row.accountId));
  await db.update(schema.partnerPasswordResets).set({ usedAt: new Date() }).where(and(eq(schema.partnerPasswordResets.accountId, row.accountId), isNull(schema.partnerPasswordResets.usedAt)));
  await destroyAllPartnerSessions(row.accountId);
  await createPartnerSession(row.accountId);
  return { ok: true } as const;
}
