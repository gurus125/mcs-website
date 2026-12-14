import 'server-only';
import { courseImage } from './courseImage';
import { and, asc, desc, eq, gte, inArray, sql } from 'drizzle-orm';
import { db, schema } from '@/db';

const { courseTypes: CT, institutes: I, offerings: O, batches: B, reviews: R, jobs: J, institutePhotos: P } = schema;

/** Ratings come only from APPROVED reviews. Returns instituteId -> { rating, count }. */
export async function ratingsByInstitute(ids?: string[]) {
  const rows = await db.select({ id: R.instituteId, avg: sql<number>`avg(${R.rating})`, n: sql<number>`count(*)` })
    .from(R).where(and(eq(R.status, 'APPROVED'), ids && ids.length ? inArray(R.instituteId, ids) : undefined)).groupBy(R.instituteId);
  return new Map(rows.map((r) => [r.id, { rating: Math.round(r.avg * 10) / 10, count: r.n }]));
}

/** "2027-01" for a batch date, in the server's local time (batch dates are stored as local midnight). */
export const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;

const todayStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };

export const BUDGETS = [
  ['', 'Any budget'], ['25000', 'Under ₹25,000'], ['100000', 'Under ₹1,00,000'], ['300000', 'Under ₹3,00,000'], ['500000', 'Under ₹5,00,000'],
] as const;
export const SORTS = [['recommended', 'Recommended'], ['fee_asc', 'Price: Low to High'], ['fee_desc', 'Price: High to Low'], ['batch', 'Nearest batch'], ['rating', 'Highest rated']] as const;

export type CourseFilters = { q?: string; course?: string; city?: string; category?: string; month?: string; maxFee?: number; verified?: boolean; available?: boolean; minRating?: number; sort?: string };

/** All published offerings at published institutes, enriched with next batch and rating. Small catalogues: filtered in memory. */
export async function allOfferings() {
  const rows = await db.select({
    id: O.id, fee: O.fee, feeNote: O.feeNote, feeSource: O.feeSource, mode: O.mode, eligibility: O.eligibility, accreditation: O.accreditation, description: O.description,
    course: { id: CT.id, slug: CT.slug, title: CT.title, code: CT.code, category: CT.category, duration: CT.duration, summary: CT.summary, imageUrl: CT.imageUrl },
    institute: { id: I.id, slug: I.slug, name: I.name, shortName: I.shortName, color: I.color, logoUrl: I.logoUrl, coverUrl: I.coverUrl, city: I.city, state: I.state, verified: I.verified, facilities: I.facilities, mtiNumber: I.mtiNumber, sourceNote: I.sourceNote, checkedAt: I.checkedAt },
  }).from(O).innerJoin(CT, eq(CT.id, O.courseTypeId)).innerJoin(I, eq(I.id, O.instituteId))
    .where(and(eq(O.published, true), eq(CT.published, true), eq(I.published, true)));
  const ids = rows.map((r) => r.id);
  const batches = ids.length ? await db.select().from(B).where(and(inArray(B.offeringId, ids), gte(B.startDate, todayStart()))).orderBy(asc(B.startDate)) : [];
  const ratings = await ratingsByInstitute();
  return rows.map((r) => {
    const upcoming = batches.filter((b) => b.offeringId === r.id);
    const next = upcoming.find((b) => b.seatsLeft > 0) ?? upcoming[0] ?? null;
    return { ...r, course: { ...r.course, imageUrl: courseImage(r.course.imageUrl, r.course.category) }, upcoming, next, rating: ratings.get(r.institute.id) ?? null };
  });
}
export type OfferingCard = Awaited<ReturnType<typeof allOfferings>>[number];

