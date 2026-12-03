import type { Metadata } from 'next';
import { isResetTokenValid } from '@/docklock/server/accounts';
import { Notice, dlBtn } from '@/docklock/ui/controls';
import { DlForm, DlSubmit, PasswordInput } from '@/docklock/ui/form';
import { PASSWORD_MIN } from '@/docklock/config';
import { resetAction } from '../actions';

export const metadata: Metadata = { title: 'Set new password · DockLock' };

export default async function ResetPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = searchParams.token ?? '';
  const valid = await isResetTokenValid(token);
  return (
    <>
      <h1 className="text-[28px] font-extrabold tracking-[-0.5px] text-dl-ink">Set a new password</h1>
      {!valid ? (
        <div className="mt-6 grid gap-4">
          <Notice tone="bad">This reset link is invalid, already used, or older than 1 hour.</Notice>
          <a href="/docklock/forgot-password" className={dlBtn.primary}>Request a new link</a>
        </div>
      ) : (
        <>
          <p className="mb-6 mt-1 text-dl-muted">You will be signed out on all other devices.</p>
          <DlForm action={resetAction.bind(null, token)}>
            <PasswordInput name="password" label="New password" autoComplete="new-password" hint={`At least ${PASSWORD_MIN} characters.`} />
            <PasswordInput name="confirm" label="Confirm new password" autoComplete="new-password" />
            <DlSubmit pendingText="Saving…">Save new password</DlSubmit>
          </DlForm>
        </>
      )}
    </>
  );
}
