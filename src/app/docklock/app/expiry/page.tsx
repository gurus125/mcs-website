import type { Metadata } from 'next';
import { BellRing, CalendarClock } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { expiryOverview, reminderHistory, WINDOWS } from '@/docklock/server/expiry';
import { emailConfigured } from '@/docklock/server/mailer';
import { loadRenewals } from '@/docklock/server/renewals';
import { RenewStrip } from '@/docklock/ui/RenewOffer';
import { REMINDER_LABEL } from '@/docklock/reminderRules';
import { DlCard, Notice, dlBtn } from '@/docklock/ui/controls';
import { StatusPill, fmtDay } from '@/docklock/ui/StatusPill';
import { fmtDateTime } from '@/docklock/ui/LinkStatePill';

export const metadata: Metadata = { title: 'Expiry Tracker · DockLock' };

export default async function ExpiryPage({ searchParams }: { searchParams: { within?: string } }) {
  const me = await requireSeafarer();
  const p = me.profile!;
  const o = await expiryOverview(me.id, p.expiryWarningDays);
  const sel = searchParams.within === 'expired' ? 'expired' : (WINDOWS as readonly number[]).includes(Number(searchParams.within)) ? Number(searchParams.within) : 90;
  const list = sel === 'expired' ? o.expired : o.dated.filter((d) => d.daysLeft >= 0 && d.daysLeft <= (sel as number));
  const history = await reminderHistory(me.id, 15);
  const renewal = list.length ? await loadRenewals('docklock') : null;
  const tab = (on: boolean) => `flex flex-col items-center rounded-2xl border px-3 py-3 text-center transition ${on ? 'border-dl-primary bg-dl-soft' : 'border-dl-line bg-white hover:border-dl-primary'}`;
  return (
    <>
      <h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Expiry Tracker</h1>
      <p className="mb-6 mt-1 text-dl-muted">See what needs renewing before your next course or joining.</p>
      <nav className="mb-6 grid grid-cols-5 gap-2" aria-label="Expiry window">
        {WINDOWS.map((w) => (
          <a key={w} href={`?within=${w}`} aria-current={sel === w ? 'true' : undefined} className={tab(sel === w)}>
            <span className={`text-2xl font-extrabold ${o.counts[w] ? 'text-dl-warn' : 'text-dl-ink'}`}>{o.counts[w]}</span><span className="text-[11px] font-bold text-dl-muted sm:text-xs">{w} days</span>
          </a>
        ))}
        <a href="?within=expired" aria-current={sel === 'expired' ? 'true' : undefined} className={tab(sel === 'expired')}>
          <span className={`text-2xl font-extrabold ${o.expired.length ? 'text-dl-bad' : 'text-dl-ink'}`}>{o.expired.length}</span><span className="text-[11px] font-bold text-dl-muted sm:text-xs">Expired</span>
        </a>
      </nav>

      <DlCard title={sel === 'expired' ? 'Expired documents' : `Expiring within ${sel} days`}>
        {list.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-dl-muted"><CalendarClock size={18} aria-hidden />{sel === 'expired' ? 'No expired documents. Well done.' : `Nothing expires in the next ${sel} days.`}</p>
        ) : (
          <ul className="divide-y divide-dl-line">
            {list.map((d) => {
              const offer = renewal?.(d, p.department);
              return (
                <li key={d.id}>
                  <a href={`/docklock/app/documents/${d.id}`} className="flex flex-wrap items-center justify-between gap-2 py-3 hover:text-dl-primary">
                    <span className="min-w-0"><span className="block font-bold text-dl-ink">{d.name}</span><span className="text-xs text-dl-muted">{d.category} · {d.daysLeft < 0 ? `expired ${fmtDay(d.expiryDate)} (${-d.daysLeft} days ago)` : d.daysLeft === 0 ? 'expires today' : `expires ${fmtDay(d.expiryDate)} · ${d.daysLeft} days left`}</span></span>
                    <StatusPill status={d.status} />
                  </a>
                  {offer && <RenewStrip offer={offer} />}
                </li>
              );
            })}
          </ul>
        )}
        {o.noExpiry > 0 && <p className="mt-4 text-xs text-dl-muted">{o.noExpiry} document{o.noExpiry === 1 ? '' : 's'} with no expiry date provided {o.noExpiry === 1 ? 'is' : 'are'} not tracked here. <a href="/docklock/app/documents?status=NO_EXPIRY" className={dlBtn.link}>Review them</a></p>}
      </DlCard>

      <DlCard title="Email reminders" className="mt-6">
        {!emailConfigured() ? <Notice tone="warn">Reminder emails are not switched on for this website yet. Expiring documents still show here and on your dashboard.</Notice>
          : !p.reminderEmails ? <Notice tone="info">You turned reminder emails off. <a href="/docklock/app/settings" className="underline">Change in Settings</a></Notice>
          : <p className="flex gap-2 text-sm text-dl-muted"><BellRing size={18} className="shrink-0 text-dl-primary" aria-hidden />You get one email when a document reaches 90, 30 and 7 days before expiry (within your {p.expiryWarningDays}-day warning period) and when it expires. Never twice for the same reminder.</p>}
        {history.length > 0 && (
          <ul className="mt-4 divide-y divide-dl-line text-sm">
            {history.map((h) => <li key={h.id} className="flex flex-wrap justify-between gap-2 py-2"><span><b className="text-dl-ink">{h.docName}</b> · {REMINDER_LABEL[h.type] ?? h.type}</span><span className="text-dl-muted">{h.status === 'SENT' ? `Sent ${fmtDateTime(h.sentAt)}` : h.status === 'SKIPPED' ? 'Not emailed (reminders off)' : h.status === 'FAILED' ? 'Sending failed, will retry' : 'Waiting to send'}</span></li>)}
          </ul>
        )}
      </DlCard>
    </>
  );
}
