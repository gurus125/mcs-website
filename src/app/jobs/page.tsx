import type { Metadata } from 'next';
import { Building2, Clock, Flag, Flame, MapPin, Search, Ship, Waves } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { Verified } from '@/components/courses/ui';
import { NoJobsYet } from '@/components/Sections2';
import { jobFilterOptions, listJobs } from '@/lib/catalog';
import { timeAgo } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Maritime jobs: offshore and onshore', description: 'Offshore and onshore Merchant Navy jobs with verified employers: rank, vessel, rotation and salary stated up front.' };

const sel = 'block w-full rounded-md border-2 border-line bg-white px-3 py-2.5 text-sm font-semibold text-navy-900 outline-none focus:border-ocean-500';

export default async function JobsPage({ searchParams: sp }: { searchParams: Record<string, string | undefined> }) {
  const sector = sp.sector === 'OFFSHORE' || sp.sector === 'ONSHORE' ? sp.sector : '';
  const [jobs, opts] = await Promise.all([listJobs({ q: sp.q, sector, vessel: sp.vessel, contract: sp.contract }), jobFilterOptions()]);
  const tabUrl = (s: string) => { const p = new URLSearchParams(Object.entries({ ...sp, sector: s }).filter(([, v]) => v) as [string, string][]); return `/jobs?${p}`; };
  return (
    <SitePage title="Maritime jobs, offshore and onshore" sub="Rigs, support vessels and shore offices. Apply directly, with certificates and rotations clear up front." crumbs={[['Home', '/'], ['Jobs']]}>
      <div className="wrap py-8">
        <form className="mb-4 grid gap-2 rounded-lg border border-line bg-white p-3 shadow-sm sm:grid-cols-[1.6fr_1fr_1fr_auto]" role="search">
          {sector && <input type="hidden" name="sector" value={sector} />}
          <label className="relative"><span className="sr-only">Job title, rank or company</span><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" aria-hidden /><input name="q" defaultValue={sp.q} placeholder="Job title, rank, company or certificate" className={`${sel} pl-10`} /></label>
          <label><span className="sr-only">Vessel type</span><select name="vessel" defaultValue={sp.vessel ?? ''} className={sel}><option value="">Any vessel</option>{opts.vessels.map((v) => <option key={v}>{v}</option>)}</select></label>
          <label><span className="sr-only">Contract</span><select name="contract" defaultValue={sp.contract ?? ''} className={sel}><option value="">Any contract</option>{opts.contracts.map((v) => <option key={v}>{v}</option>)}</select></label>
          <button className="btn btn-accent btn-sm h-[46px]">Search Jobs</button>
        </form>
        <nav className="mb-6 flex gap-2 rounded-lg border border-line bg-white p-1.5 shadow-sm" aria-label="Sector">
          {([['', 'All jobs', opts.counts.ALL], ['OFFSHORE', 'Offshore', opts.counts.OFFSHORE], ['ONSHORE', 'Onshore', opts.counts.ONSHORE]] as const).map(([k, l, n]) => (
            <a key={l} href={tabUrl(k)} aria-current={sector === k ? 'true' : undefined} className={`flex flex-1 items-center justify-center gap-2 rounded-md py-2.5 text-sm font-bold transition ${sector === k ? 'bg-navy-900 text-white' : 'text-ink-muted hover:bg-surface-100'}`}>{l}<span className={`rounded-full px-2 text-xs ${sector === k ? 'bg-accent-500 text-navy-900' : 'bg-ocean-50 text-ocean-600'}`}>{n}</span></a>
          ))}
        </nav>
        <p className="mb-4 font-bold text-navy-900">{jobs.length} job{jobs.length === 1 ? '' : 's'}</p>
        {jobs.length === 0 ? (opts.counts.ALL === 0 ? <NoJobsYet /> : <p className="rounded-lg border-2 border-dashed border-line-strong/60 bg-white p-10 text-center text-ink-muted">No open jobs match. <a href="/jobs" className="font-bold text-ocean-600">See all jobs</a></p>) : (
          <ul className="grid gap-4">
            {jobs.map((j) => { const off = j.sector === 'OFFSHORE'; return (
              <li key={j.id} className="grid overflow-hidden rounded-lg border border-line bg-white shadow-sm transition hover:border-ocean-100 hover:shadow-md md:grid-cols-[1fr_240px]">
                <div className="flex min-w-0 flex-col gap-2.5 p-5">
                  <div className="flex flex-wrap items-center gap-2"><b className="text-sm text-navy-900">{j.company}</b>{j.verified && <Verified label="Verified employer" />}</div>
                  <h2 className="text-xl font-bold leading-7 text-navy-900"><a href={`/jobs/${j.slug}`} className="hover:text-ocean-600">{j.title}</a></h2>
                  <div className="flex flex-wrap gap-2"><span className={`pill ${off ? 'bg-navy-900 text-white' : 'bg-ocean-50 text-ocean-600'}`}>{off ? <Waves size={13} aria-hidden /> : <Building2 size={13} aria-hidden />}{off ? 'Offshore' : 'Onshore'}</span>{j.urgent && <span className="pill bg-accent-500 text-navy-900"><Flame size={13} aria-hidden />Urgent hiring</span>}{j.contractType && <span className="pill border border-line-strong bg-surface-100 text-ink-muted">{j.contractType}</span>}</div>
                  <div className="flex flex-wrap gap-x-3.5 gap-y-1.5 text-[13px] font-semibold text-ink-muted"><span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-ocean-500" aria-hidden />{j.location}</span>{j.vessel && <span className="inline-flex items-center gap-1.5"><Ship size={14} className="text-ocean-500" aria-hidden />{j.vessel}</span>}{j.flag && <span className="inline-flex items-center gap-1.5"><Flag size={14} className="text-ocean-500" aria-hidden />Flag: {j.flag}</span>}{j.rotation && <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-ocean-500" aria-hidden />{j.rotation}</span>}</div>
                  {j.certificates.length > 0 && <div className="flex flex-wrap gap-1.5">{j.certificates.map((c) => <span key={c} className="rounded-lg bg-surface-100 px-2.5 py-1 text-xs font-bold text-navy-900">{c}</span>)}</div>}
                </div>
                <div className="flex flex-row items-center justify-between gap-3 border-t border-line p-5 md:flex-col md:items-end md:border-l md:border-t-0 md:text-right">
                  <div>{j.salary && <><div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">Salary</div><div className="text-lg font-extrabold text-navy-900">{j.salary}</div></>}<div className="text-xs text-ink-muted">Posted {timeAgo(j.createdAt)}</div></div>
                  <a href={`/jobs/${j.slug}`} className="btn btn-accent btn-sm">View &amp; Apply</a>
                </div>
              </li>); })}
          </ul>
        )}
      </div>
    </SitePage>
  );
}
