'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createDocument, deleteDocument, documentInput, replaceDocumentFile, updateDocument } from '@/docklock/server/documents';
import { requireSeafarer } from '@/docklock/server/session';
import { rateLimited } from '@/lib/ratelimit';
import type { DlState } from '@/docklock/ui/form';

function readInput(fd: FormData) {
  const v = (k: string) => String(fd.get(k) ?? '');
  const category = v('category') === '__new' ? v('newCategory') : v('category');
  return documentInput.safeParse({
    name: v('name'), category, documentNumber: v('documentNumber'), issuingAuthority: v('issuingAuthority'),
    issueDate: v('issueDate'), expiryDate: v('expiryDate'), notes: v('notes'),
  });
}
const fileOf = (fd: FormData) => { const f = fd.get('file'); return f instanceof File ? f : null; };

export async function uploadAction(_: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  if (rateLimited(`dl-upload:${me.id}`, 60, 60 * 60_000)) return { error: 'Upload limit reached for now. Please try again in an hour.' };
  const p = readInput(fd);
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await createDocument(me.id, p.data, fileOf(fd));
  if ('error' in r) return { error: r.error };
  revalidatePath('/docklock/app', 'layout');
  redirect(`/docklock/app/documents/${r.id}?uploaded=1`);
}

export async function editAction(id: string, _: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  const p = readInput(fd);
  if (!p.success) return { error: p.error.issues[0].message };
  const r = await updateDocument(me.id, id, p.data);
  if ('error' in r) return { error: r.error };
  revalidatePath('/docklock/app', 'layout');
  redirect(`/docklock/app/documents/${id}?saved=1`);
}

export async function replaceAction(id: string, _: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  if (rateLimited(`dl-upload:${me.id}`, 60, 60 * 60_000)) return { error: 'Upload limit reached for now. Please try again in an hour.' };
  const r = await replaceDocumentFile(me.id, id, fileOf(fd));
  if ('error' in r) return { error: r.error };
  revalidatePath('/docklock/app', 'layout');
  redirect(`/docklock/app/documents/${id}?replaced=1`);
}

export async function deleteAction(id: string) {
  const me = await requireSeafarer();
  await deleteDocument(me.id, id);
  revalidatePath('/docklock/app', 'layout');
  redirect('/docklock/app/documents?deleted=1');
}
