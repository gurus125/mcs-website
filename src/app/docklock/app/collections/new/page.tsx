import type { Metadata } from 'next';
import { requireSeafarer } from '@/docklock/server/session';
import { listDocuments } from '@/docklock/server/documents';
import { dlBtn } from '@/docklock/ui/controls';
import { CollectionForm } from '../CollectionForm';
import { saveCollectionAction } from '../actions';

export const metadata: Metadata = { title: 'New collection · DockLock' };

export default async function NewCollection() {
  const me = await requireSeafarer();
  const docs = await listDocuments(me.id, { sort: 'name' }, me.profile!.expiryWarningDays);
  return (
    <div className="mx-auto max-w-[720px]">
      <a href="/docklock/app/collections" className={`${dlBtn.link} text-sm`}>← Collections</a>
      <h1 className="mb-6 mt-2 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">New collection</h1>
      <CollectionForm action={saveCollectionAction.bind(null, null)} docs={docs.map((d) => ({ id: d.id, name: d.name, category: d.category, status: d.status }))} />
    </div>
  );
}
