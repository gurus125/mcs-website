import type { Metadata } from 'next';
import { requireSeafarer } from '@/docklock/server/session';
import { listDocuments } from '@/docklock/server/documents';
import { getCollection } from '@/docklock/server/collections';
import { SHARE_DURATIONS, SHARE_PURPOSES } from '@/docklock/shareRules';
import { DlCard, DlField, dlBtn, dlInput } from '@/docklock/ui/controls';
import { DlForm, DlSubmit } from '@/docklock/ui/form';
import { DocPicker } from '@/docklock/ui/DocPicker';
import { PurposePicker } from '@/docklock/ui/PurposePicker';
import { createShareAction } from '../actions';

export const metadata: Metadata = { title: 'Share documents · DockLock' };

export default async function NewShare({ searchParams }: { searchParams: { docs?: string; collection?: string } }) {
  const me = await requireSeafarer();
  const docs = await listDocuments(me.id, { sort: 'name' }, me.profile!.expiryWarningDays);
  let preselected = (searchParams.docs ?? '').split(',').filter(Boolean);
  let collectionName: string | null = null;
  if (searchParams.collection) {
    const c = await getCollection(me.id, searchParams.collection);
    if (c) { preselected = c.documentIds; collectionName = c.name; }
  }
  const owned = new Set(docs.map((d) => d.id));
  preselected = preselected.filter((id) => owned.has(id));
  return (
    <div className="mx-auto max-w-[720px]">
      <a href="/docklock/app/share" className={`${dlBtn.link} text-sm`}>← Share Documents</a>
      <h1 className="mt-2 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Create a share link</h1>
      <p className="mb-6 mt-1 text-dl-muted">{collectionName ? <>Documents from your <b className="text-dl-ink">{collectionName}</b> collection are selected. </> : null}Recipients can open the link without an account and see only what you select.</p>
      {docs.length === 0 ? (
        <DlCard><p className="text-dl-muted">Upload documents to your wallet first.</p><a href="/docklock/app/documents/new" className={`${dlBtn.primary} mt-4`}>Upload Document</a></DlCard>
      ) : (
        <DlForm action={createShareAction} className="grid gap-6">
          <DlCard title="1. Choose documents"><DocPicker docs={docs.map((d) => ({ id: d.id, name: d.name, category: d.category, status: d.status }))} selected={preselected} /></DlCard>
          <DlCard title="2. Purpose and duration">
            <div className="grid gap-4">
              <PurposePicker purposes={[...SHARE_PURPOSES]} defaultValue={collectionName && (SHARE_PURPOSES as readonly string[]).includes(collectionName) ? collectionName : ''} />
              <DlField label="Link works for">
                <select name="duration" defaultValue="7d" className={dlInput}>{SHARE_DURATIONS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              </DlField>
            </div>
          </DlCard>
          <DlSubmit pendingText="Creating link…">Create Share Link</DlSubmit>
        </DlForm>
      )}
    </div>
  );
}
