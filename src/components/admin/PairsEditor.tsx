'use client';
import { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { btn, inputCls } from './fields';

type Pair = { title: string; text: string };

/** Editable list of title + text rows (services, FAQs, steps). Submits JSON in a hidden field. */
export function PairsEditor({ name, initial, titleLabel = 'Title', textLabel = 'Text' }: { name: string; initial: Pair[]; titleLabel?: string; textLabel?: string }) {
  const [rows, setRows] = useState<Pair[]>(initial);
  const set = (i: number, k: keyof Pair, v: string) => setRows((r) => r.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  const move = (i: number, d: number) => setRows((r) => { const n = [...r]; const j = i + d; if (j < 0 || j >= n.length) return r; [n[i], n[j]] = [n[j], n[i]]; return n; });
  return (
    <div className="grid gap-3">
      <input type="hidden" name={name} value={JSON.stringify(rows.filter((r) => r.title.trim()))} />
      {rows.map((r, i) => (
        <div key={i} className="grid gap-2 rounded-md border border-line bg-surface-100 p-3">
          <div className="flex gap-2">
            <input aria-label={`${titleLabel} ${i + 1}`} value={r.title} onChange={(e) => set(i, 'title', e.target.value)} placeholder={titleLabel} maxLength={150} className={`${inputCls} font-bold`} />
            <button type="button" className={btn.small} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={14} /></button>
            <button type="button" className={btn.small} onClick={() => move(i, 1)} disabled={i === rows.length - 1} aria-label="Move down"><ArrowDown size={14} /></button>
            <button type="button" className={btn.small} onClick={() => setRows((x) => x.filter((_, j) => j !== i))} aria-label="Remove"><Trash2 size={14} /></button>
          </div>
          <textarea aria-label={`${textLabel} ${i + 1}`} value={r.text} onChange={(e) => set(i, 'text', e.target.value)} placeholder={textLabel} rows={2} maxLength={1000} className={inputCls} />
        </div>
      ))}
      <button type="button" className={`${btn.small} justify-self-start`} onClick={() => setRows((x) => [...x, { title: '', text: '' }])}><Plus size={14} aria-hidden />Add row</button>
    </div>
  );
}
