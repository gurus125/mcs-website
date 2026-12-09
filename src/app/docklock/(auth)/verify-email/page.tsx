import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { MailCheck } from 'lucide-react';
import { hasPendingVerification, verificationEmail } from '@/docklock/server/accounts';
import { currentSeafarer, needsEmailVerification, type Seafarer } from '@/docklock/server/session';
import { DlInput, Notice, dlBtn } from '@/docklock/ui/controls';
import { DlForm, DlSubmit, PasswordInput } from '@/docklock/ui/form';
import { changeEmailAction, confirmEmailAction, logoutAction, resendVerificationAction } from '../actions';

export const metadata: Metadata = { title: 'Confirm your email · DockLock', robots: { index: false }, referrer: 'no-referrer' };
export const dynamic = 'force-dynamic';

const h1 = 'text-[28px] font-extrabold leading-[34px] tracking-[-0.5px] text-dl-ink';
type SP = { token?: string | string[]; sent?: string; changed?: string };

export default async function VerifyEmailPage({ searchParams }: { searchParams: SP }) {
  const token = typeof searchParams.token === 'string' ? searchParams.token : '';
  const me = await currentSeafarer();
  const waiting = me && needsEmailVerification(me) ? me : null;

  if (token) {
    const email = await verificationEmail(token);
    if (email) {
      return (
        <>
          <h1 className={h1}>Confirm your email</h1>
          <p className="mb-6 mt-1 text-dl-muted">Press the button to confirm <b className="break-all text-dl-ink">{email}</b> for your DockLock wallet.</p>
          <DlForm action={confirmEmailAction.bind(null, token)}>
            <DlSubmit pendingText="Confirming…">Confirm my email</DlSubmit>
          </DlForm>
        </>
      );
    }
    if (me?.emailVerifiedAt) redirect('/docklock/app?verified=1'); // an old link opened again after confirming
    return (
      <>
        <h1 className={h1}>This link cannot be used</h1>
        <div className="mt-6 grid gap-4">
          <Notice tone="bad">The link is invalid, already used, or older than 24 hours.</Notice>
          {waiting ? <Waiting me={waiting} /> : (
            <>
              <p className="text-sm text-dl-muted">If you have already confirmed your email, just sign in. If not, sign in and we will send you a new link.</p>
              <a href="/docklock/login" className={dlBtn.primary}>Sign in</a>
            </>
          )}
        </div>
      </>
    );
  }

  if (!me) redirect('/docklock/login');
  if (!waiting) redirect('/docklock/app');
  return (
    <>
      <MailCheck size={40} className="mb-4 text-dl-primary" aria-hidden />
      <h1 className={h1}>Confirm your email to open your wallet</h1>
      <div className="mt-4 grid gap-4">
        {searchParams.changed && <Notice tone="ok">Email address updated.</Notice>}
        {searchParams.sent === '0' && <Notice tone="warn">We could not send the confirmation email just now. Please use the button below to try again in a minute.</Notice>}
        <Waiting me={waiting} />
      </div>
    </>
  );
}

/** What an account that has not confirmed yet can do: get a link, fix a mistyped address, or sign out. */
async function Waiting({ me }: { me: Seafarer }) {
  const sent = await hasPendingVerification(me.id, me.email);
  // Keyed by the address: after it is changed the forms start clean, so no message about the old address stays on screen.
  return (
    <div key={me.email} className="grid gap-4">
      <p className="text-dl-muted">
        {sent
          ? <>We sent a link to <b className="break-all text-dl-ink">{me.email}</b>. Open that email and press the link to confirm the address is yours. It can take a minute to arrive, so please also check your spam folder.</>
          : <>Your documents and expiry reminders are tied to <b className="break-all text-dl-ink">{me.email}</b>, so we need to check that the address is yours. We will email you a link to confirm it.</>}
      </p>
      <DlForm action={resendVerificationAction}>
        <DlSubmit pendingText="Sending…" className={`${sent ? dlBtn.secondary : dlBtn.primary} w-full`}>{sent ? 'Send a new link' : 'Email me the link'}</DlSubmit>
      </DlForm>
      <details className="rounded-xl border border-dl-line bg-white px-4 py-3">
        <summary className="cursor-pointer text-sm font-bold text-dl-ink">Wrong email address?</summary>
        <div className="mt-4">
          <DlForm action={changeEmailAction}>
            <DlInput label="Correct email address" name="email" type="email" required autoComplete="email" />
            <PasswordInput name="password" label="Your DockLock password" autoComplete="current-password" />
            <DlSubmit pendingText="Saving…" className={`${dlBtn.secondary} w-full`}>Change email and send link</DlSubmit>
          </DlForm>
        </div>
      </details>
      <form action={logoutAction} className="text-center text-sm text-dl-muted">Not you? <button className={dlBtn.link}>Sign out</button></form>
    </div>
  );
}
