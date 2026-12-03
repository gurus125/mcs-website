'use client';
import { useRef, useState } from 'react';
import { Loader2, Trash2, Upload } from 'lucide-react';
import { MAX_DOCUMENT_BYTES } from '../config';
import { dlBtn, dlInput } from './controls';

/** Document type: the starting list, the user's own types, or a new one. */
export function CategoryPicker({ defaults, custom, value }: { defaults: string[]; custom: string[]; value?: string }) {
  const known = [...defaults, ...custom];
  const initial = value && !known.includes(value) ? '__new' : value ?? '';
  const [sel, setSel] = useState(initial);
  return (
    <div className="grid gap-2">
      <label className="block">
        <span className="mb-1.5 block text-sm font-bold text-dl-ink">Document type</span>
        <select name="category" required value={sel} onChange={(e) => setSel(e.target.value)} className={dlInput}>
          <option value="" disabled>Choose a type…</option>
          <optgroup label="Common documents">{defaults.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>
          {custom.length > 0 && <optgroup label="Your types">{custom.map((c) => <option key={c} value={c}>{c}</option>)}</optgroup>}
          <option value="__new">+ Add a new type…</option>
        </select>
      </label>
      {sel === '__new' && <input name="newCategory" required autoFocus defaultValue={initial === '__new' ? value : ''} placeholder="e.g. Yellow Fever Certificate" maxLength={60} className={dlInput} aria-label="New document type" />}
    </div>
  );
}

/** File chooser with name/size feedback and an early size check (the server checks again). */
export function FilePicker({ label = 'File', required = true }: { label?: string; required?: boolean }) {
  const [file, setFile] = useState<File | null>(null);
  const tooBig = !!file && file.size > MAX_DOCUMENT_BYTES;
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <span className="mb-1.5 block text-sm font-bold text-dl-ink">{label}</span>
      <label className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${tooBig ? 'border-dl-bad bg-dl-bad-bg' : file ? 'border-dl-primary bg-dl-soft' : 'border-dl-line bg-dl-bg hover:border-dl-primary'}`}>
        <Upload className="text-dl-primary" aria-hidden />
        {file
          ? <span className="max-w-full break-all text-sm font-bold text-dl-ink">{file.name} <span className="font-semibold text-dl-muted">({(file.size / 1024 / 1024).toFixed(1)} MB)</span></span>
          : <span className="text-sm font-bold text-dl-ink">Tap to choose a PDF or photo</span>}
        <span className="text-xs text-dl-muted">PDF, JPG or PNG · up to 10 MB</span>
        <input ref={ref} type="file" name="file" required={required} accept="application/pdf,image/jpeg,image/png,.pdf,.jpg,.jpeg,.png" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      {tooBig && <p className="mt-1.5 text-sm font-bold text-dl-bad">This file is larger than 10 MB. Please choose a smaller scan or photo.</p>}
    </div>
  );
}

export function DeleteDocButton({ action }: { action: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy} className={dlBtn.danger} onClick={async () => {
      if (!confirm('Delete this document? It will also be removed from any share links and collections. This cannot be undone.')) return;
      setBusy(true); try { await action(); } finally { setBusy(false); }
    }}>{busy ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <Trash2 size={18} aria-hidden />}Delete</button>
  );
}
