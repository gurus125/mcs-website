import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { PageHeader } from '@/components/admin/fields';
import { ConfirmButton } from '@/components/admin/form';
import { fmtDate } from '@/lib/utils';
import { CourseForm } from '../CourseForm';
import { deleteCourse, saveCourse } from '../actions';

export default async function EditCourse({ params }: { params: { id: string } }) {
  await requireUser();
  const c = await db.query.courseTypes.findFirst({ where: eq(schema.courseTypes.id, params.id) });
  if (!c) notFound();
  return (
    <>
      <PageHeader title={c.title} sub={`Last updated ${fmtDate(c.updatedAt)}${c.updatedBy ? ` by ${c.updatedBy}` : ''}`}>
        <ConfirmButton action={deleteCourse.bind(null, c.id)} confirmText="Delete this course? Institutes offering it will lose this course too." />
      </PageHeader>
      <CourseForm action={saveCourse.bind(null, c.id)} c={c} />
    </>
  );
}
