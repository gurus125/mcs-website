import type { Metadata } from 'next';
import { CalendarDays, Clock, MapPin, SlidersHorizontal, Building2 } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { SearchPanel } from '@/components/SearchPanel';
import { Photo } from '@/components/Photo';
import { CompareToggle, CompareTray } from '@/components/courses/CompareTray';
import { InstLogo, RatingBox, Seats, Verified } from '@/components/courses/ui';
import { BUDGETS, SORTS, filterOptions, searchOfferings, type CourseFilters } from '@/lib/catalog';
import { feeText, fmtDate, inr } from '@/lib/utils';

export const dynamic = 'force-dynamic';
type SP = Record<string, string | undefined>;

export async function generateMetadata({ searchParams }: { searchParams: SP }): Promise<Metadata> {
  const what = searchParams.q || 'Merchant Navy courses';
  return { title: `${what}${searchParams.city ? ` in ${searchParams.city}` : ''} · Compare institutes and fees`, description: 'Compare maritime courses across India by fee, batch date, city and verified institutes.' };
}

const chk = 'flex items-center gap-2.5 py-1.5 text-sm font-semibold text-ink';
const sel = 'block w-full rounded-md border-2 border-line bg-white px-3 py-2 text-sm font-semibold text-navy-900 outline-none focus:border-ocean-500';

