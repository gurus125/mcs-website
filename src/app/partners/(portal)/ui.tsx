'use client';
import { useState, useTransition } from 'react';
import { usePathname } from 'next/navigation';
import { Ban, CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import type { ActionState } from '@/components/admin/form';
import { btn } from '@/components/admin/fields';

const TABS: [string, string][] = [['/partners', 'Overview'], ['/partners/requests', 'Seat requests'], ['/partners/courses', 'Courses & batches'], ['/partners/profile', 'Institute profile'], ['/partners/account', 'My account']];

export function PortalNav({ waiting }: { waiting: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Partner portal" className="-mb-px flex gap-1 overflow-x-auto">
      {TABS.map(([href, label]) => {
        const on = href === '/partners' ? path === href : path.startsWith(href);
        return (
          <a key={href} href={href} aria-current={on ? 'page' : undefined} className={`flex shrink-0 items-center gap-2 whitespace-nowrap border-b-[3px] px-3 py-3 text-sm font-bold transition ${on ? 'border-accent-500 text-white' : 'border-transparent text-on-navy-muted hover:text-white'}`}>
            {label}
            {href === '/partners/requests' && waiting > 0 && <span className="rounded-full bg-accent-500 px-1.5 text-[11px] font-extrabold text-navy-900">{waiting}</span>}
          </a>
        );
      })}
    </nav>
  );
}

function useRun() {
  const [pending, start] = useTransition();
  const [state, setState] = useState<ActionState>(null);
  const run = (fn: () => Promise<ActionState>) => start(async () => setState(await fn()));
  return { pending, state, run };
}

function Message({ state }: { state: ActionState }) {
  if (state?.error) return <p role="alert" className="mt-2 text-sm font-bold text-danger">{state.error}</p>;
  if (state?.ok) return <p role="status" className="mt-2 text-sm font-bold text-success">{state.ok}</p>;
  return null;
}

/** Hold a seat / Batch is full, for a seat request still waiting on the institute. */
export function ReplyButtons({ hold, full }: { hold: () => Promise<ActionState>; full: () => Promise<ActionState> }) {
  const { pending, state, run } = useRun();
  if (state?.ok) return <Message state={state} />;
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={pending} onClick={() => run(hold)} className={btn.primary}>{pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <CheckCircle2 size={16} aria-hidden />}Hold a seat</button>
        <button type="button" disabled={pending} onClick={() => confirm('Tell us this batch is full? We will mark it full on the website and offer the seafarer another date.') && run(full)} className={btn.outline}><Ban size={16} aria-hidden />Batch is full</button>
      </div>
      <Message state={state} />
    </div>
  );
}

export function RemoveBatch({ action }: { action: () => Promise<ActionState> }) {
  const { pending, state, run } = useRun();
  return (
    <div>
      <button type="button" disabled={pending} onClick={() => confirm('Remove this batch from the website?') && run(action)} className={btn.small}>
        {pending ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <Trash2 size={14} aria-hidden />}Remove
      </button>
      {state?.error && <p role="alert" className="mt-1 max-w-[260px] text-xs font-bold text-danger">{state.error}</p>}
    </div>
  );
}