export async function searchOfferings(f: CourseFilters) {
  let list = await allOfferings();
  const q = f.q?.trim().toLowerCase();
  if (q) list = list.filter((o) => [o.course.title, o.course.code, o.course.category, o.institute.name, o.institute.city, o.institute.mtiNumber ?? ''].some((s) => s.toLowerCase().includes(q)) || q.split(/\s+/).every((w) => (o.course.title + ' ' + o.course.code + ' ' + o.institute.name).toLowerCase().includes(w)));
  if (f.course) list = list.filter((o) => o.course.slug === f.course);
  if (f.city) list = list.filter((o) => o.institute.city.toLowerCase() === f.city!.toLowerCase());
  if (f.category) list = list.filter((o) => o.course.category === f.category);
  if (f.maxFee) list = list.filter((o) => o.fee != null && o.fee <= f.maxFee!);
  if (f.verified) list = list.filter((o) => o.institute.verified);
  if (f.available) list = list.filter((o) => o.upcoming.some((b) => b.seatsLeft > 0));
  if (f.minRating) list = list.filter((o) => (o.rating?.rating ?? 0) >= f.minRating!);
  if (f.month && /^\d{4}-\d{2}$/.test(f.month)) list = list.filter((o) => o.upcoming.some((b) => monthKey(b.startDate) === f.month));
  const nextTime = (o: OfferingCard) => o.next?.startDate.getTime() ?? Infinity;
  const sorters: Record<string, (a: OfferingCard, b: OfferingCard) => number> = {
    // Courses with "fee on request" always go after those with a published fee.
    fee_asc: (a, b) => (a.fee ?? Infinity) - (b.fee ?? Infinity),
    fee_desc: (a, b) => (a.fee == null ? 1 : 0) - (b.fee == null ? 1 : 0) || (b.fee ?? 0) - (a.fee ?? 0),
    batch: (a, b) => nextTime(a) - nextTime(b),
    rating: (a, b) => (b.rating?.rating ?? 0) - (a.rating?.rating ?? 0) || (b.rating?.count ?? 0) - (a.rating?.count ?? 0),
    recommended: (a, b) => Number(b.institute.verified) - Number(a.institute.verified) || Number(!!b.next) - Number(!!a.next) || Number(b.fee != null) - Number(a.fee != null) || (b.rating?.rating ?? 0) - (a.rating?.rating ?? 0) || nextTime(a) - nextTime(b),
  };
  return list.sort(sorters[f.sort ?? 'recommended'] ?? sorters.recommended);
}

export async function filterOptions() {
  const all = await allOfferings();
  const uniq = (a: string[]) => [...new Set(a)].sort();
  return { cities: uniq(all.map((o) => o.institute.city)), categories: uniq(all.map((o) => o.course.category)), courses: [...new Map(all.map((o) => [o.course.slug, o.course.title])).entries()].sort((a, b) => a[1].localeCompare(b[1])) };
}

export async function getOfferingBySlugs(courseSlug: string, instituteSlug: string) {
  const all = await allOfferings();
  return all.find((o) => o.course.slug === courseSlug && o.institute.slug === instituteSlug) ?? null;
}

export async function getOfferingsByIds(ids: string[]) {
  const all = await allOfferings();
  return ids.map((id) => all.find((o) => o.id === id)).filter(Boolean) as OfferingCard[];
}

/* ───────── batch calendar ───────── */
/** `courses` holds course slugs; a batch matches when its course is any of them. */
export type BatchFilters = { courses?: string[]; city?: string; month?: string; available?: boolean };

/** Every upcoming batch across all institutes, soonest first. */
export async function upcomingBatches() {
  return (await allOfferings()).flatMap(({ upcoming, next: _next, ...o }) => upcoming.map((b) => ({ ...b, offering: o })))
    .sort((a, b) => a.startDate.getTime() - b.startDate.getTime() || (a.offering.fee ?? Infinity) - (b.offering.fee ?? Infinity));
}
export type BatchRow = Awaited<ReturnType<typeof upcomingBatches>>[number];

export function filterBatches(list: BatchRow[], f: BatchFilters) {
  if (f.courses?.length) list = list.filter((b) => f.courses!.includes(b.offering.course.slug));
  if (f.city) list = list.filter((b) => b.offering.institute.city.toLowerCase() === f.city!.toLowerCase());
  if (f.month && /^\d{4}-\d{2}$/.test(f.month)) list = list.filter((b) => monthKey(b.startDate) === f.month);
  if (f.available) list = list.filter((b) => b.seatsLeft > 0);
  return list;
}

/** An upcoming batch at a published institute, or null (past, deleted or unpublished). */
export async function getUpcomingBatch(id: string) {
  return (await upcomingBatches()).find((b) => b.id === id) ?? null;
}

