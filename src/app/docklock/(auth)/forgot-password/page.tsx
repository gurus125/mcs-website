import type { Metadata } from 'next';
import { DlInput, dlBtn } from '@/docklock/ui/controls';
import { DlForm, DlSubmit } from '@/docklock/ui/form';
import { forgotAction } from '../actions';

export const metadata: Metadata = { title: 'Reset password · DockLock' };

export default function ForgotPage() {
  return (
    <>
      <h1 className="text-[28px] font-extrabold tracking-[-0.5px] text-dl-ink">Forgot your password?</h1>
      <p className="mb-6 mt-1 text-dl-muted">Enter your account email and we will send you a link to set a new one.</p>
      <DlForm action={forgotAction}>
        <DlInput label="Email" name="email" type="email" required autoComplete="email" />
        <DlSubmit pendingText="Sending…">Send reset link</DlSubmit>
      </DlForm>
      <p className="mt-6 text-center text-sm"><a href="/docklock/login" className={dlBtn.link}>Back to sign in</a></p>
    </>
  );
}
