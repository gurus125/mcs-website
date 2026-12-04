import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Award, Building2, CalendarDays, Check, Clock, MapPin, Wallet } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { Photo } from '@/components/Photo';
import { CompareToggle } from '@/components/courses/CompareTray';
import { InstLogo, MtiTag, RatingBox, Seats, SourceNote, Verified } from '@/components/courses/ui';
import { getOfferingBySlugs } from '@/lib/catalog';
import { db, schema } from '@/db';
import { asc, eq } from 'drizzle-orm';
import { feeText, fmtDate, inr } from '@/lib/utils';

export const dynamic = 'force-dynamic';
type P = { params: { course: string; institute: string } };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const o = await getOfferingBySlugs(params.course, params.institute);
  if (!o) return { title: 'Course not found' };
  return { title: `${o.course.title} at ${o.institute.name}, ${o.institute.city}`, description: `${o.course.title} (${o.course.duration}) at ${o.institute.name}: fee ${feeText(o.fee)}, upcoming batches, eligibility and how to enquire.`, openGraph: { images: o.institute.coverUrl || o.course.imageUrl ? [o.institute.coverUrl || o.course.imageUrl!] : undefined } };
}

export default async function CourseDetail({ params }: P) {
  const o = await getOfferingBySlugs(params.course, params.institute);
  if (!o) notFound();
  const photos = await db.select().from(schema.institutePhotos).where(eq(schema.institutePhotos.instituteId, o.institute.id)).orderBy(asc(schema.institutePhotos.sortOrder)).limit(2);
  const facts = [[Clock, 'Duration', o.course.duration], [Wallet, 'Course fee', feeText(o.fee)], [Building2, 'Mode', o.mode || 'Ask institute'], [CalendarDays, 'Next batch', o.next ? fmtDate(o.next.startDate) : 'To be announced']] as const;
  const enquire = `/enquire?type=COURSE&offering=${o.id}`;
  return (
    <SitePage>
      <div className="wrap py-6">
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap gap-1.5 text-[13px] text-ink-muted"><a href="/" className="hover:text-navy-900">Home</a>›<a href="/courses" className="hover:text-navy-900">Courses</a>›<a href={`/courses?course=${o.course.slug}`} className="hover:text-navy-900">{o.course.title}</a>›<b className="text-navy-900">{o.institute.name}</b></nav>
        <div className="flex flex-wrap gap-2"><span className="pill bg-ocean-50 text-ocean-600">{o.course.category}</span>{o.next && <Seats left={o.next.seatsLeft} />}</div>
        <h1 className="mt-2 text-[30px] font-extrabold leading-9 tracking-[-0.8px] text-navy-900 min-[641px]:text-[40px] min-[641px]:leading-[46px]">{o.course.title}</h1>
        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-md border border-line bg-white px-4 py-3">
          <InstLogo i={o.institute} size={44} />
          <div className="min-w-[200px] flex-1"><a href={`/institutes/${o.institute.slug}`} className="block font-bold text-navy-900 hover:text-ocean-600">{o.institute.name}</a><span className="inline-flex items-center gap-1 text-[13px] text-ink-muted"><MapPin size={13} aria-hidden />{o.institute.city}, {o.institute.state}</span></div>
          <MtiTag mti={o.institute.mtiNumber} />{o.institute.verified && <Verified label="Verified institute" />}<RatingBox rating={o.rating} />
        </div>
        <div className="mt-5 grid h-[260px] gap-2.5 sm:h-[340px] sm:grid-cols-[2fr_1fr] sm:grid-rows-2">
          <Photo src={o.institute.coverUrl || o.course.imageUrl} alt={o.institute.name} className="rounded-md sm:row-span-2" />
          {photos.map((p) => <Photo key={p.id} src={p.url} alt={p.caption ?? ''} className="hidden rounded-md sm:block" />)}
          {photos.length === 1 && <Photo src={o.course.imageUrl} alt="" className="hidden rounded-md sm:block" />}
          {photos.length === 0 && <Photo src={o.course.imageUrl} alt="" className="hidden rounded-md sm:row-span-2 sm:block" />}
        </div>
      </div>
      <div className="wrap grid gap-6 pb-10 lg:grid-cols-[1fr_340px]">
        <div className="grid min-w-0 content-start gap-5">
          <section className="rounded-lg border border-line bg-white p-6 shadow-sm">
            <h2 className="mb-3 text-[22px] font-extrabold text-navy-900">Course overview</h2>
            <p className="whitespace-pre-line text-ink-muted">{o.description || o.course.summary}</p>
            <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">{facts.map(([I, l, v]) => <div key={l} className="rounded-md bg-surface-100 p-4"><I size={20} className="text-ocean-500" aria-hidden /><div className="mt-2 text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">{l}</div><div className="font-extrabold text-navy-900">{v}</div></div>)}</div>
          </section>
          {o.eligibility && <section className="rounded-lg border border-line bg-white p-6 shadow-sm"><h2 className="mb-3 text-[22px] font-extrabold text-navy-900">Eligibility</h2><ul className="grid gap-2">{o.eligibility.split(/·|\n/).map((e) => e.trim()).filter(Boolean).map((e) => <li key={e} className="flex gap-2"><Check size={18} className="mt-0.5 shrink-0 text-success" aria-hidden />{e}</li>)}</ul></section>}
          <section className="rounded-lg border border-line bg-white p-6 shadow-sm">
            <h2 className="mb-3 text-[22px] font-extrabold text-navy-900">Upcoming batches</h2>
            {o.upcoming.length === 0 ? <p className="text-ink-muted">No batch dates published yet. Enquire and the institute will share the next intake.</p> : (
              <ul className="grid gap-2">{o.upcoming.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-md border-2 border-line px-4 py-3">
                  <div><b className="block text-navy-900">{fmtDate(b.startDate)}</b>{b.note && <span className="text-[13px] text-ink-muted">{b.note}</span>}</div>
                  <div className="flex flex-wrap items-center gap-3"><span className="text-[13px] text-ink-muted">{b.seatsLeft} of {b.seatsTotal} seats left</span><Seats left={b.seatsLeft} />{b.seatsLeft > 0 && <a href={`/batches/${b.id}`} className="btn btn-accent btn-sm">Book this seat</a>}</div>
                </li>))}</ul>
            )}
          </section>
          {o.accreditation && <section className="rounded-lg border border-line bg-white p-6 shadow-sm"><h2 className="mb-3 text-[22px] font-extrabold text-navy-900">Accreditation</h2><ul className="grid gap-2">{o.accreditation.split(/·|\n/).map((e) => e.trim()).filter(Boolean).map((e) => <li key={e} className="flex gap-2"><Award size={18} className="mt-0.5 shrink-0 text-success" aria-hidden />{e}</li>)}</ul><p className="mt-3 text-xs text-ink-muted">{o.institute.mtiNumber ? `As listed in DG Shipping records for MTI No. ${o.institute.mtiNumber}. Check the current status on the DG Shipping website before paying.` : 'As stated by the institute. Ask them for approval numbers if you need them.'}</p></section>}
          {o.institute.facilities.length > 0 && <section className="rounded-lg border border-line bg-white p-6 shadow-sm"><h2 className="mb-3 text-[22px] font-extrabold text-navy-900">Facilities at the institute</h2><div className="flex flex-wrap gap-2">{o.institute.facilities.map((x) => <span key={x} className="rounded-md bg-surface-100 px-3 py-2 text-sm font-bold text-navy-900">{x}</span>)}</div></section>}
        </div>
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-lg border border-line bg-white p-6 shadow-lg">
            <div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">Course fee</div>
            <div className="text-[32px] font-extrabold leading-10 tracking-[-0.5px] text-navy-900">{feeText(o.fee)}</div>
            {o.feeNote && <div className="text-[13px] text-ink-muted">{o.feeNote}</div>}
            {o.fee == null ? <div className="text-[13px] text-ink-muted">The institute has not published this fee. Enquire and we will get the current fee for you.</div>
              : o.feeSource && <div className="text-[13px] text-ink-muted">As published on {o.feeSource}</div>}
            {o.next && <div className="mt-4 rounded-md bg-accent-100 p-3.5 text-sm font-bold text-navy-900">Next batch {fmtDate(o.next.startDate)} · {o.next.seatsLeft} of {o.next.seatsTotal} seats left
              <div className="mt-2 h-2 overflow-hidden rounded bg-white/70"><i className="block h-full rounded bg-accent-500" style={{ width: `${Math.round(((o.next.seatsTotal - o.next.seatsLeft) / Math.max(1, o.next.seatsTotal)) * 100)}%` }} /></div></div>}
            <a href={enquire} className="btn btn-accent btn-lg mt-4 w-full">Enquire Now</a>
            <div className="mt-2.5"><CompareToggle id={o.id} label={`${o.course.code} · ${o.institute.city}`} full /></div>
            <p className="mt-4 text-xs leading-5 text-ink-muted">Free to enquire. Fees and dates are provided by the institute; confirm with them before paying.</p>
            <SourceNote i={o.institute} className="mt-3 border-t border-line pt-3" />
          </div>
        </aside>
      </div>
      <div className="sticky bottom-0 z-20 flex items-center justify-between gap-3 border-t border-line bg-white px-4 py-3 shadow-[0_-8px_24px_rgba(7,29,53,.1)] lg:hidden">
        <div><div className="text-xs font-bold uppercase text-ink-muted">Course fee</div><div className="text-xl font-extrabold text-navy-900">{feeText(o.fee)}</div></div>
        <a href={enquire} className="btn btn-accent flex-1">Enquire Now</a>
      </div>
    </SitePage>
  );
}
