import { notFound } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { PageHeader } from '@/components/admin/fields';
import { ConfirmButton } from '@/components/admin/form';
import { TestimonialForm } from '../TestimonialForm';
import { deleteTestimonial, saveTestimonial } from '../actions';

export default async function EditTestimonial({ params }: { params: { id: string } }) {
  await requireUser();
  const t = await db.query.testimonials.findFirst({ where: eq(schema.testimonials.id, params.id) });
  if (!t) notFound();
  return (<><PageHeader title={t.name}><ConfirmButton action={deleteTestimonial.bind(null, t.id)} /></PageHeader><TestimonialForm action={saveTestimonial.bind(null, t.id)} t={t} /></>);
}
