import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Link2 } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { getCollection } from '@/docklock/server/collections';
import { listDocuments } from '@/docklock/server/documents';
import { Notice, dlBtn } from '@/docklock/ui/controls';
import { ConfirmAction } from '@/docklock/ui/ConfirmAction';
import { CollectionForm } from '../CollectionForm';
import { deleteCollectionAction, saveCollectionAction } from '../actions';

export const metadata: Metadata = { title: 'Collection · DockLock' };

export default async function CollectionPage({ params, searchParams }: { params: { id: string }; searchParams: { saved?: string } }) {
  const me = await requireSeafarer();
  const c = await getCollection(me.id, params.id);
  if (!c) notFound();
  const docs = await listDocuments(me.id, { sort: 'name' }, me.profile!.expiryWarningDays);
  return (
    <div className="mx-auto max-w-[720px]">
      <a href="/docklock/app/collections" className={`${dlBtn.link} text-sm`}>← Collections</a>
      {searchParams.saved && <div className="mt-3"><Notice tone="ok">Collection saved.</Notice></div>}
      <div className="mb-6 mt-3 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">{c.name}</h1>
        {c.docs.length > 0 && <a href={`/docklock/app/share/new?collection=${c.id}`} className={dlBtn.primary}><Link2 size={18} aria-hidden />Create share link</a>}
      </div>
      <CollectionForm action={saveCollectionAction.bind(null, c.id)} docs={docs.map((d) => ({ id: d.id, name: d.name, category: d.category, status: d.status }))} c={c} />
      <div className="mt-6"><ConfirmAction action={deleteCollectionAction.bind(null, c.id)} label="Delete collection" confirmText="Delete this collection? Your documents stay in your wallet." /></div>
    </div>
  );
}
