'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { firstError, imageUrl, opt, optInt, readForm, req } from '@/lib/form';
import { rateLimited } from '@/lib/ratelimit';
import { alertStaff } from '@/lib/staffAlerts';
import { fmtDate, toList, webHref } from '@/lib/utils';
import { PARTNER_SOURCE, batchDateOk, canReply, instituteFeeSource, istDay, type InstituteReply } from '@/lib/partnerRules';
import { createPartnerSession, destroyAllPartnerSessions, ownOffering, requirePartner, type ActivePartner } from '@/lib/partnerAuth';
import type { ActionState } from '@/components/admin/form';

// Every action re-checks the signed-in partner and that the thing being changed belongs to its own institute.

const by = (p: ActivePartner) => `${p.account.name} (institute)`;
const refresh = () => revalidatePath('/', 'layout');
const ACTIVE = ['REQUESTED', 'CONFIRMED', 'PAID'] as const;

/* ---------- Seat requests ---------- */

export async function answerRequest(bookingId: string, reply: InstituteReply): Promise<ActionState> {
  const p = await requirePartner();
  const b = await db.query.bookings.findFirst({ where: eq(schema.bookings.id, bookingId) });
  const o = b?.offeringId ? await ownOffering(p, b.offeringId) : null;
  if (!b || !o) return { error: 'Seat request not found.' };
  if (!canReply(b)) return { error: 'This request was already answered.' };
  const now = new Date();
  // Only the first answer counts, even if two people at the institute press at the same moment.
  const done = await db.update(schema.bookings)
    .set(reply === 'CONFIRMED' ? { status: 'CONFIRMED', instituteReply: 'CONFIRMED', instituteReplyAt: now } : { instituteReply: 'FULL', instituteReplyAt: now })
    .where(and(eq(schema.bookings.id, b.id), eq(schema.bookings.status, 'REQUESTED'), isNull(schema.bookings.instituteReply)))
    .returning({ id: schema.bookings.id });
  if (!done.length) return { error: 'This request was already answered.' };
  if (b.batchId) {
    await db.update(schema.batches)
      .set({ seatsLeft: reply === 'CONFIRMED' ? sql`max(0, ${schema.batches.seatsLeft} - 1)` : 0 })
      .where(and(eq(schema.batches.id, b.batchId), eq(schema.batches.offeringId, o.id)));
  }
  await alertStaff({
    id: b.id, type: 'INSTITUTE_REPLY', name: `${p.institute.name}: ${reply === 'CONFIRMED' ? 'seat held' : 'batch full'}`, phone: p.account.phone,
    about: `${b.ref}, ${b.courseCode} starting ${fmtDate(b.batchDate)} for ${b.name}. ${reply === 'CONFIRMED' ? 'Collect the fee from the seafarer.' : 'Offer the seafarer another date.'}`,
  });
  refresh();
  return { ok: reply === 'CONFIRMED' ? 'Seat held. We will collect the fee and let you know.' : 'Thanks. We will offer the seafarer another date.' };
}

/* ---------- Courses ---------- */

export async function addCourse(_: ActionState, fd: FormData): Promise<ActionState> {
  const p = await requirePartner();
  const id = String(fd.get('courseTypeId') ?? '');
  const c = id ? await db.query.courseTypes.findFirst({ where: and(eq(schema.courseTypes.id, id), eq(schema.courseTypes.published, true)) }) : undefined;
  if (!c) return { error: 'Pick a course from the list.' };
  const dup = await db.query.offerings.findFirst({ where: and(eq(schema.offerings.instituteId, p.institute.id), eq(schema.offerings.courseTypeId, c.id)) });
  if (dup) redirect(`/partners/courses/${dup.id}`);
  const [row] = await db.insert(schema.offerings).values({ courseTypeId: c.id, instituteId: p.institute.id, published: true, createdBy: by(p), updatedBy: by(p) }).returning({ id: schema.offerings.id });
  refresh();
  redirect(`/partners/courses/${row.id}?added=1`);
}

