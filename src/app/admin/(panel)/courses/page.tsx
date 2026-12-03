import { asc, count, eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, PageHeader, Table, btn } from '@/components/admin/fields';

export default async function CoursesPage({ searchParams }: { searchParams: { saved?: string } }) {
  await requireUser();
  const rows = await db.select({ c: schema.courseTypes, n: count(schema.offerings.id) }).from(schema.courseTypes)
    .leftJoin(schema.offerings, eq(schema.offerings.courseTypeId, schema.courseTypes.id)).groupBy(schema.courseTypes.id)
    .orderBy(asc(schema.courseTypes.sortOrder), asc(schema.courseTypes.title));
  return (
    <>
      <PageHeader title="Course catalogue" sub="Courses like DNS, GME or BST. Institutes then offer them with their own fee and batches.">
        <a href="/admin/courses/new" className={btn.primary}>+ Add course</a>
      </PageHeader>
      {searchParams.saved && <p className="mb-4 rounded-md bg-success-bg px-4 py-3 text-sm font-bold text-success">Course saved.</p>}
      <Table head={['Course', 'Category', 'Duration', 'Offered by', 'Status']} empty="No courses yet. Add your first course to show it on the homepage.">
        {rows.map(({ c, n }) => (
          <tr key={c.id} className="hover:bg-surface-100">
            <td className="px-4 py-3"><a href={`/admin/courses/${c.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{c.title}</a><div className="text-xs text-ink-muted">{c.code}</div></td>
            <td className="px-4 py-3">{c.category}</td>
            <td className="px-4 py-3">{c.duration}</td>
            <td className="px-4 py-3">{n} institute{n === 1 ? '' : 's'}</td>
            <td className="space-x-1 px-4 py-3">{c.published ? <Badge tone="green">Published</Badge> : <Badge>Hidden</Badge>}{c.featured && <Badge tone="amber">Homepage</Badge>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
