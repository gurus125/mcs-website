'use server';
import bcrypt from 'bcryptjs';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { and, eq, inArray } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { firstError, opt, optInt, readForm, req } from '@/lib/form';
import { rateLimited } from '@/lib/ratelimit';
import { alertStaff } from '@/lib/staffAlerts';
import { webHref } from '@/lib/utils';
import { MTI_RE } from '@/lib/partnerRules';
import { createPartnerSession, destroyPartnerSession, partnerResetByEmail, requestPartnerReset, resetPartnerPassword } from '@/lib/partnerAuth';

export type PublicState = { error?: string; ok?: string } | null;

const ip = () => headers().get('x-forwarded-for')?.split(',')[0]?.trim() || headers().get('x-real-ip') || 'local';
const phone = (label: string) => z.string().trim().regex(/^[+\d][\d\s-]{6,18}$/, `${label} looks wrong. Example: +91 98765 43210`);
const email = (label: string) => z.string().trim().toLowerCase().max(200).email(`${label} looks wrong.`);

const Register = z.object({
  name: req('Institute name', 160),
  mtiNumber: z.string().trim().regex(MTI_RE, 'The MTI number is the 6-digit number DG Shipping gave your institute, e.g. 303008.'),
  city: req('City', 80), state: req('State', 80), address: opt.pipe(z.string().max(300, 'Address is too long.').nullable()),
  phone: phone('Institute phone'),
  instituteEmail: z.union([z.literal(''), email('Institute email')]).optional().transform((v) => v || null),
  website: z.string().trim().max(200).optional().transform((v, ctx) => {
    if (!v) return null;
    if (!webHref(v)) { ctx.addIssue({ code: 'custom', message: 'Website looks wrong. Example: www.institute.com' }); return z.NEVER; }
    return v;
  }),
  established: optInt('Year established', 1900, new Date().getFullYear()),
  about: opt.pipe(z.string().max(2000, 'About your institute is too long (2000 characters at most).').nullable()),
  contactName: req('Your name', 100),
  designation: opt.pipe(z.string().max(100).nullable()),
  mobile: phone('Your mobile number'),
  email: email('Your email'),
  password: z.string().min(8, 'Choose a password of at least 8 characters.').max(200),
  agree: z.literal(true, { errorMap: () => ({ message: 'Please confirm you are authorised to register this institute.' }) }),
});

export async function registerPartner(_: PublicState, fd: FormData): Promise<PublicState> {
  if (String(fd.get('nickname') ?? '')) redirect('/partners/login'); // honeypot: bots fill every field
  const busy = { error: 'Too many attempts from this connection. Please try again in an hour.' };
  if (rateLimited(`partner-reg-try:${ip()}`, 20, 60 * 60_000)) return busy;
  const p = Register.safeParse({ ...readForm(fd, ['agree']), password: String(fd.get('password') ?? '') });
  if (!p.success) return { error: firstError(p.error) };
  const d = p.data;

  if (await db.query.partnerAccounts.findFirst({ where: eq(schema.partnerAccounts.email, d.email), columns: { id: true } }))
    return { error: 'An account with this email already exists. Sign in instead, or use another email.' };

  // Courses the institute says it runs (only real, published catalogue courses are kept).
  const ticked = fd.getAll('courses').map(String).slice(0, 100);
  const courseTypeIds = ticked.length
    ? (await db.select({ id: schema.courseTypes.id }).from(schema.courseTypes).where(and(inArray(schema.courseTypes.id, ticked), eq(schema.courseTypes.published, true)))).map((c) => c.id)
    : [];
  const claim = await db.query.institutes.findFirst({ where: eq(schema.institutes.mtiNumber, d.mtiNumber), columns: { id: true } });

  if (rateLimited(`partner-reg:${ip()}`, 5, 60 * 60_000)) return busy;
  const [row] = await db.insert(schema.partnerAccounts).values({
    email: d.email, passwordHash: await bcrypt.hash(d.password, 12), name: d.contactName, designation: d.designation, phone: d.mobile,
    claimInstituteId: claim?.id ?? null,
    application: { name: d.name, mtiNumber: d.mtiNumber, city: d.city, state: d.state, address: d.address, phone: d.phone, email: d.instituteEmail, website: d.website, established: d.established, about: d.about, courseTypeIds },
  }).returning({ id: schema.partnerAccounts.id });
  await alertStaff({ id: row.id, type: 'PARTNER', name: `${d.name} (${d.city})`, phone: d.mobile, about: `MTI ${d.mtiNumber}. Registered by ${d.contactName}${d.designation ? `, ${d.designation}` : ''}.${claim ? ' Already listed on the site.' : ''}` });
  await createPartnerSession(row.id);
  redirect('/partners?registered=1');
}

const dummy = '$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvali';

export async function loginPartner(_: PublicState, fd: FormData): Promise<PublicState> {
  const mail = String(fd.get('email') ?? '').trim().toLowerCase().slice(0, 200);
  const password = String(fd.get('password') ?? '').slice(0, 200);
  if (rateLimited(`partner-login:${ip()}:${mail}`, 8, 15 * 60_000)) return { error: 'Too many attempts. Please wait 15 minutes and try again.' };
  const a = mail ? await db.query.partnerAccounts.findFirst({ where: eq(schema.partnerAccounts.email, mail) }) : undefined;
  // Compare even when the account does not exist, so the response time does not reveal which emails are registered.
  const ok = await bcrypt.compare(password, a?.passwordHash ?? dummy);
  if (!a || !ok) return { error: 'Wrong email or password.' };
  if (a.status === 'DISABLED') return { error: 'This account is switched off. Please contact Marine Consultancy Services.' };
  await db.update(schema.partnerAccounts).set({ lastLoginAt: new Date() }).where(eq(schema.partnerAccounts.id, a.id));
  await createPartnerSession(a.id);
  redirect('/partners');
}

export async function logoutPartner() {
  await destroyPartnerSession();
  redirect('/partners/login');
}

export async function forgotPartner(_: PublicState, fd: FormData): Promise<PublicState> {
  const mail = String(fd.get('email') ?? '').trim().toLowerCase().slice(0, 200);
  if (!z.string().email().safeParse(mail).success) return { error: 'Please enter the email you registered with.' };
  if (!partnerResetByEmail()) return { error: 'Reset by email is not available yet. Please call or WhatsApp us and we will set a new password after checking it is you.' };
  if (rateLimited(`partner-forgot:${ip()}`, 5, 60 * 60_000) || rateLimited(`partner-forgot-email:${mail}`, 3, 60 * 60_000)) return { error: 'Too many reset requests. Please try again in an hour.' };
  await requestPartnerReset(mail);
  return { ok: 'If a partner account uses that email, a reset link is on its way. It works once, for 1 hour. Check your spam folder if it has not arrived in a few minutes.' };
}

export async function resetPartner(token: string, _: PublicState, fd: FormData): Promise<PublicState> {
  if (rateLimited(`partner-reset:${ip()}`, 10, 60 * 60_000)) return { error: 'Too many attempts. Please try again later.' };
  const password = String(fd.get('password') ?? '');
  if (password.length < 8 || password.length > 200) return { error: 'Choose a password of at least 8 characters.' };
  if (password !== String(fd.get('confirm') ?? '')) return { error: 'The two passwords do not match.' };
  const r = await resetPartnerPassword(token, password);
  if ('error' in r) return { error: r.error };
  redirect('/partners?reset=1');
}
