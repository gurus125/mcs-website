import type { Metadata } from 'next';
import { Card, Grid, Input } from '@/components/admin/fields';
import { ActionForm, SubmitButton } from '@/components/admin/form';
import { requirePartner } from '@/lib/partnerAuth';
import { changePassword, saveAccount } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'My account · Partner portal', robots: { index: false, follow: false } };

export default async function AccountPage() {
  const p = await requirePartner();
  const a = p.account;
  return (
    <div className="grid max-w-[760px] gap-5">
      <h1 className="text-2xl font-extrabold tracking-[-0.5px] text-navy-900">My account</h1>
      <Card title="Your details">
        <p className="-mt-2 mb-4 text-sm text-ink-muted">We use these to reach you about seat requests. Seafarers do not see them.</p>
        <ActionForm action={saveAccount}>
          <Grid>
            <Input label="Your name" name="name" required maxLength={100} defaultValue={a.name} />
            <Input label="Designation" name="designation" maxLength={100} defaultValue={a.designation ?? ''} />
            <Input label="Your mobile" name="phone" required inputMode="tel" defaultValue={a.phone} />
            <Input label="Sign-in email" name="emailShown" value={a.email} disabled readOnly hint="To change it, contact us." />
          </Grid>
          <div><SubmitButton>Save</SubmitButton></div>
        </ActionForm>
      </Card>
      <Card title="Change password">
        <ActionForm action={changePassword}>
          <Grid>
            <Input label="Current password" name="current" type="password" required autoComplete="current-password" wide />
            <Input label="New password" name="password" type="password" required minLength={8} autoComplete="new-password" hint="At least 8 characters." />
            <Input label="New password again" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
          </Grid>
          <div><SubmitButton>Change password</SubmitButton></div>
        </ActionForm>
      </Card>
    </div>
  );
}
