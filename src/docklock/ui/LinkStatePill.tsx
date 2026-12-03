import type { LinkState } from '../shareRules';
const M: Record<LinkState, [string, string]> = { ACTIVE: ['Active', 'bg-dl-ok-bg text-dl-ok'], EXPIRED: ['Expired', 'bg-dl-none-bg text-dl-none'], REVOKED: ['Turned off', 'bg-dl-bad-bg text-dl-bad'] };
export function LinkStatePill({ state }: { state: LinkState }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${M[state][1]}`}>{M[state][0]}</span>;
}
export const fmtDateTime = (d: Date | null | undefined) => d ? d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: process.env.DOCKLOCK_TIMEZONE || 'Asia/Kolkata' }) : '';
