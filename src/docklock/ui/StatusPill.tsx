import { STATUS_META, type DocStatus } from '../status';

export function StatusPill({ status }: { status: DocStatus }) {
  const m = STATUS_META[status];
  return <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${m.cls}`}><i className={`h-2 w-2 rounded-full ${m.dot}`} aria-hidden />{m.label}</span>;
}

export const fmtDay = (iso: string | null | undefined) =>
  iso ? new Date(iso + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : '';

export const fmtSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
