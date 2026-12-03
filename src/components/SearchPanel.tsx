'use client';
import { useState } from 'react';
import { Search, MapPin, CalendarDays, Wallet } from 'lucide-react';

const budgets = [['', 'Any budget'], ['25000', 'Under ₹25,000'], ['100000', 'Under ₹1,00,000'], ['300000', 'Under ₹3,00,000'], ['500000', 'Under ₹5,00,000']] as const;
const field = 'relative flex min-w-0 cursor-text flex-col justify-center gap-0.5 rounded-lg px-5 py-3 transition hover:bg-surface-100 focus-within:bg-surface-100 focus-within:outline focus-within:outline-[3px] focus-within:-outline-offset-[3px] focus-within:outline-ocean-500 max-sm:rounded-md max-sm:border max-sm:border-line max-sm:px-4 max-sm:py-2.5';
const label = 'flex items-center gap-1.5 text-xs font-bold uppercase leading-4 tracking-[0.6px] text-ocean-600';
const control = 'w-full min-w-0 appearance-none truncate border-0 bg-transparent p-0 text-base font-bold leading-6 text-navy-900 outline-none placeholder:font-semibold placeholder:text-ink-muted';

type Values = { q?: string; city?: string; month?: string; maxFee?: string };

/** Booking-style course search. Submits to /courses. `compact` is the results-page version (amber frame). */
export function SearchPanel({ popular = [], cities = [], values = {}, compact = false }: { popular?: string[]; cities?: string[]; values?: Values; compact?: boolean }) {
  const [course, setCourse] = useState(values.q ?? '');
  return (
    <form role="search" action="/courses" className={compact ? 'rounded-lg border-4 border-accent-500 bg-white p-1 text-ink' : 'rounded-xl bg-white p-3 text-ink shadow-lg max-sm:rounded-lg max-sm:p-2'}>
      <div className="grid grid-cols-1 gap-2 min-[641px]:grid-cols-2 min-[1081px]:grid-cols-[1.7fr_1fr_1fr_1fr_auto] min-[1081px]:gap-0">
        <label className={field}><span className={label}><Search size={14} aria-hidden />What course are you looking for?</span>
          <input name="q" className={control} value={course} onChange={(e) => setCourse(e.target.value)} placeholder="DNS, GME, Basic Safety Training…" /></label>
        <label className={field}><span className={label}><MapPin size={14} aria-hidden />Select city</span>
          <select name="city" className={control} defaultValue={values.city ?? ''}><option value="">Any city in India</option>{cities.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className={field}><span className={label}><CalendarDays size={14} aria-hidden />Preferred batch month</span>
          <input name="month" className={control} type="month" defaultValue={values.month ?? ''} /></label>
        <label className={field}><span className={label}><Wallet size={14} aria-hidden />Budget</span>
          <select name="maxFee" className={control} defaultValue={values.maxFee ?? ''}>{budgets.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <button type="submit" className="btn btn-accent btn-lg min-h-[64px] rounded-lg text-base min-[641px]:col-span-2 min-[1081px]:col-span-1 min-[1081px]:ml-2"><Search size={20} aria-hidden />Search Courses</button>
      </div>
      {popular.length > 0 && !compact && (
        <div className="flex flex-wrap items-center gap-2 px-3 pb-1 pt-3.5">
          <span className="mr-1 text-[13px] font-bold text-ink-muted">Popular:</span>
          {popular.map((c) => <a key={c} href={`/courses?q=${encodeURIComponent(c)}`} className="rounded-full border border-line bg-white px-3.5 py-1.5 text-[13px] font-bold text-navy-900 transition hover:border-ocean-500 hover:bg-ocean-50 hover:text-ocean-600">{c}</a>)}
        </div>
      )}
    </form>
  );
}
