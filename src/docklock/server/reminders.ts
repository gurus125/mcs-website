import 'server-only';
import { and, eq, inArray, isNotNull } from 'drizzle-orm';
import { db, schema } from '@/db';
import { daysBetween, todayISO } from '../status';
import { reminderType } from '../reminderRules';
import { fmtBatchDay } from '../renewal';
import { appUrl } from './http';
import { emailConfigured, sendEmail } from './mailer';
import { loadRenewals } from './renewals';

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
 * - Only confirmed email addresses are emailed. An account that has not confirmed yet has nothing recorded,
 *   so its reminders are not used up and go out on the first run after it confirms.
 * - Under a certificate that a course renews, the email gives that course, its next batch and a booking link.
 */
const MAX_ATTEMPTS = 3;

export type ReminderRunResult = { configured: boolean; usersEmailed: number; remindersSent: number; skipped: number; failed: number };

export async function runReminders(now = new Date()): Promise<ReminderRunResult> {
  const result: ReminderRunResult = { configured: emailConfigured(), usersEmailed: 0, remindersSent: 0, skipped: 0, failed: 0 };
  if (!result.configured) return result; // nothing recorded, so reminders are not lost before email is set up
  const today = todayISO(undefined, now);
  const D = schema.dlDocuments, N = schema.dlNotifications, P = schema.dlProfiles;

  const docs = await db.select({ id: D.id, userId: D.userId, name: D.name, category: D.category, expiryDate: D.expiryDate, warnDays: P.expiryWarningDays, wantsEmail: P.reminderEmails, fullName: P.fullName, department: P.department, email: schema.dlUsers.email })
    .from(D).innerJoin(P, eq(P.userId, D.userId)).innerJoin(schema.dlUsers, eq(schema.dlUsers.id, D.userId))
    .where(and(isNotNull(D.expiryDate), isNotNull(schema.dlUsers.emailVerifiedAt)));

  type Due = { notificationId: string; name: string; category: string; expiryDate: string; daysLeft: number };
  const byUser = new Map<string, { email: string; fullName: string; department: string | null; items: Due[] }>();

  for (const d of docs) {
    const daysLeft = daysBetween(today, d.expiryDate!);
    const type = reminderType(daysLeft, d.warnDays);
    if (!type) continue;
    await db.insert(N).values({ userId: d.userId, documentId: d.id, notificationType: type, expiryDate: d.expiryDate!, scheduledFor: today, status: d.wantsEmail ? 'PENDING' : 'SKIPPED' })
      .onConflictDoNothing();
    if (!d.wantsEmail) continue;
    const row = await db.query.dlNotifications.findFirst({ where: and(eq(N.documentId, d.id), eq(N.notificationType, type), eq(N.expiryDate, d.expiryDate!)) });
    if (!row || !(row.status === 'PENDING' || (row.status === 'FAILED' && row.attempts < MAX_ATTEMPTS))) continue;
    const u = byUser.get(d.userId) ?? { email: d.email, fullName: d.fullName, department: d.department, items: [] };
    u.items.push({ notificationId: row.id, name: d.name, category: d.category, expiryDate: d.expiryDate!, daysLeft });
    byUser.set(d.userId, u);
  }
  result.skipped = (await db.select({ id: N.id }).from(N).where(and(eq(N.status, 'SKIPPED'), eq(N.scheduledFor, today)))).length;

  const renewal = byUser.size ? await loadRenewals('reminder') : null;
  const base = byUser.size ? appUrl() : '';
  for (const [, u] of byUser) {
    u.items.sort((a, b) => a.daysLeft - b.daysLeft);
    let offers = 0;
    const lines = u.items.map((i) => {
      const line = `- ${i.name}: ${i.daysLeft < 0 ? `expired on ${i.expiryDate}` : i.daysLeft === 0 ? 'expires today' : `expires on ${i.expiryDate} (${i.daysLeft} days left)`}`;
      const offer = renewal?.(i, u.department);
      if (!offer) return line;
      offers++;
      return `${line}\n  ${offer.cta}: ${offer.title}${offer.next ? ` (next batch ${fmtBatchDay(offer.next.date)} in ${offer.next.city})` : ''}\n  ${base}${offer.href}`;
    });
    const booking = offers ? '\n\nCourse seats are booked through Marine Consultancy Services. You pay only after a seat is confirmed with the institute.' : '';
    const text = `Hello ${u.fullName.split(' ')[0]},\n\nThese documents in your DockLock wallet need attention:\n\n${lines.join('\n')}${booking}\n\nOpen your wallet: ${base}/docklock/app/expiry\n\nYou can turn these emails off in DockLock > Settings.`;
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
