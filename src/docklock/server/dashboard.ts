import 'server-only';
import { desc, eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { daysBetween, docStatus, todayISO, type DocStatus } from '../status';

/** Status counts, items needing attention and recent uploads for one seafarer (scoped to `userId`). */
export async function dashboardSummary(userId: string, warnDays: number) {
  const T = schema.dlDocuments;
  const rows = await db.select({ id: T.id, name: T.name, category: T.category, expiryDate: T.expiryDate, createdAt: T.createdAt })
    .from(T).where(eq(T.userId, userId)).orderBy(desc(T.createdAt));
  const today = todayISO();
  const docs = rows.map((d) => ({ ...d, status: docStatus(d.expiryDate, today, warnDays), daysLeft: d.expiryDate ? daysBetween(today, d.expiryDate) : null }));
  const counts: Record<DocStatus, number> = { VALID: 0, EXPIRING: 0, EXPIRED: 0, NO_EXPIRY: 0 };
  for (const d of docs) counts[d.status]++;
  const attention = docs.filter((d) => d.status === 'EXPIRED' || d.status === 'EXPIRING').sort((a, b) => a.daysLeft! - b.daysLeft!);
  return { total: docs.length, counts, recent: docs.slice(0, 5), attention, today };
}
