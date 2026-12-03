import { asc, desc } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, PageHeader, Table, btn } from '@/components/admin/fields';

export default async function TestimonialsPage() {
  await requireUser();
  const rows = await db.query.testimonials.findMany({ orderBy: [asc(schema.testimonials.sortOrder), desc(schema.testimonials.createdAt)] });
  return (
    <>
      <PageHeader title="Testimonials" sub="The homepage shows up to six published testimonials."><a href="/admin/testimonials/new" className={btn.primary}>+ Add testimonial</a></PageHeader>
      <Table head={['Name', 'Quote', 'Stars', 'Status']} empty="No testimonials yet. The section stays hidden until you add one.">
        {rows.map((t) => (
          <tr key={t.id} className="hover:bg-surface-100">
            <td className="px-4 py-3"><a href={`/admin/testimonials/${t.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{t.name}</a><div className="text-xs text-ink-muted">{t.role}</div></td>
            <td className="max-w-[420px] truncate px-4 py-3">{t.text}</td>
            <td className="px-4 py-3">{t.rating}★</td>
            <td className="px-4 py-3">{t.published ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
