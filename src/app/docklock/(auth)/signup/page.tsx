import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentSeafarer } from '@/docklock/server/session';
import { DlInput, dlBtn } from '@/docklock/ui/controls';
import { DlForm, DlSubmit, PasswordInput } from '@/docklock/ui/form';
import { PASSWORD_MIN } from '@/docklock/config';
import { signupAction } from '../actions';

export const metadata: Metadata = { title: 'Create account · DockLock' };

export default async function SignupPage() {
  if (await currentSeafarer()) redirect('/docklock/app');
  return (
    <>
      <h1 className="text-[28px] font-extrabold tracking-[-0.5px] text-dl-ink">Create your DockLock account</h1>
      <p className="mb-6 mt-1 text-dl-muted">Free for seafarers. Takes under a minute.</p>
      <DlForm action={signupAction}>
        <DlInput label="Full name" name="fullName" required autoComplete="name" placeholder="As on your CDC or passport" />
        <DlInput label="Email" name="email" type="email" required autoComplete="email" />
        <PasswordInput name="password" label="Password" autoComplete="new-password" hint={`At least ${PASSWORD_MIN} characters.`} />
        <label className="flex items-start gap-3 text-sm text-dl-muted">
          <input type="checkbox" name="agree" className="mt-0.5 h-5 w-5 shrink-0 accent-dl-primary" />
          <span>I understand DockLock stores my documents privately, and they are shared only when I create a link.</span>
        </label>
        <DlSubmit pendingText="Creating account…">Create account</DlSubmit>
      </DlForm>
      <p className="mt-6 text-center text-sm text-dl-muted">Already have an account? <a href="/docklock/login" className={dlBtn.link}>Sign in</a></p>
    </>
  );
}
