import type { Metadata } from 'next';
import { Clock, MapPin } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { InstLogo, Seats, Verified } from '@/components/courses/ui';
import { coursesBySlug, filterBatches, monthKey, upcomingBatches, type BatchFilters } from '@/lib/catalog';
import { fromTag } from '@/lib/booking';
import { feeText } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Batch calendar · Book a seat in an upcoming maritime course',
  description: 'Upcoming batch dates, fees and seats left for STCW, refresher and other maritime courses across institutes. Request a seat in a minute.',
};
type SP = Record<string, string | string[] | undefined>;

const sel = 'block h-11 w-full rounded-md border-2 border-line bg-white px-3 text-sm font-semibold text-navy-900 outline-none focus:border-ocean-500';
const lbl = 'mb-1.5 block text-sm font-bold text-navy-900';
const monthName = (k: string) => new Date(Number(k.slice(0, 4)), Number(k.slice(5)) - 1, 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

export default async function BatchCalendar({ searchParams: sp }: { searchParams: SP }) {
  // `course` takes one slug or several separated by commas (DockLock links to all courses that renew a certificate).
  const asked = [...new Set([sp.course ?? []].flat().join(',').split(',').map((x) => x.trim()).filter(Boolean))].slice(0, 8);
  const from = fromTag(one(sp.from));
  const [all, picked] = await Promise.all([upcomingBatches(), coursesBySlug(asked)]);
  const stale = asked.length > 0 && picked.length === 0; // an old link to a course that is no longer listed
  const f: BatchFilters = { courses: picked.map((c) => c.slug), city: one(sp.city), month: one(sp.month), available: one(sp.available) === '1' };
  const list = filterBatches(all, f);

  const withDates = new Map(all.map((b) => [b.offering.course.slug, b.offering.course.title]));
  const courses = [...withDates.entries(), ...picked.filter((c) => !withDates.has(c.slug)).map((c) => [c.slug, `${c.title} (no dates yet)`] as [string, string])].sort((a, b) => a[1].localeCompare(b[1]));
  const cities = [...new Set(all.map((b) => b.offering.institute.city))].sort();
  const months = [...new Set(all.map((b) => monthKey(b.startDate)))];
  const group = picked.length > 1 ? picked.map((c) => c.slug).join(',') : null;
  const names = picked.map((c) => c.title);
  const filtered = Boolean(picked.length || f.city || f.month || f.available);
  const groups = new Map<string, typeof list>();
  for (const b of list) { const k = monthKey(b.startDate); groups.set(k, [...(groups.get(k) ?? []), b]); }
  const tail = from ? `?from=${from}` : '';
  const askHref = `/enquire?type=COURSE${names.length ? `&q=${encodeURIComponent(names.join(' / ').slice(0, 280))}` : ''}${f.city ? `&city=${encodeURIComponent(f.city)}` : ''}${f.month ? `&month=${encodeURIComponent(f.month)}` : ''}${from ? `&from=${from}` : ''}`;

  return (
    <SitePage title="Batch calendar" sub="Upcoming batches at every institute on one page. Pick a date, request the seat, and we confirm it with the institute." crumbs={[['Home', '/'], ['Batch calendar']]}>
      <div className="wrap py-8">
        {stale && <p role="status" className="mb-4 rounded-md bg-accent-100 px-4 py-3 text-sm font-bold text-navy-900">That course is no longer listed, so every upcoming batch is shown.</p>}
        <form action="/batches" className="grid gap-4 rounded-lg border border-line bg-white p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-[2fr_1.2fr_1.2fr_auto] lg:items-end">
          {from && <input type="hidden" name="from" value={from} />}
          <label><span className={lbl}>Course</span><select name="course" defaultValue={group ?? picked[0]?.slug ?? ''} className={sel}><option value="">All courses</option>{group && <option value={group}>{picked.length} courses that fit your certificate</option>}{courses.map(([s, t]) => <option key={s} value={s}>{t}</option>)}</select></label>
          <label><span className={lbl}>City</span><select name="city" defaultValue={f.city ?? ''} className={sel}><option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label><span className={lbl}>Month</span><select name="month" defaultValue={f.month ?? ''} className={sel}><option value="">Any month</option>{months.map((m) => <option key={m} value={m}>{monthName(m)}</option>)}</select></label>
          <div className="flex gap-2"><button className="btn btn-primary flex-1">Show batches</button>{filtered && <a href={`/batches${tail}`} className="btn btn-ghost">Reset</a>}</div>
          <label className="flex items-center gap-2.5 text-sm font-semibold text-ink sm:col-span-2 lg:col-span-4"><input type="checkbox" name="available" value="1" defaultChecked={f.available} className="h-4 w-4 accent-ocean-500" />Only batches with seats left</label>
        </form>

        {group && <p className="mt-4 text-sm text-ink-muted"><b className="text-navy-900">Showing dates for:</b> {names.join(' · ')}. Not sure which one you need? Request any seat and we will confirm the right course with you before you pay.</p>}
        <p className="mb-2 mt-6 text-sm font-bold text-ink-muted">{list.length} upcoming batch{list.length === 1 ? '' : 'es'}</p>
        {list.length === 0 ? (
          <div className="rounded-lg border-2 border-dashed border-line-strong/60 bg-white px-6 py-12 text-center">
            <p className="font-bold text-navy-900">{names.length ? `No dates are listed yet for ${names.length === 1 ? names[0] : 'these courses'}${f.city || f.month || f.available ? ' with these filters' : ''}.` : filtered ? 'No batches match these filters.' : 'Batch dates are being added.'}</p>
            <p className="mt-1 text-sm text-ink-muted">{names.length ? 'Tell us when you need it and we will find a seat for you.' : 'Tell us the course and month you need and we will find a seat for you.'}</p>
            <div className="mt-4 flex justify-center gap-2">{filtered && <a href={`/batches${tail}`} className="btn btn-outline btn-sm">Clear filters</a>}<a href={askHref} className="btn btn-accent btn-sm">Ask us for a date</a></div>
          </div>
        ) : [...groups.entries()].map(([k, rows]) => (
          <section key={k} className="mt-6 first-of-type:mt-0">
            <h2 className="mb-3 text-lg font-extrabold text-navy-900">{monthName(k)}</h2>
            <ul className="grid gap-3">
              {rows.map((b) => {
                const o = b.offering;
                const full = b.seatsLeft <= 0;
                return (
                  <li key={b.id} className="grid items-center gap-4 rounded-lg border border-line bg-white p-4 shadow-sm transition hover:border-ocean-100 hover:shadow-md sm:grid-cols-[72px_1fr] lg:grid-cols-[72px_1fr_150px_170px]">
                    <div className="flex items-center gap-3 sm:block sm:rounded-md sm:bg-ocean-50 sm:py-2.5 sm:text-center">
                      <span className="text-2xl font-extrabold leading-7 text-navy-900 sm:block">{b.startDate.getDate()}</span>
                      <span className="text-xs font-bold uppercase tracking-[0.5px] text-ocean-600 sm:block">{b.startDate.toLocaleDateString('en-IN', { month: 'short' })} · {b.startDate.toLocaleDateString('en-IN', { weekday: 'short' })}</span>
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-[17px] font-bold leading-6 text-navy-900"><a href={`/courses/${o.course.slug}/${o.institute.slug}`} className="hover:text-ocean-600">{o.course.title}</a></h3>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] font-semibold text-ink-muted">
                        <span className="inline-flex items-center gap-2"><InstLogo i={o.institute} size={22} /><a href={`/institutes/${o.institute.slug}`} className="text-navy-900 hover:text-ocean-600">{o.institute.name}</a></span>
                        {o.institute.verified && <Verified />}
                        <span className="inline-flex items-center gap-1"><MapPin size={14} className="text-ocean-500" aria-hidden />{o.institute.city}</span>
                        <span className="inline-flex items-center gap-1"><Clock size={14} className="text-ocean-500" aria-hidden />{o.course.duration}</span>
                      </div>
                      {b.note && <p className="mt-1 text-[13px] text-ink-muted">{b.note}</p>}
                    </div>
                    <div className="sm:col-start-2 lg:col-start-auto lg:text-right">
                      <div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">Course fee</div>
                      <div className={`font-extrabold text-navy-900 ${o.fee == null ? 'text-base' : 'text-xl'}`}>{feeText(o.fee)}</div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:col-start-2 lg:col-start-auto lg:flex-col lg:items-stretch lg:text-center">
                      <span className="lg:self-center"><Seats left={b.seatsLeft} /></span>
                      {full ? <a href={`/enquire?type=COURSE&offering=${o.id}${from ? `&from=${from}` : ''}`} className="btn btn-outline btn-sm">Ask for next date</a>
                        : <a href={`/batches/${b.id}${tail}`} className="btn btn-accent btn-sm">Book this seat</a>}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        <p className="mt-6 text-xs leading-5 text-ink-muted">Dates, fees and seats come from the institutes and can change. A seat is yours only after we confirm it with the institute; do not pay anyone before that.</p>
      </div>
    </SitePage>
  );
}
