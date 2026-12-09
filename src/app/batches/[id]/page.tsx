import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CalendarDays, Clock, MapPin, Wallet } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { InstLogo, MtiTag, Seats, Verified } from '@/components/courses/ui';
import { getUpcomingBatch } from '@/lib/catalog';
import { getSettings } from '@/lib/settings';
import { fromTag, waNumber } from '@/lib/booking';
import { currentSeafarer } from '@/docklock/server/session';
import { feeText, fmtDate } from '@/lib/utils';
import { BookingForm } from './BookingForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Book a seat · Marine Consultancy Services', robots: { index: false } };

export default async function BookSeat({ params, searchParams }: { params: { id: string }; searchParams: Record<string, string | string[] | undefined> }) {
  const [b, s, me] = await Promise.all([getUpcomingBatch(params.id), getSettings(), currentSeafarer()]);
  if (!b) notFound();
  // A seafarer signed in to DockLock does not retype what their profile already has.
  const prefill = me?.profile ? { name: me.profile.fullName, phone: me.profile.phone ?? '', rank: me.profile.rank ?? '', email: me.email } : null;
  const from = fromTag(searchParams.from);
  const o = b.offering;
  const full = b.seatsLeft <= 0;
  const facts = [[CalendarDays, 'Batch starts', fmtDate(b.startDate)], [Clock, 'Duration', o.course.duration], [MapPin, 'City', `${o.institute.city}, ${o.institute.state}`], [Wallet, 'Course fee', feeText(o.fee)]] as const;
  return (
    <SitePage title="Book a seat" sub="Send the request now, pay only after we confirm the seat with the institute." crumbs={[['Home', '/'], ['Batch calendar', '/batches'], ['Book a seat']]}>
      <div className="wrap grid gap-6 py-8 lg:grid-cols-[1fr_380px]">
        <div className="min-w-0 lg:order-1">
          {full ? (
            <div className="rounded-lg border border-line bg-white p-8 text-center shadow-sm">
              <h2 className="text-xl font-extrabold text-navy-900">This batch is full</h2>
              <p className="mt-2 text-ink-muted">Pick another date, or ask us and we will tell you when the next batch opens.</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2"><a href={`/batches?course=${o.course.slug}${from ? `&from=${from}` : ''}`} className="btn btn-accent">See other dates</a><a href={`/enquire?type=COURSE&offering=${o.id}${from ? `&from=${from}` : ''}`} className="btn btn-outline">Ask for next date</a></div>
            </div>
          ) : <BookingForm batchId={b.id} summary={`${o.course.title} at ${o.institute.name}, ${o.institute.city}\nBatch: ${fmtDate(b.startDate)}`} whatsapp={waNumber(s.contact_whatsapp)} from={from} prefill={prefill} />}
        </div>
        <aside className="order-first lg:order-2 lg:self-start">
          <div className="rounded-lg border border-line bg-white p-6 shadow-sm">
            <div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">You are booking</div>
            <h2 className="mt-1 text-xl font-extrabold leading-7 text-navy-900">{o.course.title}</h2>
            <div className="mt-3 flex items-center gap-3"><InstLogo i={o.institute} size={40} /><a href={`/institutes/${o.institute.slug}`} className="font-bold text-navy-900 hover:text-ocean-600">{o.institute.name}</a></div>
            <div className="mt-2 flex flex-wrap gap-2">{o.institute.verified && <Verified label="Verified institute" />}<MtiTag mti={o.institute.mtiNumber} /><Seats left={b.seatsLeft} /></div>
            <dl className="mt-4 grid gap-3 border-t border-line pt-4">
              {facts.map(([I, l, v]) => <div key={l} className="flex items-start gap-3"><I size={18} className="mt-0.5 shrink-0 text-ocean-500" aria-hidden /><div><dt className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">{l}</dt><dd className="font-extrabold text-navy-900">{v}</dd></div></div>)}
            </dl>
            {b.note && <p className="mt-3 text-[13px] text-ink-muted">{b.note}</p>}
            {o.feeNote && <p className="mt-3 text-[13px] text-ink-muted">{o.feeNote}</p>}
            {o.fee == null && <p className="mt-3 text-[13px] text-ink-muted">The institute has not published this fee. We will tell you the exact fee before you pay.</p>}
            <a href={`/courses/${o.course.slug}/${o.institute.slug}`} className="mt-4 inline-block text-sm font-bold text-ocean-600 hover:underline">Eligibility and course details →</a>
          </div>
        </aside>
      </div>
    </SitePage>
  );
}
