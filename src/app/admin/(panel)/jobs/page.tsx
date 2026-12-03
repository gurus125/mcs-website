import { desc } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, PageHeader, Table, btn } from '@/components/admin/fields';
import { fmtDate } from '@/lib/utils';

export default async function JobsPage({ searchParams }: { searchParams: { saved?: string } }) {
  await requireUser();
  const rows = await db.query.jobs.findMany({ orderBy: [desc(schema.jobs.createdAt)] });
  const now = Date.now();
  return (
    <>
      <PageHeader title="Jobs" sub="Offshore and onshore openings shown on the website."><a href="/admin/jobs/new" className={btn.primary}>+ Post job</a></PageHeader>
      {searchParams.saved && <p className="mb-4 rounded-md bg-success-bg px-4 py-3 text-sm font-bold text-success">Job saved.</p>}
      <Table head={['Job', 'Sector', 'Posted', 'Closes', 'Status']} empty="No jobs posted yet.">
        {rows.map((j) => (
          <tr key={j.id} className="hover:bg-surface-100">
            <td className="px-4 py-3"><a href={`/admin/jobs/${j.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{j.title}</a><div className="text-xs text-ink-muted">{j.company}</div></td>
            <td className="px-4 py-3">{j.sector === 'OFFSHORE' ? <Badge tone="navy">Offshore</Badge> : <Badge tone="blue">Onshore</Badge>}</td>
            <td className="px-4 py-3">{fmtDate(j.createdAt)}</td>
            <td className="px-4 py-3">{j.closesAt ? fmtDate(j.closesAt) : '—'}</td>
            <td className="space-x-1 px-4 py-3">{!j.published ? <Badge>Hidden</Badge> : j.closesAt && j.closesAt.getTime() < now ? <Badge tone="red">Closed</Badge> : <Badge tone="green">Live</Badge>}{j.urgent && <Badge tone="amber">Urgent</Badge>}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}
