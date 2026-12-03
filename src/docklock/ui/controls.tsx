// Plain DockLock form controls (server-renderable).
import type { ReactNode } from 'react';

export const dlInput = 'block w-full rounded-xl border-2 border-dl-line bg-white px-3.5 py-2.5 text-[15px] font-semibold text-dl-ink outline-none transition placeholder:font-medium placeholder:text-dl-muted/80 hover:border-[#B9C8D6] focus:border-dl-primary disabled:bg-dl-bg';

export const dlBtn = {
  primary: 'inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-dl-primary px-5 text-[15px] font-bold text-white transition hover:bg-dl-hover disabled:opacity-60',
  secondary: 'inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-dl-line bg-white px-5 text-[15px] font-bold text-dl-ink transition hover:border-dl-primary hover:text-dl-primary',
  danger: 'inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-dl-bad/30 bg-white px-5 text-[15px] font-bold text-dl-bad transition hover:bg-dl-bad-bg disabled:opacity-60',
  link: 'font-bold text-dl-primary hover:text-dl-hover underline-offset-2 hover:underline',
};

export function DlField({ label, hint, optional, children }: { label: string; hint?: string; optional?: boolean; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 flex items-baseline gap-2 text-sm font-bold text-dl-ink">{label}{optional && <span className="text-xs font-semibold text-dl-muted">Optional</span>}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs leading-5 text-dl-muted">{hint}</span>}
    </label>
  );
}

export function DlInput({ label, hint, optional, ...p }: { label: string; hint?: string; optional?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <DlField label={label} hint={hint} optional={optional}><input className={dlInput} {...p} /></DlField>;
}

export function DlSelect({ label, hint, optional, options, ...p }: { label: string; hint?: string; optional?: boolean; options: readonly (readonly [string, string])[] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <DlField label={label} hint={hint} optional={optional}><select className={dlInput} {...p}>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></DlField>;
}

export function DlCard({ title, children, className = '', action }: { title?: string; children: ReactNode; className?: string; action?: ReactNode }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-dl-line bg-white p-5 sm:p-6 ${className}`}>
      {(title || action) && <div className="mb-4 flex items-center justify-between gap-3">{title && <h2 className="text-[17px] font-extrabold text-dl-ink">{title}</h2>}{action}</div>}
      {children}
    </section>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'ok' | 'bad' | 'warn'; children: ReactNode }) {
  const t = { info: 'bg-dl-soft text-dl-hover', ok: 'bg-dl-ok-bg text-dl-ok', bad: 'bg-dl-bad-bg text-dl-bad', warn: 'bg-dl-warn-bg text-dl-warn' }[tone];
  return <p role={tone === 'bad' ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm font-bold ${t}`}>{children}</p>;
}