const Course = z.object({
  fee: optInt('Fee', 0, 1e8), feeNote: opt, mode: opt, eligibility: opt, accreditation: opt,
  description: opt.pipe(z.string().max(3000, 'Description is too long.').nullable()), published: z.boolean(),
});

export async function saveCourse(offeringId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const p = await requirePartner();
  const o = await ownOffering(p, offeringId);
  if (!o) return { error: 'Course not found.' };
  const v = Course.safeParse(readForm(fd, ['published']));
  if (!v.success) return { error: firstError(v.error) };
  const fee = v.data.fee ?? null;
  // Seafarers see who stated the fee and when. A fee the institute sets itself is credited to the institute.
  const feeSource = fee == null ? null : fee === o.fee && o.feeSource ? o.feeSource : instituteFeeSource(istDay());
  await db.update(schema.offerings).set({ ...v.data, fee, feeSource, updatedBy: by(p) }).where(and(eq(schema.offerings.id, o.id), eq(schema.offerings.instituteId, p.institute.id)));
  refresh();
  return { ok: v.data.published ? 'Saved. The website is updated.' : 'Saved. This course is hidden from the website.' };
}

/* ---------- Batches ---------- */

const NewBatch = z.object({
  startDate: z.string().refine((v) => batchDateOk(v), 'Pick a start date from today onwards.'),
  seatsTotal: z.coerce.number({ invalid_type_error: 'Total seats must be a number.' }).int().min(1, 'Total seats must be at least 1.').max(1000, 'Total seats must be 1000 or fewer.'),
  seatsLeft: z.coerce.number({ invalid_type_error: 'Seats open must be a number.' }).int().min(0, 'Seats open cannot be negative.').max(1000),
  note: opt.pipe(z.string().max(200, 'Note is too long.').nullable()),
});

export async function addBatch(offeringId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const p = await requirePartner();
  const o = await ownOffering(p, offeringId);
  if (!o) return { error: 'Course not found.' };
  const v = NewBatch.safeParse(readForm(fd));
  if (!v.success) return { error: firstError(v.error) };
  if (v.data.seatsLeft > v.data.seatsTotal) return { error: 'Seats open cannot be more than total seats.' };
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(schema.batches).where(and(eq(schema.batches.offeringId, o.id), sql`${schema.batches.startDate} >= unixepoch() - 86400`));
  if (n >= 60) return { error: 'This course already has 60 upcoming batches. Remove some before adding more.' };
  await db.insert(schema.batches).values({ ...v.data, offeringId: o.id, startDate: new Date(v.data.startDate + 'T00:00:00') });
  refresh();
  return { ok: `Batch starting ${fmtDate(new Date(v.data.startDate + 'T00:00:00'))} added. Seafarers can request seats now.` };
}

async function ownBatch(p: ActivePartner, batchId: string) {
  const b = await db.query.batches.findFirst({ where: eq(schema.batches.id, batchId) });
  return b && (await ownOffering(p, b.offeringId)) ? b : null;
}

const EditBatch = z.object({
  seatsTotal: z.coerce.number({ invalid_type_error: 'Total seats must be a number.' }).int().min(1, 'Total seats must be at least 1.').max(1000),
  seatsLeft: z.coerce.number({ invalid_type_error: 'Seats open must be a number.' }).int().min(0, 'Seats open cannot be negative.').max(1000),
  note: opt.pipe(z.string().max(200, 'Note is too long.').nullable()),
});

export async function updateBatch(batchId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const p = await requirePartner();
  const b = await ownBatch(p, batchId);
  if (!b) return { error: 'Batch not found.' };
  const v = EditBatch.safeParse(readForm(fd));
  if (!v.success) return { error: firstError(v.error) };
  if (v.data.seatsLeft > v.data.seatsTotal) return { error: 'Seats open cannot be more than total seats.' };
  await db.update(schema.batches).set(v.data).where(eq(schema.batches.id, b.id));
  refresh();
  return { ok: 'Updated.' };
}

