'use server';
import bcrypt from 'bcryptjs';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { and, count, eq, ne } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { firstError, readForm, req } from '@/lib/form';
import type { ActionState } from '@/components/admin/form';

const pwd = z.string().min(8, 'Password must be at least 8 characters.').max(200);
const NewUser = z.object({ name: req('Name', 100), email: z.string().trim().toLowerCase().email('Enter a valid email.'), role: z.enum(['ADMIN', 'STAFF']), password: pwd });

export async function createUser(_: ActionState, fd: FormData): Promise<ActionState> {
  await requireUser('ADMIN');
  const p = NewUser.safeParse(readForm(fd));
  if (!p.success) return { error: firstError(p.error) };
  if (await db.query.users.findFirst({ where: eq(schema.users.email, p.data.email) })) return { error: 'A staff account with that email already exists.' };
  await db.insert(schema.users).values({ name: p.data.name, email: p.data.email, role: p.data.role, passwordHash: await bcrypt.hash(p.data.password, 12) });
  revalidatePath('/admin/users');
  return { ok: `Account created. Share the password with ${p.data.name} privately and ask them to sign in at /admin/login.` };
}

async function otherActiveAdmins(id: string) {
  const [{ n }] = await db.select({ n: count() }).from(schema.users).where(and(eq(schema.users.role, 'ADMIN'), eq(schema.users.active, true), ne(schema.users.id, id)));
  return n;
}

const Edit = z.object({ name: req('Name', 100), role: z.enum(['ADMIN', 'STAFF']), active: z.boolean(), password: z.union([z.literal(''), pwd]).optional() });

export async function updateUser(id: string, _: ActionState, fd: FormData): Promise<ActionState> {
  const me = await requireUser('ADMIN');
  const p = Edit.safeParse(readForm(fd, ['active']));
  if (!p.success) return { error: firstError(p.error) };
  const losingAdmin = p.data.role !== 'ADMIN' || !p.data.active;
  if (losingAdmin && (await otherActiveAdmins(id)) === 0) return { error: 'There must always be at least one active admin.' };
  if (id === me.id && !p.data.active) return { error: 'You cannot deactivate your own account.' };
  await db.update(schema.users).set({
    name: p.data.name, role: p.data.role, active: p.data.active,
    ...(p.data.password ? { passwordHash: await bcrypt.hash(p.data.password, 12) } : {}),
  }).where(eq(schema.users.id, id));
  revalidatePath('/admin/users');
  return { ok: p.data.password ? 'Saved, and the password was changed.' : 'Saved.' };
}

export async function deleteUser(id: string) {
  const me = await requireUser('ADMIN');
  if (id === me.id) throw new Error('You cannot delete your own account.');
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, id) });
  if (u?.role === 'ADMIN' && (await otherActiveAdmins(id)) === 0) throw new Error('There must always be at least one admin.');
  await db.delete(schema.users).where(eq(schema.users.id, id));
  redirect('/admin/users');
}
