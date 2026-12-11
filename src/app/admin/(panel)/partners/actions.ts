'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, eq, inArray } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { destroyAllPartnerSessions } from '@/lib/partnerAuth';
import { emailPartnerDecision } from '@/lib/partnerMail';
import { PARTNER_SOURCE, istDay } from '@/lib/partnerRules';
import { initials, slugify } from '@/lib/utils';
import type { ActionState } from '@/components/admin/form';

const find = (id: string) => db.query.partnerAccounts.findFirst({ where: eq(schema.partnerAccounts.id, id) });
const done = (id: string) => { revalidatePath('/', 'layout'); revalidatePath(`/admin/partners/${id}`); };

/** Approve: either create the institute's page from the application, or link the account to a page that already exists. */
export async function approvePartner(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const a = await find(id);
  if (!a) return { error: 'Account not found.' };
  if (a.status !== 'PENDING' && a.status !== 'REJECTED') return { error: 'This account is already approved or disabled.' };
  const app = a.application;
  let instituteId: string;
  if (fd.get('mode') === 'link') {
    const i = await db.query.institutes.findFirst({ where: eq(schema.institutes.id, String(fd.get('instituteId') ?? '')), columns: { id: true } });
    if (!i) return { error: 'Pick the institute to link this account to.' };
    instituteId = i.id;
  } else {
    const same = await db.query.institutes.findFirst({ where: eq(schema.institutes.mtiNumber, app.mtiNumber), columns: { name: true } });
    if (same) return { error: `${same.name} already has MTI number ${app.mtiNumber}. Choose "Link to an existing institute" instead.` };
    const [row] = await db.insert(schema.institutes).values({
      slug: `${slugify(app.name)}-${crypto.randomUUID().slice(0, 6)}`, name: app.name, shortName: initials(app.name).toUpperCase(),
      city: app.city, state: app.state, address: app.address, about: app.about, established: app.established, phone: app.phone, email: app.email, website: app.website,
      mtiNumber: app.mtiNumber, sourceNote: PARTNER_SOURCE, checkedAt: new Date(istDay() + 'T00:00:00Z'), verified: false, published: true,
      createdBy: user.name, updatedBy: user.name,
    }).returning({ id: schema.institutes.id });
    instituteId = row.id;
  }
  if (fd.get('addCourses') === 'on' && app.courseTypeIds.length) {
    const have = new Set((await db.select({ c: schema.offerings.courseTypeId }).from(schema.offerings).where(eq(schema.offerings.instituteId, instituteId))).map((r) => r.c));
    const real = await db.select({ id: schema.courseTypes.id }).from(schema.courseTypes).where(inArray(schema.courseTypes.id, app.courseTypeIds));
    const add = real.filter((c) => !have.has(c.id));
    if (add.length) await db.insert(schema.offerings).values(add.map((c) => ({ courseTypeId: c.id, instituteId, published: true, createdBy: user.name, updatedBy: user.name })));
  }
  await db.update(schema.partnerAccounts).set({ status: 'APPROVED', instituteId, staffNote: null, reviewedBy: user.name, reviewedAt: new Date() }).where(eq(schema.partnerAccounts.id, a.id));
  const inst = await db.query.institutes.findFirst({ where: eq(schema.institutes.id, instituteId), columns: { name: true } });
  await emailPartnerDecision(a, true, inst?.name ?? app.name);
  done(a.id);
  redirect(`/admin/partners/${a.id}?approved=1`);
}

export async function rejectPartner(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const a = await find(id);
  if (!a) return { error: 'Account not found.' };
  if (a.status !== 'PENDING') return { error: 'Only a registration waiting for review can be rejected.' };
  const note = String(fd.get('staffNote') ?? '').trim().slice(0, 1000);
  if (note.length < 5) return { error: 'Write the reason. The institute sees it when they sign in.' };
  await db.update(schema.partnerAccounts).set({ status: 'REJECTED', staffNote: note, reviewedBy: user.name, reviewedAt: new Date() }).where(eq(schema.partnerAccounts.id, a.id));
  await emailPartnerDecision({ ...a, staffNote: note }, false, a.application.name);
  done(a.id);
  redirect(`/admin/partners/${a.id}?rejected=1`);
}

/** Switch an account off (signs it out everywhere) or back on. */
export async function setPartnerEnabled(id: string, enabled: boolean) {
  const user = await requireUser();
  const a = await find(id);
  if (!a) return;
  if (enabled) {
    if (a.status !== 'DISABLED') return;
    await db.update(schema.partnerAccounts).set({ status: a.instituteId ? 'APPROVED' : 'PENDING', reviewedBy: user.name, reviewedAt: new Date() }).where(eq(schema.partnerAccounts.id, a.id));
  } else {
    await db.update(schema.partnerAccounts).set({ status: 'DISABLED', reviewedBy: user.name, reviewedAt: new Date() }).where(eq(schema.partnerAccounts.id, a.id));
    await destroyAllPartnerSessions(a.id);
  }
  done(a.id);
}

/** Staff set a new password after checking on the phone that the caller really is the institute. */
export async function setPartnerPassword(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const a = await find(id);
  if (!a) return { error: 'Account not found.' };
  const pw = String(fd.get('password') ?? '');
  if (pw.length < 8 || pw.length > 200) return { error: 'The new password must be at least 8 characters.' };
  await db.update(schema.partnerAccounts).set({ passwordHash: await bcrypt.hash(pw, 12) }).where(eq(schema.partnerAccounts.id, a.id));
  await destroyAllPartnerSessions(a.id);
  return { ok: 'Password set. Tell the institute on the phone; they are signed out everywhere.' };
}

/** Moves an approved account to a different institute page (for example after two pages for one institute were merged). */
export async function relinkPartner(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const a = await find(id);
  if (!a || a.status !== 'APPROVED') return { error: 'Only an approved account can be moved.' };
  const i = await db.query.institutes.findFirst({ where: eq(schema.institutes.id, String(fd.get('instituteId') ?? '')), columns: { id: true } });
  if (!i) return { error: 'Pick an institute.' };
  await db.update(schema.partnerAccounts).set({ instituteId: i.id, reviewedBy: user.name, reviewedAt: new Date() }).where(and(eq(schema.partnerAccounts.id, a.id), eq(schema.partnerAccounts.status, 'APPROVED')));
  done(a.id);
  return { ok: 'Linked. The account now manages that institute.' };
}
