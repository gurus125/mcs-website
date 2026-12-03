import { notFound } from 'next/navigation';
import { and, asc, eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Card, Grid, Input, PageHeader, Table, btn, inputCls } from '@/components/admin/fields';
import { ActionForm, ConfirmButton, SubmitButton } from '@/components/admin/form';
import { fmtDate } from '@/lib/utils';
import { OfferingForm } from '../../../OfferingForm';
import { addBatch, deleteBatch, deleteOffering, saveOffering, updateSeats } from '../../../actions';

export default async function EditOffering({ params }: { params: { id: string; oid: string } }) {
  await requireUser();
  const o = await db.query.offerings.findFirst({
    where: and(eq(schema.offerings.id, params.oid), eq(schema.offerings.instituteId, params.id)),
    with: { institute: true, courseType: true, batches: { orderBy: [asc(schema.batches.startDate)] } },
  });
  if (!o) notFound();
  const courses = await db.select({ id: schema.courseTypes.id, title: schema.courseTypes.title }).from(schema.courseTypes).orderBy(asc(schema.courseTypes.title));
  return (
    <>
      <a href={`/admin/institutes/${o.instituteId}`} className="mb-3 inline-block text-sm font-bold text-ocean-600">← {o.institute.name}</a>
      <PageHeader title={o.courseType.title} sub={`at ${o.institute.name}`}>
        <ConfirmButton action={deleteOffering.bind(null, o.instituteId, o.id)} label="Remove from institute" confirmText="Remove this course and its batches from the institute?" />
      </PageHeader>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <Card title="Batches">
          <Table head={['Starts', 'Seats left', 'Note', '']} empty="No batches yet. Add the next intake below.">
            {o.batches.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-bold text-navy-900">{fmtDate(b.startDate)}{b.startDate.getTime() < Date.now() && <span className="ml-2 text-xs font-semibold text-ink-muted">(started)</span>}</td>
                <td className="px-4 py-3">
                  <ActionForm action={updateSeats.bind(null, b.id)} className="flex items-center gap-2">
                    <input name="seatsLeft" type="number" min={0} max={b.seatsTotal} defaultValue={b.seatsLeft} className={`${inputCls} w-20`} aria-label="Seats left" />
                    <span className="text-xs text-ink-muted">of {b.seatsTotal}</span>
                    <SubmitButton className={btn.small}>Update</SubmitButton>
                  </ActionForm>
                </td>
                <td className="px-4 py-3 text-ink-muted">{b.note}</td>
                <td className="px-4 py-3 text-right"><ConfirmButton action={deleteBatch.bind(null, b.id)} label="Delete" className={btn.small} confirmText="Delete this batch?" /></td>
              </tr>
            ))}
          </Table>
          <div className="mt-5 border-t border-line pt-5">
            <h3 className="mb-3 text-sm font-extrabold text-navy-900">Add a batch</h3>
            <ActionForm action={addBatch.bind(null, o.id)}>
              <Grid>
                <Input label="Start date" name="startDate" type="date" required />
                <Input label="Total seats" name="seatsTotal" type="number" min={1} required />
                <Input label="Seats left" name="seatsLeft" type="number" min={0} required />
                <Input label="Note (optional)" name="note" placeholder="Day scholar & hostel" />
              </Grid>
              <div><SubmitButton>Add batch</SubmitButton></div>
            </ActionForm>
          </div>
        </Card>
        <Card title="Fee & details"><OfferingForm action={saveOffering.bind(null, o.instituteId, o.id)} o={o} courses={courses} /></Card>
      </div>
    </>
  );
}
