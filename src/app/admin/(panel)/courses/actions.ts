'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { firstError, imageUrl, opt, readForm, req } from '@/lib/form';
import { slugify } from '@/lib/utils';
import type { ActionState } from '@/components/admin/form';

const Course = z.object({
  title: req('Title', 120), code: req('Short code', 20), category: req('Category', 80), summary: req('Summary', 300), duration: req('Duration', 40),
  imageUrl, tag: opt, demand: z.coerce.number().int().min(1).max(5), sortOrder: z.coerce.number().int().min(0).max(999).default(0),
  featured: z.boolean(), published: z.boolean(),
});

export async function saveCourse(id: string | null, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  const p = Course.safeParse(readForm(fd, ['featured', 'published']));
  if (!p.success) return { error: firstError(p.error) };
  if (id) {
    await db.update(schema.courseTypes).set({ ...p.data, updatedBy: user.name }).where(eq(schema.courseTypes.id, id));
  } else {
    await db.insert(schema.courseTypes).values({ ...p.data, slug: `${slugify(p.data.title)}-${crypto.randomUUID().slice(0, 6)}`, createdBy: user.name, updatedBy: user.name });
  }
  revalidatePath('/');
  revalidatePath('/admin/courses');
  if (!id) redirect('/admin/courses?saved=1');
  return { ok: 'Saved. The website is updated.' };
}

export async function deleteCourse(id: string) {
  await requireUser();
  await db.delete(schema.courseTypes).where(eq(schema.courseTypes.id, id));
  revalidatePath('/');
  redirect('/admin/courses');
}
