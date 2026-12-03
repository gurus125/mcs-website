import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CircleAlert, CircleCheck, Clock3, Link2, Pencil, Upload } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { evaluateChecklist } from '@/docklock/server/checklists';
import type { ItemState } from '@/docklock/checklistRules';
import { DlCard, dlBtn } from '@/docklock/ui/controls';
import { ConfirmAction } from '@/docklock/ui/ConfirmAction';
import { fmtDay } from '@/docklock/ui/StatusPill';
import { deleteChecklistAction } from '../../collections/actions';

export const metadata: Metadata = { title: 'Checklist · DockLock' };

const META: Record<ItemState, { label: string; cls: string; Icon: typeof CircleCheck }> = {
  UPLOADED: { label: 'Uploaded', cls: 'bg-dl-ok-bg text-dl-ok', Icon: CircleCheck },
  EXPIRING: { label: 'Expiring soon', cls: 'bg-dl-warn-bg text-dl-warn', Icon: Clock3 },
  EXPIRED: { label: 'Expired', cls: 'bg-dl-bad-bg text-dl-bad', Icon: CircleAlert },
  MISSING: { label: 'Missing', cls: 'bg-dl-none-bg text-dl-none', Icon: Upload },
};

export default async function ChecklistPage({ params }: { params: { id: string } }) {
  const me = await requireSeafarer();
  const e = await evaluateChecklist(me.id, params.id, me.profile!.expiryWarningDays);
  if (!e) notFound();
  const shareIds = e.rows.filter((r) => r.best && r.state !== 'EXPIRED').map((r) => r.best!.id);
  return (
    <div className="mx-auto max-w-[760px]">
      <a href="/docklock/app/checklists" className={`${dlBtn.link} text-sm`}>← Checklists</a>
      <div className="mb-5 mt-2 flex flex-wrap items-start justify-between gap-3">
        <div><h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">{e.checklist.name}</h1>{e.checklist.purpose && <p className="text-dl-muted">{e.checklist.purpose}</p>}</div>
        <a href={`/docklock/app/checklists/${params.id}/edit`} className={dlBtn.secondary}><Pencil size={18} aria-hidden />Edit</a>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(Object.keys(META) as ItemState[]).map((k) => <div key={k} className={`rounded-2xl p-4 ${META[k].cls}`}><div className="text-2xl font-extrabold">{e.summary[k]}</div><div className="text-xs font-bold">{META[k].label}</div></div>)}
      </div>
      <DlCard>
        <ul className="divide-y divide-dl-line">
          {e.rows.map((r) => { const m = META[r.state]; return (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="min-w-0">
                <span className="block font-bold text-dl-ink">{r.category}</span>
                <span className="text-xs text-dl-muted">{r.best ? <><a href={`/docklock/app/documents/${r.best.id}`} className="underline-offset-2 hover:underline">{r.best.name}</a>{r.best.expiryDate ? ` · expires ${fmtDay(r.best.expiryDate)}` : ' · no expiry date'}{r.count > 1 ? ` · ${r.count} uploaded` : ''}</> : 'Not in your wallet yet'}</span>
              </span>
              <span className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${m.cls}`}><m.Icon size={14} aria-hidden />{m.label}</span>
                {(r.state === 'MISSING' || r.state === 'EXPIRED') && <a href={`/docklock/app/documents/new?category=${encodeURIComponent(r.category)}`} className="text-sm font-bold text-dl-primary hover:underline">{r.state === 'MISSING' ? 'Upload' : 'Upload renewed'}</a>}
              </span>
            </li>); })}
        </ul>
      </DlCard>
      <div className="mt-6 flex flex-wrap gap-3">
        {shareIds.length > 0 && <a href={`/docklock/app/share/new?docs=${shareIds.join(',')}`} className={dlBtn.primary}><Link2 size={18} aria-hidden />Share these documents</a>}
        <ConfirmAction action={deleteChecklistAction.bind(null, params.id)} label="Delete checklist" confirmText="Delete this checklist? Your documents are not affected." />
      </div>
      <p className="mt-4 text-xs text-dl-muted">This checklist only tells you what is in your wallet. It does not confirm what an institute or company officially requires.</p>
    </div>
  );
}
