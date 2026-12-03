'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { color, firstError, imageUrl, opt, readForm, req } from '@/lib/form';
import { initials, slugify, toList } from '@/lib/utils';
import type { ActionState } from '@/components/admin/form';

const Job = z.object({
  title: req('Job title', 150), sector: z.enum(['OFFSHORE', 'ONSHORE'], { message: 'Choose offshore or onshore.' }),
  company: req('Company', 150), companyShort: z.string().trim().max(3).optional(), companyColor: color, companyLogoUrl: imageUrl,
  location: req('Location', 150), vessel: opt, flag: opt, rotation: opt, contractType: opt, salary: opt, description: opt,
  closesAt: z.string().optional().transform((v) => (v ? new Date(v + 'T23:59:59') : null)),
  verified: z.boolean(), urgent: z.boolean(), featured: z.boolean(), published: z.boolean(),
});

export async function saveJob(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = Job.safeParse(readForm(fd, ['verified', 'urgent', 'featured', 'published']));
  if (!p.success) return { error: firstError(p.error) };
  const d = p.data;
  const values = { ...d, companyShort: (d.companyShort || initials(d.company)).toUpperCase(), certificates: toList(fd.get('certificates')), updatedBy: user.name };
  if (id) await db.update(schema.jobs).set(values).where(eq(schema.jobs.id, id));
  else await db.insert(schema.jobs).values({ ...values, slug: `${slugify(d.title)}-${crypto.randomUUID().slice(0, 6)}`, createdBy: user.name });
  revalidatePath('/');
  revalidatePath('/admin/jobs');
  if (!id) redirect('/admin/jobs?saved=1');
  return { ok: 'Saved. The website is updated.' };
}

export async function deleteJob(id: string) {
  await requireUser();
  await db.delete(schema.jobs).where(eq(schema.jobs.id, id));
  revalidatePath('/');
  redirect('/admin/jobs');
}
