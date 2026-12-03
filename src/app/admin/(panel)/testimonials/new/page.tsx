import { requireUser } from '@/lib/auth';
import { PageHeader } from '@/components/admin/fields';
import { TestimonialForm } from '../TestimonialForm';
import { saveTestimonial } from '../actions';

export default async function NewTestimonial() {
  await requireUser();
  return (<><PageHeader title="Add testimonial" /><TestimonialForm action={saveTestimonial.bind(null, null)} /></>);
}
