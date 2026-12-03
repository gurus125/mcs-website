import 'server-only';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/db';
import { ratingsByInstitute } from './catalog';

const { courseTypes, institutes, offerings, jobs, testimonials } = schema;

/** Featured catalogue courses with the lowest live fee and how many institutes offer them. */
export async function getPopularCourses(limit = 6) {
  const rows = await db
    .select({
      id: courseTypes.id, slug: courseTypes.slug, title: courseTypes.title, summary: courseTypes.summary,
      duration: courseTypes.duration, imageUrl: courseTypes.imageUrl, tag: courseTypes.tag, demand: courseTypes.demand,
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
  return rows;
}

export async function getFeaturedInstitutes(limit = 3) {
  const list = await db.query.institutes.findMany({
    where: and(eq(institutes.published, true), eq(institutes.featured, true)),
    orderBy: [desc(institutes.updatedAt)],
    limit,
    with: { offerings: { where: eq(offerings.published, true), with: { courseType: { columns: { code: true } } } } },
  });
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
