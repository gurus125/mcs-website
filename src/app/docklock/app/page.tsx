import type { Metadata } from 'next';
import { CircleAlert, CircleCheck, CircleDashed, Clock3, FileStack, Plus } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { dashboardSummary } from '@/docklock/server/dashboard';
import { listShares } from '@/docklock/server/shares';
import { loadRenewals } from '@/docklock/server/renewals';
import { RenewStrip } from '@/docklock/ui/RenewOffer';
import { LinkStatePill, fmtDateTime } from '@/docklock/ui/LinkStatePill';
import { DlCard, Notice, dlBtn } from '@/docklock/ui/controls';
import { StatusPill, fmtDay } from '@/docklock/ui/StatusPill';

export const metadata: Metadata = { title: 'Dashboard · DockLock' };

export default async function Dashboard({ searchParams }: { searchParams: { welcome?: string; reset?: string; verified?: string } }) {
  const s = await requireSeafarer();
  const p = s.profile!;
  const [sum, links] = await Promise.all([dashboardSummary(s.id, p.expiryWarningDays), listShares(s.id, 4)]);
  const renewal = sum.attention.length ? await loadRenewals('docklock') : null;
  const tiles = [
    { label: 'Total documents', n: sum.total, Icon: FileStack, cls: 'text-dl-ink', bg: 'bg-dl-soft text-dl-primary', href: '/docklock/app/documents' },
    { label: 'Valid', n: sum.counts.VALID, Icon: CircleCheck, cls: 'text-dl-ok', bg: 'bg-dl-ok-bg text-dl-ok', href: '/docklock/app/documents?status=VALID' },
    { label: `Expiring in ${p.expiryWarningDays} days`, n: sum.counts.EXPIRING, Icon: Clock3, cls: 'text-dl-warn', bg: 'bg-dl-warn-bg text-dl-warn', href: '/docklock/app/documents?status=EXPIRING&sort=expiry' },
    { label: 'Expired', n: sum.counts.EXPIRED, Icon: CircleAlert, cls: 'text-dl-bad', bg: 'bg-dl-bad-bg text-dl-bad', href: '/docklock/app/documents?status=EXPIRED&sort=expiry' },
  ];
  const missing = [!p.phone && 'phone number', !p.rank && 'rank', !p.department && 'department', !p.avatarPath && 'photo'].filter(Boolean) as string[];
  return (
    <>
      {searchParams.reset && <div className="mb-4"><Notice tone="ok">Your password was changed and other devices were signed out.</Notice></div>}
      {searchParams.verified && <div className="mb-4"><Notice tone="ok">Your email is confirmed.</Notice></div>}
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">{searchParams.welcome ? 'Welcome' : 'Hello'}, {p.fullName.split(' ')[0]}</h1>
          <p className="mt-1 text-dl-muted">Your documents at a glance.</p></div>
        <a href="/docklock/app/documents/new" className={`${dlBtn.primary} w-full sm:w-auto`}><Plus size={20} aria-hidden />Upload Document</a>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map(({ label, n, Icon, cls, bg, href }) => (
          <a key={label} href={href} className="rounded-2xl border border-dl-line bg-white p-4 transition hover:border-dl-primary sm:p-5">
            <span className={`grid h-10 w-10 place-items-center rounded-xl ${bg}`}><Icon size={20} aria-hidden /></span>
            <div className={`mt-3 text-[28px] font-extrabold leading-8 ${cls}`}>{n}</div>
            <div className="text-[13px] font-bold text-dl-muted">{label}</div>
          </a>
        ))}
      </div>
      {sum.counts.NO_EXPIRY > 0 && <p className="-mt-3 mb-6 flex items-center gap-2 text-sm text-dl-muted"><CircleDashed size={16} aria-hidden />{sum.counts.NO_EXPIRY} document{sum.counts.NO_EXPIRY > 1 ? 's have' : ' has'} no expiry date provided.</p>}

      {sum.attention.length > 0 && (
        <DlCard title="Needs attention" className="mb-6 border-dl-warn/40">
          <ul className="divide-y divide-dl-line">
            {sum.attention.slice(0, 6).map((d) => {
              const offer = renewal?.(d, p.department);
              return (
                <li key={d.id}>
                  <a href={`/docklock/app/documents/${d.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-dl-primary">
                    <span className="min-w-0"><span className="block font-bold text-dl-ink">{d.name}</span><span className="text-xs text-dl-muted">{d.daysLeft! < 0 ? `Expired on ${fmtDay(d.expiryDate)}` : d.daysLeft === 0 ? 'Expires today' : `Expires ${fmtDay(d.expiryDate)} · ${d.daysLeft} day${d.daysLeft === 1 ? '' : 's'} left`}</span></span>
                    <StatusPill status={d.status} />
                  </a>
                  {offer && <RenewStrip offer={offer} />}
                </li>
              );
            })}
          </ul>
        </DlCard>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <DlCard title="Recently uploaded" action={sum.total > 0 ? <a href="/docklock/app/documents" className={`${dlBtn.link} text-sm`}>View all</a> : undefined}>
          {sum.recent.length === 0
            ? <div className="rounded-xl border-2 border-dashed border-dl-line px-4 py-8 text-center"><p className="text-sm font-semibold text-dl-muted">No documents yet. Start with your CDC, passport or COC.</p><a href="/docklock/app/documents/new" className={`${dlBtn.link} mt-2 inline-block text-sm`}>Upload your first document →</a></div>
            : <ul className="divide-y divide-dl-line">{sum.recent.map((d) => (
                <li key={d.id}><a href={`/docklock/app/documents/${d.id}`} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0"><span className="block truncate font-bold text-dl-ink">{d.name}</span><span className="block truncate text-xs text-dl-muted">{d.category}</span></span>
                  <StatusPill status={d.status} />
                </a></li>))}</ul>}
        </DlCard>
        <DlCard title="Recent share links" action={<a href="/docklock/app/share/new" className={`${dlBtn.link} text-sm`}>New link</a>}>
          {links.length === 0
            ? <p className="text-sm text-dl-muted">No links yet. Select documents and send one secure link to an institute or company.</p>
            : <ul className="divide-y divide-dl-line">{links.map((l) => (
                <li key={l.id}><a href={`/docklock/app/share/${l.id}`} className="flex items-center justify-between gap-3 py-3">
                  <span className="min-w-0"><span className="block truncate font-bold text-dl-ink">{l.purpose || 'Share link'}</span><span className="block truncate text-xs text-dl-muted">{l.docCount} document{l.docCount === 1 ? '' : 's'} · {fmtDateTime(l.createdAt)} · opened {l.views}×</span></span>
                  <LinkStatePill state={l.state} />
                </a></li>))}</ul>}
        </DlCard>
        <DlCard title="Your profile">
          {missing.length === 0
            ? <p className="text-sm text-dl-muted">Your profile is complete.</p>
            : <p className="text-sm text-dl-muted">Optional details you can still add: {missing.join(', ')}.</p>}
          <a href="/docklock/app/profile" className="mt-4 inline-flex font-bold text-dl-primary hover:text-dl-hover">Edit profile →</a>
        </DlCard>
      </div>
    </>
  );
}
