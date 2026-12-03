import { COLLECTION_SUGGESTIONS } from '@/docklock/server/collections';
import { DlCard, DlField, DlInput, dlInput } from '@/docklock/ui/controls';
import { DlForm, DlSubmit, type DlState } from '@/docklock/ui/form';
import { DocPicker, type PickDoc } from '@/docklock/ui/DocPicker';

export function CollectionForm({ action, docs, c }: { action: (p: DlState, fd: FormData) => Promise<DlState>; docs: PickDoc[]; c?: { name: string; description: string | null; documentIds: string[] } }) {
  return (
    <DlForm action={action} className="grid gap-6">
      <DlCard title="Collection">
        <div className="grid gap-4">
          <DlInput label="Name" name="name" required maxLength={80} defaultValue={c?.name} list="dl-coll-names" placeholder="e.g. Company Joining Pack" />
          <datalist id="dl-coll-names">{COLLECTION_SUGGESTIONS.map((s) => <option key={s} value={s} />)}</datalist>
          <DlField label="Description" optional><textarea name="description" rows={2} maxLength={300} defaultValue={c?.description ?? ''} className={dlInput} /></DlField>
        </div>
      </DlCard>
      <DlCard title="Documents in this collection">
        {docs.length === 0 ? <p className="text-sm text-dl-muted">Upload documents first; you can add them here afterwards.</p> : <DocPicker docs={docs} selected={c?.documentIds} />}
      </DlCard>
      <DlSubmit pendingText="Saving…">{c ? 'Save collection' : 'Create collection'}</DlSubmit>
    </DlForm>
  );
}
