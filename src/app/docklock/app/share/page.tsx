import type { Metadata } from 'next';
import { Link2, Plus } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { listShares } from '@/docklock/server/shares';
import { dlBtn } from '@/docklock/ui/controls';
import { LinkStatePill, fmtDateTime } from '@/docklock/ui/LinkStatePill';

export const metadata: Metadata = { title: 'Share Documents · DockLock' };

export default async function SharesPage({ searchParams }: { searchParams: { show?: string } }) {
  const me = await requireSeafarer();
  const all = await listShares(me.id);
  const show = searchParams.show === 'inactive' ? 'inactive' : 'active';
  const list = all.filter((l) => (show === 'active' ? l.state === 'ACTIVE' : l.state !== 'ACTIVE'));
  const tab = (on: boolean) => `rounded-full px-4 py-2 text-sm font-bold ${on ? 'bg-dl-ink text-white' : 'bg-white text-dl-muted border border-dl-line'}`;
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Share Documents</h1><p className="text-dl-muted">One secure link for exactly the documents you choose.</p></div>
        <a href="/docklock/app/share/new" className={dlBtn.primary}><Plus size={20} aria-hidden />Create Share Link</a>
      </div>
      <div className="mb-4 flex gap-2">
        <a href="/docklock/app/share" className={tab(show === 'active')}>Active ({all.filter((l) => l.state === 'ACTIVE').length})</a>
        <a href="/docklock/app/share?show=inactive" className={tab(show === 'inactive')}>Expired & turned off ({all.filter((l) => l.state !== 'ACTIVE').length})</a>
      </div>
      {list.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-dl-line bg-white px-6 py-12 text-center">
          <Link2 size={36} className="mx-auto text-dl-primary" aria-hidden />
          <p className="mt-3 text-sm font-semibold text-dl-muted">{show === 'active' ? 'No active links. Create one to send documents to an institute or company.' : 'No expired or turned-off links.'}</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {list.map((l) => (
            <li key={l.id}><a href={`/docklock/app/share/${l.id}`} className="flex flex-wrap items-center gap-3 rounded-2xl border border-dl-line bg-white p-4 hover:border-dl-primary">
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold text-dl-ink">{l.purpose || 'Share link'} <span className="font-semibold text-dl-muted">…{l.tokenHint}</span></span>
                <span className="block text-sm text-dl-muted">{l.docCount} document{l.docCount === 1 ? '' : 's'} · created {fmtDateTime(l.createdAt)} · {l.state === 'REVOKED' ? `turned off ${fmtDateTime(l.revokedAt)}` : l.expiresAt ? `${l.state === 'EXPIRED' ? 'expired' : 'expires'} ${fmtDateTime(l.expiresAt)}` : 'no expiry'}</span>
                <span className="block text-xs text-dl-muted">Opened {l.views}× · {l.downloads} download{l.downloads === 1 ? '' : 's'}</span>
              </span>
              <LinkStatePill state={l.state} />
            </a></li>
          ))}
        </ul>
      )}
    </>
  );
}
