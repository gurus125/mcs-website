import type { Metadata } from 'next';
import { Check, FileText, ShieldCheck } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { EnquiryForm } from '@/app/enquire/EnquiryForm';
import { getContent, pairs } from '@/lib/pageContent';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Ship registration and flag services', description: 'New registration, provisional registration, transfer of ownership, change of name or port, and flagging in or out, handled end to end.' };

const card = 'rounded-lg border border-line bg-white p-6 shadow-sm';
const h2 = 'mb-4 text-[22px] font-extrabold text-navy-900';

export default async function ShipRegistrationPage() {
  const c = await getContent();
  const services = pairs(c.content_reg_services), flags = pairs(c.content_flag_services), steps = pairs(c.content_reg_steps), faqs = pairs(c.content_reg_faqs);
  const docs = c.content_reg_documents.split('\n').map((x) => x.trim()).filter(Boolean);
  return (
    <SitePage title="Ship registration & flag services" sub={c.content_reg_intro} crumbs={[['Home', '/'], ['Ship Registration']]}>
      <div className="wrap grid gap-6 py-8 lg:grid-cols-[1fr_380px]">
        <div className="grid min-w-0 content-start gap-6">
          {services.length > 0 && <section className={card}><h2 className={h2}>What we handle</h2><div className="grid gap-3 sm:grid-cols-2">{services.map((s) => <div key={s.title} className="rounded-md bg-surface-100 p-5"><b className="text-navy-900">{s.title}</b><p className="mt-1.5 text-sm leading-[22px] text-ink-muted">{s.text}</p></div>)}</div></section>}
          {flags.length > 0 && <section id="flag" className={`${card} scroll-mt-24`}><h2 className={h2}>Flag services</h2><p className="mb-4 text-ink-muted">A ship&apos;s flag is the country whose law governs it: crewing, taxes, inspections and financing all depend on it.</p><div className="grid gap-3 sm:grid-cols-2">{flags.map((s) => <div key={s.title} className="rounded-md bg-surface-100 p-5"><b className="text-navy-900">{s.title}</b><p className="mt-1.5 text-sm leading-[22px] text-ink-muted">{s.text}</p></div>)}</div></section>}
          {steps.length > 0 && <section className={card}><h2 className={h2}>How it works</h2><ol className="grid gap-4">{steps.map((s, i) => <li key={s.title} className="grid grid-cols-[40px_1fr] gap-4"><span className="grid h-10 w-10 place-items-center rounded-full bg-navy-900 font-extrabold text-white">{i + 1}</span><div><b className="text-navy-900">{s.title}</b><p className="text-sm text-ink-muted">{s.text}</p></div></li>)}</ol>
            <p className="mt-5 flex gap-2 text-[13px] text-ink-muted"><ShieldCheck size={16} className="mt-0.5 shrink-0 text-success" aria-hidden />Indicative process. Requirements and fees are set by the authorities; we confirm what applies to your vessel at the first review.</p></section>}
          {docs.length > 0 && <section className={card}><h2 className={h2}>Documents usually needed</h2><ul className="grid gap-2 sm:grid-cols-2">{docs.map((d) => <li key={d} className="flex gap-2 text-sm"><FileText size={16} className="mt-0.5 shrink-0 text-ocean-500" aria-hidden />{d}</li>)}</ul></section>}
          {faqs.length > 0 && <section className={card}><h2 className={h2}>Questions owners ask</h2><div className="divide-y divide-line">{faqs.map((f, i) => <details key={f.title} open={i === 0} className="group py-3"><summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-bold text-navy-900">{f.title}<span className="text-ocean-600 transition group-open:rotate-180" aria-hidden>▾</span></summary><p className="mt-2 text-ink-muted">{f.text}</p></details>)}</div></section>}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-line bg-white p-6 shadow-lg">
            <h2 className="text-xl font-extrabold text-navy-900">Free first review</h2>
            <p className="mb-5 mt-1 text-sm text-ink-muted">Share the basics and we reply within one working day.</p>
            <EnquiryForm type="REGISTRATION" compact defaults={{}} />
            <p className="mt-3 flex gap-2 text-xs text-ink-muted"><Check size={14} className="mt-0.5 shrink-0 text-success" aria-hidden />No obligation. Authority fees are quoted separately from our service fee.</p>
          </div>
        </aside>
      </div>
    </SitePage>
  );
}
