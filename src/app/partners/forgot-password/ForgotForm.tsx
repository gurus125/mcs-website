'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { forgotPartner, type PublicState } from '../actions';
import { pInput, pLabel } from '../register/RegisterForm';

function Submit() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full disabled:opacity-60">{pending ? 'Sending…' : 'Email me a reset link'}</button>;
}

export function ForgotForm() {
  const [state, action] = useFormState<PublicState, FormData>(forgotPartner, null);
  if (state?.ok) return <p role="status" className="rounded-md bg-success-bg px-4 py-3 text-sm font-bold text-success">{state.ok}</p>;
  return (
    <form action={action} className="grid gap-4">
      <label className="block"><span className={pLabel}>Email</span><input name="email" type="email" required autoComplete="email" className={pInput} /></label>
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      <Submit />
    </form>
  );
}
