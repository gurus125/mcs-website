'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { loginPartner, type PublicState } from '../actions';
import { pInput, pLabel } from '../register/RegisterForm';

function Submit() {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className="btn btn-primary btn-lg w-full disabled:opacity-60">{pending ? 'Signing in…' : 'Sign in'}</button>;
}

export function LoginForm() {
  const [state, action] = useFormState<PublicState, FormData>(loginPartner, null);
  return (
    <form action={action} className="grid gap-4">
      <label className="block"><span className={pLabel}>Email</span><input name="email" type="email" required autoComplete="email" className={pInput} /></label>
      <label className="block"><span className={pLabel}>Password</span><input name="password" type="password" required autoComplete="current-password" className={pInput} /></label>
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      <Submit />
    </form>
  );
}
