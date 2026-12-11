import { notFound } from 'next/navigation';
import { and, asc, eq, sql } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, Card, Input, PageHeader, Table, btn } from '@/components/admin/fields';
import { ActionForm, ConfirmButton, ImageField, SubmitButton } from '@/components/admin/form';
import { ratingsByInstitute } from '@/lib/catalog';
import { feeText, fmtDate, inr } from '@/lib/utils';
import { InstituteForm } from '../InstituteForm';
import { OfferingForm } from '../OfferingForm';
import { addPhoto, deleteInstitute, deletePhoto, movePhoto, saveInstitute, saveOffering } from '../actions';

export default async function EditInstitute({ params, searchParams }: { params: { id: string }; searchParams: { created?: string } }) {
  await requireUser();
  const i = await db.query.institutes.findFirst({
    where: eq(schema.institutes.id, params.id),
    with: { offerings: { with: { courseType: true, batches: { orderBy: [asc(schema.batches.startDate)] } } } },
  });
  if (!i) notFound();
  const courses = await db.select({ id: schema.courseTypes.id, title: schema.courseTypes.title }).from(schema.courseTypes).orderBy(asc(schema.courseTypes.title));
  const offered = new Set(i.offerings.map((o) => o.courseTypeId));
  const available = courses.filter((c) => !offered.has(c.id));
  const now = Date.now();
  const photos = await db.select().from(schema.institutePhotos).where(eq(schema.institutePhotos.instituteId, i.id)).orderBy(asc(schema.institutePhotos.sortOrder), asc(schema.institutePhotos.createdAt));
  const rating = (await ratingsByInstitute([i.id])).get(i.id);
  const [{ pending }] = await db.select({ pending: sql<number>`count(*)` }).from(schema.reviews).where(and(eq(schema.reviews.instituteId, i.id), eq(schema.reviews.status, 'PENDING')));
  const partners = await db.select({ id: schema.partnerAccounts.id, name: schema.partnerAccounts.name, status: schema.partnerAccounts.status }).from(schema.partnerAccounts).where(eq(schema.partnerAccounts.instituteId, i.id));
  return (
    <>
      <PageHeader title={i.name} sub={`Last updated ${fmtDate(i.updatedAt)}${i.updatedBy ? ` by ${i.updatedBy}` : ''}`}>
        <ConfirmButton action={deleteInstitute.bind(null, i.id)} confirmText="Delete this institute and all its courses and batches?" />
      </PageHeader>
      {searchParams.created && <p className="mb-4 rounded-md bg-success-bg px-4 py-3 text-sm font-bold text-success">Institute created. Now add the courses it offers below.</p>}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-white px-5 py-3 text-sm shadow-sm">
          <span className="font-bold text-navy-900">{rating ? `★ ${rating.rating.toFixed(1)} from ${rating.count} approved review${rating.count === 1 ? '' : 's'}` : 'No approved reviews yet'}</span>
          {pending > 0 && <a href={`/admin/reviews?status=PENDING&institute=${i.id}`}><Badge tone="amber">{pending} waiting for approval</Badge></a>}
          {partners.map((p) => <a key={p.id} href={`/admin/partners/${p.id}`} title="Institute partner account"><Badge tone={p.status === 'APPROVED' ? 'blue' : 'grey'}>Partner account: {p.name}{p.status === 'APPROVED' ? '' : ` (${p.status.toLowerCase()})`}</Badge></a>)}
          {i.published && <a href={`/institutes/${i.slug}`} target="_blank" className="ml-auto font-bold text-ocean-600">View public page ↗</a>}
        </div>
        <Card title="Courses offered">
          <Table head={['Course', 'Fee', 'Next batch', 'Status']} empty="No courses added yet.">
            {i.offerings.map((o) => {
              const next = o.batches.find((b) => b.startDate.getTime() >= now);
              return (
                <tr key={o.id} className="hover:bg-surface-100">
                  <td className="px-4 py-3"><a href={`/admin/institutes/${i.id}/offerings/${o.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{o.courseType.title}</a></td>
                  <td className="px-4 py-3">{feeText(o.fee)}</td>
                  <td className="px-4 py-3">{next ? `${fmtDate(next.startDate)} · ${next.seatsLeft} seats left` : <span className="text-ink-muted">No upcoming batch</span>}</td>
                  <td className="px-4 py-3">{o.published ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}</td>
                </tr>
              );
            })}
          </Table>
          <div className="mt-5 border-t border-line pt-5">
            <h3 className="mb-3 text-sm font-extrabold text-navy-900">Add a course to this institute</h3>
            {courses.length === 0 ? <p className="text-sm text-ink-muted">First add courses in the <a className="font-bold text-ocean-600" href="/admin/courses/new">Course catalogue</a>.</p>
              : available.length === 0 ? <p className="text-sm text-ink-muted">This institute already offers every course in the catalogue.</p>
              : <OfferingForm action={saveOffering.bind(null, i.id, null)} courses={available} />}
          </div>
        </Card>
        <Card title={`Gallery (${photos.length})`}>
          {photos.length > 0 && (
            <ul className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {photos.map((p, k) => (
                <li key={p.id} className="overflow-hidden rounded-md border border-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.url} alt={p.caption ?? ''} className="aspect-[4/3] w-full object-cover" />
                  <div className="flex items-center gap-1 p-2">
                    <span className="min-w-0 flex-1 truncate text-xs text-ink-muted">{p.caption || 'No caption'}</span>
                    {k > 0 && <form action={movePhoto.bind(null, i.id, p.id, -1)}><button className={btn.small} aria-label="Move earlier">←</button></form>}
                    {k < photos.length - 1 && <form action={movePhoto.bind(null, i.id, p.id, 1)}><button className={btn.small} aria-label="Move later">→</button></form>}
                    <ConfirmButton action={deletePhoto.bind(null, i.id, p.id)} label="Remove" className={btn.small} confirmText="Remove this photo from the gallery?" />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <ActionForm action={addPhoto.bind(null, i.id)}>
            <ImageField name="url" label="Add a photo" hint="Campus, classrooms, simulators, drills. JPG/PNG/WebP up to 5 MB." />
            <Input label="Caption (optional)" name="caption" maxLength={120} />
            <div><SubmitButton>Add to gallery</SubmitButton></div>
          </ActionForm>
        </Card>
        <InstituteForm action={saveInstitute.bind(null, i.id)} i={i} />
      </div>
    </>
  );
}
