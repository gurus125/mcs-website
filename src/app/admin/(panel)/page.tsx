import { count, desc, eq } from 'drizzle-orm';
import { Briefcase, Building2, Handshake, Inbox, Star, Ticket } from 'lucide-react';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, Card, PageHeader, Table } from '@/components/admin/fields';
import { fmtDate } from '@/lib/utils';
import { TYPE_LABEL, STATUS_TONE } from './enquiries/meta';
import { LaunchChecklist } from './launch/LaunchChecklist';

export default async function Dashboard({ searchParams }: { searchParams: { denied?: string } }) {
  const user = await requireUser();
  const c = async (t: typeof schema.jobs | typeof schema.institutes) => (await db.select({ n: count() }).from(t))[0].n;
  const [jobs, insts, [{ n: pendingPartners }], [{ n: newEnq }]] = await Promise.all([
    c(schema.jobs), c(schema.institutes), db.select({ n: count() }).from(schema.partnerAccounts).where(eq(schema.partnerAccounts.status, 'PENDING')),
    db.select({ n: count() }).from(schema.enquiries).where(eq(schema.enquiries.status, 'NEW')),
  ]);
  const [{ n: pendingReviews }] = await db.select({ n: count() }).from(schema.reviews).where(eq(schema.reviews.status, 'PENDING'));
  const [{ n: newBookings }] = await db.select({ n: count() }).from(schema.bookings).where(eq(schema.bookings.status, 'REQUESTED'));
  const latest = await db.query.enquiries.findMany({ orderBy: [desc(schema.enquiries.createdAt)], limit: 8 });
  const stats = [
    ['New enquiries', newEnq, Inbox, '/admin/enquiries?status=NEW'],
    ['Seat bookings to confirm', newBookings, Ticket, '/admin/bookings?status=REQUESTED'],
    ['Institutes to approve', pendingPartners, Handshake, '/admin/partners'],
    ['Institutes', insts, Building2, '/admin/institutes'],
    ['Jobs', jobs, Briefcase, '/admin/jobs'],
    ['Reviews to approve', pendingReviews, Star, '/admin/reviews'],
  ] as const;
  return (
    <>
      <PageHeader title={`Welcome, ${user.name.split(' ')[0]}`} sub="Everything on the website comes from here." />
      {searchParams.denied && <p className="mb-4 rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">That page is for admins only.</p>}
      <LaunchChecklist isAdmin={user.role === 'ADMIN'} />
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {stats.map(([label, n, Icon, href]) => (
          <a key={label} href={href} className="rounded-lg border border-line bg-white p-5 shadow-sm transition hover:border-ocean-500">
            <Icon className="text-ocean-500" size={22} aria-hidden /><div className="mt-3 text-3xl font-extrabold text-navy-900">{n}</div><div className="text-sm font-bold text-ink-muted">{label}</div>
          </a>
        ))}
      </div>
      <Card title="Latest enquiries">
        <Table head={['Received', 'Type', 'Name', 'Phone', 'Status']} empty="No enquiries yet. They appear here when visitors use the forms on the website.">
          {latest.map((e) => (
            <tr key={e.id} className="hover:bg-surface-100">
              <td className="px-4 py-3">{fmtDate(e.createdAt)}</td>
              <td className="px-4 py-3">{TYPE_LABEL[e.type]}</td>
              <td className="px-4 py-3 font-bold text-navy-900"><a href={`/admin/enquiries/${e.id}`} className="hover:text-ocean-600">{e.name}</a></td>
              <td className="px-4 py-3">{e.phone}</td>
              <td className="px-4 py-3"><Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge></td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
