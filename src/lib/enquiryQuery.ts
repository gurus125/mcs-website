import 'server-only';
import { and, desc, eq, like, or, sql, type SQL } from 'drizzle-orm';
import { db, schema } from '@/db';

const E = schema.enquiries;
export type EnquiryFilters = { status?: string; type?: string; job?: string; q?: string };
export const PAGE_SIZE = 50;

export function enquiryWhere(f: EnquiryFilters) {
  const w: SQL[] = [];
  if (f.status && ['NEW', 'CONTACTED', 'CLOSED'].includes(f.status)) w.push(eq(E.status, f.status as 'NEW'));
  if (f.type && ['COURSE', 'JOB', 'REGISTRATION', 'GENERAL'].includes(f.type)) w.push(eq(E.type, f.type as 'COURSE'));
  if (f.job) w.push(eq(E.jobId, f.job));
  const q = f.q?.trim().toLowerCase().replace(/[%_]/g, '');
  if (q) { const p = `%${q}%`; w.push(or(like(sql`lower(${E.name})`, p), like(E.phone, p), like(sql`lower(coalesce(${E.email}, ''))`, p), like(sql`lower(${E.details})`, p), like(sql`lower(coalesce(${E.message}, ''))`, p))!); }
  return w.length ? and(...w) : undefined;
}

export async function findEnquiries(f: EnquiryFilters, page = 1, limit = PAGE_SIZE) {
  const where = enquiryWhere(f);
  const [{ total }] = await db.select({ total: sql<number>`count(*)` }).from(E).where(where);
  const rows = await db.query.enquiries.findMany({
    where, orderBy: [desc(E.createdAt)], limit, offset: (page - 1) * limit,
    with: { assignedTo: { columns: { name: true } }, courseType: { columns: { title: true } }, job: { columns: { title: true } } },
  });
  return { rows, total };
}
