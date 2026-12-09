import { ArrowRight, RefreshCw } from 'lucide-react';
import { nextBatchText, type RenewalOffer } from '../renewal';
import { dlBtn } from './controls';

const small = 'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-dl-primary px-4 text-sm font-bold text-white transition hover:bg-dl-hover';

/** One line under an expiring document in a list: what renews it, the next batch and the button. */
export function RenewStrip({ offer }: { offer: RenewalOffer }) {
  const next = nextBatchText(offer);
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl bg-dl-soft px-3.5 py-2.5">
      <p className="flex min-w-0 flex-1 basis-56 gap-2 text-[13px] leading-5 text-dl-muted">
        <RefreshCw size={16} className="mt-0.5 shrink-0 text-dl-primary" aria-hidden />
        <span><b className="text-dl-ink">Renew with: {offer.title}</b>{next && <span className="block">{next}</span>}{!next && offer.note && <span className="block">{offer.note}</span>}</span>
      </p>
      <a href={offer.href} className={small}>{offer.cta}<ArrowRight size={16} aria-hidden /></a>
    </div>
  );
}

/** The same suggestion with room to explain, for the document page. */
export function RenewCard({ offer }: { offer: RenewalOffer }) {
  const next = nextBatchText(offer);
  return (
    <section className="min-w-0 rounded-2xl border border-dl-primary/40 bg-dl-soft p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-[17px] font-extrabold text-dl-ink"><RefreshCw size={18} className="text-dl-primary" aria-hidden />Renew this certificate</h2>
      <p className="mt-2 font-bold text-dl-ink">{offer.title}</p>
      {offer.confirm && offer.courses.length > 0 && <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-dl-muted">{offer.courses.map((c) => <li key={c.slug}>{c.title}</li>)}</ul>}
      {next && <p className="mt-1 text-sm text-dl-muted">{next}</p>}
      {offer.note && <p className="mt-2 text-sm text-dl-muted">{offer.note}</p>}
      <a href={offer.href} className={`${dlBtn.primary} mt-4 w-full`}>{offer.cta}<ArrowRight size={18} aria-hidden /></a>
      <p className="mt-3 text-xs leading-5 text-dl-muted">Booked through Marine Consultancy Services. You pay only after the seat is confirmed with the institute.</p>
    </section>
  );
}
