import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Info } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { getShare } from '@/docklock/server/shares';
import { DlCard, Notice, dlBtn } from '@/docklock/ui/controls';
import { RevokeButton, ShareLinkBox } from '@/docklock/ui/ShareButtons';
import { LinkStatePill, fmtDateTime } from '@/docklock/ui/LinkStatePill';
import { revokeShareAction } from '../actions';

export const metadata: Metadata = { title: 'Share link · DockLock' };
const EV: Record<string, string> = { VIEW: 'Link opened', PREVIEW: 'Viewed', DOWNLOAD: 'Downloaded', DOWNLOAD_ALL: 'Downloaded all', DENIED: 'Blocked (link not active)' };

export default async function SharePage({ params, searchParams }: { params: { id: string }; searchParams: { created?: string; revoked?: string } }) {
  const me = await requireSeafarer();
  const s = await getShare(me.id, params.id);
  if (!s) notFound();
  const docName = new Map(s.docs.map((d) => [d.id, d.name]));
  return (
    <div className="mx-auto max-w-[760px]">
      <a href="/docklock/app/share" className={`${dlBtn.link} text-sm`}>← Share Documents</a>
      {searchParams.created && <div className="mt-3"><Notice tone="ok">Link created. Send it on WhatsApp or email, or copy it.</Notice></div>}
      {searchParams.revoked && <div className="mt-3"><Notice tone="ok">Link turned off. It stopped working immediately.</Notice></div>}
      <div className="mb-5 mt-3 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">{s.link.purpose || 'Share link'}</h1>
          <p className="text-sm text-dl-muted">Created {fmtDateTime(s.link.createdAt)} · link ending …{s.link.tokenHint}</p></div>
        <LinkStatePill state={s.state} />
      </div>
      <div className="grid gap-6">
        {s.state === 'ACTIVE' && (
          <DlCard title="Send this link">
            {s.url ? <ShareLinkBox url={s.url} ownerName={me.profile!.fullName} purpose={s.link.purpose} /> : <Notice tone="warn">This link can no longer be shown (the server key changed). Turn it off and create a new one.</Notice>}
            <p className="mt-3 text-sm text-dl-muted">{s.link.expiresAt ? `Works until ${fmtDateTime(s.link.expiresAt)}.` : 'Works until you turn it off.'}</p>
          </DlCard>
        )}
        <DlCard title={`Documents in this link (${s.docs.length})`}>
          {s.docs.length === 0 ? <p className="text-sm text-dl-muted">These documents were deleted from your wallet, so nothing can be opened.</p>
            : <ul className="divide-y divide-dl-line">{s.docs.map((d) => <li key={d.id} className="py-2.5"><a href={`/docklock/app/documents/${d.id}`} className="font-bold text-dl-ink hover:text-dl-primary">{d.name}</a><div className="text-xs text-dl-muted">{d.category}</div></li>)}</ul>}
        </DlCard>
        <DlCard title="Activity">
          <div className="mb-4 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-dl-bg p-3"><div className="text-2xl font-extrabold text-dl-ink">{s.views}</div><div className="text-xs font-bold text-dl-muted">Times opened</div></div>
            <div className="rounded-xl bg-dl-bg p-3"><div className="text-2xl font-extrabold text-dl-ink">{s.downloads}</div><div className="text-xs font-bold text-dl-muted">Downloads</div></div>
            <div className="rounded-xl bg-dl-bg p-3"><div className="text-sm font-extrabold text-dl-ink">{s.link.lastAccessedAt ? fmtDateTime(s.link.lastAccessedAt) : 'Not yet'}</div><div className="text-xs font-bold text-dl-muted">Last opened</div></div>
          </div>
          {s.events.length > 0 && <ul className="divide-y divide-dl-line text-sm">{s.events.map((e, i) => <li key={i} className="flex flex-wrap justify-between gap-2 py-2"><span><b className="text-dl-ink">{EV[e.eventType]}</b>{e.documentId && docName.get(e.documentId) ? ` · ${docName.get(e.documentId)}` : ''}<span className="text-dl-muted"> · {e.metadata.device ?? ''}</span></span><span className="text-dl-muted">{fmtDateTime(e.accessedAt)}</span></li>)}</ul>}
          <p className="mt-4 flex gap-2 text-xs leading-5 text-dl-muted"><Info size={14} className="mt-0.5 shrink-0" aria-hidden />Counts show how often the link was used. DockLock cannot tell who opened it: anyone with the link can, so share it only with the right people.</p>
        </DlCard>
        {s.state === 'ACTIVE' && <div><RevokeButton action={revokeShareAction.bind(null, s.link.id)} /></div>}
      </div>
    </div>
  );
}
