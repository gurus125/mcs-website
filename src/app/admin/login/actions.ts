'use server';
import bcrypt from 'bcryptjs';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { SESSION_COOKIE, SESSION_DAYS, signSession } from '@/lib/session';
import { rateLimited } from '@/lib/ratelimit';

export async function login(_: { error?: string } | null, fd: FormData) {
  const email = String(fd.get('email') ?? '').trim().toLowerCase();
  const password = String(fd.get('password') ?? '');
  const ip = headers().get('x-forwarded-for')?.split(',')[0]?.trim() || 'local';
  if (rateLimited(`login:${ip}:${email}`, 8, 15 * 60 * 1000)) return { error: 'Too many attempts. Please wait 15 minutes and try again.' };
  const user = email ? await db.query.users.findFirst({ where: eq(schema.users.email, email) }) : undefined;
  // Compare even when the user does not exist, so response time does not reveal valid emails.
  const ok = await bcrypt.compare(password, user?.passwordHash ?? '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali');
  if (!user || !ok || !user.active) return { error: 'Wrong email or password.' };
  await db.update(schema.users).set({ lastLoginAt: new Date() }).where(eq(schema.users.id, user.id));
  cookies().set(SESSION_COOKIE, await signSession({ uid: user.id, role: user.role }), {
    httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' && process.env.INSECURE_COOKIES !== '1', path: '/', maxAge: SESSION_DAYS * 86400,
  });
  redirect('/admin');
}

export async function logout() {
  cookies().delete(SESSION_COOKIE);
  redirect('/admin/login');
}
