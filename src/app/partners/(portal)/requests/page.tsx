import type { Metadata } from 'next';
import { Mail, Phone } from 'lucide-react';
import { Badge } from '@/components/admin/fields';
import { requirePartner } from '@/lib/partnerAuth';
import { instituteRequests, type InstituteRequest } from '@/lib/partnerData';
import { canReply, contactShared, requestState } from '@/lib/partnerRules';
import { fmtDate, timeAgo } from '@/lib/utils';
import { answerRequest } from '../actions';
import { ReplyButtons } from '../ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Seat requests · Partner portal', robots: { index: false, follow: false } };

export default async function RequestsPage({ searchParams }: { searchParams: { show?: string } }) {
  const p = await requirePartner();
  const all = await instituteRequests(p.institute.id);
  const waiting = all.filter(canReply);
  const showAll = searchParams.show === 'all';
  // Just-answered requests stay in view for a few minutes so the card does not vanish under the click.
  const now = Date.now();
  const list = showAll ? all : all.filter((r) => canReply(r) || (r.instituteReplyAt && now - r.instituteReplyAt.getTime() < 10 * 60_000));
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.5px] text-navy-900">Seat requests</h1>
        <p className="mt-1 max-w-[720px] text-sm text-ink-muted">Seafarers who asked us for a seat in one of your batches. Hold a seat and we collect the fee from them. You see their phone and email once the fee is paid, so you can complete admission.</p>
      </div>
      <div className="flex gap-2" role="tablist">
        <a href="/partners/requests" role="tab" aria-selected={!showAll} className={`rounded-full px-4 py-1.5 text-sm font-bold ${!showAll ? 'bg-navy-900 text-white' : 'border border-line bg-white text-navy-900'}`}>Waiting for you ({waiting.length})</a>
        <a href="/partners/requests?show=all" role="tab" aria-selected={showAll} className={`rounded-full px-4 py-1.5 text-sm font-bold ${showAll ? 'bg-navy-900 text-white' : 'border border-line bg-white text-navy-900'}`}>All ({all.length})</a>
      </div>
      {list.length === 0 ? (
        <div className="rounded-lg border border-line bg-white p-8 text-center shadow-sm">
          <p className="font-bold text-navy-900">{showAll ? 'No seat requests yet.' : 'Nothing waiting for you.'}</p>
          <p className="mt-1 text-sm text-ink-muted">Seafarers can only request a seat on a batch you have listed. <a href="/partners/courses" className="font-bold text-ocean-600">Check your batch dates</a></p>
        </div>
      ) : <div className="grid gap-3">{list.map((r) => <div key={r.id}><RequestCard r={r} /></div>)}</div>}
    </div>
  );
}

function RequestCard({ r }: { r: InstituteRequest }) {
  const s = requestState(r);
  const shared = contactShared(r.status);
  return (
    <article id={r.ref} className={`scroll-mt-24 rounded-lg border bg-white p-5 shadow-sm ${canReply(r) ? 'border-accent-500' : 'border-line'}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">{r.ref} · asked {timeAgo(r.createdAt)}</p>
          <h2 className="mt-1 text-lg font-extrabold text-navy-900">{r.name}{r.rank && <span className="font-semibold text-ink-muted">, {r.rank}</span>}</h2>
          <p className="text-sm text-ink"><b className="text-navy-900">{r.courseCode}</b> {r.courseTitle}</p>
          <p className="text-sm text-ink">Batch starts <b className="text-navy-900">{fmtDate(r.batchDate)}</b>{r.seatsTotal != null && <span className="text-ink-muted"> · {r.seatsLeft} of {r.seatsTotal} seats open now</span>}</p>
        </div>
        <Badge tone={s.tone}>{s.label}</Badge>
      </div>
      <p className="mt-3 text-sm text-ink-muted">{s.hint}</p>
      {shared && (
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 rounded-md bg-success-bg px-4 py-3 text-sm">
          <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1.5 font-bold text-navy-900"><Phone size={14} aria-hidden />{r.phone}</a>
          {r.email && <a href={`mailto:${r.email}`} className="inline-flex items-center gap-1.5 font-bold text-navy-900"><Mail size={14} aria-hidden />{r.email}</a>}
          {r.message && <p className="w-full text-ink">Note from the seafarer: {r.message}</p>}
        </div>
      )}
      {canReply(r) && <div className="mt-4"><ReplyButtons key={r.id} hold={answerRequest.bind(null, r.id, 'CONFIRMED')} full={answerRequest.bind(null, r.id, 'FULL')} /></div>}
    </article>
  );
}
