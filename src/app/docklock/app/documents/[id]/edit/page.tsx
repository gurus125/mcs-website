import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireSeafarer } from '@/docklock/server/session';
import { categoriesFor, getDocument } from '@/docklock/server/documents';
import { DlCard, dlBtn } from '@/docklock/ui/controls';
import { DlForm, DlSubmit } from '@/docklock/ui/form';
import { DocFields } from '@/docklock/ui/DocFields';
import { FilePicker } from '@/docklock/ui/DocInputs';
import { fmtSize } from '@/docklock/ui/StatusPill';
import { editAction, replaceAction } from '../../actions';

export const metadata: Metadata = { title: 'Edit document · DockLock' };

export default async function EditDocument({ params }: { params: { id: string } }) {
  const me = await requireSeafarer();
  const d = await getDocument(me.id, params.id);
  if (!d) notFound();
  const cats = await categoriesFor(me.id);
  return (
    <div className="mx-auto max-w-[640px]">
      <a href={`/docklock/app/documents/${d.id}`} className={`${dlBtn.link} text-sm`}>← Back to document</a>
      <h1 className="mb-6 mt-2 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Edit document</h1>
      <div className="grid gap-6">
        <DlCard title="Details">
          <DlForm action={editAction.bind(null, d.id)}>
            <DocFields d={d} defaults={cats.defaults} custom={cats.custom} />
            <DlSubmit pendingText="Saving…">Save changes</DlSubmit>
          </DlForm>
        </DlCard>
        <div id="replace">
          <DlCard title="Replace file">
            <p className="mb-4 text-sm text-dl-muted">Current file: <b className="text-dl-ink">{d.originalFilename}</b> ({fmtSize(d.fileSize)}). Use this when you renew a certificate or have a clearer scan. The details above stay the same.</p>
            <DlForm action={replaceAction.bind(null, d.id)}>
              <FilePicker label="New file" />
              <DlSubmit pendingText="Uploading…" className={`${dlBtn.secondary} w-full`}>Replace file</DlSubmit>
            </DlForm>
          </DlCard>
        </div>
      </div>
    </div>
  );
}
