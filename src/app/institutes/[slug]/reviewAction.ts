'use server';
import { headers } from 'next/headers';
import { z } from 'zod';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { rateLimited } from '@/lib/ratelimit';

export type ReviewState = { ok?: boolean; error?: string } | null;

const R = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(80),
  email: z.union([z.literal(''), z.string().trim().email('Email looks wrong (or leave it empty).')]),
  rating: z.coerce.number().int().min(1, 'Choose a star rating.').max(5),
  title: z.string().trim().max(100).optional(),
  body: z.string().trim().min(20, 'Please write at least 20 characters about your experience.').max(2000),
  courseTypeId: z.string().optional(),
});

/** Public review submission. Saved as PENDING: nothing appears until staff approve it. */
export async function submitReview(instituteId: string, _: ReviewState, fd: FormData): Promise<ReviewState> {
  if (String(fd.get('website') ?? '')) return { ok: true }; // honeypot
  const ip = headers().get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (rateLimited(`review:${ip}`, 3, 60 * 60_000)) return { error: 'Too many reviews from this connection. Please try again later.' };
  const p = R.safeParse(Object.fromEntries(['name', 'email', 'rating', 'title', 'body', 'courseTypeId'].map((k) => [k, fd.get(k) ?? undefined])));
  if (!p.success) return { error: p.error.issues[0].message };
  const inst = await db.query.institutes.findFirst({ where: and(eq(schema.institutes.id, instituteId), eq(schema.institutes.published, true)), columns: { id: true } });
  if (!inst) return { error: 'Institute not found.' };
  let courseTypeId: string | null = null;
  if (p.data.courseTypeId) {
    const o = await db.query.offerings.findFirst({ where: and(eq(schema.offerings.instituteId, instituteId), eq(schema.offerings.courseTypeId, p.data.courseTypeId)), columns: { courseTypeId: true } });
    courseTypeId = o?.courseTypeId ?? null;
  }
  await db.insert(schema.reviews).values({ instituteId, courseTypeId, name: p.data.name, email: p.data.email || null, rating: p.data.rating, title: p.data.title || null, body: p.data.body });
  return { ok: true };
}
