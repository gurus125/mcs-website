import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Building2, CalendarDays, Clock, Flag, Flame, MapPin, Ship, Waves } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { Verified } from '@/components/courses/ui';
import { EnquiryForm } from '@/app/enquire/EnquiryForm';
import { getJobBySlug } from '@/lib/catalog';
import { fmtDate, timeAgo } from '@/lib/utils';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const j = await getJobBySlug(params.slug);
  if (!j) return { title: 'Job not found' };
  return { title: `${j.title} · ${j.company}`, description: `${j.sector === 'OFFSHORE' ? 'Offshore' : 'Onshore'} job: ${j.title} at ${j.company}, ${j.location}.${j.salary ? ` Salary ${j.salary}.` : ''}` };
}

export default async function JobPage({ params }: { params: { slug: string } }) {
  const j = await getJobBySlug(params.slug);
  if (!j) notFound();
  const off = j.sector === 'OFFSHORE';
  const facts = [[MapPin, 'Location', j.location], [Ship, 'Vessel', j.vessel], [Flag, 'Vessel flag', j.flag], [Clock, 'Rotation / hours', j.rotation], [Building2, 'Contract', j.contractType], [CalendarDays, 'Applications close', j.closesAt ? fmtDate(j.closesAt) : null]].filter(([, , v]) => v) as [typeof MapPin, string, string][];
  return (
    <SitePage title={j.title} sub={`${j.company} · posted ${timeAgo(j.createdAt)}`} crumbs={[['Home', '/'], ['Jobs', '/jobs'], [j.title]]}
      headerExtra={<div className="mt-4 flex flex-wrap gap-2"><span className={`pill ${off ? 'bg-white text-navy-900' : 'bg-ocean-50 text-ocean-600'}`}>{off ? <Waves size={13} aria-hidden /> : <Building2 size={13} aria-hidden />}{off ? 'Offshore' : 'Onshore'}</span>{j.urgent && <span className="pill bg-accent-500 text-navy-900"><Flame size={13} aria-hidden />Urgent hiring</span>}{j.verified && <Verified label="Verified employer" />}</div>}>
      <div className="wrap grid gap-6 py-8 lg:grid-cols-[1fr_420px]">
        <div className="grid min-w-0 content-start gap-6">
          <section className="rounded-lg border border-line bg-white p-6 shadow-sm">
            {j.salary && <div className="mb-5"><div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">Salary (as stated by the employer)</div><div className="text-2xl font-extrabold text-navy-900">{j.salary}</div></div>}
            <dl className="grid gap-4 sm:grid-cols-2">{facts.map(([I, l, v]) => <div key={l} className="flex gap-3"><I size={20} className="mt-0.5 shrink-0 text-ocean-500" aria-hidden /><div><dt className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">{l}</dt><dd className="font-bold text-navy-900">{v}</dd></div></div>)}</dl>
          </section>
          {j.certificates.length > 0 && <section className="rounded-lg border border-line bg-white p-6 shadow-sm"><h2 className="mb-3 text-[22px] font-extrabold text-navy-900">Required certificates</h2><div className="flex flex-wrap gap-2">{j.certificates.map((c) => <span key={c} className="rounded-md bg-surface-100 px-3 py-2 text-sm font-bold text-navy-900">{c}</span>)}</div></section>}
          {j.description && <section className="rounded-lg border border-line bg-white p-6 shadow-sm"><h2 className="mb-3 text-[22px] font-extrabold text-navy-900">About the role</h2><p className="whitespace-pre-line text-ink">{j.description}</p></section>}
        </div>
        <aside id="apply" className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-line bg-white p-6 shadow-lg">
            <h2 className="mb-1 text-xl font-extrabold text-navy-900">Apply for this job</h2>
            <p className="mb-5 text-sm text-ink-muted">Your details and CV go to our team, who forward suitable applications to {j.company}.</p>
            <EnquiryForm type="JOB" compact defaults={{ position: `${j.title} · ${j.company}` }} jobId={j.id} />
          </div>
        </aside>
      </div>
    </SitePage>
  );
}
