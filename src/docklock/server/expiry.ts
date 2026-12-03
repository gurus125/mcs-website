import 'server-only';
import { and, desc, eq, isNotNull } from 'drizzle-orm';
import { db, schema } from '@/db';
import { daysBetween, docStatus, todayISO } from '../status';

export const WINDOWS = [7, 30, 60, 90] as const;

/** Documents with an expiry date, with days left, for the Expiry Tracker. Scoped to `userId`. */
export async function expiryOverview(userId: string, warnDays: number) {
  const T = schema.dlDocuments;
  const rows = await db.select({ id: T.id, name: T.name, category: T.category, expiryDate: T.expiryDate })
    .from(T).where(eq(T.userId, userId));
  const today = todayISO();
  const dated = rows.filter((r) => r.expiryDate).map((r) => ({ ...r, daysLeft: daysBetween(today, r.expiryDate!), status: docStatus(r.expiryDate, today, warnDays) }))
    .sort((a, b) => a.daysLeft - b.daysLeft);
  const counts = Object.fromEntries(WINDOWS.map((w) => [w, dated.filter((d) => d.daysLeft >= 0 && d.daysLeft <= w).length])) as Record<(typeof WINDOWS)[number], number>;
  return { today, dated, expired: dated.filter((d) => d.daysLeft < 0), counts, noExpiry: rows.length - dated.length };
}

export async function reminderHistory(userId: string, limit = 20) {
  const N = schema.dlNotifications;
  return db.select({ id: N.id, type: N.notificationType, status: N.status, sentAt: N.sentAt, createdAt: N.createdAt, expiryDate: N.expiryDate, docName: schema.dlDocuments.name })
    .from(N).innerJoin(schema.dlDocuments, eq(schema.dlDocuments.id, N.documentId))
    .where(and(eq(N.userId, userId), isNotNull(N.id))).orderBy(desc(N.createdAt)).limit(limit);
}
