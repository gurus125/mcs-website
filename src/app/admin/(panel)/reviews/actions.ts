'use server';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';

export async function moderateReview(id: string, status: 'APPROVED' | 'REJECTED') {
  const u = await requireUser();
  await db.update(schema.reviews).set({ status, moderatedBy: u.name, moderatedAt: new Date() }).where(eq(schema.reviews.id, id));
  revalidatePath('/admin', 'layout');
  revalidatePath('/institutes', 'layout');
}

export async function deleteReview(id: string) {
  await requireUser();
  await db.delete(schema.reviews).where(eq(schema.reviews.id, id));
  revalidatePath('/admin', 'layout');
}
