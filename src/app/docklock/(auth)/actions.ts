'use server';
import { redirect } from 'next/navigation';
import { ZodError } from 'zod';
import { rateLimited } from '@/lib/ratelimit';
import { changeUnconfirmedEmail, confirmEmail, requestPasswordReset, resetPassword, sendVerification, signIn, signUp } from '@/docklock/server/accounts';
import { clientIp } from '@/docklock/server/http';
import { currentSeafarer, destroySession, needsEmailVerification } from '@/docklock/server/session';
import type { DlState } from '@/docklock/ui/form';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '');
const safeNext = (v: string) => (v.startsWith('/docklock/app') && !v.startsWith('//') ? v : '/docklock/app');

export async function signupAction(_: DlState, fd: FormData): Promise<DlState> {
  if (rateLimited(`dl-signup:${clientIp()}`, 10, 60 * 60_000)) return { error: 'Too many sign-ups from this connection. Please try again later.' };
  if (fd.get('agree') !== 'on') return { error: 'Please confirm you agree to store your documents with DockLock.' };
  let next = '/docklock/onboarding';
  try {
    const r = await signUp({ fullName: s(fd, 'fullName'), email: s(fd, 'email'), password: s(fd, 'password') });
    if ('error' in r) return { error: r.error };
    if (r.verify) next = r.sent ? '/docklock/verify-email' : '/docklock/verify-email?sent=0';
  } catch (e) {
    if (e instanceof ZodError) return { error: e.issues[0].message };
    throw e;
  }
  redirect(next);
}

/* ---------- email confirmation ---------- */

/** Pressed on the page the emailed link opens. The link itself changes nothing, so a mail scanner opening it cannot confirm an address. */
export async function confirmEmailAction(token: string, _: DlState, _fd: FormData): Promise<DlState> {
  if (rateLimited(`dl-confirm:${clientIp()}`, 20, 60 * 60_000)) return { error: 'Too many attempts. Please try again later.' };
  const r = await confirmEmail(token);
  if ('error' in r) return { error: r.error };
  // The link proves the mailbox, not the person holding this browser: only a browser already signed in to that account goes straight in.
  const me = await currentSeafarer();
  if (me?.id !== r.userId) redirect('/docklock/login?verified=1');
  redirect(me.profile?.onboardedAt ? '/docklock/app?verified=1' : '/docklock/onboarding?verified=1');
}

/** The signed-in account that still has to confirm its address. Anyone else is sent where they belong. */
async function unconfirmedSeafarer() {
  const me = await currentSeafarer();
  if (!me) redirect('/docklock/login');
  if (!needsEmailVerification(me)) redirect('/docklock/app');
  return me;
}

const HOUR = 60 * 60_000;
/** Caps how much confirmation mail one account, one connection or one address can cause, so the forms cannot be used to flood an inbox. */
const tooManyLinks = (userId: string, to: string) =>
  rateLimited(`dl-verify:${userId}`, 4, HOUR) || rateLimited(`dl-verify-ip:${clientIp()}`, 12, HOUR) || rateLimited(`dl-verify-to:${to}`, 6, 24 * HOUR);

export async function resendVerificationAction(_: DlState, _fd: FormData): Promise<DlState> {
  const me = await unconfirmedSeafarer();
  if (tooManyLinks(me.id, me.email)) return { error: 'You have asked for several links already. Please check your inbox and spam folder, and try again in an hour.' };
  const r = await sendVerification(me.id).catch(() => ({ sent: false }));
  if (!r.sent) return { error: 'We could not send the email just now. Please try again in a few minutes.' };
  return { ok: `The link is on its way to ${me.email}. It is valid for 24 hours.` };
}

export async function changeEmailAction(_: DlState, fd: FormData): Promise<DlState> {
  const me = await unconfirmedSeafarer();
  // Also the guard against guessing the password through this form.
  if (rateLimited(`dl-change-email:${me.id}`, 5, HOUR)) return { error: 'Too many attempts. Please try again in an hour.' };
  const r = await changeUnconfirmedEmail(me.id, s(fd, 'email'), s(fd, 'password'));
  if ('error' in r) return { error: r.error };
  const sent = !tooManyLinks(me.id, r.email) && (await sendVerification(me.id).catch(() => ({ sent: false }))).sent;
  redirect(sent ? '/docklock/verify-email?changed=1' : '/docklock/verify-email?changed=1&sent=0');
}

/* ---------- sign in, password reset, sign out ---------- */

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