export async function deleteBatch(batchId: string): Promise<ActionState> {
  const p = await requirePartner();
  const b = await ownBatch(p, batchId);
  if (!b) return { error: 'Batch not found.' };
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(schema.bookings).where(and(eq(schema.bookings.batchId, b.id), inArray(schema.bookings.status, [...ACTIVE])));
  if (n > 0) return { error: `${n} seafarer${n === 1 ? ' has' : 's have'} a seat request on this batch. Set seats open to 0 instead, or call us to move them.` };
  await db.delete(schema.batches).where(eq(schema.batches.id, b.id));
  refresh();
  return { ok: 'Batch removed.' };
}

/* ---------- Profile ---------- */

const Profile = z.object({
  about: opt.pipe(z.string().max(3000, 'About is too long (3000 characters at most).').nullable()),
  address: opt.pipe(z.string().max(300, 'Address is too long.').nullable()),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,18}$/, 'Institute phone looks wrong. Example: +91 33 2400 0000'),
  email: z.union([z.literal(''), z.string().trim().toLowerCase().email('Institute email looks wrong.')]).optional().transform((v) => v || null),
  website: z.string().trim().max(200).optional().transform((v, ctx) => {
    if (!v) return null;
    if (!webHref(v)) { ctx.addIssue({ code: 'custom', message: 'Website looks wrong. Example: www.institute.com' }); return z.NEVER; }
    return v;
  }),
  established: optInt('Year established', 1900, new Date().getFullYear()),
  logoUrl: imageUrl, coverUrl: imageUrl,
});

export async function saveProfile(_: ActionState, fd: FormData): Promise<ActionState> {
  const p = await requirePartner();
  const v = Profile.safeParse(readForm(fd));
  if (!v.success) return { error: firstError(v.error) };
  const facilities = toList(fd.get('facilities')).map((f) => f.slice(0, 80)).slice(0, 30);
  await db.update(schema.institutes).set({
    ...v.data, facilities, sourceNote: PARTNER_SOURCE, checkedAt: new Date(istDay() + 'T00:00:00Z'), updatedBy: by(p),
  }).where(eq(schema.institutes.id, p.institute.id));
  refresh();
  return { ok: 'Saved. Your page on the website is updated.' };
}

/* ---------- Account ---------- */

const Me = z.object({
  name: req('Your name', 100), designation: opt.pipe(z.string().max(100).nullable()),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,18}$/, 'Mobile number looks wrong. Example: +91 98765 43210'),
});

export async function saveAccount(_: ActionState, fd: FormData): Promise<ActionState> {
  const p = await requirePartner();
  const v = Me.safeParse(readForm(fd));
  if (!v.success) return { error: firstError(v.error) };
  await db.update(schema.partnerAccounts).set(v.data).where(eq(schema.partnerAccounts.id, p.account.id));
  revalidatePath('/partners', 'layout');
  return { ok: 'Saved.' };
}

export async function changePassword(_: ActionState, fd: FormData): Promise<ActionState> {
  const p = await requirePartner();
  if (rateLimited(`partner-pw:${p.account.id}`, 8, 15 * 60_000)) return { error: 'Too many attempts. Please wait 15 minutes.' };
  const current = String(fd.get('current') ?? '').slice(0, 200);
  const next = String(fd.get('password') ?? '');
  if (!(await bcrypt.compare(current, p.account.passwordHash))) return { error: 'Your current password is wrong.' };
  if (next.length < 8 || next.length > 200) return { error: 'Choose a new password of at least 8 characters.' };
  if (next !== String(fd.get('confirm') ?? '')) return { error: 'The two new passwords do not match.' };
  await db.update(schema.partnerAccounts).set({ passwordHash: await bcrypt.hash(next, 12) }).where(eq(schema.partnerAccounts.id, p.account.id));
  // Sign out every other device, keep this one signed in.
  await destroyAllPartnerSessions(p.account.id);
  await createPartnerSession(p.account.id);
  return { ok: 'Password changed. Other devices are signed out.' };
}
