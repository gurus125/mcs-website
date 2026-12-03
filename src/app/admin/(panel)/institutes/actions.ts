'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, asc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { color, firstError, imageUrl, opt, optInt, readForm, req } from '@/lib/form';
import { initials, slugify, toList, webHref } from '@/lib/utils';
import type { ActionState } from '@/components/admin/form';

const Institute = z.object({
  name: req('Name', 150), shortName: z.string().trim().max(3).optional(), color, logoUrl: imageUrl, coverUrl: imageUrl,
  city: req('City', 80), state: req('State', 80), address: opt, about: opt, established: optInt('Established year', 1900, 2100),
  phone: opt, email: z.union([z.literal(''), z.string().email('Institute email looks wrong.')]).optional().transform((v) => v || null),
  website: z.string().trim().max(200).optional().transform((v, ctx) => {
    if (!v) return null;
    const href = webHref(v);
    if (!href) { ctx.addIssue({ code: 'custom', message: 'Website looks wrong. Example: www.institute.com' }); return z.NEVER; }
    return v;
  }),
  mtiNumber: z.string().trim().optional().transform((v) => v || null).refine((v) => v == null || /^\d{6}$/.test(v), 'MTI No. is 6 digits, e.g. 303008.'),
  sourceNote: opt,
  checkedAt: z.string().trim().optional().transform((v, ctx) => {
    if (!v) return null;
    const d = new Date(v + 'T00:00:00Z'); // a calendar date, stored as UTC midnight
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(d.getTime())) { ctx.addIssue({ code: 'custom', message: 'Last checked must be a date.' }); return z.NEVER; }
    return d;
  }),
  verified: z.boolean(), featured: z.boolean(), published: z.boolean(),
});

export async function saveInstitute(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = Institute.safeParse(readForm(fd, ['verified', 'featured', 'published']));
  if (!p.success) return { error: firstError(p.error) };
  const d = p.data;
  const values = { ...d, shortName: (d.shortName || initials(d.name)).toUpperCase(), facilities: toList(fd.get('facilities')), updatedBy: user.name };
  if (id) {
    await db.update(schema.institutes).set(values).where(eq(schema.institutes.id, id));
  } else {
    const [row] = await db.insert(schema.institutes).values({ ...values, slug: `${slugify(d.name)}-${crypto.randomUUID().slice(0, 6)}`, createdBy: user.name }).returning({ id: schema.institutes.id });
    revalidatePath('/');
    redirect(`/admin/institutes/${row.id}?created=1`);
  }
  revalidatePath('/');
  revalidatePath(`/admin/institutes/${id}`);
  return { ok: 'Saved. The website is updated.' };
}

export async function deleteInstitute(id: string) {
  await requireUser();
  await db.delete(schema.institutes).where(eq(schema.institutes.id, id));
  revalidatePath('/');
  redirect('/admin/institutes');
}

const Offering = z.object({
  courseTypeId: req('Course'), fee: optInt('Fee', 0, 1e8), feeSource: opt,
  feeNote: opt, mode: opt, eligibility: opt, accreditation: opt, description: opt, published: z.boolean(),
});

export async function saveOffering(instituteId: string, id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = Offering.safeParse(readForm(fd, ['published']));
  if (!p.success) return { error: firstError(p.error) };
  const values = { ...p.data, fee: p.data.fee ?? null, feeSource: p.data.fee == null ? null : p.data.feeSource, updatedBy: user.name };
  if (id) {
    await db.update(schema.offerings).set(values).where(and(eq(schema.offerings.id, id), eq(schema.offerings.instituteId, instituteId)));
  } else {
    const dup = await db.query.offerings.findFirst({ where: and(eq(schema.offerings.instituteId, instituteId), eq(schema.offerings.courseTypeId, values.courseTypeId)) });
    if (dup) return { error: 'This institute already offers that course. Edit the existing one instead.' };
    const [row] = await db.insert(schema.offerings).values({ ...values, instituteId, createdBy: user.name }).returning({ id: schema.offerings.id });
    revalidatePath('/');
    redirect(`/admin/institutes/${instituteId}/offerings/${row.id}`);
  }
  revalidatePath('/');
  return { ok: 'Saved.' };
}

