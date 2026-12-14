import { and, count, eq, like, sql } from 'drizzle-orm';
import { CheckCircle2, Circle, Rocket } from 'lucide-react';
import { db, schema } from '@/db';
import { emailConfigured } from '@/docklock/server/mailer';
import { upcomingBatches } from '@/lib/catalog';
import { launchItems, type LaunchItem } from '@/lib/launchChecklist';
import { getSettings } from '@/lib/settings';
import { markLaunchItem } from './actions';

const n = async (q: Promise<{ n: number }[]>) => (await q)[0].n;

export async function LaunchChecklist({ isAdmin }: { isAdmin: boolean }) {
  const I = schema.institutes, J = schema.jobs;
  const [s, verified, featured, liveJobs, testimonials, batches, marks] = await Promise.all([
    getSettings(),
    n(db.select({ n: count() }).from(I).where(and(eq(I.published, true), eq(I.verified, true)))),
    n(db.select({ n: count() }).from(I).where(and(eq(I.published, true), eq(I.featured, true)))),
    n(db.select({ n: count() }).from(J).where(and(eq(J.published, true), sql`(${J.closesAt} is null or ${J.closesAt} >= unixepoch())`))),
    n(db.select({ n: count() }).from(schema.testimonials).where(eq(schema.testimonials.published, true))),
    upcomingBatches(),
    db.select({ key: schema.settings.key }).from(schema.settings).where(like(schema.settings.key, 'launch_done_%')),
  ]);
  const items = launchItems({
    phone: s.contact_phone, whatsapp: s.contact_whatsapp, email: s.contact_email, address: s.contact_address, alertEmails: s.alert_emails, logo: s.logo_image,
    social: [s.social_instagram, s.social_linkedin, s.social_youtube, s.social_twitter].filter(Boolean).length,
    emailSending: emailConfigured() && !process.env.EMAIL_TRANSPORT, appUrl: process.env.APP_URL ?? '',
    verifiedInstitutes: verified, upcomingBatches: batches.length, liveJobs, testimonials, featuredInstitutes: featured,
    confirmed: new Set(marks.map((m) => m.key.replace('launch_done_', ''))),
  });
  const required = items.filter((i) => i.required), left = required.filter((i) => !i.done).length;
  const rec = items.filter((i) => !i.required);
  const body = (
    <div className="grid gap-5 p-5 pt-0 min-[1025px]:grid-cols-2">
      <List title={`Needed before launch (${required.length - left} of ${required.length} done)`} items={required} isAdmin={isAdmin} />
      <List title="Recommended" items={rec} isAdmin={isAdmin} />
    </div>
  );
  return (
    <details open={left > 0} className="group mb-6 rounded-lg border border-line bg-white shadow-sm">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-5">
        <Rocket size={22} className={left ? 'text-accent-600' : 'text-success'} aria-hidden />
        <span className="text-lg font-extrabold text-navy-900">{left ? `Before you go live: ${left} thing${left === 1 ? '' : 's'} left` : 'Launch checklist: everything needed is done'}</span>
        <span className="ml-auto text-sm font-bold text-ocean-600"><span className="group-open:hidden">Show</span><span className="hidden group-open:inline">Hide</span></span>
      </summary>
      {body}
    </details>
  );
}

function List({ title, items, isAdmin }: { title: string; items: LaunchItem[]; isAdmin: boolean }) {
  return (
    <div>
      <h3 className="mb-2 text-sm font-extrabold uppercase tracking-[1px] text-ink-muted">{title}</h3>
      <ul className="grid gap-2">
        {items.map((i) => (
          <li key={i.id} className={`flex gap-3 rounded-md border p-3 ${i.done ? 'border-line bg-surface-100' : 'border-accent-500/40 bg-white'}`}>
            {i.done ? <CheckCircle2 size={20} className="mt-0.5 shrink-0 text-success" aria-label="Done" /> : <Circle size={20} className="mt-0.5 shrink-0 text-ink-muted" aria-label="Not done" />}
            <div className="min-w-0 flex-1">
              <div className="font-bold text-navy-900">{i.href && !i.done ? <a href={i.href} className="hover:text-ocean-600 hover:underline">{i.label}</a> : i.label}</div>
              {!i.done && <p className="mt-0.5 text-sm text-ink-muted">{i.detail}</p>}
            </div>
            {i.manual && isAdmin && (
              <form action={markLaunchItem.bind(null, i.id, !i.done)} className="shrink-0">
                <button type="submit" className="rounded-md border border-line px-2.5 py-1 text-xs font-bold text-ocean-600 hover:border-ocean-500">{i.done ? 'Undo' : 'Mark done'}</button>
              </form>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
