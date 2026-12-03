import { requireUser } from '@/lib/auth';
import { PageHeader } from '@/components/admin/fields';
import { JobForm } from '../JobForm';
import { saveJob } from '../actions';

export default async function NewJob() {
  await requireUser();
  return (<><PageHeader title="Post a job" /><JobForm action={saveJob.bind(null, null)} /></>);
}
