'use server';
import { revalidatePath } from 'next/cache';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { CONTENT_FIELDS, pairs } from '@/lib/pageContent';
import type { ActionState } from '@/components/admin/form';

const MAX = { text: 200, textarea: 20000, pairs: 30000 } as const;

export async function saveContent(page: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const user = await requireUser();
  for (const f of CONTENT_FIELDS.filter((x) => x.page === page)) {
    let value = String(fd.get(f.key) ?? '').replace(/\r\n/g, '\n').trim();
    if (value.length > MAX[f.kind]) return { error: `${f.label} is too long.` };
    if (f.kind === 'pairs') value = JSON.stringify(pairs(value)); // normalise and drop anything malformed
    // An empty field falls back to the built-in default text.
    await db.insert(schema.settings).values({ key: f.key, value, updatedBy: user.name })
      .onConflictDoUpdate({ target: schema.settings.key, set: { value, updatedBy: user.name, updatedAt: new Date() } });
  }
  revalidatePath('/', 'layout');
  return { ok: 'Saved. The website is updated.' };
}
