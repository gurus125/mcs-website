'use server';
import { revalidatePath } from 'next/cache';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { MANUAL_ITEMS } from '@/lib/launchChecklist';

/** Ticks or unticks one of the launch items only a person can confirm (stored as a setting). */
export async function markLaunchItem(id: string, done: boolean) {
  const user = await requireUser('ADMIN');
  if (!(MANUAL_ITEMS as readonly string[]).includes(id)) return;
  const key = `launch_done_${id}`;
  if (done) await db.insert(schema.settings).values({ key, value: '1', updatedBy: user.name }).onConflictDoUpdate({ target: schema.settings.key, set: { value: '1', updatedBy: user.name, updatedAt: new Date() } });
  else await db.delete(schema.settings).where(eq(schema.settings.key, key));
  revalidatePath('/admin');
}
