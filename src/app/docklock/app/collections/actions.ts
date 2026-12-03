'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { collectionInput, deleteCollection, saveCollection } from '@/docklock/server/collections';
import { checklistInput, deleteChecklist, saveChecklist } from '@/docklock/server/checklists';
import { requireSeafarer } from '@/docklock/server/session';
import type { DlState } from '@/docklock/ui/form';

export async function saveCollectionAction(id: string | null, _: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  const p = collectionInput.safeParse({ name: String(fd.get('name') ?? ''), description: String(fd.get('description') ?? ''), documentIds: fd.getAll('documentIds').map(String) });
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await saveCollection(me.id, id, p.data);
  if ('error' in r) return { error: r.error };
  revalidatePath('/docklock/app', 'layout');
  redirect(`/docklock/app/collections/${r.id}?saved=1`);
}

export async function deleteCollectionAction(id: string) {
  const me = await requireSeafarer();
  await deleteCollection(me.id, id);
  revalidatePath('/docklock/app', 'layout');
  redirect('/docklock/app/collections?deleted=1');
}

export async function saveChecklistAction(id: string | null, _: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  const items = [...fd.getAll('items').map(String), ...String(fd.get('extra') ?? '').split(/\r?\n|,/)].map((s) => s.trim()).filter(Boolean);
  const p = checklistInput.safeParse({ name: String(fd.get('name') ?? ''), purpose: String(fd.get('purpose') ?? ''), items });
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await saveChecklist(me.id, id, p.data);
  if ('error' in r) return { error: r.error };
  revalidatePath('/docklock/app', 'layout');
  redirect(`/docklock/app/checklists/${r.id}`);
}

export async function deleteChecklistAction(id: string) {
  const me = await requireSeafarer();
  await deleteChecklist(me.id, id);
  revalidatePath('/docklock/app', 'layout');
  redirect('/docklock/app/checklists?deleted=1');
}
