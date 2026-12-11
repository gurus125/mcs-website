import type { Metadata } from 'next';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { Photo } from '@/components/Photo';
import { InstLogo, MtiTag, RatingBox, Verified } from '@/components/courses/ui';
import { listInstitutes } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Maritime training institutes in India', description: 'Browse verified Merchant Navy training institutes by city, with their courses, facilities and student reviews.' };

const sel = 'block w-full rounded-md border-2 border-line bg-white px-3 py-2.5 text-sm font-semibold text-navy-900 outline-none focus:border-ocean-500';

export default async function InstitutesPage({ searchParams: sp }: { searchParams: Record<string, string | undefined> }) {
  const [list, all] = await Promise.all([listInstitutes({ q: sp.q, city: sp.city, verified: sp.verified === '1' }), listInstitutes({})]);
  const cities = [...new Set(all.map((i) => i.city))].sort();
  return (
    <SitePage title="Training institutes" sub="Compare institutes across India's maritime hubs, then explore their courses and batches." crumbs={[['Home', '/'], ['Institutes']]}>
      <div className="wrap py-8">
        <form className="mb-6 grid gap-2 rounded-lg border border-line bg-white p-3 shadow-sm sm:grid-cols-[1.5fr_1fr_auto_auto]" role="search">
          <label className="relative"><span className="sr-only">Search institutes</span><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden /><input name="q" defaultValue={sp.q} placeholder="Search by name or city" className={`${sel} pl-10`} /></label>
          <label><span className="sr-only">City</span><select name="city" defaultValue={sp.city ?? ''} className={sel}><option value="">All cities</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="flex items-center gap-2 px-2 text-sm font-semibold"><input type="checkbox" name="verified" value="1" defaultChecked={sp.verified === '1'} className="h-4 w-4 accent-ocean-500" />Verified only</label>
          <button className="btn btn-primary btn-sm h-[46px]">Search</button>
        </form>
        <p className="mb-4 font-bold text-navy-900">{list.length} institute{list.length === 1 ? '' : 's'}</p>
        {list.length === 0 ? <p className="rounded-lg border-2 border-dashed border-line-strong/60 bg-white p-10 text-center text-ink-muted">{all.length === 0 ? <>Institutes are being added. <a href="/for-institutes" className="font-bold text-ocean-600">List your institute</a></> : <>No institutes match. <a href="/institutes" className="font-bold text-ocean-600">Clear filters</a></>}</p> : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((i) => (
              <li key={i.id} className="card group flex flex-col">
                <Photo src={i.coverUrl} alt="" className="h-[150px]" />
                <div className="relative -mt-8 flex flex-1 flex-col px-5 pb-5">
                  <div className="flex items-end justify-between"><span className="rounded-[18px] border-[3px] border-white bg-white shadow-sm"><InstLogo i={i} size={58} /></span>{i.verified && <Verified />}</div>
                  <h2 className="mt-3 text-xl font-bold leading-7 text-navy-900"><a href={`/institutes/${i.slug}`} className="hover:text-ocean-600">{i.name}</a></h2>
                  <span className="mb-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-muted"><MapPin size={14} className="text-ocean-500" aria-hidden />{i.city}, {i.state}</span>
                  {i.mtiNumber && <div className="mb-3"><MtiTag mti={i.mtiNumber} /></div>}
                  <div className="self-start"><RatingBox rating={i.rating} /></div>
                  {i.courses.length > 0 && <div className="mt-3 flex flex-wrap gap-1.5">{i.courses.slice(0, 5).map((c) => <span key={c} className="rounded-lg bg-surface-100 px-2.5 py-1 text-xs font-bold text-navy-900">{c}</span>)}{i.courses.length > 5 && <span className="px-1 py-1 text-xs font-bold text-ink-muted">+{i.courses.length - 5} more</span>}</div>}
                  <div className="mt-auto pt-4"><a href={`/institutes/${i.slug}`} className="btn btn-outline w-full">View Institute<ArrowRight size={16} aria-hidden /></a></div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <aside className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-line bg-white p-6 shadow-sm">
          <div><h2 className="text-lg font-extrabold text-navy-900">Run a maritime training institute?</h2><p className="mt-1 text-sm text-ink-muted">List your courses and batch dates free, and we send you seafarers ready to book.</p></div>
          <a href="/for-institutes" className="btn btn-outline">How it works<ArrowRight size={16} aria-hidden /></a>
        </aside>
      </div>
    </SitePage>
  );
}
