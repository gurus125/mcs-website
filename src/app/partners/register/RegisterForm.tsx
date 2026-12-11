'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { Building2 } from 'lucide-react';
import { registerPartner, type PublicState } from '../actions';

export const pInput = 'block h-12 w-full rounded-md border-2 border-line bg-white px-3.5 font-semibold text-navy-900 outline-none transition hover:border-line-strong focus:border-ocean-500';
export const pLabel = 'mb-1.5 block text-sm font-bold text-navy-900';
const Req = () => <span className="text-danger">*</span>;

function Submit() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn btn-accent btn-lg w-full disabled:opacity-60"><Building2 size={18} aria-hidden />{pending ? 'Sending…' : 'Register my institute'}</button>;
}

type Course = { id: string; title: string; code: string; category: string };

export function RegisterForm({ courses }: { courses: Course[] }) {
  const [state, action] = useFormState<PublicState, FormData>(registerPartner, null);
  const groups = Object.entries(courses.reduce<Record<string, Course[]>>((m, c) => ((m[c.category] ??= []).push(c), m), {}));
  return (
    <form action={action} className="grid gap-6 rounded-lg border border-line bg-white p-5 shadow-sm min-[641px]:p-8">
      <input type="text" name="nickname" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <fieldset className="grid gap-4">
        <legend className="mb-1 text-xl font-extrabold text-navy-900">Your institute</legend>
        <div className="grid gap-4 min-[641px]:grid-cols-2">
          <label className="block min-[641px]:col-span-2"><span className={pLabel}>Institute name <Req /></span><input name="name" required maxLength={160} className={pInput} placeholder="As approved by DG Shipping" /></label>
          <label className="block"><span className={pLabel}>DG Shipping MTI number <Req /></span><input name="mtiNumber" required inputMode="numeric" pattern="\d{6}" maxLength={6} className={pInput} placeholder="6 digits, e.g. 303008" /></label>
          <label className="block"><span className={pLabel}>Institute phone <Req /></span><input name="phone" required inputMode="tel" className={pInput} placeholder="Admissions or office number" /></label>
          <label className="block"><span className={pLabel}>City <Req /></span><input name="city" required maxLength={80} className={pInput} /></label>
          <label className="block"><span className={pLabel}>State <Req /></span><input name="state" required maxLength={80} className={pInput} /></label>
          <label className="block min-[641px]:col-span-2"><span className={pLabel}>Address</span><input name="address" maxLength={300} className={pInput} /></label>
          <label className="block"><span className={pLabel}>Institute email</span><input name="instituteEmail" type="email" className={pInput} placeholder="admissions@…" /></label>
          <label className="block"><span className={pLabel}>Website</span><input name="website" maxLength={200} className={pInput} placeholder="www.institute.com" /></label>
          <label className="block"><span className={pLabel}>Year established</span><input name="established" inputMode="numeric" maxLength={4} className={pInput} /></label>
        </div>
        <label className="block"><span className={pLabel}>About the institute</span><textarea name="about" rows={4} maxLength={2000} className={`${pInput} h-auto py-3`} placeholder="Campus, simulators, hostel, placement record… Seafarers read this on your profile." /></label>
      </fieldset>

      {groups.length > 0 && (
        <fieldset>
          <legend className="text-xl font-extrabold text-navy-900">Courses you run</legend>
          <p className="mt-1 text-sm text-ink-muted">Tick the ones you run now. You can add fees and batch dates after approval.</p>
          <div className="mt-3 max-h-80 overflow-y-auto rounded-md border border-line bg-surface-100 p-4">
            {groups.map(([cat, list]) => (
              <div key={cat} className="mb-4 last:mb-0">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.6px] text-ink-muted">{cat}</p>
                <div className="grid gap-x-4 gap-y-2 min-[641px]:grid-cols-2">
                  {list.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-start gap-2 text-sm text-navy-900">
                      <input type="checkbox" name="courses" value={c.id} className="mt-0.5 h-4 w-4 shrink-0 accent-ocean-500" />
                      <span><b>{c.code}</b> <span className="text-ink">{c.title}</span></span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </fieldset>
      )}

      <fieldset className="grid gap-4">
        <legend className="mb-1 text-xl font-extrabold text-navy-900">Your sign-in</legend>
        <p className="-mt-2 text-sm text-ink-muted">The person who will answer seat requests, usually admissions.</p>
        <div className="grid gap-4 min-[641px]:grid-cols-2">
          <label className="block"><span className={pLabel}>Your name <Req /></span><input name="contactName" required autoComplete="name" maxLength={100} className={pInput} /></label>
          <label className="block"><span className={pLabel}>Designation</span><input name="designation" maxLength={100} className={pInput} placeholder="e.g. Admissions Officer" /></label>
          <label className="block"><span className={pLabel}>Your mobile <Req /></span><input name="mobile" required inputMode="tel" autoComplete="tel" className={pInput} placeholder="+91 98765 43210" /></label>
          <label className="block"><span className={pLabel}>Your email <Req /></span><input name="email" type="email" required autoComplete="email" className={pInput} /></label>
          <label className="block min-[641px]:col-span-2"><span className={pLabel}>Password <Req /></span><input name="password" type="password" required minLength={8} autoComplete="new-password" className={pInput} /><span className="mt-1 block text-xs text-ink-muted">At least 8 characters.</span></label>
        </div>
      </fieldset>

      <label className="flex cursor-pointer items-start gap-2.5 text-sm text-ink">
        <input type="checkbox" name="agree" required className="mt-0.5 h-4 w-4 shrink-0 accent-ocean-500" />
        <span>I work at this institute and I am allowed to register it. I agree to the <a href="/terms" className="font-bold text-ocean-600 underline">terms</a> and <a href="/privacy" className="font-bold text-ocean-600 underline">privacy policy</a>.</span>
      </label>
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      <Submit />
      <p className="text-center text-xs text-ink-muted">Free to register. Nothing goes live until our team checks it.</p>
    </form>
  );
}
