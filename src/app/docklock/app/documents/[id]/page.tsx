import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Download, ExternalLink, Link2, Pencil } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { getDocument } from '@/docklock/server/documents';
import { docStatus, daysBetween, todayISO } from '@/docklock/status';
import { loadRenewals } from '@/docklock/server/renewals';
import { RenewCard } from '@/docklock/ui/RenewOffer';
import { DlCard, Notice, dlBtn } from '@/docklock/ui/controls';
import { DeleteDocButton } from '@/docklock/ui/DocInputs';
import { StatusPill, fmtDay, fmtSize } from '@/docklock/ui/StatusPill';
import { deleteAction } from '../actions';

export const metadata: Metadata = { title: 'Document · DockLock' };

export default async function DocumentPage({ params, searchParams }: { params: { id: string }; searchParams: Record<string, string | undefined> }) {
  const me = await requireSeafarer();
  const d = await getDocument(me.id, params.id);
  if (!d) notFound();
  const today = todayISO();
  const status = docStatus(d.expiryDate, today, me.profile!.expiryWarningDays);
  const left = d.expiryDate ? daysBetween(today, d.expiryDate) : null;
  // Suggest the renewal course only once the document is inside the warning period (or already expired).
  const offer = status === 'EXPIRING' || status === 'EXPIRED' ? (await loadRenewals('docklock'))(d, me.profile!.department) : null;
  const src = `/docklock-files/doc/${d.id}?v=${d.updatedAt.getTime()}`;
  const isPdf = d.mimeType === 'application/pdf';
  const rows: [string, string | null][] = [
    ['Document type', d.category], ['Document number', d.documentNumber], ['Issuing authority', d.issuingAuthority],
    ['Issue date', fmtDay(d.issueDate) || null], ['Expiry date', d.expiryDate ? fmtDay(d.expiryDate) : 'No expiry date provided'],
    ['File', `${d.originalFilename} · ${fmtSize(d.fileSize)}`], ['Uploaded', d.createdAt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })],
  ];
  const msg = searchParams.uploaded ? 'Document saved to your wallet.' : searchParams.saved ? 'Changes saved.' : searchParams.replaced ? 'File replaced.' : null;
  return (
    <>
      <a href="/docklock/app/documents" className={`${dlBtn.link} text-sm`}>← My Documents</a>
      {msg && <div className="mt-3"><Notice tone="ok">{msg}</Notice></div>}
      <div className="mb-5 mt-3 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="break-words text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">{d.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2"><StatusPill status={status} />
            {left !== null && <span className="text-sm font-semibold text-dl-muted">{left < 0 ? `Expired ${-left} day${left === -1 ? '' : 's'} ago` : left === 0 ? 'Expires today' : `${left} day${left === 1 ? '' : 's'} left`}</span>}</div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/docklock-files/doc/${d.id}?download=1`} className={dlBtn.primary}><Download size={18} aria-hidden />Download</a>
          <a href={`/docklock/app/share/new?docs=${d.id}`} className={dlBtn.secondary}><Link2 size={18} aria-hidden />Share</a>
          <a href={`/docklock/app/documents/${d.id}/edit`} className={dlBtn.secondary}><Pencil size={18} aria-hidden />Edit</a>
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <DlCard className="overflow-hidden p-0 sm:p-0">
          {isPdf ? (
            <>
              <iframe src={src} title={`Preview of ${d.name}`} className="hidden h-[70vh] w-full sm:block" />
              <div className="flex flex-col items-center gap-3 p-8 text-center sm:hidden">
                <p className="text-sm text-dl-muted">PDF previews open in your phone&apos;s viewer.</p>
                <a href={src} target="_blank" rel="noopener" className={dlBtn.secondary}><ExternalLink size={18} aria-hidden />Open PDF</a>
              </div>
            </>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={src} alt={`Preview of ${d.name}`} className="max-h-[75vh] w-full bg-dl-bg object-contain" />
          )}
        </DlCard>
        <div className="grid content-start gap-6">
          {offer && <RenewCard offer={offer} />}
          <DlCard title="Details">
            <dl className="grid gap-3 text-sm">
              {rows.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-xs font-bold text-dl-muted">{k}</dt><dd className="break-words font-semibold text-dl-ink">{v}</dd></div>)}
              {d.notes && <div><dt className="text-xs font-bold text-dl-muted">Notes</dt><dd className="whitespace-pre-line text-dl-ink">{d.notes}</dd></div>}
            </dl>
          </DlCard>
          <DlCard title="Manage">
            <div className="flex flex-wrap gap-2">
              <a href={`/docklock/app/documents/${d.id}/edit#replace`} className={dlBtn.secondary}>Replace file</a>
              <DeleteDocButton action={deleteAction.bind(null, d.id)} />
            </div>
          </DlCard>
        </div>
      </div>
    </>
  );
}
