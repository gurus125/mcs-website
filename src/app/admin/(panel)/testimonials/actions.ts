'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { firstError, imageUrl, readForm, req } from '@/lib/form';
import type { ActionState } from '@/components/admin/form';

const T = z.object({
  name: req('Name', 100), role: req('Role / location', 120), text: req('Testimonial', 600), photoUrl: imageUrl,
  rating: z.coerce.number().int().min(1).max(5), sortOrder: z.coerce.number().int().min(0).max(999).default(0), published: z.boolean(),
});

export async function saveTestimonial(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const p = T.safeParse(readForm(fd, ['published']));
  if (!p.success) return { error: firstError(p.error) };
  if (id) await db.update(schema.testimonials).set(p.data).where(eq(schema.testimonials.id, id));
  else await db.insert(schema.testimonials).values(p.data);
  revalidatePath('/');
  revalidatePath('/admin/testimonials');
  if (!id) redirect('/admin/testimonials');
  return { ok: 'Saved.' };
}

export async function deleteTestimonial(id: string) {
  await requireUser();
  await db.delete(schema.testimonials).where(eq(schema.testimonials.id, id));
  revalidatePath('/');
  redirect('/admin/testimonials');
}
