import 'server-only';
import { and, asc, desc, eq, gte, inArray, isNull, sql } from 'drizzle-orm';
import { db, schema } from '@/db';

// Read-only queries for the institute partner portal. Every one is scoped to a single institute.

const B = schema.bookings, O = schema.offerings;

/** Seat requests on this institute's courses, newest first. */
export async function instituteRequests(instituteId: string, opts: { waitingOnly?: boolean; limit?: number } = {}) {
  return db.select({
    id: B.id, ref: B.ref, status: B.status, instituteReply: B.instituteReply, instituteReplyAt: B.instituteReplyAt, createdAt: B.createdAt,
    courseTitle: B.courseTitle, courseCode: B.courseCode, batchDate: B.batchDate, batchId: B.batchId, offeringId: B.offeringId,
    name: B.name, rank: B.rank, phone: B.phone, email: B.email, message: B.message, seatsLeft: schema.batches.seatsLeft, seatsTotal: schema.batches.seatsTotal,
  }).from(B).innerJoin(O, eq(O.id, B.offeringId)).leftJoin(schema.batches, eq(schema.batches.id, B.batchId))
    .where(and(eq(O.instituteId, instituteId), ...(opts.waitingOnly ? [eq(B.status, 'REQUESTED'), isNull(B.instituteReply)] : [])))
    .orderBy(desc(B.createdAt)).limit(opts.limit ?? 300);
}
export type InstituteRequest = Awaited<ReturnType<typeof instituteRequests>>[number];

export async function waitingCount(instituteId: string) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(B).innerJoin(O, eq(O.id, B.offeringId))
    .where(and(eq(O.instituteId, instituteId), eq(B.status, 'REQUESTED'), isNull(B.instituteReply)));
  return n;
}

/** The institute's courses with their batches (oldest first) and course details. */
export async function instituteCourses(instituteId: string) {
  return db.query.offerings.findMany({
    where: eq(O.instituteId, instituteId),
    with: { courseType: true, batches: { orderBy: [asc(schema.batches.startDate)] } },
    orderBy: [desc(O.published), asc(O.createdAt)],
  });
}

const DAY = 86400_000;

/**
 * Overview numbers and, per course, the demand we see: how many seafarers asked us about that course (at any institute)
 * in the last 60 days, and how many asked this institute for a seat in the last 90.
 */
export async function partnerOverview(instituteId: string) {
  const courses = await instituteCourses(instituteId);
  const now = Date.now();
  const typeIds = courses.map((c) => c.courseTypeId);
  const enquiries = typeIds.length
    ? await db.select({ id: schema.enquiries.courseTypeId, n: sql<number>`count(*)` }).from(schema.enquiries)
      .where(and(inArray(schema.enquiries.courseTypeId, typeIds), gte(schema.enquiries.createdAt, new Date(now - 60 * DAY)))).groupBy(schema.enquiries.courseTypeId)
    : [];
  const mine = await db.select({ offeringId: B.offeringId, status: B.status, instituteReply: B.instituteReply, createdAt: B.createdAt }).from(B).innerJoin(O, eq(O.id, B.offeringId)).where(eq(O.instituteId, instituteId));
  const enq = new Map(enquiries.map((e) => [e.id, e.n]));
  const today = new Date(new Date().toDateString()).getTime();
  const rows = courses.map((c) => {
    const upcoming = c.batches.filter((b) => b.startDate.getTime() >= today);
    return {
      id: c.id, title: c.courseType.title, code: c.courseType.code, published: c.published, fee: c.fee,
      upcoming: upcoming.length, nextBatch: upcoming[0] ?? null, openSeats: upcoming.reduce((s, b) => s + b.seatsLeft, 0),
      asked60: enq.get(c.courseTypeId) ?? 0,
      requests90: mine.filter((m) => m.offeringId === c.id && m.createdAt.getTime() >= now - 90 * DAY).length,
    };
  });
  return {
    courses: rows,
    waiting: mine.filter((m) => m.status === 'REQUESTED' && !m.instituteReply).length,
    filled: mine.filter((m) => m.status === 'PAID' || m.status === 'ATTENDED').length,
    held: mine.filter((m) => m.status === 'CONFIRMED').length,
    upcomingBatches: rows.reduce((s, r) => s + (r.published ? r.upcoming : 0), 0),
    liveCourses: rows.filter((r) => r.published).length,
    profileInput: courses.map((c) => ({ published: c.published, fee: c.fee, upcomingBatches: c.batches.filter((b) => b.startDate.getTime() >= today).length })),
  };
}
