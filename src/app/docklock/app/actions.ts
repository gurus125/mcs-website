'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { changePassword, deleteAccount } from '@/docklock/server/accounts';
import { markOnboarded, profileSchema, removeAvatar, setAvatar, updatePreferences, updateProfile } from '@/docklock/server/profile';
import { destroySession, requireSeafarer } from '@/docklock/server/session';
import { rateLimited } from '@/lib/ratelimit';
import type { DlState } from '@/docklock/ui/form';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '');
const fileOf = (fd: FormData, k: string) => { const f = fd.get(k); return f instanceof File ? f : null; };

function parseProfile(fd: FormData) {
  return profileSchema.safeParse({ fullName: s(fd, 'fullName'), phone: s(fd, 'phone'), rank: s(fd, 'rank'), department: s(fd, 'department') });
}

export async function onboardingAction(_: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer({ allowNotOnboarded: true });
  const p = parseProfile(fd);
  if (!p.success) return { error: p.error.issues[0].message };
  const a = await setAvatar(me.id, fileOf(fd, 'photo'));
  if ('error' in a) return { error: a.error };
  await updateProfile(me.id, p.data, true);
  redirect('/docklock/app?welcome=1');
}

export async function skipOnboardingAction() {
  const me = await requireSeafarer({ allowNotOnboarded: true });
  await markOnboarded(me.id);
  redirect('/docklock/app?welcome=1');
}

export async function profileAction(_: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  const p = parseProfile(fd);
  if (!p.success) return { error: p.error.issues[0].message };
  const a = await setAvatar(me.id, fileOf(fd, 'photo'));
  if ('error' in a) return { error: a.error };
  if (fd.get('removePhoto') === 'on') await removeAvatar(me.id);
  await updateProfile(me.id, p.data);
  revalidatePath('/docklock/app', 'layout');
  return { ok: 'Profile saved.' };
}

export async function preferencesAction(_: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  const days = z.coerce.number().int().refine((n) => [30, 60, 90, 120, 180].includes(n)).safeParse(s(fd, 'expiryWarningDays'));
  if (!days.success) return { error: 'Choose a warning period from the list.' };
  await updatePreferences(me.id, days.data, fd.get('reminderEmails') === 'on');
  revalidatePath('/docklock/app', 'layout');
  return { ok: 'Preferences saved.' };
}

export async function passwordAction(_: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  if (rateLimited(`dl-pw:${me.id}`, 8, 15 * 60_000)) return { error: 'Too many attempts. Please wait 15 minutes.' };
  if (s(fd, 'next') !== s(fd, 'confirm')) return { error: 'The two new passwords do not match.' };
  const r = await changePassword(me.id, s(fd, 'current'), s(fd, 'next'));
  if ('error' in r) return { error: r.error };
  return { ok: 'Password changed. Other devices have been signed out.' };
}

export async function deleteAccountAction(_: DlState, fd: FormData): Promise<DlState> {
  const me = await requireSeafarer();
  if (rateLimited(`dl-del:${me.id}`, 5, 15 * 60_000)) return { error: 'Too many attempts. Please wait 15 minutes.' };
  if (s(fd, 'confirmText').trim().toUpperCase() !== 'DELETE') return { error: 'Type DELETE to confirm.' };
  const r = await deleteAccount(me.id, s(fd, 'password'));
  if ('error' in r) return { error: r.error };
  await destroySession();
  redirect('/docklock/login?deleted=1');
}
