import type { DlProfile } from '@/db/schema';
import { DEPARTMENTS, RANKS } from '../config';
import { DlInput, dlInput } from './controls';

/** Profile fields shared by onboarding and the My Profile page. Only the name is required. */
export function ProfileFields({ p }: { p: DlProfile }) {
  return (
    <>
      <DlInput label="Full name" name="fullName" required defaultValue={p.fullName} autoComplete="name" />
      <DlInput label="Phone number" name="phone" optional inputMode="tel" autoComplete="tel" defaultValue={p.phone ?? ''} placeholder="+91 98765 43210" />
      <DlInput label="Rank" name="rank" optional list="dl-ranks" defaultValue={p.rank ?? ''} placeholder="e.g. Second Officer" />
      <datalist id="dl-ranks">{RANKS.map((r) => <option key={r} value={r} />)}</datalist>
      <fieldset>
        <legend className="mb-1.5 flex items-baseline gap-2 text-sm font-bold text-dl-ink">Department <span className="text-xs font-semibold text-dl-muted">Optional</span></legend>
        <div className="grid grid-cols-3 gap-2">
          {DEPARTMENTS.map(([v, l]) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="department" value={v} defaultChecked={p.department === v} className="peer sr-only" />
              <span className="block rounded-xl border-2 border-dl-line bg-white py-2.5 text-center text-sm font-bold text-dl-muted transition peer-checked:border-dl-primary peer-checked:bg-dl-soft peer-checked:text-dl-primary peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-dl-primary">{l}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block">
        <span className="mb-1.5 flex items-baseline gap-2 text-sm font-bold text-dl-ink">Profile photo <span className="text-xs font-semibold text-dl-muted">Optional · JPG or PNG, max 3 MB</span></span>
        <input type="file" name="photo" accept="image/jpeg,image/png" className={`${dlInput} file:mr-3 file:rounded-lg file:border-0 file:bg-dl-soft file:px-3 file:py-1.5 file:font-bold file:text-dl-primary`} />
      </label>
    </>
  );
}
