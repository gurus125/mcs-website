import 'server-only';
import { and, eq, inArray, isNotNull } from 'drizzle-orm';
import { db, schema } from '@/db';
import { daysBetween, todayISO } from '../status';
import { reminderType } from '../reminderRules';
import { appUrl } from './http';
import { emailConfigured, sendEmail } from './mailer';

/**
 * Reminder rules
 * - Thresholds: 90, 30 and 7 days before expiry (only those within the user's warning period), and EXPIRED.
 * - A document gets at most ONE reminder per threshold per expiry date: (document, type, expiry_date) is unique
 *   in dl_notifications, so re-running never duplicates. Renewing a document (new expiry date) starts fresh.
 * - Only the most urgent threshold reached is recorded: a document uploaded 5 days before expiry gets the
 *   7-day reminder, not 90 + 30 + 7 at once.
 * - All of a seafarer's due reminders go out in ONE email per run.
 * - Users who switched reminder emails off get the row recorded as SKIPPED (history, nothing sent).
 * - Failed sends are retried on later runs, at most 3 attempts.
 * - "Expired" reminders are only created for documents that expired within the last 30 days.
 */
const MAX_ATTEMPTS = 3;

export type ReminderRunResult = { configured: boolean; usersEmailed: number; remindersSent: number; skipped: number; failed: number };

export async function runReminders(now = new Date()): Promise<ReminderRunResult> {
  const result: ReminderRunResult = { configured: emailConfigured(), usersEmailed: 0, remindersSent: 0, skipped: 0, failed: 0 };
  if (!result.configured) return result; // nothing recorded, so reminders are not lost before email is set up
  const today = todayISO(undefined, now);
  const D = schema.dlDocuments, N = schema.dlNotifications, P = schema.dlProfiles;

  const docs = await db.select({ id: D.id, userId: D.userId, name: D.name, expiryDate: D.expiryDate, warnDays: P.expiryWarningDays, wantsEmail: P.reminderEmails, fullName: P.fullName, email: schema.dlUsers.email })
    .from(D).innerJoin(P, eq(P.userId, D.userId)).innerJoin(schema.dlUsers, eq(schema.dlUsers.id, D.userId))
    .where(isNotNull(D.expiryDate));

  type Due = { notificationId: string; name: string; expiryDate: string; daysLeft: number };
  const byUser = new Map<string, { email: string; fullName: string; items: Due[] }>();

  for (const d of docs) {
    const daysLeft = daysBetween(today, d.expiryDate!);
    const type = reminderType(daysLeft, d.warnDays);
    if (!type) continue;
    await db.insert(N).values({ userId: d.userId, documentId: d.id, notificationType: type, expiryDate: d.expiryDate!, scheduledFor: today, status: d.wantsEmail ? 'PENDING' : 'SKIPPED' })
      .onConflictDoNothing();
    if (!d.wantsEmail) continue;
    const row = await db.query.dlNotifications.findFirst({ where: and(eq(N.documentId, d.id), eq(N.notificationType, type), eq(N.expiryDate, d.expiryDate!)) });
    if (!row || !(row.status === 'PENDING' || (row.status === 'FAILED' && row.attempts < MAX_ATTEMPTS))) continue;
    const u = byUser.get(d.userId) ?? { email: d.email, fullName: d.fullName, items: [] };
    u.items.push({ notificationId: row.id, name: d.name, expiryDate: d.expiryDate!, daysLeft });
    byUser.set(d.userId, u);
  }
  result.skipped = (await db.select({ id: N.id }).from(N).where(and(eq(N.status, 'SKIPPED'), eq(N.scheduledFor, today)))).length;

  for (const [, u] of byUser) {
    u.items.sort((a, b) => a.daysLeft - b.daysLeft);
    const lines = u.items.map((i) => `- ${i.name}: ${i.daysLeft < 0 ? `expired on ${i.expiryDate}` : i.daysLeft === 0 ? 'expires today' : `expires on ${i.expiryDate} (${i.daysLeft} days left)`}`);
    const text = `Hello ${u.fullName.split(' ')[0]},\n\nThese documents in your DockLock wallet need attention:\n\n${lines.join('\n')}\n\nOpen your wallet: ${appUrl()}/docklock/app/expiry\n\nYou can turn these emails off in DockLock > Settings.`;
    const ids = u.items.map((i) => i.notificationId);
    const r = await sendEmail(u.email, u.items.length === 1 ? `Reminder: ${u.items[0].name} ${u.items[0].daysLeft < 0 ? 'has expired' : 'is expiring soon'}` : `Reminder: ${u.items.length} documents need attention`, text);
    const rows = await db.select({ id: N.id, attempts: N.attempts }).from(N).where(inArray(N.id, ids));
    for (const row of rows) {
      await db.update(N).set(r.sent ? { status: 'SENT', sentAt: new Date(), attempts: row.attempts + 1 } : { status: 'FAILED', attempts: row.attempts + 1 }).where(eq(N.id, row.id));
    }
    if (r.sent) { result.usersEmailed++; result.remindersSent += ids.length; } else result.failed += ids.length;
  }
  return result;
}
