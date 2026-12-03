'use client';
import { useFormState, useFormStatus } from 'react-dom';
import { login } from './actions';

const input = 'block h-12 w-full rounded-md border-2 border-line bg-white px-3.5 font-semibold text-navy-900 outline-none transition focus:border-ocean-500';

function Submit() {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="btn btn-primary w-full disabled:opacity-60">{pending ? 'Signing in…' : 'Sign in'}</button>;
}

export function LoginForm() {
  const [state, action] = useFormState(login, null);
  return (
    <form action={action} className="grid gap-4">
      <label><span className="mb-1.5 block text-sm font-bold text-navy-900">Email</span><input name="email" type="email" required autoComplete="username" className={input} /></label>
      <label><span className="mb-1.5 block text-sm font-bold text-navy-900">Password</span><input name="password" type="password" required autoComplete="current-password" className={input} /></label>
      {state?.error && <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">{state.error}</p>}
      <Submit />
    </form>
  );
}
