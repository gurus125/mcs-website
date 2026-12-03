import type { Metadata } from 'next';
import { Download, Eye, FileImage, FileText, FolderDown, ShieldAlert, ShieldCheck } from 'lucide-react';
import { resolveShare, logAccess } from '@/docklock/server/shares';
import { publicLimited, userAgent } from '@/docklock/server/publicGuard';
import { DockLockLogo } from '@/docklock/ui/Brand';
import { dlBtn } from '@/docklock/ui/controls';
import { fmtDay, fmtSize } from '@/docklock/ui/StatusPill';

export const metadata: Metadata = { title: 'Shared documents · DockLock', robots: { index: false, follow: false } };
export const dynamic = 'force-dynamic';

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-dl-bg">
      <header className="border-b border-dl-line bg-white"><div className="mx-auto flex h-16 max-w-[860px] items-center px-4"><DockLockLogo href="/docklock" /></div></header>
      <main className="mx-auto max-w-[860px] px-4 py-8">{children}</main>
    </div>
  );
}

const MESSAGES = {
  INVALID: ['This link is not valid', 'Check that the whole link was copied. If it still does not work, ask the person who sent it for a new one.'],
  EXPIRED: ['This link has expired', 'The documents are no longer available through this link. Ask the person who shared it to send a new link.'],
  REVOKED: ['This link was turned off', 'The person who shared these documents has stopped sharing them. Ask them for a new link if you still need them.'],
  LIMIT: ['Too many requests', 'Please wait a few minutes and try again.'],
} as const;

function Unavailable({ reason }: { reason: keyof typeof MESSAGES }) {
  const [title, text] = MESSAGES[reason];
  return (
    <Frame>
      <div className="mx-auto max-w-[520px] rounded-2xl border border-dl-line bg-white p-8 text-center">
        <ShieldAlert size={44} className="mx-auto text-dl-warn" aria-hidden />
        <h1 className="mt-4 text-2xl font-extrabold text-dl-ink">{title}</h1>
        <p className="mt-2 text-dl-muted">{text}</p>
        <p className="mt-6 text-xs text-dl-muted">Access to these documents is no longer available.</p>
      </div>
    </Frame>
  );
}

export default async function SharedPage({ params }: { params: { token: string } }) {
  if (publicLimited('hit')) return <Unavailable reason="LIMIT" />;
  const share = await resolveShare(params.token);
  if (!share.ok) {
    if (share.reason === 'INVALID') { if (publicLimited('miss')) return <Unavailable reason="LIMIT" />; }
    else if (share.linkId) await logAccess(share.linkId, 'DENIED', userAgent());
    return <Unavailable reason={share.reason} />;
  }
  await logAccess(share.linkId, 'VIEW', userAgent());
  const base = `/share/${params.token}`;
  return (
    <Frame>
      <p className="text-sm font-bold text-dl-primary">Shared documents</p>
      <h1 className="mt-1 text-[28px] font-extrabold leading-9 tracking-[-0.5px] text-dl-ink">{share.ownerName}</h1>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-dl-muted">
        {share.purpose && <span>Purpose: <b className="text-dl-ink">{share.purpose}</b></span>}
        <span>{share.docs.length} document{share.docs.length === 1 ? '' : 's'}</span>
        <span>{share.expiresAt ? `Link works until ${share.expiresAt.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: process.env.DOCKLOCK_TIMEZONE || 'Asia/Kolkata' })}` : 'Link works until the sender turns it off'}</span>
      </div>

      {share.docs.length === 0 ? (
        <p className="mt-8 rounded-2xl border border-dl-line bg-white p-8 text-center text-dl-muted">The documents in this link have been removed by their owner.</p>
      ) : (
        <>
          {share.docs.length > 1 && (
            <form method="post" action={`${base}/all`} className="mt-6"><button className={dlBtn.primary}><FolderDown size={18} aria-hidden />Download all ({share.docs.length})</button></form>
          )}
          <ul className="mt-6 grid gap-3">
            {share.docs.map((d) => {
              const Icon = d.mimeType === 'application/pdf' ? FileText : FileImage;
              return (
                <li key={d.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-dl-line bg-white p-4">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-dl-soft text-dl-primary"><Icon size={24} aria-hidden /></span>
                  <div className="min-w-0 flex-1">
                    <div className="break-words font-extrabold text-dl-ink">{d.name}</div>
                    <div className="text-sm text-dl-muted">{d.category} · {d.mimeType === 'application/pdf' ? 'PDF' : d.mimeType === 'image/png' ? 'PNG image' : 'JPG image'} · {fmtSize(d.fileSize)}{d.expiryDate ? ` · Expiry ${fmtDay(d.expiryDate)}` : ''}</div>
                  </div>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <a href={`${base}/file/${d.id}`} target="_blank" rel="noopener noreferrer" className={`${dlBtn.secondary} h-11 flex-1 px-4 text-sm sm:flex-none`}><Eye size={16} aria-hidden />View</a>
                    <a href={`${base}/file/${d.id}?download=1`} className={`${dlBtn.primary} h-11 flex-1 px-4 text-sm sm:flex-none`}><Download size={16} aria-hidden />Download</a>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <div className="mt-8 grid gap-3 rounded-2xl border border-dl-line bg-white p-5 text-sm text-dl-muted">
        <p className="flex gap-3"><ShieldCheck size={18} className="shrink-0 text-dl-primary" aria-hidden />Only the documents shown here were shared. The sender can turn this link off at any time.</p>
        <p className="pl-[30px] text-xs">DockLock stores and shares documents uploaded by their owner. It does not verify their authenticity: check originals or issuing authorities where required.</p>
      </div>
    </Frame>
  );
}
