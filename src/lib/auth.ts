import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { SESSION_COOKIE, verifySession } from './session';

/** The signed-in, active staff member, or null. Always re-checked against the database. */
export async function currentUser() {
  const s = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!s) return null;
  const u = await db.query.users.findFirst({ where: eq(schema.users.id, s.uid) });
  if (!u || !u.active) return null;
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}

export async function requireUser(role?: 'ADMIN') {
  const u = await currentUser();
  if (!u) redirect('/admin/login');
  if (role === 'ADMIN' && u.role !== 'ADMIN') redirect('/admin?denied=1');
  return u;
}
