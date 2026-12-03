'use client';
import { useEffect, useState } from 'react';
import { Check, Scale, X } from 'lucide-react';

type Item = { id: string; label: string };
const KEY = 'mcs-compare';
const MAX = 4;
const read = (): Item[] => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.slice(0, MAX) : []; } catch { return []; } };
const write = (v: Item[]) => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch { /* storage unavailable */ } window.dispatchEvent(new Event('mcs-compare')); };

function useCompare() {
  const [items, setItems] = useState<Item[]>([]);
  useEffect(() => { const sync = () => setItems(read()); sync(); window.addEventListener('mcs-compare', sync); window.addEventListener('storage', sync); return () => { window.removeEventListener('mcs-compare', sync); window.removeEventListener('storage', sync); }; }, []);
  return items;
}

/** "Compare" toggle on a course card. Up to 4 courses, remembered on this device. */
export function CompareToggle({ id, label, full = false }: { id: string; label: string; full?: boolean }) {
  const items = useCompare();
  const on = items.some((i) => i.id === id);
  const disabled = !on && items.length >= MAX;
  return (
    <button type="button" aria-pressed={on} disabled={disabled} title={disabled ? 'You can compare up to 4 courses' : undefined}
      onClick={() => write(on ? read().filter((i) => i.id !== id) : [...read(), { id, label }].slice(0, MAX))}
      className={`inline-flex h-[38px] items-center justify-center gap-2 rounded-[10px] border-2 px-3.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${full ? 'w-full' : ''} ${on ? 'border-ocean-500 bg-ocean-50 text-ocean-600' : 'border-line bg-white text-navy-900 hover:border-ocean-500 hover:text-ocean-600'}`}>
      {on ? <Check size={16} aria-hidden /> : <Scale size={16} aria-hidden />}{on ? 'Added to compare' : 'Compare'}
    </button>
  );
}

/** Sticky bar listing the selected courses with a Compare button. */
export function CompareTray() {
  const items = useCompare();
  if (items.length === 0) return null;
  return (
    <div className="on-dark sticky bottom-4 z-20 mt-6 flex flex-col gap-3 rounded-lg bg-navy-900 p-3 pl-5 text-white shadow-lg sm:flex-row sm:items-center sm:justify-between" role="region" aria-label="Compare tray">
      <div className="flex flex-wrap items-center gap-2">
        <b className="text-sm">Compare ({items.length}/{MAX})</b>
        {items.map((i) => (
          <span key={i.id} className="inline-flex max-w-[220px] items-center gap-1.5 rounded-full bg-navy-800 py-1.5 pl-3 pr-1.5 text-xs font-bold">
            <span className="truncate">{i.label}</span>
            <button type="button" aria-label={`Remove ${i.label}`} onClick={() => write(read().filter((x) => x.id !== i.id))} className="grid h-5 w-5 place-items-center rounded-full text-on-navy-muted hover:text-white"><X size={13} /></button>
          </span>
        ))}
      </div>
      <a href={items.length >= 2 ? `/courses/compare?ids=${items.map((i) => i.id).join(',')}` : undefined} aria-disabled={items.length < 2}
        className={`btn btn-accent btn-sm shrink-0 ${items.length < 2 ? 'pointer-events-none opacity-60' : ''}`}>{items.length < 2 ? 'Add one more to compare' : 'Compare courses'}</a>
    </div>
  );
}

/** Used on the compare page to remove one course. */
export function RemoveFromCompare({ id, nextIds }: { id: string; nextIds: string[] }) {
  return <a href={nextIds.length ? `/courses/compare?ids=${nextIds.join(',')}` : '/courses'} onClick={() => write(read().filter((x) => x.id !== id))} aria-label="Remove from comparison" className="grid h-8 w-8 place-items-center rounded-full bg-navy-900/75 text-white hover:bg-navy-900"><X size={16} /></a>;
}
