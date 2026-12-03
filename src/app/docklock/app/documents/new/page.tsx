import type { Metadata } from 'next';
import { requireSeafarer } from '@/docklock/server/session';
import { categoriesFor } from '@/docklock/server/documents';
import { DlCard, dlBtn } from '@/docklock/ui/controls';
import { DlForm, DlSubmit } from '@/docklock/ui/form';
import { DocFields } from '@/docklock/ui/DocFields';
import { FilePicker } from '@/docklock/ui/DocInputs';
import { uploadAction } from '../actions';

export const metadata: Metadata = { title: 'Upload document · DockLock' };

export default async function NewDocument({ searchParams }: { searchParams: { category?: string } }) {
  const me = await requireSeafarer();
  const cats = await categoriesFor(me.id);
  return (
    <div className="mx-auto max-w-[640px]">
      <a href="/docklock/app/documents" className={`${dlBtn.link} text-sm`}>← My Documents</a>
      <h1 className="mb-6 mt-2 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Upload document</h1>
      <DlCard>
        <DlForm action={uploadAction}>
          <FilePicker />
          <DocFields defaults={cats.defaults} custom={cats.custom} category={searchParams.category?.slice(0, 60)} />
          <DlSubmit pendingText="Uploading…">Save to my wallet</DlSubmit>
        </DlForm>
      </DlCard>
    </div>
  );
}
