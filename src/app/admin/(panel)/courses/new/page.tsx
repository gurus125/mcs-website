import { requireUser } from '@/lib/auth';
import { PageHeader } from '@/components/admin/fields';
import { CourseForm } from '../CourseForm';
import { saveCourse } from '../actions';

export default async function NewCourse() {
  await requireUser();
  return (<><PageHeader title="Add course" sub="After saving, add it to institutes with their fee and batches." /><CourseForm action={saveCourse.bind(null, null)} /></>);
}