/** Published catalogue courses for the given slugs, in the order asked. Unknown slugs are left out. */
export async function coursesBySlug(slugs: string[]) {
  if (!slugs.length) return [];
  const rows = await db.select({ slug: CT.slug, title: CT.title }).from(CT).where(and(inArray(CT.slug, slugs), eq(CT.published, true)));
  return slugs.map((s) => rows.find((r) => r.slug === s)).filter(Boolean) as { slug: string; title: string }[];
}

/* ───────── institutes ───────── */
export async function listInstitutes(f: { q?: string; city?: string; verified?: boolean }) {
  let list = await db.select().from(I).where(eq(I.published, true)).orderBy(desc(I.verified), asc(I.name));
  const q = f.q?.trim().toLowerCase();
  if (q) list = list.filter((i) => (i.name + ' ' + i.city + ' ' + i.state + ' ' + (i.mtiNumber ?? '')).toLowerCase().includes(q));
  if (f.city) list = list.filter((i) => i.city.toLowerCase() === f.city!.toLowerCase());
  if (f.verified) list = list.filter((i) => i.verified);
  const ratings = await ratingsByInstitute(list.map((i) => i.id));
  const offs = await allOfferings();
  return list.map((i) => ({ ...i, rating: ratings.get(i.id) ?? null, courses: offs.filter((o) => o.institute.id === i.id).map((o) => o.course.code) }));
}

export async function getInstituteBySlug(slug: string) {
  const i = await db.query.institutes.findFirst({ where: and(eq(I.slug, slug), eq(I.published, true)) });
  if (!i) return null;
  const [photos, offs, ratings, approved] = await Promise.all([
    db.select().from(P).where(eq(P.instituteId, i.id)).orderBy(asc(P.sortOrder), asc(P.createdAt)),
    allOfferings().then((a) => a.filter((o) => o.institute.id === i.id)),
    ratingsByInstitute([i.id]),
    db.select({ id: R.id, name: R.name, rating: R.rating, title: R.title, body: R.body, createdAt: R.createdAt, course: CT.title })
      .from(R).leftJoin(CT, eq(CT.id, R.courseTypeId)).where(and(eq(R.instituteId, i.id), eq(R.status, 'APPROVED'))).orderBy(desc(R.createdAt)).limit(50),
  ]);
  const dist = [5, 4, 3, 2, 1].map((s) => ({ stars: s, n: approved.filter((r) => r.rating === s).length }));
  return { ...i, photos, offerings: offs, rating: ratings.get(i.id) ?? null, reviews: approved, dist };
}

/* ───────── jobs ───────── */
const liveJob = () => and(eq(J.published, true), sql`(${J.closesAt} is null or ${J.closesAt} >= unixepoch())`);

export async function listJobs(f: { q?: string; sector?: string; vessel?: string; contract?: string }) {
  let list = await db.select().from(J).where(liveJob()).orderBy(desc(J.featured), desc(J.createdAt));
  const q = f.q?.trim().toLowerCase();
  if (q) list = list.filter((j) => [j.title, j.company, j.location, j.vessel ?? '', j.certificates.join(' ')].join(' ').toLowerCase().includes(q));
  if (f.sector === 'OFFSHORE' || f.sector === 'ONSHORE') list = list.filter((j) => j.sector === f.sector);
  if (f.vessel) list = list.filter((j) => j.vessel === f.vessel);
  if (f.contract) list = list.filter((j) => j.contractType === f.contract);
  return list;
}

export async function jobFilterOptions() {
  const all = await db.select({ vessel: J.vessel, contract: J.contractType, sector: J.sector }).from(J).where(liveJob());
  const uniq = (a: (string | null)[]) => [...new Set(a.filter(Boolean) as string[])].sort();
  return { vessels: uniq(all.map((j) => j.vessel)), contracts: uniq(all.map((j) => j.contract)), counts: { ALL: all.length, OFFSHORE: all.filter((j) => j.sector === 'OFFSHORE').length, ONSHORE: all.filter((j) => j.sector === 'ONSHORE').length } };
}

export async function getJobBySlug(slug: string) {
  return (await db.query.jobs.findFirst({ where: and(eq(J.slug, slug), liveJob()) })) ?? null;
}
