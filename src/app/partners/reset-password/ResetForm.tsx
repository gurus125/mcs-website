'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { resetPartner, type PublicState } from '../actions';
import { pInput, pLabel } from '../register/RegisterForm';

function Submit() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full disabled:opacity-60">{pending ? 'Saving…' : 'Save new password and sign in'}</button>;
}

export function ResetForm({ token }: { token: string }) {
  const [state, action] = useFormState<PublicState, FormData>(resetPartner.bind(null, token), null);
  return (
    <form action={action} className="grid gap-4">
      <label className="block"><span className={pLabel}>New password (at least 8 characters)</span><input name="password" type="password" required minLength={8} autoComplete="new-password" className={pInput} /></label>
      <label className="block"><span className={pLabel}>Type it again</span><input name="confirm" type="password" required minLength={8} autoComplete="new-password" className={pInput} /></label>
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      <Submit />
      <p className="text-xs text-ink-muted">Saving signs your account out on every other device.</p>
    </form>
  );
}
