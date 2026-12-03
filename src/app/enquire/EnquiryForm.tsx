'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { CheckCircle2, Send } from 'lucide-react';
import { submitEnquiry, type EnquiryState } from './actions';

type Props = {
  type: 'COURSE' | 'JOB' | 'REGISTRATION' | 'GENERAL';
  defaults: Record<string, string>;
  courseTypeId?: string;
  offeringId?: string;
  jobId?: string;
  courseOptions?: string[];
  compact?: boolean;
};

const input = 'block h-12 w-full rounded-md border-2 border-line bg-white px-3.5 font-semibold text-navy-900 outline-none transition hover:border-line-strong focus:border-ocean-500';
const lbl = 'mb-1.5 block text-sm font-bold text-navy-900';

function F({ label, name, req, children, ...rest }: { label: string; name: string; req?: boolean; children?: React.ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="block"><span className={lbl}>{label}{req && <span className="text-danger"> *</span>}</span>{children ?? <input name={name} required={req} className={input} {...rest} />}</label>;
}

function Submit() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn btn-accent btn-lg w-full disabled:opacity-60"><Send size={18} aria-hidden />{pending ? 'Sending…' : 'Send enquiry'}</button>;
}

export function EnquiryForm({ type, defaults, courseTypeId, offeringId, jobId, courseOptions = [], compact = false }: Props) {
  const [state, action] = useFormState<EnquiryState, FormData>(submitEnquiry, null);
  if (state?.ok) {
    return (
      <div className="rounded-lg border border-line bg-white p-8 text-center shadow-sm">
        <CheckCircle2 size={48} className="mx-auto text-success" aria-hidden />
        <h2 className="mt-4 text-2xl font-extrabold text-navy-900">Thank you, we have your enquiry</h2>
        <p className="mt-2 text-ink-muted">Our team will call or message you, usually within one working day.</p>
        <a href="/" className="btn btn-outline mt-6">Back to home</a>
      </div>
    );
  }
  return (
    <form action={action} className={compact ? 'grid gap-4' : 'grid gap-4 rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8'}>
      <input type="hidden" name="type" value={type} />
      {courseTypeId && <input type="hidden" name="courseTypeId" value={courseTypeId} />}
      {jobId && <input type="hidden" name="jobId" value={jobId} />}
      {offeringId && <input type="hidden" name="offeringId" value={offeringId} />}
      {defaults.topic && <input type="hidden" name="topic" value={defaults.topic} />}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <div className="grid gap-4 min-[641px]:grid-cols-2">
        <F label="Full name" name="name" req autoComplete="name" />
        <F label="Mobile number" name="phone" req inputMode="tel" autoComplete="tel" placeholder="+91 98765 43210" />
      </div>
      <F label="Email (optional)" name="email" type="email" autoComplete="email" />

      {type === 'COURSE' && (<>
        <F label="Course" name="course" defaultValue={defaults.course} list="course-options" />
        <datalist id="course-options">{courseOptions.map((c) => <option key={c} value={c} />)}</datalist>
        {defaults.institute && <F label="Institute" name="institute" defaultValue={defaults.institute} readOnly />}
        <div className="grid gap-4 min-[641px]:grid-cols-3">
          <F label="Preferred city" name="city" defaultValue={defaults.city} />
          <F label="Preferred month" name="month" type="month" defaultValue={defaults.month} />
          <F label="Budget" name="budget" defaultValue={defaults.budget} />
        </div>
      </>)}

      {type === 'JOB' && (<>
        {defaults.position && <F label="Applying for" name="position" defaultValue={defaults.position} readOnly />}
        <div className="grid gap-4 min-[641px]:grid-cols-2">
          <F label="Current rank" name="rank" placeholder="e.g. Second Officer" />
          <F label="Sea / work experience" name="experience" placeholder="e.g. 4 years on AHTS" />
        </div>
        <F label="Certificates held (COC, STCW, DP…)" name="certificates" />
        <label className="block"><span className={lbl}>CV <span className="font-semibold text-ink-muted">(PDF or Word, max 5 MB)</span></span>
          <input type="file" name="cv" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className={`${input} h-auto py-2.5 file:mr-3 file:rounded-md file:border-0 file:bg-ocean-50 file:px-3 file:py-1.5 file:font-bold file:text-ocean-600`} /></label>
        <F label="DockLock share link (optional)" name="docklockLink" type="url" placeholder="https://…/share/…">
          <input name="docklockLink" type="url" className={input} placeholder="https://…/share/…" />
        </F>
        <p className="-mt-2 text-xs text-ink-muted">Keep your CDC, COC and certificates in <a href="/docklock" className="font-bold text-ocean-600 hover:underline" target="_blank">DockLock</a> and paste a share link here instead of attaching each one.</p>
      </>)}

      {type === 'REGISTRATION' && (<>
        <F label="Service needed" name="service">
          <select name="service" className={input} defaultValue="New registration">
            {['New registration', 'Provisional registration', 'Transfer of ownership', 'Change of name or port', 'Flagging in', 'Flagging out', 'Flag advice'].map((s) => <option key={s}>{s}</option>)}
          </select>
        </F>
        <div className="grid gap-4 min-[641px]:grid-cols-2">
          <F label="Vessel name (or proposed name)" name="vesselName" />
          <F label="Vessel type" name="vesselType" placeholder="Cargo ship, tanker, tug…" />
          <F label="Gross tonnage (approx.)" name="tonnage" inputMode="numeric" />
          <F label="Current flag / desired flag" name="flag" />
        </div>
        <F label="Preferred port of registry" name="port" placeholder="Mumbai, Chennai, Kolkata…" />
      </>)}

      <label className="block"><span className={lbl}>Message</span><textarea name="message" rows={4} maxLength={2000} className={`${input} h-auto py-3`} placeholder="Anything else we should know?" /></label>
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      <Submit />
      <p className="text-center text-xs text-ink-muted">We use your details only to respond to this enquiry.</p>
    </form>
  );
}