export default async function CoursesPage({ searchParams: sp }: { searchParams: SP }) {
  const f: CourseFilters = {
    q: sp.q?.slice(0, 80), course: sp.course, city: sp.city, category: sp.category, month: sp.month,
    maxFee: Number(sp.maxFee) || undefined, verified: sp.verified === '1', available: sp.available === '1', minRating: Number(sp.minRating) || undefined, sort: sp.sort,
  };
  const [list, opts] = await Promise.all([searchOfferings(f), filterOptions()]);
  const PER_PAGE = 20;
  const pages = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.floor(Number(sp.page)) || 1));
  const shown = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const filtered = Boolean(f.q || f.course || f.city || f.category || f.month || f.maxFee || f.verified || f.available || f.minRating);
  const courseName = f.course ? opts.courses.find(([s]) => s === f.course)?.[1] : undefined;
  const qs = (patch: SP) => { const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]); return `/courses?${p}`; };
  const summary = [courseName || f.q || 'All courses', f.city || 'Anywhere in India', f.month ? new Date(f.month + '-01').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : 'Any batch date'];
  return (
    <SitePage title={`${list.length} course${list.length === 1 ? '' : 's'} found`} sub={summary.join(' · ')} crumbs={[['Home', '/'], ['Courses']]}
      headerExtra={<details className="group mt-5"><summary className="btn btn-accent btn-sm cursor-pointer list-none"><SlidersHorizontal size={16} aria-hidden />Modify Search</summary><div className="mt-4"><SearchPanel compact cities={opts.cities} values={{ q: f.q, city: f.city, month: f.month, maxFee: sp.maxFee }} /></div></details>}>
      <div className="wrap grid gap-8 py-8 lg:grid-cols-[272px_1fr]">
        <details className="group rounded-lg border border-line bg-white shadow-sm lg:self-start [&[open]>summary_span]:rotate-180" open>
          <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-4 font-extrabold text-navy-900 lg:pointer-events-none">Filter by <span className="lg:hidden" aria-hidden>▾</span></summary>
          <form action="/courses" className="grid gap-5 border-t border-line p-5">
            {f.q && <input type="hidden" name="q" value={f.q} />}
            {f.month && <input type="hidden" name="month" value={f.month} />}
            {sp.sort && <input type="hidden" name="sort" value={sp.sort} />}
            <label><span className="mb-1.5 block text-sm font-bold text-navy-900">Course</span><select name="course" defaultValue={f.course ?? ''} className={sel}><option value="">All courses</option>{opts.courses.map(([s, t]) => <option key={s} value={s}>{t}</option>)}</select></label>
            <label><span className="mb-1.5 block text-sm font-bold text-navy-900">Category</span><select name="category" defaultValue={f.category ?? ''} className={sel}><option value="">All categories</option>{opts.categories.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="mb-1.5 block text-sm font-bold text-navy-900">City</span><select name="city" defaultValue={f.city ?? ''} className={sel}><option value="">All cities</option>{opts.cities.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label><span className="mb-1.5 block text-sm font-bold text-navy-900">Budget</span><select name="maxFee" defaultValue={sp.maxFee ?? ''} className={sel}>{BUDGETS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
            <label><span className="mb-1.5 block text-sm font-bold text-navy-900">Institute rating</span><select name="minRating" defaultValue={sp.minRating ?? ''} className={sel}><option value="">Any rating</option><option value="4.5">4.5 and above</option><option value="4">4.0 and above</option><option value="3.5">3.5 and above</option></select></label>
            <fieldset className="grid"><legend className="mb-1 text-sm font-bold text-navy-900">Trust & availability</legend>
              <label className={chk}><input type="checkbox" name="verified" value="1" defaultChecked={f.verified} className="h-4 w-4 accent-ocean-500" />Verified institutes only</label>
              <label className={chk}><input type="checkbox" name="available" value="1" defaultChecked={f.available} className="h-4 w-4 accent-ocean-500" />Seats available in an upcoming batch</label>
            </fieldset>
            <div className="flex gap-2"><button className="btn btn-primary btn-sm flex-1">Apply filters</button><a href="/courses" className="btn btn-ghost btn-sm">Reset</a></div>
          </form>
        </details>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold text-navy-900">{list.length} result{list.length === 1 ? '' : 's'}</h2>
            <nav aria-label="Sort" className="flex max-w-full gap-1 overflow-x-auto rounded-full border border-line bg-white p-1">
              {SORTS.map(([k, l]) => <a key={k} href={qs({ sort: k, page: '' })} aria-current={(sp.sort ?? 'recommended') === k ? 'true' : undefined} className={`whitespace-nowrap rounded-full px-3.5 py-2 text-[13px] font-bold transition ${(sp.sort ?? 'recommended') === k ? 'bg-navy-900 text-white' : 'text-ink-muted hover:bg-surface-100 hover:text-navy-900'}`}>{l}</a>)}
            </nav>
          </div>
          {list.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed border-line-strong/60 bg-white px-6 py-12 text-center">
              <p className="font-bold text-navy-900">{filtered ? 'No courses match these filters.' : 'Courses and institutes are being added.'}</p>
              <p className="mt-1 text-sm text-ink-muted">{filtered ? 'Try another city or budget, or tell us what you need and we will find it.' : 'Tell us which course you need and we will help you find a seat.'}</p>
              <div className="mt-4 flex justify-center gap-2">{filtered && <a href="/courses" className="btn btn-outline btn-sm">Clear filters</a>}<a href={`/enquire?type=COURSE${f.q ? `&q=${encodeURIComponent(f.q)}` : ''}`} className="btn btn-accent btn-sm">Ask us</a></div>
            </div>
          ) : (
            <ul className="grid gap-4">
              {shown.map((o) => {
                const href = `/courses/${o.course.slug}/${o.institute.slug}`;
                return (
                  <li key={o.id} className="group grid overflow-hidden rounded-lg border border-line bg-white shadow-sm transition hover:border-ocean-100 hover:shadow-md md:grid-cols-[220px_1fr] xl:grid-cols-[240px_1fr_220px]">
                    <a href={href} className="block" tabIndex={-1} aria-hidden><Photo src={o.institute.coverUrl || o.course.imageUrl} alt="" className="h-44 md:h-full md:min-h-[200px]" /></a>
                    <div className="flex min-w-0 flex-col gap-2.5 p-5">
                      <div className="flex flex-wrap items-center gap-2.5"><InstLogo i={o.institute} size={32} /><a href={`/institutes/${o.institute.slug}`} className="text-sm font-bold text-navy-900 hover:text-ocean-600">{o.institute.name}</a>{o.institute.verified && <Verified />}</div>
                      <h3 className="text-xl font-bold leading-7 text-navy-900"><a href={href} className="hover:text-ocean-600">{o.course.title}</a></h3>
                      <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[13px] font-semibold text-ink-muted">
                        <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-ocean-500" aria-hidden />{o.institute.city}, {o.institute.state}</span>
                        <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-ocean-500" aria-hidden />{o.course.duration}</span>
                        {o.mode && <span className="inline-flex items-center gap-1.5"><Building2 size={14} className="text-ocean-500" aria-hidden />{o.mode}</span>}
                      </div>
                      <p className="line-clamp-2 text-sm leading-[22px] text-ink-muted">{o.description || o.course.summary}</p>
                      <div className="mt-auto flex flex-wrap items-center gap-3 border-t border-dashed border-line pt-2.5 text-[13px] font-bold text-navy-900">
                        <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} className="text-ocean-500" aria-hidden />{o.next ? `Next batch: ${fmtDate(o.next.startDate)}` : 'Next batch: to be announced'}</span>
                        {o.next && <Seats left={o.next.seatsLeft} />}
                      </div>
                    </div>
                    <div className="flex flex-col justify-between gap-4 border-t border-line p-5 md:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0 xl:text-right">
                      <div className="xl:self-end"><RatingBox rating={o.rating} /></div>
                      <div><div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">Course fee</div>{o.fee == null ? <div className="text-lg font-extrabold text-navy-900">Fee on request</div> : <div className="text-2xl font-extrabold tracking-[-0.4px] text-navy-900">{feeText(o.fee)}</div>}{o.feeNote && <div className="text-xs text-ink-muted">{o.feeNote}</div>}{o.fee != null && o.feeSource && <div className="text-xs text-ink-muted">As published by the institute</div>}</div>
                      <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-1">
                        <a href={`/enquire?type=COURSE&offering=${o.id}`} className="btn btn-accent btn-sm">Enquire Now</a>
                        <a href={href} className="btn btn-outline btn-sm">View Details</a>
                        <CompareToggle id={o.id} label={`${o.course.code} · ${o.institute.city}`} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          {pages > 1 && (
            <nav aria-label="Result pages" className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-ink-muted">Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, list.length)} of {list.length}</span>
              <div className="flex flex-wrap gap-1.5">
                {page > 1 && <a href={qs({ page: String(page - 1) })} className="btn btn-outline btn-sm">← Previous</a>}
                {Array.from({ length: pages }, (_, k) => k + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1).map((n, k, arr) => (
                  <span key={n} className="flex gap-1.5">
                    {k > 0 && n - arr[k - 1] > 1 && <span className="self-center px-1 text-ink-muted">…</span>}
                    <a href={qs({ page: String(n) })} aria-current={n === page ? 'page' : undefined} className={`btn btn-sm ${n === page ? 'btn-primary' : 'btn-outline'}`}>{n}</a>
                  </span>))}
                {page < pages && <a href={qs({ page: String(page + 1) })} className="btn btn-outline btn-sm">Next →</a>}
              </div>
            </nav>
          )}
          <CompareTray />
        </div>
      </div>
    </SitePage>
  );
}
