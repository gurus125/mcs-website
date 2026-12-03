'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { firstError, opt, readForm } from '@/lib/form';
import type { ActionState } from '@/components/admin/form';

const U = z.object({ status: z.enum(['NEW', 'CONTACTED', 'CLOSED']), assignedToId: z.string().optional().transform((v) => v || null), notes: opt });

export async function updateEnquiry(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const p = U.safeParse(readForm(fd));
  if (!p.success) return { error: firstError(p.error) };
  await db.update(schema.enquiries).set(p.data).where(eq(schema.enquiries.id, id));
  revalidatePath('/admin', 'layout');
  return { ok: 'Enquiry updated.' };
}

export async function deleteEnquiry(id: string) {
  const u = await requireUser();
  if (u.role !== 'ADMIN') throw new Error('Only admins can delete enquiries.');
  await db.delete(schema.enquiries).where(eq(schema.enquiries.id, id));
  revalidatePath('/admin', 'layout');
  redirect('/admin/enquiries');
}
