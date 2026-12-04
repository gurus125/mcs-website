'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { firstError, opt, optInt, readForm } from '@/lib/form';
import { BOOKING_STATUS } from '@/lib/booking';
import type { ActionState } from '@/components/admin/form';

const U = z.object({
  status: z.enum(BOOKING_STATUS),
  fee: optInt('Course fee', 0, 5e6),
  amountPaid: optInt('Amount paid', 0, 5e6),
  commission: optInt('Commission', 0, 5e6),
  assignedToId: z.string().optional().transform((v) => v || null),
  notes: opt,
});

export async function updateBooking(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser();
  const p = U.safeParse(readForm(fd));
  if (!p.success) return { error: firstError(p.error) };
  await db.update(schema.bookings).set(p.data).where(eq(schema.bookings.id, id));
  revalidatePath('/admin', 'layout');
  return { ok: 'Booking updated.' };
}

export async function deleteBooking(id: string) {
  const u = await requireUser();
  if (u.role !== 'ADMIN') throw new Error('Only admins can delete bookings.');
  await db.delete(schema.bookings).where(eq(schema.bookings.id, id));
  revalidatePath('/admin', 'layout');
  redirect('/admin/bookings');
}
