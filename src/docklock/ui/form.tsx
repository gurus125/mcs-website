'use client';
import { useState, type ReactNode } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { dlBtn, dlInput, Notice } from './controls';

export type DlState = { error?: string; ok?: string } | null;
type Action = (prev: DlState, fd: FormData) => Promise<DlState>;

export function DlForm({ action, children, className = 'grid gap-4' }: { action: Action; children: ReactNode; className?: string }) {
  const [state, run] = useFormState<DlState, FormData>(action, null);
  return (
    <form action={run} className={className}>
      {children}
      {state?.error && <Notice tone="bad">{state.error}</Notice>}
      {state?.ok && <Notice tone="ok">{state.ok}</Notice>}
    </form>
  );
}

export function DlSubmit({ children, className = `${dlBtn.primary} w-full`, pendingText }: { children: ReactNode; className?: string; pendingText?: string }) {
  const { pending } = useFormStatus();
  return <button type="submit" disabled={pending} className={className}>{pending && <Loader2 size={18} className="animate-spin" aria-hidden />}{pending && pendingText ? pendingText : children}</button>;
}

/** Password input with a show/hide toggle (helps on phones). */
export function PasswordInput({ name, label, autoComplete, hint }: { name: string; label: string; autoComplete: string; hint?: string }) {
  const [show, setShow] = useState(false);
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold text-dl-ink">{label}</span>
      <span className="relative block">
        <input name={name} type={show ? 'text' : 'password'} required autoComplete={autoComplete} className={`${dlInput} pr-12`} />
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Hide password' : 'Show password'} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-dl-muted hover:text-dl-ink">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
      </span>
      {hint && <span className="mt-1.5 block text-xs text-dl-muted">{hint}</span>}
    </label>
  );
}
