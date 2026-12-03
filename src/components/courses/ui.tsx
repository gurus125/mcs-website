import { BadgeCheck, Star } from 'lucide-react';

export const ratingWord = (r: number) => (r >= 4.6 ? 'Excellent' : r >= 4.3 ? 'Very good' : r >= 4 ? 'Good' : r >= 3 ? 'Average' : 'Poor');

export function InstLogo({ i, size = 40 }: { i: { logoUrl: string | null; color: string; shortName: string }; size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return i.logoUrl ? <img src={i.logoUrl} alt="" width={size} height={size} className="shrink-0 rounded-xl border border-line bg-white object-contain" style={{ width: size, height: size }} />
    : <span aria-hidden style={{ background: i.color, width: size, height: size, fontSize: size * 0.34 }} className="grid shrink-0 place-items-center rounded-xl font-extrabold text-white">{i.shortName}</span>;
}

export const Verified = ({ label = 'Verified' }: { label?: string }) => <span className="pill bg-success-bg text-success"><BadgeCheck size={14} aria-hidden />{label}</span>;

/** Shown only when there are approved reviews. */
export function RatingBox({ rating }: { rating: { rating: number; count: number } | null }) {
  if (!rating) return <span className="pill border border-line-strong bg-surface-100 text-ink-muted">No reviews yet</span>;
  return (
    <span className="inline-flex items-center gap-2.5 text-right">
      <span className="text-[13px] leading-4 text-ink-muted"><b className="block text-sm text-navy-900">{ratingWord(rating.rating)}</b>{rating.count} review{rating.count === 1 ? '' : 's'}</span>
      <span className="grid h-9 min-w-[40px] place-items-center rounded-[10px_10px_10px_2px] bg-navy-900 px-2 text-[15px] font-extrabold text-white">{rating.rating.toFixed(1)}</span>
    </span>
  );
}

export function Stars({ n, size = 15 }: { n: number; size?: number }) {
  return <span className="inline-flex gap-0.5 text-accent-500" role="img" aria-label={`${n} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={size} fill={i <= Math.round(n) ? 'currentColor' : 'none'} />)}</span>;
}

export function Seats({ left }: { left: number }) {
  if (left <= 0) return <span className="pill bg-danger-bg text-danger">Batch full</span>;
  if (left <= 10) return <span className="pill bg-danger-bg text-danger">Only {left} seats left</span>;
  return <span className="pill bg-success-bg text-success">{left} seats available</span>;
}

/** Where an institute's public details came from, with a way to report a correction. */
export function SourceNote({ i, className = '' }: { i: { sourceNote: string | null; checkedAt: Date | null }; className?: string }) {
  if (!i.sourceNote && !i.checkedAt) return null;
  const checked = i.checkedAt ? new Date(i.checkedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }) : null;
  return (
    <p className={`text-xs leading-5 text-ink-muted ${className}`}>
      Information from {i.sourceNote || 'public records'}{checked ? `, last checked ${checked}` : ''}. Details can change, so confirm with the institute before you pay.{' '}
      <a href="/contact?topic=correction" className="font-bold text-ocean-600 hover:underline">Report a correction</a>
    </p>
  );
}

/** DG Shipping Maritime Training Institute number. */
export function MtiTag({ mti }: { mti: string | null }) {
  if (!mti) return null;
  return <span className="pill bg-surface-100 text-ink-muted" title="DG Shipping (DGMA) Maritime Training Institute number">MTI No. {mti}</span>;
}
