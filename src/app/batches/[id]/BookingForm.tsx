'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { CheckCircle2, MessageCircle, Ticket } from 'lucide-react';
import { requestSeat, type BookingState } from './actions';

const input = 'block h-12 w-full rounded-md border-2 border-line bg-white px-3.5 font-semibold text-navy-900 outline-none transition hover:border-line-strong focus:border-ocean-500';
const lbl = 'mb-1.5 block text-sm font-bold text-navy-900';
const RANKS = ['Deck Cadet', 'Engine Cadet', 'Trainee / GP Rating', 'OS', 'AB', 'Bosun', 'Oiler / Motorman', 'Fitter', 'Cook', 'Third Officer', 'Second Officer', 'Chief Officer', 'Master', 'Fourth Engineer', 'Third Engineer', 'Second Engineer', 'Chief Engineer', 'ETO', 'Not sailing yet'];

function Submit() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn btn-accent btn-lg w-full disabled:opacity-60"><Ticket size={18} aria-hidden />{pending ? 'Sending…' : 'Request this seat'}</button>;
}

type Prefill = { name: string; phone: string; rank: string; email: string };

/**
 * `summary` is the one-line "course at institute, date" used in the WhatsApp message; `whatsapp` is the office number (digits) or ''.
 * `from` says the visitor came from DockLock or a reminder email; `prefill` is their DockLock profile when they are signed in.
 */
export function BookingForm({ batchId, summary, whatsapp, from, prefill }: { batchId: string; summary: string; whatsapp: string; from?: string; prefill?: Prefill | null }) {
  const [state, action] = useFormState<BookingState, FormData>(requestSeat.bind(null, batchId), null);
  if (state?.ok) {
    const text = `Hello, I requested a seat on your website.\nRef: ${state.ok.ref}\n${summary}\nName: ${state.ok.name}`;
    return (
      <div className="rounded-lg border border-line bg-white p-6 text-center shadow-sm min-[641px]:p-8">
        <CheckCircle2 size={48} className="mx-auto text-success" aria-hidden />
        <h2 className="mt-4 text-2xl font-extrabold text-navy-900">Seat requested</h2>
        <p className="mt-3 text-sm font-bold uppercase tracking-[0.5px] text-ink-muted">Your reference</p>
        <p className="text-[28px] font-extrabold tracking-[1px] text-navy-900">{state.ok.ref}</p>
        <ol className="mx-auto mt-5 grid max-w-[420px] gap-2 text-left text-sm text-ink">
          <li><b className="text-navy-900">1.</b> We check the seat with the institute.</li>
          <li><b className="text-navy-900">2.</b> We call or WhatsApp you, usually within one working day.</li>
          <li><b className="text-navy-900">3.</b> You pay only after we confirm the seat.</li>
        </ol>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {whatsapp && <a href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer" className="btn bg-[#1FA855] text-white hover:bg-[#178A45]"><MessageCircle size={18} aria-hidden />Send on WhatsApp for a faster reply</a>}
          {prefill ? <a href="/docklock/app/expiry" className="btn btn-outline">Back to my wallet</a> : <a href="/batches" className="btn btn-outline">Back to batch calendar</a>}
        </div>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4 rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8">
      <h2 className="text-xl font-extrabold text-navy-900">Your details</h2>
      {prefill && <p className="-mt-2 text-sm text-ink-muted">Filled in from your DockLock profile. Change anything that is not right.</p>}
      {from && <input type="hidden" name="from" value={from} />}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 min-[641px]:grid-cols-2">
        <label className="block"><span className={lbl}>Full name <span className="text-danger">*</span></span><input name="name" required autoComplete="name" defaultValue={prefill?.name} className={input} /></label>
        <label className="block"><span className={lbl}>Mobile number <span className="text-danger">*</span></span><input name="phone" required inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" defaultValue={prefill?.phone} className={input} /></label>
        <label className="block"><span className={lbl}>Current rank</span><input name="rank" list="rank-options" maxLength={80} placeholder="e.g. Second Officer" defaultValue={prefill?.rank} className={input} /><datalist id="rank-options">{RANKS.map((r) => <option key={r} value={r} />)}</datalist></label>
        <label className="block"><span className={lbl}>Email (optional)</span><input name="email" type="email" autoComplete="email" defaultValue={prefill?.email} className={input} /></label>
      </div>
      <label className="block"><span className={lbl}>Anything we should know? (optional)</span><textarea name="message" rows={3} maxLength={1000} className={`${input} h-auto py-3`} placeholder="e.g. INDoS number, joining date, hostel needed" /></label>
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      <Submit />
      <p className="text-center text-xs text-ink-muted">No payment now. We share your name and rank with the institute to hold your seat, and your phone and email only once you have paid.</p>
    </form>
  );
}
