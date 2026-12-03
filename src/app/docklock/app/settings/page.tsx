import type { Metadata } from 'next';
import { requireSeafarer } from '@/docklock/server/session';
import { emailConfigured } from '@/docklock/server/mailer';
import { DlCard, DlField, DlInput, Notice, dlBtn, dlInput } from '@/docklock/ui/controls';
import { DlForm, DlSubmit, PasswordInput } from '@/docklock/ui/form';
import { deleteAccountAction, passwordAction, preferencesAction } from '../actions';

export const metadata: Metadata = { title: 'Settings · DockLock' };

export default async function SettingsPage() {
  const s = await requireSeafarer();
  const p = s.profile!;
  const mail = emailConfigured();
  const smallBtn = 'inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-dl-primary px-5 text-sm font-bold text-white hover:bg-dl-hover disabled:opacity-60 sm:justify-self-start';
  return (
    <>
      <h1 className="mb-6 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Settings</h1>
      <div className="grid gap-6">
        <DlCard title="Expiry reminders">
          <DlForm action={preferencesAction}>
            <DlField label="Warn me when a document expires within">
              <select name="expiryWarningDays" defaultValue={String(p.expiryWarningDays)} className={dlInput}>
                {[30, 60, 90, 120, 180].map((d) => <option key={d} value={d}>{d} days{d === 90 ? ' (recommended)' : ''}</option>)}
              </select>
            </DlField>
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" name="reminderEmails" defaultChecked={p.reminderEmails} className="mt-0.5 h-5 w-5 accent-dl-primary" />
              <span><b className="text-dl-ink">Email me before documents expire</b><br /><span className="text-dl-muted">Sent to {s.email}.</span></span>
            </label>
            {!mail && <Notice tone="warn">Reminder emails are not switched on for this website yet. Reminders still show on your dashboard.</Notice>}
            <DlSubmit pendingText="Saving…" className={smallBtn}>Save preferences</DlSubmit>
          </DlForm>
        </DlCard>

        <DlCard title="Change password">
          <DlForm action={passwordAction}>
            <PasswordInput name="current" label="Current password" autoComplete="current-password" />
            <PasswordInput name="next" label="New password" autoComplete="new-password" />
            <PasswordInput name="confirm" label="Confirm new password" autoComplete="new-password" />
            <DlSubmit pendingText="Saving…" className={smallBtn}>Change password</DlSubmit>
          </DlForm>
        </DlCard>

        <DlCard title="Delete account">
          <p className="mb-4 text-sm text-dl-muted">Permanently deletes your account, every uploaded document and every share link. This cannot be undone.</p>
          <DlForm action={deleteAccountAction}>
            <PasswordInput name="password" label="Your password" autoComplete="current-password" />
            <DlInput label="Type DELETE to confirm" name="confirmText" autoComplete="off" />
            <DlSubmit pendingText="Deleting…" className={`${dlBtn.danger} sm:justify-self-start`}>Delete my account</DlSubmit>
          </DlForm>
        </DlCard>
      </div>
    </>
  );
}
