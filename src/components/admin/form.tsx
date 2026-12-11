'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { btn, inputCls } from './fields';

export type ActionState = { error?: string; ok?: string } | null;
type Action = (prev: ActionState, fd: FormData) => Promise<ActionState>;

/** A form bound to a server action, showing its error or success message. */
export function ActionForm({ action, children, className = 'grid gap-4' }: { action: Action; children: ReactNode; className?: string }) {
  const [state, run] = useFormState<ActionState, FormData>(action, null);
  return (
    <form action={run} className={className}>
      {children}
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      {state?.ok && <p role="status" className="rounded-md bg-success-bg px-4 py-3 text-sm font-bold text-success">{state.ok}</p>}
    </form>
  );
}

export function SubmitButton({ children = 'Save', className = btn.primary }: { children?: ReactNode; className?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className}>{pending && <Loader2 size={16} className="animate-spin" aria-hidden />}{children}</button>;
}

/** Button that asks for confirmation, then runs a server action (e.g. delete). */
export function ConfirmButton({ action, label = 'Delete', confirmText = 'Delete this item? This cannot be undone.', className = btn.danger }: { action: () => Promise<unknown>; label?: string; confirmText?: string; className?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" disabled={busy} className={className} onClick={async () => { if (!confirm(confirmText)) return; setBusy(true); try { await action(); } finally { setBusy(false); } }}>
      {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Trash2 size={14} aria-hidden />}{label}
    </button>
  );
}

/** Upload a photo (JPG/PNG/WebP, max 5 MB) or paste an image URL. Submits as a hidden field. */
export function ImageField({ name, label, defaultValue, hint, endpoint = '/api/admin/upload' }: { name: string; label: string; defaultValue?: string | null; hint?: string; endpoint?: string }) {
  const [url, setUrl] = useState(defaultValue ?? '');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => setUrl(defaultValue ?? ''), [defaultValue]);

  async function upload(f: File) {
    setErr(''); setBusy(true);
    try {
      const fd = new FormData(); fd.append('file', f);
      const res = await fetch(endpoint, { method: 'POST', body: fd });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'Upload failed');
      setUrl(j.url);
    } catch (e) { setErr((e as Error).message); } finally { setBusy(false); if (fileRef.current) fileRef.current.value = ''; }
  }

  return (
    <div className="sm:col-span-2">
      <span className="mb-1 block text-[13px] font-bold text-navy-900">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div className="flex flex-wrap items-start gap-3">
        <div className="relative grid h-24 w-36 place-items-center overflow-hidden rounded-md border-2 border-dashed border-line-strong/60 bg-surface-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url ? <img src={url} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <ImagePlus className="text-ink-muted" aria-hidden />}
          {busy && <div className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="animate-spin text-ocean-500" /></div>}
        </div>
        <div className="grid min-w-[240px] flex-1 gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btn.small} onClick={() => fileRef.current?.click()}><ImagePlus size={14} aria-hidden />Upload photo</button>
            {url && <button type="button" className={btn.small} onClick={() => setUrl('')}><X size={14} aria-hidden />Remove</button>}
          </div>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
          <input className={inputCls} placeholder="…or paste an image URL (https://…)" value={url} onChange={(e) => setUrl(e.target.value.trim())} />
          {(err || hint) && <span className={`text-xs ${err ? 'font-bold text-danger' : 'text-ink-muted'}`}>{err || hint}</span>}
        </div>
      </div>
    </div>
  );
}
