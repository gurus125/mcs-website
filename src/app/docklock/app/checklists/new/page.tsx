import type { Metadata } from 'next';
import { requireSeafarer } from '@/docklock/server/session';
import { categoriesFor } from '@/docklock/server/documents';
import { CHECKLIST_TEMPLATES } from '@/docklock/checklistRules';
import { Notice, dlBtn } from '@/docklock/ui/controls';
import { ChecklistForm } from '../ChecklistForm';
import { saveChecklistAction } from '../../collections/actions';

export const metadata: Metadata = { title: 'New checklist · DockLock' };

export default async function NewChecklist({ searchParams }: { searchParams: { template?: string } }) {
  const me = await requireSeafarer();
  const cats = await categoriesFor(me.id);
  const t = CHECKLIST_TEMPLATES[Number(searchParams.template)];
  return (
    <div className="mx-auto max-w-[720px]">
      <a href="/docklock/app/checklists" className={`${dlBtn.link} text-sm`}>← Checklists</a>
      <h1 className="mb-4 mt-2 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">New checklist</h1>
      {t && <div className="mb-4"><Notice tone="info">Suggested starting list for {t.name.toLowerCase()}. Adjust it to the actual requirements.</Notice></div>}
      <ChecklistForm action={saveChecklistAction.bind(null, null)} types={[...cats.defaults, ...cats.custom]} c={t ? { name: t.name, purpose: t.purpose, items: t.items } : undefined} />
    </div>
  );
}
