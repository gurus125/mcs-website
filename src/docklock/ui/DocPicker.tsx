'use client';
import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { STATUS_META, type DocStatus } from '../status';
import { dlInput } from './controls';

export type PickDoc = { id: string; name: string; category: string; status: DocStatus };

/** Checkbox list of the user's documents. Submits `documentIds` (one value per checked document). */
export function DocPicker({ docs, selected = [] }: { docs: PickDoc[]; selected?: string[] }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<Set<string>>(new Set(selected));
  const shown = useMemo(() => docs.filter((d) => (d.name + ' ' + d.category).toLowerCase().includes(q.toLowerCase())), [docs, q]);
  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const allShown = shown.length > 0 && shown.every((d) => sel.has(d.id));
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[200px] flex-1"><span className="sr-only">Search documents</span>
          <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dl-muted" aria-hidden />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your documents" className={`${dlInput} pl-10`} />
        </label>
        <button type="button" className="h-11 rounded-xl px-3 text-sm font-bold text-dl-primary hover:bg-dl-soft" onClick={() => setSel((s) => { const n = new Set(s); shown.forEach((d) => (allShown ? n.delete(d.id) : n.add(d.id))); return n; })}>
          {allShown ? 'Clear these' : 'Select all shown'}
        </button>
      </div>
      <p className="mb-2 text-sm font-bold text-dl-ink" aria-live="polite">{sel.size} selected</p>
      {[...sel].map((id) => <input key={id} type="hidden" name="documentIds" value={id} />)}
      <ul className="grid max-h-[420px] gap-2 overflow-y-auto pr-1">
        {shown.map((d) => (
          <li key={d.id}>
            <label className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3 transition ${sel.has(d.id) ? 'border-dl-primary bg-dl-soft' : 'border-dl-line bg-white hover:border-[#B9C8D6]'}`}>
              <input type="checkbox" checked={sel.has(d.id)} onChange={() => toggle(d.id)} className="h-5 w-5 shrink-0 accent-dl-primary" />
              <span className="min-w-0 flex-1"><span className="block truncate font-bold text-dl-ink">{d.name}</span><span className="block truncate text-xs text-dl-muted">{d.category}</span></span>
              <span className={`hidden whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-bold sm:inline ${STATUS_META[d.status].cls}`}>{STATUS_META[d.status].label}</span>
            </label>
          </li>
        ))}
        {shown.length === 0 && <li className="rounded-xl border border-dashed border-dl-line p-4 text-center text-sm text-dl-muted">No documents match.</li>}
      </ul>
    </div>
  );
}