export async function deleteOffering(instituteId: string, id: string) {
  await requireUser();
  await db.delete(schema.offerings).where(and(eq(schema.offerings.id, id), eq(schema.offerings.instituteId, instituteId)));
  revalidatePath('/');
  redirect(`/admin/institutes/${instituteId}`);
}

const BatchIn = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a start date.'),
  seatsTotal: z.coerce.number().int().min(1, 'Total seats must be at least 1.').max(10000),
  seatsLeft: z.coerce.number().int().min(0).max(10000), note: opt,
});

export async function addBatch(offeringId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const p = BatchIn.safeParse(readForm(fd));
  if (!p.success) return { error: firstError(p.error) };
  if (p.data.seatsLeft > p.data.seatsTotal) return { error: 'Seats left cannot be more than total seats.' };
  await db.insert(schema.batches).values({ ...p.data, offeringId, startDate: new Date(p.data.startDate + 'T00:00:00') });
  revalidatePath('/', 'layout');
  return { ok: 'Batch added.' };
}

export async function updateSeats(batchId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const left = Number(fd.get('seatsLeft'));
  const b = await db.query.batches.findFirst({ where: eq(schema.batches.id, batchId) });
  if (!b) return { error: 'Batch not found.' };
  if (!Number.isInteger(left) || left < 0 || left > b.seatsTotal) return { error: `Seats left must be 0–${b.seatsTotal}.` };
  await db.update(schema.batches).set({ seatsLeft: left }).where(eq(schema.batches.id, batchId));
  revalidatePath('/', 'layout');
  return { ok: 'Updated.' };
}

export async function deleteBatch(batchId: string) {
  await requireUser();
  await db.delete(schema.batches).where(eq(schema.batches.id, batchId));
  revalidatePath('/', 'layout');
}

const PhotoIn = z.object({ url: z.string().trim().min(1, 'Upload a photo first.').refine((v) => /^(https:\/\/|\/uploads\/)/.test(v), 'Use an uploaded photo or an https:// link.'), caption: opt });

export async function addPhoto(instituteId: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const p = PhotoIn.safeParse(readForm(fd));
  if (!p.success) return { error: firstError(p.error) };
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(schema.institutePhotos).where(eq(schema.institutePhotos.instituteId, instituteId));
  if (n >= 30) return { error: 'An institute can have up to 30 gallery photos.' };
  await db.insert(schema.institutePhotos).values({ instituteId, url: p.data.url, caption: p.data.caption, sortOrder: n });
  revalidatePath(`/admin/institutes/${instituteId}`);
  return { ok: 'Photo added to the gallery.' };
}

export async function deletePhoto(instituteId: string, photoId: string) {
  await requireUser();
  await db.delete(schema.institutePhotos).where(and(eq(schema.institutePhotos.id, photoId), eq(schema.institutePhotos.instituteId, instituteId)));
  revalidatePath(`/admin/institutes/${instituteId}`);
}

export async function movePhoto(instituteId: string, photoId: string, dir: -1 | 1) {
  await requireUser();
  const list = await db.select().from(schema.institutePhotos).where(eq(schema.institutePhotos.instituteId, instituteId)).orderBy(asc(schema.institutePhotos.sortOrder), asc(schema.institutePhotos.createdAt));
  const i = list.findIndex((p) => p.id === photoId), j = i + dir;
  if (i < 0 || j < 0 || j >= list.length) return;
  [list[i], list[j]] = [list[j], list[i]];
  for (const [k, p] of list.entries()) await db.update(schema.institutePhotos).set({ sortOrder: k }).where(eq(schema.institutePhotos.id, p.id));
  revalidatePath(`/admin/institutes/${instituteId}`);
}
