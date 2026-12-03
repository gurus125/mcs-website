import { asc, count, eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, PageHeader, Table, btn } from '@/components/admin/fields';

export default async function InstitutesPage() {
  await requireUser();
  const rows = await db.select({ i: schema.institutes, n: count(schema.offerings.id) }).from(schema.institutes)
    .leftJoin(schema.offerings, eq(schema.offerings.instituteId, schema.institutes.id)).groupBy(schema.institutes.id).orderBy(asc(schema.institutes.name));
  return (
    <>
      <PageHeader title="Institutes" sub="Training institutes, their courses, fees and batches."><a href="/admin/institutes/new" className={btn.primary}>+ Add institute</a></PageHeader>
      <Table head={['Institute', 'Location', 'Courses', 'Rating', 'Status']} empty="No institutes yet.">
        {rows.map(({ i, n }) => (
          <tr key={i.id} className="hover:bg-surface-100">
            <td className="px-4 py-3"><a href={`/admin/institutes/${i.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{i.name}</a></td>
            <td className="px-4 py-3">{i.city}, {i.state}</td>
            <td className="px-4 py-3">{n}</td>
            <td className="px-4 py-3">{i.rating != null && i.reviewCount > 0 ? `${i.rating.toFixed(1)} (${i.reviewCount})` : '—'}</td>
            <td className="space-x-1 px-4 py-3">{i.published ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}{i.verified && <Badge tone="blue">Verified</Badge>}{i.featured && <Badge tone="amber">Homepage</Badge>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
