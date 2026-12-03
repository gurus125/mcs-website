'use server';
import { revalidatePath } from 'next/cache';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { SETTING_FIELDS } from '@/lib/settings';
import type { ActionState } from '@/components/admin/form';

export async function saveSettings(_: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser('ADMIN');
  for (const f of SETTING_FIELDS) {
    const value = String(fd.get(f.key) ?? '').trim().slice(0, 2000);
    if (f.kind === 'image' && value && !/^(https:\/\/|\/uploads\/)/.test(value)) return { error: `${f.label}: use an uploaded photo or an https:// link.` };
    if (f.key.startsWith('social_') && value && !/^https:\/\//.test(value)) return { error: `${f.label} must start with https://` };
    await db.insert(schema.settings).values({ key: f.key, value, updatedBy: user.name })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedBy: user.name, updatedAt: new Date() } });
  }
  revalidatePath('/', 'layout');
  return { ok: 'Saved. The website is updated.' };
}
