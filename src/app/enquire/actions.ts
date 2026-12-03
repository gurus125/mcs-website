'use server';
import { headers } from 'next/headers';
import { z } from 'zod';
import { db, schema } from '@/db';
import { rateLimited } from '@/lib/ratelimit';
import { checkCv, saveCv } from '@/lib/attachments';
import { alertStaff } from '@/lib/staffAlerts';

export type EnquiryState = { ok?: boolean; error?: string } | null;

const DETAIL_KEYS = ['course', 'institute', 'city', 'month', 'budget', 'position', 'rank', 'certificates', 'experience', 'service', 'vesselName', 'vesselType', 'tonnage', 'flag', 'port', 'topic'] as const;

const base = z.object({
  type: z.enum(['COURSE', 'JOB', 'REGISTRATION', 'GENERAL']),
  name: z.string().trim().min(2, 'Please enter your name.').max(100),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,18}$/, 'Please enter a valid phone number.'),
  email: z.union([z.literal(''), z.string().trim().email('Please enter a valid email or leave it empty.')]),
  message: z.string().trim().max(2000).optional(),
  courseTypeId: z.string().max(64).optional(),
  offeringId: z.string().max(64).optional(),
  jobId: z.string().max(64).optional(),
  docklockLink: z.string().trim().max(300).optional(),
});

export async function submitEnquiry(_: EnquiryState, fd: FormData): Promise<EnquiryState> {
  if (String(fd.get('website') ?? '')) return { ok: true }; // honeypot: silently drop bots
  const ip = headers().get('x-forwarded-for')?.split(',')[0]?.trim() || headers().get('x-real-ip') || 'local';
  const busy = { error: 'Too many enquiries from this connection. Please try again in a few minutes.' };
  // Loose cap on every attempt (stops floods); the strict cap below counts only valid submissions,
  // so someone who fixes a typo or picks the wrong CV file is not locked out.
  if (rateLimited(`enq-try:${ip}`, 30, 10 * 60 * 1000)) return busy;

  const parsed = base.safeParse(Object.fromEntries(['type', 'name', 'phone', 'email', 'message', 'courseTypeId', 'offeringId', 'jobId', 'docklockLink'].map((k) => [k, fd.get(k) ?? undefined])));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;

  const details: Record<string, string> = {};
  for (const k of DETAIL_KEYS) {
    const val = String(fd.get(k) ?? '').trim().slice(0, 300);
    if (val) details[k] = val;
  }
  if (v.docklockLink) {
    let ok = false;
    try { const u = new URL(v.docklockLink); ok = /^https?:$/.test(u.protocol) && /^\/share\/[A-Za-z0-9_-]{43}$/.test(u.pathname); } catch { /* invalid */ }
    if (!ok) return { error: 'The DockLock link should look like https://…/share/… . Copy it from DockLock > Share Documents.' };
    details.docklockLink = v.docklockLink;
  }

  // Only link to records that really exist.
  let offeringId: string | null = null, courseTypeId: string | null = null, jobId: string | null = null;
  if (v.offeringId) {
    const o = await db.query.offerings.findFirst({ where: (t, { eq }) => eq(t.id, v.offeringId!), with: { courseType: true, institute: true } });
    if (o) { offeringId = o.id; courseTypeId = o.courseTypeId; details.course ??= o.courseType.title; details.institute = o.institute.name; }
  }
  if (!courseTypeId && v.courseTypeId) courseTypeId = (await db.query.courseTypes.findFirst({ where: (t, { eq }) => eq(t.id, v.courseTypeId!), columns: { id: true } }))?.id ?? null;
  if (v.jobId) jobId = (await db.query.jobs.findFirst({ where: (t, { eq }) => eq(t.id, v.jobId!), columns: { id: true } }))?.id ?? null;

  let cv: { key: string; name: string; mime: string } | null = null;
  const f = v.type === 'JOB' ? fd.get('cv') : null;
  if (f instanceof File && f.size > 0) {
    const sniff = await checkCv(f);
    if (sniff) return { error: sniff };
  }
  if (rateLimited(`enq:${ip}`, 5, 10 * 60 * 1000)) return busy;
  if (v.type === 'JOB') {
    const r = await saveCv(f instanceof File ? f : null);
    if ('error' in r) return { error: r.error };
    if ('key' in r) cv = { key: r.key!, name: r.name!, mime: r.mime! };
  }

  const [row] = await db.insert(schema.enquiries).values({
    type: v.type, name: v.name, phone: v.phone, email: v.email || null, message: v.message || null,
    details, offeringId, courseTypeId, jobId,
    attachmentPath: cv?.key ?? null, attachmentName: cv?.name ?? null, attachmentMime: cv?.mime ?? null,
  }).returning({ id: schema.enquiries.id });
  await alertStaff({ id: row.id, type: v.type, name: v.name, phone: v.phone, about: details.position || details.course || details.service || details.topic });
  return { ok: true };
}
