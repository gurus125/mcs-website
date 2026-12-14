import 'server-only';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/db';
import { ratingsByInstitute } from './catalog';
import { courseImage } from './courseImage';

const { courseTypes, institutes, offerings, jobs, testimonials } = schema;

/** Featured catalogue courses with the lowest live fee and how many institutes offer them. */
export async function getPopularCourses(limit = 6) {
  const rows = await db
    .select({
      id: courseTypes.id, slug: courseTypes.slug, title: courseTypes.title, summary: courseTypes.summary,
      duration: courseTypes.duration, imageUrl: courseTypes.imageUrl, category: courseTypes.category, tag: courseTypes.tag, demand: courseTypes.demand,
      minFee: sql<number | null>`min(case when ${offerings.published} = 1 and ${institutes.published} = 1 then ${offerings.fee} end)`,
      instituteCount: sql<number>`count(distinct case when ${offerings.published} = 1 and ${institutes.published} = 1 then ${institutes.id} end)`,
    })
    .from(courseTypes)
    .leftJoin(offerings, eq(offerings.courseTypeId, courseTypes.id))
    .leftJoin(institutes, eq(institutes.id, offerings.instituteId))
    .where(and(eq(courseTypes.published, true), eq(courseTypes.featured, true)))
    .groupBy(courseTypes.id)
    .orderBy(asc(courseTypes.sortOrder), asc(courseTypes.title))
    .limit(limit);
  return rows.map((r) => ({ ...r, imageUrl: courseImage(r.imageUrl, r.category) }));
}

/** Featured institutes; until staff feature any, the published institutes with the most courses listed. */
export async function getFeaturedInstitutes(limit = 3) {
  const withCourses = { offerings: { where: eq(offerings.published, true), with: { courseType: { columns: { code: true } } } } } as const;
  let list = await db.query.institutes.findMany({
    where: and(eq(institutes.published, true), eq(institutes.featured, true)),
    orderBy: [desc(institutes.updatedAt)],
    limit,
    with: withCourses,
  });
  if (list.length === 0) {
    const all = await db.query.institutes.findMany({ where: eq(institutes.published, true), with: withCourses });
    list = all.sort((a, b) => Number(b.verified) - Number(a.verified) || b.offerings.length - a.offerings.length).slice(0, limit);
  }
  const ratings = await ratingsByInstitute(list.map((i) => i.id));
  return list.map(({ offerings: offs, ...i }) => ({ ...i, approvedRating: ratings.get(i.id) ?? null, courseCodes: offs.map((o) => o.courseType.code), courseCount: offs.length }));
}

export async function getLatestJobs(limit = 3) {
  return db.query.jobs.findMany({
    where: and(eq(jobs.published, true), sql`(${jobs.closesAt} is null or ${jobs.closesAt} >= unixepoch())`),
    orderBy: [desc(jobs.featured), desc(jobs.createdAt)],
    limit,
  });
}

export async function getTestimonials(limit = 6) {
  return db.query.testimonials.findMany({ where: eq(testimonials.published, true), orderBy: [asc(testimonials.sortOrder), desc(testimonials.createdAt)], limit });
}
