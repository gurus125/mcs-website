import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { inArray, sql, and } from 'drizzle-orm';
import { db, schema } from '@/db';
import { Badge, Card, Check, Grid, Input, Textarea, btn, inputCls } from '@/components/admin/fields';
import { ActionForm, SubmitButton } from '@/components/admin/form';
import { ownOffering, requirePartner } from '@/lib/partnerAuth';
import { istDay } from '@/lib/partnerRules';
import { fmtDate } from '@/lib/utils';
import { addBatch, deleteBatch, saveCourse, updateBatch } from '../../actions';
import { RemoveBatch } from '../../ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Course · Partner portal', robots: { index: false, follow: false } };

export default async function CoursePage({ params, searchParams }: { params: { oid: string }; searchParams: { added?: string } }) {
  const p = await requirePartner();
  const o = await ownOffering(p, params.oid);
  if (!o) notFound();
  const batches = await db.query.batches.findMany({ where: (t, { eq }) => eq(t.offeringId, o.id), orderBy: (t, { asc }) => [asc(t.startDate)] });
  const today = new Date(new Date().toDateString()).getTime();
  const upcoming = batches.filter((b) => b.startDate.getTime() >= today);
  const past = batches.filter((b) => b.startDate.getTime() < today).slice(-5).reverse();
  const ids = batches.map((b) => b.id);
  const active = ids.length
    ? await db.select({ id: schema.bookings.batchId, n: sql<number>`count(*)` }).from(schema.bookings)
      .where(and(inArray(schema.bookings.batchId, ids), inArray(schema.bookings.status, ['REQUESTED', 'CONFIRMED', 'PAID']))).groupBy(schema.bookings.batchId)
    : [];
  const requests = new Map(active.map((a) => [a.id, a.n]));
  return (
    <div className="grid gap-6">
      <div>
        <a href="/partners/courses" className="text-sm font-bold text-ocean-600">← All courses</a>
        <h1 className="mt-2 text-2xl font-extrabold tracking-[-0.5px] text-navy-900">{o.courseType.title}</h1>
        <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-ink-muted"><b className="text-navy-900">{o.courseType.code}</b>{o.published ? <Badge tone="green">On the website</Badge> : <Badge>Hidden from the website</Badge>}</p>
      </div>
      {searchParams.added === '1' && <p role="status" className="rounded-md bg-success-bg px-4 py-3 text-sm font-bold text-success">Course added. Now add the fee and your next batch date.</p>}

      <Card title="Upcoming batches">
        {upcoming.length === 0 ? <p className="text-sm text-ink-muted">No upcoming batch. Seafarers cannot request a seat until you add one.</p> : (
          <ul className="divide-y divide-line">
            {upcoming.map((b) => (
              <li key={b.id} className="grid gap-3 py-4 min-[1025px]:grid-cols-[180px_minmax(0,1fr)_auto] min-[1025px]:items-start">
                <div>
                  <b className="text-navy-900">{fmtDate(b.startDate)}</b>
                  {requests.get(b.id) ? <span className="block text-xs font-bold text-ocean-600">{requests.get(b.id)} seat request{requests.get(b.id) === 1 ? '' : 's'}</span> : null}
                  {b.seatsLeft === 0 && <span className="block text-xs font-bold text-danger">Shown as full</span>}
                </div>
                <ActionForm action={updateBatch.bind(null, b.id)} className="flex flex-wrap items-end gap-2">
                  <label className="block"><span className="mb-1 block text-xs font-bold text-navy-900">Seats open</span><input name="seatsLeft" type="number" min={0} max={1000} required defaultValue={b.seatsLeft} className={`${inputCls} w-24`} /></label>
                  <label className="block"><span className="mb-1 block text-xs font-bold text-navy-900">Total seats</span><input name="seatsTotal" type="number" min={1} max={1000} required defaultValue={b.seatsTotal} className={`${inputCls} w-24`} /></label>
                  <label className="block min-w-[160px] flex-1"><span className="mb-1 block text-xs font-bold text-navy-900">Note</span><input name="note" maxLength={200} defaultValue={b.note ?? ''} placeholder="e.g. Hostel available" className={inputCls} /></label>
                  <SubmitButton className={btn.small}>Update</SubmitButton>
                </ActionForm>
                <RemoveBatch action={deleteBatch.bind(null, b.id)} />
              </li>
            ))}
          </ul>
        )}
        <div id="add-batch" className="mt-5 scroll-mt-24 border-t border-line pt-5">
          <h3 className="mb-3 text-sm font-extrabold text-navy-900">Add a batch</h3>
          <ActionForm action={addBatch.bind(null, o.id)}>
            <Grid>
              <Input label="Start date" name="startDate" type="date" min={istDay()} required />
              <Input label="Note (optional)" name="note" maxLength={200} placeholder="e.g. Day scholar & hostel" />
              <Input label="Total seats" name="seatsTotal" type="number" min={1} max={1000} required />
              <Input label="Seats open now" name="seatsLeft" type="number" min={0} max={1000} required hint="Seats you can still give to new students." />
            </Grid>
            <div><SubmitButton>Add batch</SubmitButton></div>
          </ActionForm>
        </div>
        {past.length > 0 && <p className="mt-5 text-xs text-ink-muted">Recent past batches: {past.map((b) => fmtDate(b.startDate)).join(', ')}</p>}
      </Card>

      <Card title="Fee & course details">
        <ActionForm action={saveCourse.bind(null, o.id)}>
          <Grid>
            <Input label="Course fee (₹)" name="fee" inputMode="numeric" defaultValue={o.fee ?? ''} placeholder="Leave empty to show Fee on request" hint={o.feeSource ? `Shown to seafarers as from: ${o.feeSource}` : 'Seafarers see that the fee came from you, with today’s date.'} />
            <Input label="Fee note" name="feeNote" maxLength={300} defaultValue={o.feeNote ?? ''} placeholder="e.g. Hostel & exam fees extra" />
            <Input label="Mode" name="mode" maxLength={200} defaultValue={o.mode ?? ''} placeholder="Residential / Day scholar" />
            <Input label="Accreditation" name="accreditation" maxLength={300} defaultValue={o.accreditation ?? ''} placeholder="DG Shipping approved" />
            <Input label="Eligibility" name="eligibility" maxLength={500} defaultValue={o.eligibility ?? ''} placeholder="e.g. CoC holders, valid INDoS" wide />
            <Textarea label="Description" name="description" rows={4} maxLength={3000} defaultValue={o.description ?? ''} />
          </Grid>
          <Check name="published" label="Show this course on the website" hint="Untick to hide it without losing your batches." defaultChecked={o.published} />
          <div><SubmitButton>Save course details</SubmitButton></div>
        </ActionForm>
      </Card>
    </div>
  );
}
