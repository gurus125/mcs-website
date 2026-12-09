import 'server-only';
import bcrypt from 'bcryptjs';
import { and, eq, gt, isNull, lt, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { PASSWORD_MIN } from '../config';
import { randomToken, sha256 } from './crypto';
import { appUrl, isProduction } from './http';
import { emailConfigured, sendEmail } from './mailer';
import { createSession, destroyAllSessions } from './session';
import { deleteUserFiles } from './storage';

let dummyHash: string | undefined;
const dummy = () => (dummyHash ??= bcrypt.hashSync('not-a-real-password', 12));

export const emailSchema = z.string().trim().toLowerCase().email('Please enter a valid email address.').max(200);
export const passwordSchema = z.string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters.`)
  .max(200, 'Password is too long.')
  .refine((p) => new Set(p).size >= 4, 'Please choose a less predictable password.');

export async function signUp(input: { fullName: string; email: string; password: string }) {
  const email = emailSchema.parse(input.email);
  const fullName = z.string().trim().min(2, 'Please enter your full name.').max(120).parse(input.fullName);
  const password = passwordSchema.parse(input.password);
  const existing = await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.email, email), columns: { id: true } });
  if (existing) return { error: 'An account with this email already exists. Sign in, or reset your password.' } as const;
  const passwordHash = await bcrypt.hash(password, 12);
  const [user] = await db.insert(schema.dlUsers).values({ email, passwordHash }).returning({ id: schema.dlUsers.id });
  await db.insert(schema.dlProfiles).values({ userId: user.id, fullName });
  await createSession(user.id);
  // `verify`: this site can send email, so the address must be confirmed before the wallet opens.
  if (!emailConfigured()) return { ok: true, verify: false, sent: false } as const;
  const v = await sendVerification(user.id).catch(() => ({ sent: false }));
  return { ok: true, verify: true, sent: v.sent } as const;
}

/* ---------- email confirmation ---------- */
const VERIFY_HOURS = 24;
const V = schema.dlEmailVerifications;

/**
 * Emails a confirmation link for the account's current address. Single use, valid for 24 hours; only its hash is stored.
 * Earlier unused links stay valid until they expire, so opening an older email still works.
 */
export async function sendVerification(userId: string): Promise<{ sent: boolean }> {
  const user = await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.id, userId), columns: { email: true, emailVerifiedAt: true } });
  if (!user || user.emailVerifiedAt) return { sent: false };
  const profile = await db.query.dlProfiles.findFirst({ where: eq(schema.dlProfiles.userId, userId), columns: { fullName: true } });
  await db.delete(V).where(and(eq(V.userId, userId), lt(V.expiresAt, new Date()))); // tidy this account's expired links
  const token = randomToken();
  const [row] = await db.insert(V).values({ userId, tokenHash: sha256(token), email: user.email, expiresAt: new Date(Date.now() + VERIFY_HOURS * 3600_000) }).returning({ id: V.id });
  const link = `${appUrl()}/docklock/verify-email?token=${token}`;
  const text = `Hello ${profile?.fullName.split(' ')[0] ?? 'there'},\n\nConfirm this email address to open your DockLock wallet:\n${link}\n\nThe link works once and is valid for ${VERIFY_HOURS} hours.\n\nIf you did not create a DockLock account, you can ignore this email.`;
  const r = await sendEmail(user.email, 'Confirm your email for DockLock', text).catch(() => ({ sent: false }));
  if (!r.sent) await db.delete(V).where(eq(V.id, row.id)); // nobody received this link, so it must not count as sent
  return { sent: r.sent };
}

/** True when a confirmation link that still works has been emailed to this account's current address. */
export async function hasPendingVerification(userId: string, email: string) {
  const row = await db.query.dlEmailVerifications.findFirst({ where: and(eq(V.userId, userId), eq(V.email, email), isNull(V.usedAt), gt(V.expiresAt, new Date())), columns: { id: true } });
  return Boolean(row);
}

/** The unused, unexpired link for `token` and its account. A link only confirms the address it was sent to. */
async function validVerification(token: string) {
  if (!token || token.length > 100) return null;
  const row = await db.query.dlEmailVerifications.findFirst({ where: and(eq(V.tokenHash, sha256(token)), isNull(V.usedAt), gt(V.expiresAt, new Date())) });
  if (!row) return null;
  const user = await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.id, row.userId), columns: { id: true, email: true, emailVerifiedAt: true } });
  return user && user.email === row.email ? user : null;
}

/** The address a confirmation link is for, or null when the link cannot be used. Does not use the link up. */
export const verificationEmail = async (token: string) => (await validVerification(token))?.email ?? null;

export async function confirmEmail(token: string) {
  const user = await validVerification(token);
  if (!user) return { error: 'This link is invalid, already used, or older than 24 hours.' } as const;
  if (!user.emailVerifiedAt) await db.update(schema.dlUsers).set({ emailVerifiedAt: new Date() }).where(eq(schema.dlUsers.id, user.id));
  await db.update(V).set({ usedAt: new Date() }).where(and(eq(V.userId, user.id), isNull(V.usedAt)));
  return { ok: true, userId: user.id } as const;
}

/** Fixes a mistyped address on an account that has not confirmed yet. Needs the password. The caller sends the new link. */
export async function changeUnconfirmedEmail(userId: string, emailRaw: string, password: string) {
  const email = emailSchema.safeParse(emailRaw);
  if (!email.success) return { error: email.error.issues[0].message } as const;
  const user = await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.id, userId) });
  if (!user || user.emailVerifiedAt) return { error: 'This account has already confirmed its email.' } as const;
  if (!(await bcrypt.compare(password, user.passwordHash))) return { error: 'Password is not correct.' } as const;
  if (email.data === user.email) return { error: 'That is the address we already have. Use the button above to get a link.' } as const;
  const taken = { error: 'An account with this email already exists. Sign in with it, or reset its password.' } as const;
  if (await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.email, email.data), columns: { id: true } })) return taken;
  try {
    await db.update(schema.dlUsers).set({ email: email.data }).where(eq(schema.dlUsers.id, userId));
  } catch {
    return taken; // two people asking for the same address at the same moment
  }
  // Links sent to the old address must not confirm, or reset the password of, an account that now has another address.
  await db.update(V).set({ usedAt: new Date() }).where(and(eq(V.userId, userId), isNull(V.usedAt)));
  await db.update(schema.dlPasswordResets).set({ usedAt: new Date() }).where(and(eq(schema.dlPasswordResets.userId, userId), isNull(schema.dlPasswordResets.usedAt)));
  return { ok: true, email: email.data } as const;
}

export async function signIn(emailRaw: string, password: string) {
  const email = emailRaw.trim().toLowerCase();
  const user = email ? await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.email, email) }) : undefined;
  // Always run bcrypt so response time does not reveal whether the email exists.
  const ok = await bcrypt.compare(password, user?.passwordHash ?? dummy());
  if (!user || !ok) return { error: 'Wrong email or password.' } as const;
  await createSession(user.id);
  return { ok: true } as const;
}

/**
 * Starts a password reset. Returns the same message whether or not the email exists.
 * In development without an email provider, the link is printed to the server terminal.
 */
export async function requestPasswordReset(emailRaw: string) {
  const email = emailSchema.safeParse(emailRaw);
  if (!email.success) return { error: email.error.issues[0].message } as const;
  if (isProduction() && !emailConfigured()) return { error: 'Password reset by email is not set up yet. Please contact support.' } as const;
  const user = await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.email, email.data), columns: { id: true, email: true } });
  if (user) {
    const token = randomToken();
    await db.insert(schema.dlPasswordResets).values({ userId: user.id, tokenHash: sha256(token), expiresAt: new Date(Date.now() + 60 * 60_000) });
    const link = `${appUrl()}/docklock/reset-password?token=${token}`;
    const text = `Someone asked to reset the password for your DockLock account.\n\nReset it here (link valid for 1 hour):\n${link}\n\nIf you did not ask for this, ignore this email; your password stays the same.`;
    const r = await sendEmail(user.email, 'Reset your DockLock password', text);
    if (!r.sent && !isProduction()) console.info(`\n[docklock] DEV ONLY, email not configured. Password reset link:\n${link}\n`);
  }
  return { ok: true, devNotice: !emailConfigured() && !isProduction() } as const;
}

async function validResetRow(token: string) {
  if (!token || token.length > 100) return null;
  return db.query.dlPasswordResets.findFirst({
    where: and(eq(schema.dlPasswordResets.tokenHash, sha256(token)), isNull(schema.dlPasswordResets.usedAt), gt(schema.dlPasswordResets.expiresAt, new Date())),
  });
}

export const isResetTokenValid = async (token: string) => Boolean(await validResetRow(token));

export async function resetPassword(token: string, newPassword: string) {
  const row = await validResetRow(token);
  if (!row) return { error: 'This reset link is invalid or has expired. Please request a new one.' } as const;
  const password = passwordSchema.safeParse(newPassword);
  if (!password.success) return { error: password.error.issues[0].message } as const;
  // Opening the reset link proves the person reads this mailbox, so the address also counts as confirmed.
  await db.update(schema.dlUsers).set({ passwordHash: await bcrypt.hash(password.data, 12), emailVerifiedAt: sql`coalesce(${schema.dlUsers.emailVerifiedAt}, unixepoch())` }).where(eq(schema.dlUsers.id, row.userId));
  // Single use: invalidate every outstanding reset link and sign out every device.
  await db.update(schema.dlPasswordResets).set({ usedAt: new Date() }).where(and(eq(schema.dlPasswordResets.userId, row.userId), isNull(schema.dlPasswordResets.usedAt)));
  await destroyAllSessions(row.userId);
  await createSession(row.userId);
  return { ok: true } as const;
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.id, userId) });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return { error: 'Your current password is not correct.' } as const;
  const password = passwordSchema.safeParse(next);
  if (!password.success) return { error: password.error.issues[0].message } as const;
  await db.update(schema.dlUsers).set({ passwordHash: await bcrypt.hash(password.data, 12) }).where(eq(schema.dlUsers.id, userId));
  await destroyAllSessions(userId); // sign out other devices
  await createSession(userId);
  return { ok: true } as const;
}

/** Permanently deletes the account, every document, share link and stored file. */
export async function deleteAccount(userId: string, password: string) {
  const user = await db.query.dlUsers.findFirst({ where: eq(schema.dlUsers.id, userId) });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return { error: 'Password is not correct.' } as const;
  await db.delete(schema.dlUsers).where(eq(schema.dlUsers.id, userId)); // cascades to every DockLock table
  await deleteUserFiles(userId);
  return { ok: true } as const;
}
