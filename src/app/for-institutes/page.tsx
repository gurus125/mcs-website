import type { Metadata } from 'next';
import { BadgeCheck, BellRing, CalendarDays, CheckCircle2, Handshake, Inbox, PhoneCall, SlidersHorizontal, Ticket } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { getContent, pairs } from '@/lib/pageContent';
import { allOfferings } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'For maritime training institutes · Marine Consultancy Services',
  description: 'List your DG Shipping approved institute free. We send seafarers to your batches as seat requests, follow up with them and collect the fee.',
};

const card = 'rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8';
const h2 = 'text-[24px] font-extrabold tracking-[-0.4px] text-navy-900 min-[641px]:text-[28px]';
const ICONS = [BellRing, CalendarDays, Inbox, PhoneCall, SlidersHorizontal, BadgeCheck];

export default async function ForInstitutesPage() {
  const [c, offerings] = await Promise.all([getContent(), allOfferings()]);
  const benefits = pairs(c.content_partner_benefits), steps = pairs(c.content_partner_steps), faqs = pairs(c.content_partner_faqs);
  const terms = c.content_partner_terms.split(/\n{2,}/).map((x) => x.trim()).filter(Boolean);
  const live = [
    [new Set(offerings.map((o) => o.institute.id)).size, 'institutes listed'],
    [offerings.length, 'course listings'],
    [offerings.reduce((s, o) => s + o.upcoming.length, 0), 'upcoming batches on the calendar'],
  ].filter(([n]) => (n as number) > 0) as [number, string][];
  return (
    <SitePage
      title={c.content_partner_title} sub={c.content_partner_intro} crumbs={[['Home', '/'], ['For institutes']]}
      headerExtra={<div className="mt-6 flex flex-wrap gap-3"><a href="/partners/register" className="btn btn-accent btn-lg"><Handshake size={18} aria-hidden />Register your institute free</a><a href="/partners/login" className="btn btn-onnavy btn-lg">Partner sign-in</a></div>}
    >
      {live.length > 0 && (
        <div className="border-b border-line bg-white">
          <dl className="wrap grid grid-cols-3 gap-4 py-6 text-center">
            {live.map(([n, l]) => <div key={l}><dt className="sr-only">{l}</dt><dd><span className="block text-[26px] font-extrabold leading-8 text-navy-900 min-[641px]:text-[32px]">{n}</span><span className="text-xs font-bold text-ink-muted min-[641px]:text-sm">{l}</span></dd></div>)}
          </dl>
        </div>
      )}

      <div className="wrap grid gap-8 py-10">
        {benefits.length > 0 && (
          <section aria-labelledby="fill">
            <h2 id="fill" className={h2}>How we fill your seats</h2>
            <div className="mt-5 grid gap-4 min-[641px]:grid-cols-2 min-[1025px]:grid-cols-3">
              {benefits.map((b, i) => {
                const Icon = ICONS[i % ICONS.length];
                return (
                  <div key={b.title} className="rounded-lg border border-line bg-white p-6 shadow-sm">
                    <span className="grid h-11 w-11 place-items-center rounded-md bg-ocean-50 text-ocean-600"><Icon size={22} aria-hidden /></span>
                    <h3 className="mt-4 text-lg font-extrabold text-navy-900">{b.title}</h3>
                    <p className="mt-1.5 text-sm leading-[22px] text-ink-muted">{b.text}</p>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        <section className={`${card} grid gap-8 min-[1025px]:grid-cols-[minmax(0,1fr)_420px] min-[1025px]:items-center`} aria-labelledby="request">
          <div>
            <h2 id="request" className={h2}>One click to answer a seat request</h2>
            <p className="mt-3 text-ink">When a seafarer asks for a seat in your batch, you get an email and the request waits in your partner portal.</p>
            <ul className="mt-5 grid gap-3 text-sm text-ink">
              {[
                ['Hold a seat', 'and we collect the fee from the seafarer. No phone tag.'],
                ['Batch is full', 'and we offer them another date, yours if you have one.'],
                ['Paid', 'and you see the student’s phone and email to complete admission.'],
              ].map(([t, d]) => <li key={t} className="flex gap-2.5"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" aria-hidden /><span><b className="text-navy-900">{t}</b> {d}</span></li>)}
            </ul>
          </div>
          <figure aria-label="Example of a seat request in the partner portal" className="rounded-lg border-2 border-accent-500 bg-surface-100 p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">Example · asked today</p>
                <p className="mt-1 text-lg font-extrabold text-navy-900">A. Seafarer<span className="font-semibold text-ink-muted">, Second Officer</span></p>
                <p className="text-sm text-ink"><b className="text-navy-900">AFF</b> Advanced Fire Fighting (refresher)</p>
                <p className="text-sm text-ink">Batch starts <b className="text-navy-900">12 Jan</b> · 6 of 24 seats open</p>
              </div>
              <span className="shrink-0 rounded-full bg-accent-100 px-2 py-0.5 text-[11px] font-bold text-[#8A5300]">Waiting for you</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2" aria-hidden>
              <span className="inline-flex h-10 items-center gap-2 rounded-md bg-ocean-500 px-4 text-sm font-bold text-white"><CheckCircle2 size={16} />Hold a seat</span>
              <span className="inline-flex h-10 items-center rounded-md border-2 border-ocean-500 bg-white px-4 text-sm font-bold text-ocean-600">Batch is full</span>
            </div>
            <figcaption className="mt-3 text-xs text-ink-muted">Illustration of the partner portal. Not a real request.</figcaption>
          </figure>
        </section>

        <div className="grid gap-8 min-[1025px]:grid-cols-[minmax(0,1fr)_380px]">
          {steps.length > 0 && (
            <section className={card} aria-labelledby="how">
              <h2 id="how" className={h2}>How it works</h2>
              <ol className="mt-5 grid gap-5">{steps.map((s, i) => <li key={s.title} className="grid grid-cols-[40px_1fr] gap-4"><span className="grid h-10 w-10 place-items-center rounded-full bg-navy-900 font-extrabold text-white">{i + 1}</span><div><b className="text-navy-900">{s.title}</b><p className="text-sm text-ink-muted">{s.text}</p></div></li>)}</ol>
            </section>
          )}
          <aside className="grid content-start gap-4 min-[1025px]:sticky min-[1025px]:top-24">
            {terms.length > 0 && (
              <section className="rounded-lg border border-line bg-white p-6 shadow-lg" aria-labelledby="cost">
                <h2 id="cost" className="flex items-center gap-2 text-xl font-extrabold text-navy-900"><Ticket size={20} className="text-accent-600" aria-hidden />What it costs</h2>
                <div className="mt-3 grid gap-3 text-sm leading-[22px] text-ink">{terms.map((t) => <p key={t}>{t}</p>)}</div>
                <a href="/partners/register" className="btn btn-accent mt-5 w-full">Register free</a>
              </section>
            )}
          </aside>
        </div>

        {faqs.length > 0 && (
          <section className={card} aria-labelledby="faq">
            <h2 id="faq" className={h2}>Questions institutes ask</h2>
            <div className="mt-3 divide-y divide-line">{faqs.map((f, i) => <details key={f.title} open={i === 0} className="group py-3"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-navy-900">{f.title}<span className="text-ocean-600 transition group-open:rotate-180" aria-hidden>▾</span></summary><p className="mt-2 text-ink-muted">{f.text}</p></details>)}</div>
          </section>
        )}

        <section className="on-dark rounded-lg bg-navy-900 p-8 text-center text-white">
          <h2 className="text-[24px] font-extrabold min-[641px]:text-[28px]">Ready to fill your next batch?</h2>
          <p className="mx-auto mt-2 max-w-[560px] text-on-navy-muted">Register in about five minutes. We check your institute before anything goes live.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-3"><a href="/partners/register" className="btn btn-accent btn-lg">Register your institute free</a><a href="/contact?topic=institute" className="btn btn-onnavy btn-lg">Talk to us first</a></div>
        </section>
      </div>
    </SitePage>
  );
}
