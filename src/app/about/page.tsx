import type { Metadata } from 'next';
import { ArrowRight, Briefcase, GraduationCap, Ship } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { RichText } from '@/components/RichText';
import { getContent, pairs } from '@/lib/pageContent';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'About Marine Consultancy Services', description: 'One desk for Merchant Navy training, offshore and onshore jobs, and ship registration across India.' };

export default async function AboutPage() {
  const c = await getContent();
  const values = pairs(c.content_about_values);
  const services = [[GraduationCap, 'Marine courses', 'Compare institutes, fees and batches, and enquire in one place.', '/courses'], [Briefcase, 'Maritime jobs', 'Offshore and onshore openings with certificates and rotations stated clearly.', '/jobs'], [Ship, 'Ship registration', 'Registration, flagging in and out, and flag advice, handled by one team.', '/ship-registration']] as const;
  return (
    <SitePage title={c.content_about_heading} sub={c.content_about_intro} crumbs={[['Home', '/'], ['About Us']]}>
      <div className="wrap grid gap-10 py-12 lg:grid-cols-[1fr_1.2fr]">
        <div><span className="eyebrow">Our story</span><h2 className="mt-1.5 text-[30px] font-extrabold leading-9 tracking-[-0.8px] text-navy-900">Why we started</h2></div>
        <RichText text={c.content_about_story} className="text-[17px] text-ink" />
      </div>
      <section className="pb-12"><div className="wrap">
        <span className="eyebrow">What we do</span><h2 className="mb-6 mt-1.5 text-[30px] font-extrabold tracking-[-0.8px] text-navy-900">Three services, one trusted desk</h2>
        <div className="grid gap-6 md:grid-cols-3">{services.map(([I, t, d, h]) => <a key={t} href={h} className="card flex flex-col gap-2 p-6"><span className="grid h-12 w-12 place-items-center rounded-2xl bg-ocean-50 text-ocean-600"><I size={24} aria-hidden /></span><b className="mt-2 text-lg text-navy-900">{t}</b><p className="text-sm text-ink-muted">{d}</p><span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-bold text-ocean-600">Learn more<ArrowRight size={16} aria-hidden /></span></a>)}</div>
      </div></section>
      {values.length > 0 && <section className="on-dark bg-navy-900 py-14 text-white"><div className="wrap">
        <span className="eyebrow">How we work</span><h2 className="mb-6 mt-1.5 text-[30px] font-extrabold tracking-[-0.8px]">What we stand for</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{values.map((v) => <div key={v.title} className="rounded-lg border border-navy-700 bg-navy-800 p-6"><b className="text-white">{v.title}</b><p className="mt-1.5 text-sm text-on-navy-muted">{v.text}</p></div>)}</div>
      </div></section>}
      <section className="py-12"><div className="wrap flex flex-wrap items-center justify-between gap-4 rounded-xl border border-line bg-white p-8 shadow-sm"><div><h2 className="text-2xl font-extrabold text-navy-900">Talk to the team</h2><p className="text-ink-muted">Courses, jobs or a vessel to register: we reply within one working day.</p></div><a href="/contact" className="btn btn-accent btn-lg">Contact us<ArrowRight size={18} aria-hidden /></a></div></section>
    </SitePage>
  );
}
