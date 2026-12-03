'use server';
import { redirect } from 'next/navigation';
import { ZodError } from 'zod';
import { rateLimited } from '@/lib/ratelimit';
import { requestPasswordReset, resetPassword, signIn, signUp } from '@/docklock/server/accounts';
import { clientIp } from '@/docklock/server/http';
import { destroySession } from '@/docklock/server/session';
import type { DlState } from '@/docklock/ui/form';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '');
const safeNext = (v: string) => (v.startsWith('/docklock/app') && !v.startsWith('//') ? v : '/docklock/app');

export async function signupAction(_: DlState, fd: FormData): Promise<DlState> {
  if (rateLimited(`dl-signup:${clientIp()}`, 10, 60 * 60_000)) return { error: 'Too many sign-ups from this connection. Please try again later.' };
  if (fd.get('agree') !== 'on') return { error: 'Please confirm you agree to store your documents with DockLock.' };
  try {
    const r = await signUp({ fullName: s(fd, 'fullName'), email: s(fd, 'email'), password: s(fd, 'password') });
    if ('error' in r) return { error: r.error };
  } catch (e) {
    if (e instanceof ZodError) return { error: e.issues[0].message };
    throw e;
  }
  redirect('/docklock/onboarding');
}

export async function loginAction(_: DlState, fd: FormData): Promise<DlState> {
  const email = s(fd, 'email').trim().toLowerCase();
  if (rateLimited(`dl-login:${clientIp()}:${email}`, 8, 15 * 60_000) || rateLimited(`dl-login-ip:${clientIp()}`, 40, 15 * 60_000)) {
    return { error: 'Too many sign-in attempts. Please wait 15 minutes, or reset your password.' };
  }
  const r = await signIn(email, s(fd, 'password'));
  if ('error' in r) return { error: r.error };
  redirect(safeNext(s(fd, 'next')));
}

export async function forgotAction(_: DlState, fd: FormData): Promise<DlState> {
  const email = s(fd, 'email').trim().toLowerCase();
  if (rateLimited(`dl-forgot:${clientIp()}`, 5, 60 * 60_000) || rateLimited(`dl-forgot-email:${email}`, 3, 60 * 60_000)) {
    return { error: 'Too many reset requests. Please try again in an hour.' };
  }
  const r = await requestPasswordReset(email);
  if ('error' in r) return { error: r.error };
  return { ok: r.devNotice
    ? 'Email is not set up on this computer yet, so the reset link was printed in the terminal window running the website (development only).'
    : 'If an account exists for that email, a reset link is on its way. It is valid for 1 hour.' };
}

export async function resetAction(token: string, _: DlState, fd: FormData): Promise<DlState> {
  if (rateLimited(`dl-reset:${clientIp()}`, 10, 60 * 60_000)) return { error: 'Too many attempts. Please try again later.' };
  if (s(fd, 'password') !== s(fd, 'confirm')) return { error: 'The two passwords do not match.' };
  const r = await resetPassword(token, s(fd, 'password'));
  if ('error' in r) return { error: r.error };
  redirect('/docklock/app?reset=1');
}

export async function logoutAction() {
  await destroySession();
  redirect('/docklock/login?signedout=1');
}
