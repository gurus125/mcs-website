export const inr = (n: number) => '₹' + Number(n).toLocaleString('en-IN');
/** A course fee, or "Fee on request" when the institute has not published one (we never guess). */
/** A website as typed ("hoon.co.in") turned into a safe absolute link; null if it is not a web address. */
export const webHref = (w: string | null | undefined) => {
  if (!w) return null;
  try { const u = new URL(/^https?:\/\//i.test(w) ? w : `https://${w}`); return /^https?:$/.test(u.protocol) ? u.href : null; } catch { return null; }
};
export const feeText = (n: number | null | undefined) => (n == null ? 'Fee on request' : inr(n));

export const fmtDate = (d: Date | number | null | undefined) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

export function slugify(s: string) {
  return s.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item';
}

export function initials(s: string) {
  return s.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w) && !/^(of|and|the|&)$/i.test(w)).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || 'MC';
}

export function timeAgo(d: Date | number) {
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 14) return '1 week ago';
  if (days < 60) return `${Math.floor(days / 7)} weeks ago`;
  return fmtDate(d);
}

/** Splits a textarea of one-item-per-line (or comma separated) into a clean list. */
export function toList(v: FormDataEntryValue | null) {
  return String(v ?? '').split(/\r?\n|,/).map((s) => s.trim()).filter(Boolean).slice(0, 30);
}
