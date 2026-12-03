// Document validity status. Pure functions: used by the server and safe in the browser.
export type DocStatus = 'EXPIRED' | 'EXPIRING' | 'VALID' | 'NO_EXPIRY';

/** Today's calendar date as YYYY-MM-DD in the given IANA time zone (defaults to India). */
export function todayISO(tz = process.env.DOCKLOCK_TIMEZONE || 'Asia/Kolkata', now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Whole days from `fromISO` to `toISO` (both YYYY-MM-DD), negative if `toISO` is earlier. */
export function daysBetween(fromISO: string, toISO: string) {
  return Math.round((Date.parse(toISO + 'T00:00:00Z') - Date.parse(fromISO + 'T00:00:00Z')) / 86400_000);
}

/**
 * Expired: expiry date is before today. Expiring: today up to `warnDays` ahead (a document expiring
 * today is still valid today). Valid: further out. No expiry: no date given (never treated as expired).
 */
export function docStatus(expiryDate: string | null | undefined, today: string, warnDays = 90): DocStatus {
  if (!expiryDate) return 'NO_EXPIRY';
  const d = daysBetween(today, expiryDate);
  if (d < 0) return 'EXPIRED';
  if (d <= warnDays) return 'EXPIRING';
  return 'VALID';
}

export const STATUS_META: Record<DocStatus, { label: string; cls: string; dot: string }> = {
  VALID: { label: 'Valid', cls: 'bg-dl-ok-bg text-dl-ok', dot: 'bg-dl-ok' },
  EXPIRING: { label: 'Expiring soon', cls: 'bg-dl-warn-bg text-dl-warn', dot: 'bg-dl-warn' },
  EXPIRED: { label: 'Expired', cls: 'bg-dl-bad-bg text-dl-bad', dot: 'bg-dl-bad' },
  NO_EXPIRY: { label: 'No expiry date provided', cls: 'bg-dl-none-bg text-dl-none', dot: 'bg-dl-none' },
};
