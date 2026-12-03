import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { requireSeafarer } from '@/docklock/server/session';
import { categoriesFor } from '@/docklock/server/documents';
import { evaluateChecklist } from '@/docklock/server/checklists';
import { dlBtn } from '@/docklock/ui/controls';
import { ChecklistForm } from '../../ChecklistForm';
import { saveChecklistAction } from '../../../collections/actions';

export const metadata: Metadata = { title: 'Edit checklist · DockLock' };

export default async function EditChecklist({ params }: { params: { id: string } }) {
  const me = await requireSeafarer();
  const e = await evaluateChecklist(me.id, params.id, me.profile!.expiryWarningDays);
  if (!e) notFound();
  const cats = await categoriesFor(me.id);
  return (
    <div className="mx-auto max-w-[720px]">
      <a href={`/docklock/app/checklists/${params.id}`} className={`${dlBtn.link} text-sm`}>← Back to checklist</a>
      <h1 className="mb-6 mt-2 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Edit checklist</h1>
      <ChecklistForm action={saveChecklistAction.bind(null, params.id)} types={[...cats.defaults, ...cats.custom]} c={{ name: e.checklist.name, purpose: e.checklist.purpose, items: e.rows.map((r) => r.category) }} editing />
    </div>
  );
}
