import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { AlertTriangle, ArrowRight, BadgeCheck, CheckCircle2, Clock, ExternalLink, Users, XCircle } from 'lucide-react';
import { Badge, Card } from '@/components/admin/fields';
import { currentPartner, isActivePartner, type Partner } from '@/lib/partnerAuth';
import { instituteRequests, partnerOverview } from '@/lib/partnerData';
import { profileGaps } from '@/lib/partnerRules';
import { feeText, fmtDate, timeAgo } from '@/lib/utils';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';

export default async function PartnerHome({ searchParams }: { searchParams: { registered?: string; reset?: string } }) {
  const p = await currentPartner();
  if (!p) redirect('/partners/login');
  const resetNote = searchParams.reset === '1' && <p role="status" className="mx-auto mb-4 w-full max-w-[640px] rounded-md bg-success-bg px-4 py-3 text-sm font-bold text-success">Your new password is saved and you are signed in. Other devices were signed out.</p>;
  if (!isActivePartner(p)) return <>{resetNote}<StatusScreen p={p} justRegistered={searchParams.registered === '1'} /></>;

  const i = p.institute;
  const [o, waiting] = await Promise.all([partnerOverview(i.id), instituteRequests(i.id, { waitingOnly: true, limit: 5 })]);
  const gaps = profileGaps(i, o.profileInput);
  const noBatch = o.courses.filter((c) => c.published && c.upcoming === 0);
  // Courses with demand or batches first; the long tail of quiet courses folds away.
  const ranked = [...o.courses].sort((x, y) => y.asked60 + y.requests90 - (x.asked60 + x.requests90) || y.upcoming - x.upcoming || Number(y.published) - Number(x.published));
  const busy = ranked.filter((c) => c.asked60 > 0 || c.requests90 > 0 || c.upcoming > 0);
  const top = busy.length ? busy : ranked.slice(0, 6);
  const rest = ranked.slice(top.length);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
      {resetNote}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[-0.5px] text-navy-900">{i.name}</h1>
          <p className="mt-1 text-sm text-ink-muted">Signed in as {p.account.name}{p.account.designation ? `, ${p.account.designation}` : ''}</p>
        </div>
        {i.published && <a href={`/institutes/${i.slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-sm font-bold text-ocean-600">View your page on the website<ExternalLink size={14} aria-hidden /></a>}
      </div>

      <div className="grid grid-cols-2 gap-3 min-[1025px]:grid-cols-4">
        <Tile href="/partners/requests" icon={<Clock size={18} />} label="Waiting for your answer" value={o.waiting} tone={o.waiting ? 'amber' : undefined} />
        <Tile href="/partners/requests" icon={<CheckCircle2 size={18} />} label="Seats held, fee being collected" value={o.held} />
        <Tile href="/partners/requests" icon={<Users size={18} />} label="Seats filled through us" value={o.filled} />
        <Tile href="/partners/courses" icon={<BadgeCheck size={18} />} label="Upcoming batches listed" value={o.upcomingBatches} />
      </div>

      {waiting.length > 0 && (
        <Card title="Seafarers waiting for your answer">
          <ul className="divide-y divide-line">
            {waiting.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <span className="min-w-0"><b className="text-navy-900">{r.name}</b>{r.rank && <span className="text-ink-muted">, {r.rank}</span>}<span className="block text-sm text-ink-muted">{r.courseCode} · batch starts {fmtDate(r.batchDate)} · asked {timeAgo(r.createdAt)}</span></span>
                <a href={`/partners/requests#${r.ref}`} className="inline-flex items-center gap-1 text-sm font-bold text-ocean-600">Answer<ArrowRight size={14} aria-hidden /></a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Your courses and the demand we see">
        {o.courses.length === 0 ? (
          <p className="text-sm text-ink-muted">No courses listed yet. <a href="/partners/courses" className="font-bold text-ocean-600">Add your first course</a> so seafarers can find you.</p>
        ) : (
          <>
            <p className="-mt-2 mb-4 text-sm text-ink-muted"><b className="text-navy-900">Asking us</b> counts seafarers who enquired with us about that course in the last 60 days, at any institute. <b className="text-navy-900">Requests</b> counts seat requests for your own batches in the last 90 days.</p>
            <DemandTable rows={top} />
            {rest.length > 0 && (
              <details className="group mt-3">
                <summary className="cursor-pointer list-none text-sm font-bold text-ocean-600">Show {rest.length} more course{rest.length === 1 ? '' : 's'} with no batch and no recent demand <span className="inline-block transition group-open:rotate-180" aria-hidden>▾</span></summary>
                <div className="mt-3"><DemandTable rows={rest} /></div>
              </details>
            )}
            {noBatch.some((c) => c.asked60 > 0) && (
              <p className="mt-4 flex gap-2 rounded-md bg-accent-100 px-4 py-3 text-sm text-[#5C3A00]"><AlertTriangle size={18} className="mt-0.5 shrink-0" aria-hidden /><span>Seafarers are asking us about {noBatch.filter((c) => c.asked60 > 0).map((c) => c.code).join(', ')}, but you have no upcoming batch listed. Add a date and we can send them to you.</span></p>
            )}
          </>
        )}
      </Card>

      <div className="grid gap-6 min-[1025px]:grid-cols-2">
        <Card title={gaps.length ? `Make your page stronger (${gaps.length} to do)` : 'Your page is complete'}>
          {gaps.length ? (
            <ul className="grid gap-2">{gaps.map((g) => <li key={g.label}><a href={g.href} className="flex items-start gap-2 text-sm text-navy-900 hover:text-ocean-600"><span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent-500" aria-hidden />{g.label}</a></li>)}</ul>
          ) : <p className="text-sm text-ink-muted">Seafarers see everything they need to choose you. Keep batch dates and seats open up to date.</p>}
        </Card>
        <Card title="Verified badge">
          {i.verified
            ? <p className="flex gap-2 text-sm text-ink"><BadgeCheck size={18} className="shrink-0 text-success" aria-hidden />Your page shows the Verified institute badge.</p>
            : <p className="text-sm text-ink">Your page does not show the Verified badge yet. Our team adds it after checking your DG Shipping approval. Send us a copy of your approval letter and we will look at it.</p>}
        </Card>
      </div>
    </div>
  );
}

type DemandRow = Awaited<ReturnType<typeof partnerOverview>>['courses'][number];

function DemandTable({ rows }: { rows: DemandRow[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] text-left text-sm">
        <thead className="text-xs uppercase tracking-[0.5px] text-ink-muted"><tr><th className="py-2 pr-3 font-bold">Course</th><th className="py-2 pr-3 font-bold">Asking us</th><th className="py-2 pr-3 font-bold">Requests</th><th className="py-2 pr-3 font-bold">Next batch</th><th className="py-2 font-bold">Fee</th></tr></thead>
        <tbody className="divide-y divide-line">
          {rows.map((c) => (
                    <tr key={c.id}>
                      <td className="py-3 pr-3"><a href={`/partners/courses/${c.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{c.code}</a><span className="block max-w-[260px] truncate text-xs text-ink-muted">{c.title}</span>{!c.published && <Badge>Hidden</Badge>}</td>
                      <td className="py-3 pr-3 font-bold text-navy-900">{c.asked60}</td>
                      <td className="py-3 pr-3 font-bold text-navy-900">{c.requests90}</td>
                      <td className="py-3 pr-3">{c.nextBatch ? <>{fmtDate(c.nextBatch.startDate)}<span className="block text-xs text-ink-muted">{c.openSeats} open seat{c.openSeats === 1 ? '' : 's'} across {c.upcoming} batch{c.upcoming === 1 ? '' : 'es'}</span></> : c.published ? <a href={`/partners/courses/${c.id}#add-batch`} className="font-bold text-[#8A5300]">No batch listed · Add one</a> : <span className="text-ink-muted">—</span>}</td>
                      <td className="py-3">{c.fee == null ? <a href={`/partners/courses/${c.id}`} className="font-bold text-[#8A5300]">Add fee</a> : feeText(c.fee)}</td>
                    </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tile({ href, icon, label, value, tone }: { href: string; icon: ReactNode; label: string; value: number; tone?: 'amber' }) {
  return (
    <a href={href} className={`rounded-lg border bg-white p-4 shadow-sm transition hover:border-ocean-500 ${tone ? 'border-accent-500' : 'border-line'}`}>
      <span className={`flex items-center gap-2 text-xs font-bold uppercase tracking-[0.4px] ${tone ? 'text-[#8A5300]' : 'text-ink-muted'}`} aria-hidden>{icon}</span>
      <span className="mt-2 block text-[28px] font-extrabold leading-8 text-navy-900">{value}</span>
      <span className="mt-1 block text-sm font-semibold text-ink-muted">{label}</span>
    </a>
  );
}

async function StatusScreen({ p, justRegistered }: { p: Partner; justRegistered: boolean }) {
  const a = p.account, app = a.application;
  const s = await getSettings();
  const contact = s.contact_phone ? `call us on ${s.contact_phone}` : 'contact us';
  if (a.status === 'REJECTED') {
    return (
      <div className="mx-auto grid max-w-[640px] gap-4 rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8">
        <XCircle size={40} className="text-danger" aria-hidden />
        <h1 className="text-2xl font-extrabold text-navy-900">We could not approve this registration</h1>
        {a.staffNote && <p className="rounded-md bg-surface-100 px-4 py-3 text-ink"><b className="text-navy-900">Reason:</b> {a.staffNote}</p>}
        <p className="text-ink">If something was missing or wrong, please {contact} or <a href="/contact?topic=institute" className="font-bold text-ocean-600 underline">send us a message</a>. We can look at it again.</p>
      </div>
    );
  }
  if (a.status === 'APPROVED') {
    return (
      <div className="mx-auto max-w-[640px] rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8">
        <h1 className="text-2xl font-extrabold text-navy-900">Your account is not linked to an institute</h1>
        <p className="mt-3 text-ink">Please {contact} and we will link it.</p>
      </div>
    );
  }
  return (
    <div className="mx-auto grid max-w-[680px] gap-5">
      <div className="rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8">
        {justRegistered ? <CheckCircle2 size={40} className="text-success" aria-hidden /> : <Clock size={40} className="text-accent-600" aria-hidden />}
        <h1 className="mt-3 text-2xl font-extrabold text-navy-900">{justRegistered ? 'Registration received' : 'We are checking your institute'}</h1>
        <p className="mt-2 text-ink">Thank you, {a.name}. Before {app.name} goes live, our team checks it. Your courses, batch dates and seat requests open here as soon as it is approved.</p>
        <ol className="mt-5 grid gap-3 text-sm text-ink">
          <li className="flex gap-3"><Step n={1} /><span>We check MTI number <b className="text-navy-900">{app.mtiNumber}</b> against DG Shipping’s list of approved institutes.</span></li>
          <li className="flex gap-3"><Step n={2} /><span>We call the institute on <b className="text-navy-900">{app.phone}</b> to confirm you work there.</span></li>
          <li className="flex gap-3"><Step n={3} /><span>We email <b className="text-navy-900">{a.email}</b> once you are approved.</span></li>
        </ol>
        {a.claimInstituteId && <p className="mt-5 rounded-md bg-ocean-50 px-4 py-3 text-sm text-ocean-600"><b>Your institute is already listed on our site.</b> Once approved, you will manage that page instead of starting a new one.</p>}
      </div>
      <div className="rounded-lg border border-line bg-white p-6 text-sm shadow-sm">
        <h2 className="font-extrabold text-navy-900">What you sent us</h2>
        <dl className="mt-3 grid gap-x-6 gap-y-2 min-[641px]:grid-cols-2">
          {[['Institute', app.name], ['MTI number', app.mtiNumber], ['City', `${app.city}, ${app.state}`], ['Institute phone', app.phone], ['Courses ticked', String(app.courseTypeIds.length)], ['Your mobile', a.phone]].map(([k, v]) => <div key={k}><dt className="text-xs font-bold uppercase tracking-[0.4px] text-ink-muted">{k}</dt><dd className="font-semibold text-navy-900">{v}</dd></div>)}
        </dl>
        <p className="mt-4 text-ink-muted">Something wrong? Please {contact} and we will correct it before approval.</p>
      </div>
    </div>
  );
}

const Step = ({ n }: { n: number }) => <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-ocean-50 text-xs font-extrabold text-ocean-600">{n}</span>;
