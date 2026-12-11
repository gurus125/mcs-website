'use server';
import { headers } from 'next/headers';
import { and, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { rateLimited } from '@/lib/ratelimit';
import { alertStaff } from '@/lib/staffAlerts';
import { getUpcomingBatch } from '@/lib/catalog';
import { bookingRef, sourceOf } from '@/lib/booking';
import { emailInstituteOfRequest } from '@/lib/partnerMail';

export type BookingState = { ok?: { ref: string; name: string }; error?: string } | null;

const In = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(100),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,18}$/, 'Please enter a valid phone number.'),
  email: z.union([z.literal(''), z.string().trim().email('Please enter a valid email or leave it empty.')]),
  rank: z.string().trim().max(80),
  message: z.string().trim().max(1000),
});

export async function requestSeat(batchId: string, _: BookingState, fd: FormData): Promise<BookingState> {
  if (String(fd.get('website') ?? '')) return { ok: { ref: 'MCS-000000', name: '' } }; // honeypot: silently drop bots
  const ip = headers().get('x-forwarded-for')?.split(',')[0]?.trim() || headers().get('x-real-ip') || 'local';
  const busy = { error: 'Too many requests from this connection. Please try again in a few minutes.' };
  if (rateLimited(`book-try:${ip}`, 30, 10 * 60 * 1000)) return busy;

  const p = In.safeParse(Object.fromEntries(['name', 'phone', 'email', 'rank', 'message'].map((k) => [k, String(fd.get(k) ?? '')])));
  if (!p.success) return { error: p.error.issues[0].message };
  const v = p.data;

  const b = await getUpcomingBatch(batchId);
  if (!b) return { error: 'This batch is no longer open for booking. Please pick another date from the batch calendar.' };
  if (b.seatsLeft <= 0) return { error: 'This batch has just filled up. Please pick another date from the batch calendar.' };

  // Submitting twice for the same batch returns the first request instead of creating a duplicate.
  const B = schema.bookings;
  const phoneKey = v.phone.replace(/\D/g, '').slice(-10);
  const mine = await db.select({ ref: B.ref, phone: B.phone }).from(B).where(and(eq(B.batchId, b.id), ne(B.status, 'CANCELLED')));
  const dup = mine.find((x) => x.phone.replace(/\D/g, '').slice(-10) === phoneKey);
  if (dup) return { ok: { ref: dup.ref, name: v.name } };

  if (rateLimited(`book:${ip}`, 5, 10 * 60 * 1000)) return busy;
  const o = b.offering;
  for (let attempt = 0; attempt < 5; attempt++) {
    const ref = bookingRef();
    if (await db.query.bookings.findFirst({ where: eq(B.ref, ref), columns: { id: true } })) continue;
    const [row] = await db.insert(B).values({
      ref, batchId: b.id, offeringId: o.id, courseTitle: o.course.title, courseCode: o.course.code, instituteName: o.institute.name, instituteCity: o.institute.city,
      batchDate: b.startDate, fee: o.fee, source: sourceOf(fd.get('from')), name: v.name, phone: v.phone, email: v.email || null, rank: v.rank || null, message: v.message || null,
    }).returning({ id: B.id });
    await alertStaff({ id: row.id, type: 'BOOKING', name: v.name, phone: v.phone, about: `${o.course.code} at ${o.institute.name}, ${o.institute.city} (${ref})` });
    await emailInstituteOfRequest(o.institute.id, { ref, course: `${o.course.code} ${o.course.title}`, date: b.startDate, name: v.name, rank: v.rank || null });
    return { ok: { ref, name: v.name } };
  }
  return { error: 'Something went wrong on our side. Please try again.' };
}
