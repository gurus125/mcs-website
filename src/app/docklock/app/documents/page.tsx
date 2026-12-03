import type { Metadata } from 'next';
import { FileImage, FileText, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { categoriesFor, countDocuments, listDocuments, type ListFilters } from '@/docklock/server/documents';
import { Notice, dlBtn, dlInput } from '@/docklock/ui/controls';
import { StatusPill, fmtDay } from '@/docklock/ui/StatusPill';
import { STATUS_META, type DocStatus } from '@/docklock/status';

export const metadata: Metadata = { title: 'My Documents · DockLock' };

type SP = { q?: string; category?: string; status?: string; sort?: string; deleted?: string };
const STATUSES = Object.keys(STATUS_META) as DocStatus[];
const SORTS = [['newest', 'Newest upload'], ['oldest', 'Oldest upload'], ['expiry', 'Expiry date (soonest)'], ['name', 'Name (A–Z)']] as const;

export default async function DocumentsPage({ searchParams }: { searchParams: SP }) {
  const me = await requireSeafarer();
  const f: ListFilters = {
    q: (searchParams.q ?? '').slice(0, 100),
    category: searchParams.category ?? '',
    status: STATUSES.includes(searchParams.status as DocStatus) ? (searchParams.status as DocStatus) : '',
    sort: SORTS.some(([k]) => k === searchParams.sort) ? (searchParams.sort as ListFilters['sort']) : 'newest',
  };
  const [docs, total, cats] = await Promise.all([listDocuments(me.id, f, me.profile!.expiryWarningDays), countDocuments(me.id), categoriesFor(me.id)]);
  const filtered = !!(f.q || f.category || f.status);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">My Documents</h1><p className="text-dl-muted">{total} document{total === 1 ? '' : 's'} in your wallet</p></div>
        <a href="/docklock/app/documents/new" className={dlBtn.primary}><Plus size={20} aria-hidden />Upload Document</a>
      </div>
      {searchParams.deleted && <div className="mb-4"><Notice tone="ok">Document deleted.</Notice></div>}

      {total > 0 && (
        <form className="mb-5 grid grid-cols-2 gap-2 rounded-2xl border border-dl-line bg-white p-3 lg:grid-cols-[1.4fr_1fr_1fr_1fr_auto]" role="search">
          <label className="relative col-span-2 block lg:col-span-1"><span className="sr-only">Search by name</span><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dl-muted" aria-hidden />
            <input name="q" defaultValue={f.q} placeholder="Search by name" className={`${dlInput} pl-10`} /></label>
          <label><span className="sr-only">Document type</span><select name="category" defaultValue={f.category} className={dlInput}>
            <option value="">All types</option>{[...cats.defaults, ...cats.custom].map((c) => <option key={c} value={c}>{c}</option>)}</select></label>
          <label><span className="sr-only">Status</span><select name="status" defaultValue={f.status} className={dlInput}>
            <option value="">All statuses</option>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_META[s].label}</option>)}</select></label>
          <label><span className="sr-only">Sort</span><select name="sort" defaultValue={f.sort} className={dlInput}>{SORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
          <button className={`${dlBtn.secondary} h-[48px]`}><SlidersHorizontal size={18} aria-hidden />Apply</button>
        </form>
      )}

      {total === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-dl-line bg-white px-6 py-14 text-center">
          <h2 className="text-lg font-extrabold text-dl-ink">Your wallet is empty</h2>
          <p className="mx-auto mt-1 max-w-[420px] text-sm text-dl-muted">Start with the documents you send most often: CDC, passport, INDOS, COC and medical certificate.</p>
          <a href="/docklock/app/documents/new" className={`${dlBtn.primary} mt-5`}><Plus size={20} aria-hidden />Upload your first document</a>
        </div>
      ) : docs.length === 0 ? (
        <div className="rounded-2xl border border-dl-line bg-white px-6 py-10 text-center text-sm font-semibold text-dl-muted">No documents match these filters. <a href="/docklock/app/documents" className={dlBtn.link}>Clear filters</a></div>
      ) : (
        <>
          {filtered && <p className="mb-3 text-sm text-dl-muted">{docs.length} result{docs.length === 1 ? '' : 's'} · <a href="/docklock/app/documents" className={dlBtn.link}>Clear filters</a></p>}
          <ul className="grid gap-3">
            {docs.map((d) => {
              const Icon = d.mimeType === 'application/pdf' ? FileText : FileImage;
              return (
                <li key={d.id}>
                  <a href={`/docklock/app/documents/${d.id}`} className="flex items-center gap-4 rounded-2xl border border-dl-line bg-white p-4 transition hover:border-dl-primary hover:shadow-sm">
                    <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-dl-soft text-dl-primary"><Icon size={24} aria-hidden /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-extrabold text-dl-ink">{d.name}</span>
                      <span className="block truncate text-sm text-dl-muted">{d.category}{d.documentNumber ? ` · ${d.documentNumber}` : ''}</span>
                      <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold text-dl-muted sm:hidden"><StatusPill status={d.status} />{d.expiryDate && `Expires ${fmtDay(d.expiryDate)}`}</span>
                    </span>
                    <span className="hidden shrink-0 flex-col items-end gap-1 text-right sm:flex">
                      <StatusPill status={d.status} />
                      <span className="text-xs font-semibold text-dl-muted">{d.expiryDate ? `Expires ${fmtDay(d.expiryDate)}` : 'No expiry date provided'}</span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </>
  );
}
