import type { Metadata } from 'next';
import { ListChecks, Plus } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { listChecklists } from '@/docklock/server/checklists';
import { Notice, dlBtn } from '@/docklock/ui/controls';
import { CHECKLIST_TEMPLATES } from '@/docklock/checklistRules';

export const metadata: Metadata = { title: 'Checklists · DockLock' };

export default async function ChecklistsPage({ searchParams }: { searchParams: { deleted?: string } }) {
  const me = await requireSeafarer();
  const list = await listChecklists(me.id);
  return (
    <>
      <a href="/docklock/app/collections" className={`${dlBtn.link} text-sm`}>← Collections</a>
      <div className="mb-5 mt-2 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Document checklists</h1><p className="text-dl-muted">See what is uploaded, missing, expiring or expired for a specific purpose.</p></div>
        <a href="/docklock/app/checklists/new" className={dlBtn.primary}><Plus size={20} aria-hidden />New checklist</a>
      </div>
      {searchParams.deleted && <div className="mb-4"><Notice tone="ok">Checklist deleted.</Notice></div>}
      {list.length > 0 && (
        <ul className="mb-8 grid gap-3 sm:grid-cols-2">
          {list.map((c) => <li key={c.id}><a href={`/docklock/app/checklists/${c.id}`} className="block h-full rounded-2xl border border-dl-line bg-white p-5 hover:border-dl-primary"><span className="block font-extrabold text-dl-ink">{c.name}</span><span className="text-sm text-dl-muted">{c.purpose ? `${c.purpose} · ` : ''}{c.itemCount} item{c.itemCount === 1 ? '' : 's'}</span></a></li>)}
        </ul>
      )}
      <h2 className="mb-1 text-lg font-extrabold text-dl-ink">Start from a suggestion</h2>
      <p className="mb-3 text-sm text-dl-muted">These are common starting points, not official requirements. Edit them to match what you were asked for.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {CHECKLIST_TEMPLATES.map((t, i) => (
          <li key={t.name}><a href={`/docklock/app/checklists/new?template=${i}`} className="flex h-full gap-3 rounded-2xl border border-dl-line bg-white p-5 hover:border-dl-primary">
            <ListChecks size={22} className="shrink-0 text-dl-primary" aria-hidden />
            <span><span className="block font-extrabold text-dl-ink">{t.name}</span><span className="text-sm text-dl-muted">{t.items.join(', ')}</span></span>
          </a></li>
        ))}
      </ul>
    </>
  );
}
