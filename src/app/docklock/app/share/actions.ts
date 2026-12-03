'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createShare, revokeShare, shareInput } from '@/docklock/server/shares';
import { requireSeafarer } from '@/docklock/server/session';
import { rateLimited } from '@/lib/ratelimit';
import type { DlState } from '@/docklock/ui/form';

export async function createShareAction(_: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  if (rateLimited(`dl-share:${me.id}`, 30, 60 * 60_000)) return { error: 'You have created many links in the last hour. Please try again later.' };
  const purposeSel = String(fd.get('purpose') ?? '');
  const p = shareInput.safeParse({
    documentIds: fd.getAll('documentIds').map(String),
    purpose: purposeSel === '__custom' ? String(fd.get('customPurpose') ?? '') : purposeSel,
    duration: String(fd.get('duration') ?? ''),
  });
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await createShare(me.id, p.data);
  if ('error' in r) return { error: r.error };
  revalidatePath('/docklock/app', 'layout');
  redirect(`/docklock/app/share/${r.id}?created=1`);
}

export async function revokeShareAction(id: string) {
  const me = await requireSeafarer();
  await revokeShare(me.id, id);
  revalidatePath('/docklock/app', 'layout');
  redirect(`/docklock/app/share/${id}?revoked=1`);
}
