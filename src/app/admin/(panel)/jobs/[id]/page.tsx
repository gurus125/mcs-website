import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { PageHeader } from '@/components/admin/fields';
import { ConfirmButton } from '@/components/admin/form';
import { fmtDate } from '@/lib/utils';
import { JobForm } from '../JobForm';
import { deleteJob, saveJob } from '../actions';

export default async function EditJob({ params }: { params: { id: string } }) {
  await requireUser();
  const j = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, params.id) });
  if (!j) notFound();
  return (
    <>
      <PageHeader title={j.title} sub={`${j.company} · last updated ${fmtDate(j.updatedAt)}${j.updatedBy ? ` by ${j.updatedBy}` : ''}`}>
        <a href={`/admin/enquiries?job=${j.id}`} className="inline-flex h-10 items-center rounded-md border-2 border-ocean-500 px-4 text-sm font-bold text-ocean-600">View applications</a>
        <ConfirmButton action={deleteJob.bind(null, j.id)} />
      </PageHeader>
      <JobForm action={saveJob.bind(null, j.id)} j={j} />
    </>
  );
}
