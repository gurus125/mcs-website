import { notFound } from 'next/navigation';
import { and, asc, count, eq } from 'drizzle-orm';
import { Mail, MessageCircle, Phone } from 'lucide-react';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, Card, Input, PageHeader, Select, Textarea, btn } from '@/components/admin/fields';
import { ActionForm, ConfirmButton, SubmitButton } from '@/components/admin/form';
import { BOOKING_LABEL, BOOKING_NEXT, BOOKING_STATUS, BOOKING_TONE, SOURCE_LABEL, waLink } from '@/lib/booking';
import { feeText, fmtDate } from '@/lib/utils';
import { REPLY_LABEL } from '@/lib/partnerRules';
import { deleteBooking, updateBooking } from '../actions';

export default async function BookingPage({ params }: { params: { id: string } }) {
  const user = await requireUser();
  const b = await db.query.bookings.findFirst({ where: eq(schema.bookings.id, params.id), with: { batch: true, offering: { with: { institute: true } } } });
  if (!b) notFound();
  const staff = await db.select({ id: schema.users.id, name: schema.users.name }).from(schema.users).where(eq(schema.users.active, true)).orderBy(asc(schema.users.name));
  const inst = b.offering?.institute;
  const [{ partners }] = inst ? await db.select({ partners: count() }).from(schema.partnerAccounts).where(and(eq(schema.partnerAccounts.instituteId, inst.id), eq(schema.partnerAccounts.status, 'APPROVED'))) : [{ partners: 0 }];
  const where = `${b.courseTitle} at ${b.instituteName}, ${b.instituteCity}, batch ${fmtDate(b.batchDate)}`;
  const wa = waLink(b.phone, `Hello ${b.name.split(' ')[0]}, this is Marine Consultancy Services about your seat request ${b.ref}: ${where}.`);
  const rows: [string, React.ReactNode][] = [
    ['Course', `${b.courseTitle} (${b.courseCode})`], ['Institute', `${b.instituteName}, ${b.instituteCity}`], ['Batch starts', fmtDate(b.batchDate)], ['Fee when requested', feeText(b.fee)],
    ['Rank', b.rank || '—'], ['Requested', fmtDate(b.createdAt)], ['Came from', SOURCE_LABEL[b.source]],
  ];
  return (
    <>
      <a href="/admin/bookings" className="mb-3 inline-block text-sm font-bold text-ocean-600">← All bookings</a>
      <PageHeader title={b.name} sub={`Seat booking ${b.ref}`}>
        <Badge tone={BOOKING_TONE[b.status]}>{BOOKING_LABEL[b.status]}</Badge>
        {user.role === 'ADMIN' && <ConfirmButton action={deleteBooking.bind(null, b.id)} confirmText="Delete this booking permanently?" />}
      </PageHeader>
      <p className="mb-3 rounded-md bg-ocean-50 px-4 py-3 text-sm font-bold text-navy-900">Next step: {BOOKING_NEXT[b.status]}</p>
      {b.instituteReply ? (
        <p className={`mb-6 rounded-md px-4 py-3 text-sm font-bold ${b.instituteReply === 'CONFIRMED' ? 'bg-success-bg text-success' : 'bg-accent-100 text-[#8A5300]'}`}>{REPLY_LABEL[b.instituteReply]} from its partner portal{b.instituteReplyAt ? `, ${fmtDate(b.instituteReplyAt)}` : ''}. {b.instituteReply === 'CONFIRMED' ? 'No need to call them: collect the fee from the seafarer.' : 'Offer the seafarer another date.'}</p>
      ) : b.status === 'REQUESTED' && partners > 0 ? (
        <p className="mb-6 rounded-md border border-line bg-white px-4 py-3 text-sm text-ink">This institute is a partner. It was emailed about this request and can answer in its portal; the answer shows here. You can still call them.</p>
      ) : <div className="mb-3" />}
      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid content-start gap-6">
          <Card title="Seafarer">
            <div className="flex flex-wrap gap-2">
              <a href={`tel:${b.phone}`} className={btn.outline}><Phone size={16} aria-hidden />{b.phone}</a>
              {wa && <a href={wa} target="_blank" rel="noreferrer" className={btn.outline}><MessageCircle size={16} aria-hidden />WhatsApp</a>}
              {b.email && <a href={`mailto:${b.email}`} className={btn.outline}><Mail size={16} aria-hidden />{b.email}</a>}
            </div>
          </Card>
          <Card title="Seat requested">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{rows.map(([k, v]) => <div key={k}><dt className="text-xs font-bold text-ink-muted">{k}</dt><dd className="font-semibold text-navy-900">{v}</dd></div>)}</dl>
            {b.message && <><h3 className="mb-1 mt-5 text-xs font-bold text-ink-muted">Message</h3><p className="whitespace-pre-line text-sm text-navy-900">{b.message}</p></>}
          </Card>
          <Card title="Institute and batch">
            {inst ? <div className="flex flex-wrap gap-2">
              {inst.phone && <a href={`tel:${inst.phone}`} className={btn.outline}><Phone size={16} aria-hidden />Call institute: {inst.phone}</a>}
              {inst.email && <a href={`mailto:${inst.email}`} className={btn.outline}><Mail size={16} aria-hidden />{inst.email}</a>}
              {!inst.phone && !inst.email && <p className="text-sm text-ink-muted">No phone or email saved for this institute yet.</p>}
            </div> : <p className="text-sm text-ink-muted">This course is no longer listed for the institute.</p>}
            <p className="mt-4 text-sm text-navy-900">{b.batch ? <>The website shows <b>{b.batch.seatsLeft} of {b.batch.seatsTotal}</b> seats left in this batch.</> : 'This batch has been removed from the website.'}</p>
            {b.batch && inst && <p className="mt-1 text-sm text-ink-muted">Seats are not reduced automatically. After the institute confirms, <a href={`/admin/institutes/${inst.id}/offerings/${b.offeringId}`} className="font-bold text-ocean-600 hover:underline">update the seats left</a>.</p>}
          </Card>
        </div>
        <Card title="Pipeline" className="self-start">
          <ActionForm action={updateBooking.bind(null, b.id)}>
            <Select label="Status" name="status" defaultValue={b.status} options={BOOKING_STATUS.map((s) => [s, BOOKING_LABEL[s]] as [string, string])} />
            <Input label="Course fee agreed (₹)" name="fee" inputMode="numeric" defaultValue={b.fee ?? ''} hint="Leave empty while the fee is not known." />
            <Input label="Amount paid by seafarer (₹)" name="amountPaid" inputMode="numeric" defaultValue={b.amountPaid ?? ''} />
            <Input label="Our commission (₹)" name="commission" inputMode="numeric" defaultValue={b.commission ?? ''} hint="Counted as earned once the status is Paid or Attended." />
            <Select label="Assigned to" name="assignedToId" defaultValue={b.assignedToId ?? ''} options={[['', 'Nobody'], ...staff.map((s) => [s.id, s.name] as [string, string])]} />
            <Textarea label="Internal notes" name="notes" rows={5} wide={false} defaultValue={b.notes ?? ''} hint="Only staff can see these." />
            <SubmitButton>Save</SubmitButton>
          </ActionForm>
        </Card>
      </div>
    </>
  );
}
