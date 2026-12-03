// Plain (server-renderable) admin form fields and layout pieces.
import type { ReactNode } from 'react';

export const inputCls = 'block w-full rounded-md border-2 border-line bg-white px-3 py-2 text-sm font-semibold text-navy-900 outline-none transition hover:border-line-strong focus:border-ocean-500 disabled:bg-surface-100';

export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-2xl font-extrabold tracking-[-0.5px] text-navy-900">{title}</h1>{sub && <p className="mt-1 text-sm text-ink-muted">{sub}</p>}</div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Card({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return <section className={`rounded-lg border border-line bg-white p-5 shadow-sm ${className}`}>{title && <h2 className="mb-4 text-base font-extrabold text-navy-900">{title}</h2>}{children}</section>;
}

export function Field({ label, hint, children, wide }: { label: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return <label className={`block ${wide ? 'sm:col-span-2' : ''}`}><span className="mb-1 block text-[13px] font-bold text-navy-900">{label}</span>{children}{hint && <span className="mt-1 block text-xs text-ink-muted">{hint}</span>}</label>;
}

export function Input({ label, hint, wide, ...p }: { label: string; hint?: string; wide?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <Field label={label + (p.required ? ' *' : '')} hint={hint} wide={wide}><input className={inputCls} {...p} /></Field>;
}

export function Textarea({ label, hint, wide = true, ...p }: { label: string; hint?: string; wide?: boolean } & React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <Field label={label + (p.required ? ' *' : '')} hint={hint} wide={wide}><textarea rows={4} className={inputCls} {...p} /></Field>;
}

export function Select({ label, hint, options, wide, ...p }: { label: string; hint?: string; wide?: boolean; options: (string | [string, string])[] } & React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <Field label={label + (p.required ? ' *' : '')} hint={hint} wide={wide}>
      <select className={inputCls} {...p}>{options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}</select>
    </Field>
  );
}

export function Check({ label, hint, ...p }: { label: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-line bg-surface-100 px-3 py-2.5">
      <input type="checkbox" className="mt-0.5 h-4 w-4 accent-ocean-500" {...p} />
      <span><span className="block text-sm font-bold text-navy-900">{label}</span>{hint && <span className="block text-xs text-ink-muted">{hint}</span>}</span>
    </label>
  );
}

export function Grid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
}

const badgeTone = {
  green: 'bg-success-bg text-success', red: 'bg-danger-bg text-danger', blue: 'bg-ocean-50 text-ocean-600',
  amber: 'bg-accent-100 text-[#8A5300]', grey: 'bg-surface-100 text-ink-muted border border-line', navy: 'bg-navy-900 text-white',
};
export function Badge({ tone = 'grey', children }: { tone?: keyof typeof badgeTone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${badgeTone[tone]}`}>{children}</span>;
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: string }) {
  const hasRows = Array.isArray(children) ? children.length > 0 : !!children;
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-white shadow-sm">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="bg-surface-100 text-xs uppercase tracking-[0.5px] text-ink-muted"><tr>{head.map((h) => <th key={h} className="px-4 py-3 font-bold">{h}</th>)}</tr></thead>
        <tbody className="divide-y divide-line">{hasRows ? children : <tr><td colSpan={head.length} className="px-4 py-10 text-center font-semibold text-ink-muted">{empty || 'Nothing here yet.'}</td></tr>}</tbody>
      </table>
    </div>
  );
}

export const btn = {
  primary: 'inline-flex h-10 items-center justify-center gap-2 rounded-md bg-ocean-500 px-4 text-sm font-bold text-white transition hover:bg-ocean-600 disabled:opacity-60',
  outline: 'inline-flex h-10 items-center justify-center gap-2 rounded-md border-2 border-ocean-500 bg-white px-4 text-sm font-bold text-ocean-600 transition hover:bg-ocean-50',
  danger: 'inline-flex h-10 items-center justify-center gap-2 rounded-md border-2 border-danger/30 bg-white px-4 text-sm font-bold text-danger transition hover:bg-danger-bg',
  small: 'inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-line bg-white px-3 text-xs font-bold text-navy-900 transition hover:border-ocean-500 hover:text-ocean-600',
};
