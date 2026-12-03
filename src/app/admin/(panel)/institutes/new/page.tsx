import { requireUser } from '@/lib/auth';
import { PageHeader } from '@/components/admin/fields';
import { InstituteForm } from '../InstituteForm';
import { saveInstitute } from '../actions';

export default async function NewInstitute() {
  await requireUser();
  return (<><PageHeader title="Add institute" sub="After saving you can add the courses it offers." /><InstituteForm action={saveInstitute.bind(null, null)} /></>);
}
