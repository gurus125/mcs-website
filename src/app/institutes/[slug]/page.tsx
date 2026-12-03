import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CalendarDays, Globe, Mail, MapPin, Phone } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { Photo } from '@/components/Photo';
import { InstLogo, MtiTag, RatingBox, Seats, SourceNote, Stars, Verified } from '@/components/courses/ui';
import { getInstituteBySlug } from '@/lib/catalog';
import { feeText, fmtDate, inr, webHref } from '@/lib/utils';
import { ReviewForm } from './ReviewForm';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const i = await getInstituteBySlug(params.slug);
  if (!i) return { title: 'Institute not found' };
  return { title: `${i.name}, ${i.city}: courses, fees and reviews`, description: (i.about || `${i.name} in ${i.city}, ${i.state}.`).slice(0, 160), openGraph: { images: i.coverUrl ? [i.coverUrl] : undefined } };
}

const card = 'rounded-lg border border-line bg-white p-6 shadow-sm';
const h2 = 'mb-4 text-[22px] font-extrabold text-navy-900';

export default async function InstitutePage({ params }: { params: { slug: string } }) {
  const i = await getInstituteBySlug(params.slug);
  if (!i) notFound();
  const batches = i.offerings.flatMap((o) => o.upcoming.map((b) => ({ ...b, o }))).sort((a, b) => a.startDate.getTime() - b.startDate.getTime()).slice(0, 8);
  const site = webHref(i.website);
  const groups = [...i.offerings.reduce((m, o) => m.set(o.course.category, [...(m.get(o.course.category) ?? []), o]), new Map<string, typeof i.offerings>()).entries()];
  const tabs = [['About', 'about'], ['Courses', 'courses'], ['Batches', 'batches'], ['Facilities', 'facilities'], ['Gallery', 'gallery'], ['Reviews', 'reviews'], ['Contact', 'contact']].filter(([, id]) => id !== 'gallery' || i.photos.length > 0);
  return (
    <SitePage>
      <div className="relative h-[220px] bg-navy-800 sm:h-[340px]"><Photo src={i.coverUrl} alt={i.name} className="h-full" /><div className="absolute inset-0 bg-gradient-to-b from-navy-900/40 via-transparent to-navy-900/30" /></div>
      <div className="wrap relative -mt-16">
        <div className="flex flex-col gap-4 rounded-xl border border-line bg-white p-5 shadow-md sm:flex-row sm:items-center sm:p-6">
          <span className="-mt-14 self-start rounded-[24px] border-4 border-white bg-white shadow-sm sm:-mt-16"><InstLogo i={i} size={96} /></span>
          <div className="min-w-0 flex-1">
            {(i.verified || i.mtiNumber) && <div className="mb-2 flex flex-wrap gap-2">{i.verified && <Verified label="Verified institute" />}<MtiTag mti={i.mtiNumber} /></div>}
            <h1 className="text-[26px] font-extrabold leading-8 tracking-[-0.5px] text-navy-900 sm:text-[30px]">{i.name}</h1>
            <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-muted"><MapPin size={15} className="text-ocean-500" aria-hidden />{i.city}, {i.state}</span>
          </div>
          <div className="flex flex-wrap items-center gap-3"><RatingBox rating={i.rating} /><a href={`/enquire?type=COURSE&institute=${i.id}`} className="btn btn-accent btn-sm">Enquire Now</a></div>
        </div>
      </div>
      <nav aria-label="Sections" className="sticky top-[72px] z-10 mt-6 border-b border-line bg-surface-100"><div className="wrap flex gap-1 overflow-x-auto">{tabs.map(([l, id]) => <a key={id} href={`#${id}`} className="whitespace-nowrap border-b-[3px] border-transparent px-3.5 py-3.5 text-sm font-bold text-ink-muted hover:border-ocean-500 hover:text-navy-900">{l}</a>)}</div></nav>
      <div className="wrap grid gap-6 py-8 lg:grid-cols-[1fr_340px]">
        <div className="grid min-w-0 content-start gap-6">
          <section id="about" className={`${card} scroll-mt-32`}><h2 className={h2}>About</h2>
            <p className="whitespace-pre-line text-ink-muted">{i.about || (i.mtiNumber ? `${i.name} is a DG Shipping approved maritime training institute (MTI No. ${i.mtiNumber}) in ${i.city}, ${i.state}, with ${i.offerings.length} approved course${i.offerings.length === 1 ? '' : 's'} listed here.` : 'Details about this institute will be added soon.')}</p>
            {i.established && <p className="mt-3 text-sm font-bold text-navy-900">Established {i.established}</p>}</section>
          <section id="courses" className={`${card} scroll-mt-32`}><h2 className={h2}>Courses offered ({i.offerings.length})</h2>
            {i.offerings.length === 0 ? <p className="text-ink-muted">No courses listed yet.</p> : (
              <div className="grid gap-5">{groups.map(([cat, list]) => (
                <div key={cat}>
                  {groups.length > 1 && <h3 className="mb-1 text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">{cat} ({list.length})</h3>}
                  <ul className="divide-y divide-line">{list.map((o) => (
                    <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0"><a href={`/courses/${o.course.slug}/${i.slug}`} className="font-bold text-navy-900 hover:text-ocean-600">{o.course.title}</a><div className="text-[13px] text-ink-muted">{o.course.code} · {o.course.duration}{o.next ? ` · next batch ${fmtDate(o.next.startDate)}` : ''}</div></div>
                      <div className="flex items-center gap-3">{o.fee == null ? <span className="text-[13px] font-semibold text-ink-muted">Fee on request</span> : <b className="text-lg text-navy-900">{feeText(o.fee)}</b>}<a href={`/courses/${o.course.slug}/${i.slug}`} className="btn btn-outline btn-sm">View</a></div>
                    </li>))}</ul>
                </div>))}</div>)}
          </section>
          <section id="batches" className={`${card} scroll-mt-32`}><h2 className={h2}>Upcoming batches</h2>
            {batches.length === 0 ? <p className="text-ink-muted">No upcoming batch dates published.</p> : (
              <ul className="divide-y divide-line">{batches.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 py-3"><span><b className="text-navy-900">{b.o.course.title}</b><span className="block text-[13px] text-ink-muted"><CalendarDays size={13} className="mr-1 inline" aria-hidden />{fmtDate(b.startDate)}</span></span><Seats left={b.seatsLeft} /></li>))}</ul>)}
          </section>
          {i.facilities.length > 0 && <section id="facilities" className={`${card} scroll-mt-32`}><h2 className={h2}>Facilities</h2><div className="grid gap-2 sm:grid-cols-3">{i.facilities.map((f) => <span key={f} className="rounded-md bg-surface-100 px-3.5 py-3 text-sm font-bold text-navy-900">{f}</span>)}</div></section>}
          {i.photos.length > 0 && <section id="gallery" className={`${card} scroll-mt-32`}><h2 className={h2}>Gallery</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{i.photos.map((p) => <figure key={p.id} className="m-0"><a href={p.url} target="_blank" rel="noopener"><Photo src={p.url} alt={p.caption ?? i.name} className="aspect-[4/3] rounded-md" /></a>{p.caption && <figcaption className="mt-1 text-xs text-ink-muted">{p.caption}</figcaption>}</figure>)}</div></section>}
          <section id="reviews" className={`${card} scroll-mt-32`}><h2 className={h2}>Student reviews</h2>
            {i.rating ? (
              <div className="mb-6 grid items-center gap-6 sm:grid-cols-[150px_1fr]">
                <div><div className="text-5xl font-extrabold tracking-[-2px] text-navy-900">{i.rating.rating.toFixed(1)}</div><Stars n={i.rating.rating} /><div className="mt-1 text-[13px] text-ink-muted">{i.rating.count} approved review{i.rating.count === 1 ? '' : 's'}</div></div>
                <div className="grid gap-1.5">{i.dist.map((d) => <div key={d.stars} className="grid grid-cols-[28px_1fr_32px] items-center gap-2 text-[13px] font-bold text-ink-muted"><span>{d.stars}★</span><i className="h-2 overflow-hidden rounded bg-line"><i className="block h-full rounded bg-accent-500" style={{ width: `${(d.n / i.rating!.count) * 100}%` }} /></i><span>{d.n}</span></div>)}</div>
              </div>) : <p className="mb-4 text-ink-muted">No reviews yet. Studied here? Be the first to review.</p>}
            {i.reviews.length > 0 && <ul className="mb-6 divide-y divide-line border-y border-line">{i.reviews.map((r) => (
              <li key={r.id} className="py-4"><div className="flex flex-wrap items-center justify-between gap-2"><b className="text-navy-900">{r.name}</b><Stars n={r.rating} size={14} /></div>
                <div className="text-xs text-ink-muted">{r.course ? `${r.course} · ` : ''}{fmtDate(r.createdAt)}</div>{r.title && <p className="mt-2 font-bold text-navy-900">{r.title}</p>}<p className="mt-1 whitespace-pre-line text-ink">{r.body}</p></li>))}</ul>}
            <details className="rounded-md border border-line p-4"><summary className="cursor-pointer font-bold text-ocean-600">Write a review</summary><div className="mt-4"><ReviewForm instituteId={i.id} courses={i.offerings.map((o) => ({ id: o.course.id, title: o.course.title }))} /></div></details>
          </section>
        </div>
        <aside id="contact" className="scroll-mt-32 lg:sticky lg:top-36 lg:self-start">
          <div className="rounded-lg border border-line bg-white p-6 shadow-md">
            <h2 className="mb-4 text-lg font-extrabold text-navy-900">Contact {i.city} campus</h2>
            <ul className="grid gap-3 text-sm font-semibold text-navy-900">
              {i.address && <li className="flex gap-2.5"><MapPin size={17} className="mt-0.5 shrink-0 text-ocean-500" aria-hidden /><span className="whitespace-pre-line">{i.address}</span></li>}
              {i.phone && <li className="flex gap-2.5"><Phone size={17} className="mt-0.5 shrink-0 text-ocean-500" aria-hidden /><span className="flex flex-wrap gap-x-2">{i.phone.split(/[,/]/).map((p) => p.trim()).filter(Boolean).map((p, k, a) => <a key={p} href={`tel:${p.replace(/[^\d+]/g, '')}`} className="hover:text-ocean-600">{p}{k < a.length - 1 ? ',' : ''}</a>)}</span></li>}
              {i.email && <li className="flex gap-2.5"><Mail size={17} className="mt-0.5 shrink-0 text-ocean-500" aria-hidden /><a href={`mailto:${i.email}`} className="break-all hover:text-ocean-600">{i.email}</a></li>}
              {site && <li className="flex gap-2.5"><Globe size={17} className="mt-0.5 shrink-0 text-ocean-500" aria-hidden /><a href={site} target="_blank" rel="noopener noreferrer nofollow" className="break-all hover:text-ocean-600">{i.website!.replace(/^https?:\/\//, '').replace(/\/$/, '')}</a></li>}
              {!i.address && !i.phone && !i.email && !i.website && <li className="text-ink-muted">Send an enquiry and we will connect you with the institute.</li>}
            </ul>
            <a href={`/enquire?type=COURSE&institute=${i.id}`} className="btn btn-accent mt-5 w-full">Enquire Now</a>
            <SourceNote i={i} className="mt-4 border-t border-line pt-3" />
          </div>
        </aside>
      </div>
    </SitePage>
  );
}
