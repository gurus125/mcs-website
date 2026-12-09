import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { currentSeafarer } from '@/docklock/server/session';
import { DlInput, Notice, dlBtn } from '@/docklock/ui/controls';
import { DlForm, DlSubmit, PasswordInput } from '@/docklock/ui/form';
import { loginAction } from '../actions';

export const metadata: Metadata = { title: 'Sign in · DockLock' };

export default async function LoginPage({ searchParams }: { searchParams: { next?: string; signedout?: string; deleted?: string; verified?: string } }) {
  if (await currentSeafarer()) redirect('/docklock/app');
  return (
    <>
      <h1 className="text-[28px] font-extrabold tracking-[-0.5px] text-dl-ink">Sign in to DockLock</h1>
      <p className="mb-6 mt-1 text-dl-muted">Your seafarer document wallet.</p>
      {searchParams.signedout && <div className="mb-4"><Notice tone="ok">You have signed out.</Notice></div>}
      {searchParams.deleted && <div className="mb-4"><Notice tone="ok">Your account and all your documents were deleted.</Notice></div>}
      {searchParams.verified && <div className="mb-4"><Notice tone="ok">Your email is confirmed. Sign in to open your wallet.</Notice></div>}
      <DlForm action={loginAction}>
        <input type="hidden" name="next" value={searchParams.next ?? ''} />
        <DlInput label="Email" name="email" type="email" required autoComplete="username" />
        <PasswordInput name="password" label="Password" autoComplete="current-password" />
        <a href="/docklock/forgot-password" className={`${dlBtn.link} justify-self-end text-sm`}>Forgot password?</a>
        <DlSubmit pendingText="Signing in…">Sign in</DlSubmit>
      </DlForm>
      <p className="mt-6 text-center text-sm text-dl-muted">New to DockLock? <a href="/docklock/signup" className={dlBtn.link}>Create a free account</a></p>
    </>
  );
}
