import { notFound } from 'next/navigation';
import { and, asc, eq, inArray, ne } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, Card, Check, Input, PageHeader, btn, inputCls } from '@/components/admin/fields';
import { ActionForm, SubmitButton } from '@/components/admin/form';
import { PARTNER_LABEL, PARTNER_TONE } from '@/lib/partnerRules';
import { fmtDate, timeAgo, webHref } from '@/lib/utils';
import { approvePartner, rejectPartner, relinkPartner, setPartnerEnabled, setPartnerPassword } from '../actions';

export default async function PartnerPage({ params, searchParams }: { params: { id: string }; searchParams: { approved?: string; rejected?: string } }) {
  await requireUser();
  const a = await db.query.partnerAccounts.findFirst({ where: eq(schema.partnerAccounts.id, params.id), with: { institute: true } });
  if (!a) notFound();
  const app = a.application;
  const [courses, institutes, sameMti, colleagues] = await Promise.all([
    app.courseTypeIds.length ? db.select({ id: schema.courseTypes.id, code: schema.courseTypes.code, title: schema.courseTypes.title }).from(schema.courseTypes).where(inArray(schema.courseTypes.id, app.courseTypeIds)) : [],
    db.select({ id: schema.institutes.id, name: schema.institutes.name, city: schema.institutes.city, mti: schema.institutes.mtiNumber }).from(schema.institutes).orderBy(asc(schema.institutes.name)),
    db.query.institutes.findFirst({ where: eq(schema.institutes.mtiNumber, app.mtiNumber), columns: { id: true, name: true, city: true } }),
    a.instituteId ? db.select({ id: schema.partnerAccounts.id, name: schema.partnerAccounts.name, status: schema.partnerAccounts.status }).from(schema.partnerAccounts).where(and(eq(schema.partnerAccounts.instituteId, a.instituteId), ne(schema.partnerAccounts.id, a.id))) : [],
  ]);
  const claim = a.claimInstituteId ?? sameMti?.id ?? '';
  const site = webHref(app.website);
  const row = (k: string, v: React.ReactNode) => <div><dt className="text-xs font-bold uppercase tracking-[0.4px] text-ink-muted">{k}</dt><dd className="font-semibold text-navy-900">{v || '—'}</dd></div>;
  return (
    <>
      <a href={`/admin/partners?status=${a.status}`} className="mb-3 inline-block text-sm font-bold text-ocean-600">← Institute partners</a>
      <PageHeader title={app.name} sub={`Registered ${fmtDate(a.createdAt)} (${timeAgo(a.createdAt)})${a.reviewedBy ? ` · last decision by ${a.reviewedBy}, ${fmtDate(a.reviewedAt)}` : ''}`}>
        <Badge tone={PARTNER_TONE[a.status]}>{PARTNER_LABEL[a.status]}</Badge>
      </PageHeader>
      {searchParams.approved && <p className="mb-4 rounded-md bg-success-bg px-4 py-3 text-sm font-bold text-success">Approved. The institute can now sign in and manage its page{a.institute ? <> (<a className="underline" href={`/admin/institutes/${a.institute.id}`}>{a.institute.name}</a>)</> : ''}.</p>}
      {searchParams.rejected && a.status === 'REJECTED' && <p className="mb-4 rounded-md bg-surface-100 px-4 py-3 text-sm font-bold text-navy-900">Rejected. The institute sees your reason when they sign in{a.email ? ' and was emailed' : ''}.</p>}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Card title="What they sent">
          <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            {row('MTI number', app.mtiNumber)}{row('City', `${app.city}, ${app.state}`)}{row('Established', app.established)}
            {row('Institute phone', app.phone)}{row('Institute email', app.email)}{row('Website', site ? <a href={site} target="_blank" rel="noreferrer" className="text-ocean-600">{app.website}</a> : null)}
            {row('Address', app.address)}
          </dl>
          {app.about && <p className="mt-4 whitespace-pre-line rounded-md bg-surface-100 p-3 text-sm text-ink">{app.about}</p>}
          <h3 className="mt-5 text-sm font-extrabold text-navy-900">Registered by</h3>
          <dl className="mt-2 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
            {row('Name', `${a.name}${a.designation ? `, ${a.designation}` : ''}`)}{row('Mobile', a.phone)}{row('Sign-in email', a.email)}
          </dl>
          <h3 className="mt-5 text-sm font-extrabold text-navy-900">Courses they say they run ({courses.length})</h3>
          <p className="mt-1 text-sm text-ink">{courses.length ? courses.map((c) => c.code).join(', ') : 'None ticked.'}</p>
        </Card>

        {(a.status === 'PENDING' || a.status === 'REJECTED') && (
          <>
            <Card title="Check before you approve">
              <ol className="grid list-decimal gap-2 pl-5 text-sm text-ink">
                <li>Look up MTI number <b>{app.mtiNumber}</b> in DG Shipping’s list of approved institutes and check the name and city match.</li>
                <li>Call the institute on its official number (from DG Shipping’s list or its own website, not only the number typed here) and ask for <b>{a.name}</b>.</li>
                <li>{sameMti ? <>This MTI number is already on the site as <a className="font-bold text-ocean-600" href={`/admin/institutes/${sameMti.id}`}>{sameMti.name}, {sameMti.city}</a>. Link the account to it instead of creating a second page.</> : 'No institute on the site has this MTI number yet, so approving creates a new page.'}</li>
              </ol>
            </Card>
            <Card title="Approve">
              <ActionForm action={approvePartner.bind(null, a.id)}>
                <fieldset className="grid gap-3">
                  <label className="flex items-start gap-2.5 text-sm"><input type="radio" name="mode" value="new" defaultChecked={!claim} disabled={!!sameMti} className="mt-1 accent-ocean-500" /><span><b className="text-navy-900">Create a new institute page</b> from what they sent. It goes live straight away, without the Verified badge.{sameMti && <span className="block text-xs text-ink-muted">Not possible: the MTI number is already listed.</span>}</span></label>
                  <label className="flex items-start gap-2.5 text-sm"><input type="radio" name="mode" value="link" defaultChecked={!!claim} className="mt-1 accent-ocean-500" /><span><b className="text-navy-900">Link to an existing institute</b> page. Their details there stay as they are until they edit them.</span></label>
                  <select name="instituteId" defaultValue={claim} className={`${inputCls} max-w-[520px]`} aria-label="Existing institute">
                    <option value="">Choose the institute…</option>
                    {institutes.map((i) => <option key={i.id} value={i.id}>{i.name}, {i.city}{i.mti ? ` (MTI ${i.mti})` : ''}</option>)}
                  </select>
                </fieldset>
                {courses.length > 0 && <Check name="addCourses" defaultChecked label={`Add the ${courses.length} course${courses.length === 1 ? '' : 's'} they ticked`} hint="Only those the institute does not list yet. Fee shows as on request until they add it." />}
                <div><SubmitButton>Approve</SubmitButton></div>
              </ActionForm>
            </Card>
            {a.status === 'PENDING' && (
              <Card title="Reject">
                <ActionForm action={rejectPartner.bind(null, a.id)}>
                  <label className="block"><span className="mb-1 block text-[13px] font-bold text-navy-900">Reason (the institute sees this) *</span><textarea name="staffNote" rows={3} maxLength={1000} required className={inputCls} placeholder="e.g. We could not reach the institute on its official number. Please call us." /></label>
                  <div><SubmitButton className={btn.danger}>Reject</SubmitButton></div>
                </ActionForm>
              </Card>
            )}
            {a.status === 'REJECTED' && a.staffNote && <Card title="Rejected"><p className="text-sm text-ink">Reason given: {a.staffNote}</p><p className="mt-2 text-xs text-ink-muted">You can still approve above if things are now in order.</p></Card>}
          </>
        )}

        {a.status === 'APPROVED' && (
          <Card title="Institute page">
            {a.institute ? <p className="text-sm text-ink">Manages <a className="font-bold text-ocean-600" href={`/admin/institutes/${a.institute.id}`}>{a.institute.name}, {a.institute.city}</a>.{a.lastLoginAt ? ` Last signed in ${timeAgo(a.lastLoginAt)}.` : ' Has not signed in since approval.'}</p> : <p className="text-sm font-bold text-danger">The institute page was deleted. Link this account to another page below.</p>}
            {colleagues.length > 0 && <p className="mt-2 text-sm text-ink-muted">Other accounts for this institute: {colleagues.map((c, k) => <span key={c.id}>{k > 0 && ', '}<a className="font-bold text-ocean-600" href={`/admin/partners/${c.id}`}>{c.name}</a> ({PARTNER_LABEL[c.status].toLowerCase()})</span>)}</p>}
            <ActionForm action={relinkPartner.bind(null, a.id)} className="mt-4 flex flex-wrap items-end gap-2">
              <label className="block min-w-[260px] flex-1"><span className="mb-1 block text-[13px] font-bold text-navy-900">Move to another institute page</span>
                <select name="instituteId" defaultValue={a.instituteId ?? ''} className={inputCls}>
                  <option value="">Choose…</option>
                  {institutes.map((i) => <option key={i.id} value={i.id}>{i.name}, {i.city}</option>)}
                </select>
              </label>
              <SubmitButton className={btn.outline}>Link</SubmitButton>
            </ActionForm>
          </Card>
        )}

        <Card title="Account">
          <div className="flex flex-wrap gap-2">
            {a.status === 'DISABLED'
              ? <form action={setPartnerEnabled.bind(null, a.id, true)}><button className={btn.primary}>Switch on again</button></form>
              : <form action={setPartnerEnabled.bind(null, a.id, false)}><button className={btn.danger}>Switch off this account</button></form>}
          </div>
          <p className="mt-2 text-xs text-ink-muted">Switched off: they cannot sign in and are signed out everywhere. Their institute page stays on the website.</p>
          <div className="mt-5 border-t border-line pt-5">
            <h3 className="mb-1 text-sm font-extrabold text-navy-900">Set a new password</h3>
            <p className="mb-3 text-xs text-ink-muted">For an institute that forgot it. Call them back on the institute’s official number first, then tell them the new password.</p>
            <ActionForm action={setPartnerPassword.bind(null, a.id)} className="flex flex-wrap items-end gap-2">
              <div className="min-w-[240px] flex-1"><Input label="New password" name="password" type="text" minLength={8} required autoComplete="off" /></div>
              <SubmitButton className={btn.outline}>Set password</SubmitButton>
            </ActionForm>
          </div>
        </Card>
      </div>
    </>
  );
}
