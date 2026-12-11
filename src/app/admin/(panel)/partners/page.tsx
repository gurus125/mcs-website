import { count, desc, eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, PageHeader, Table } from '@/components/admin/fields';
import { PARTNER_LABEL, PARTNER_STATUS, PARTNER_TONE, type PartnerStatus } from '@/lib/partnerRules';
import { fmtDate } from '@/lib/utils';

export default async function PartnersPage({ searchParams }: { searchParams: { status?: string } }) {
  await requireUser();
  const counts = new Map((await db.select({ s: schema.partnerAccounts.status, n: count() }).from(schema.partnerAccounts).groupBy(schema.partnerAccounts.status)).map((r) => [r.s, r.n]));
  const status: PartnerStatus = PARTNER_STATUS.find((s) => s === searchParams.status) ?? 'PENDING';
  const rows = await db.select({ a: schema.partnerAccounts, inst: schema.institutes.name, instId: schema.institutes.id })
    .from(schema.partnerAccounts).leftJoin(schema.institutes, eq(schema.institutes.id, schema.partnerAccounts.instituteId))
    .where(eq(schema.partnerAccounts.status, status)).orderBy(desc(schema.partnerAccounts.createdAt)).limit(300);
  const tab = (on: boolean) => `rounded-full px-3 py-1.5 text-xs font-bold ${on ? 'bg-navy-900 text-white' : 'border border-line bg-white text-ink-muted hover:text-navy-900'}`;
  return (
    <>
      <PageHeader title="Institute partners" sub="Institutes that registered to manage their own courses, batches and seat requests. Nothing they send goes live until you approve it." />
      <div className="mb-5 flex flex-wrap gap-2">
        {PARTNER_STATUS.map((s) => <a key={s} href={`/admin/partners?status=${s}`} className={tab(status === s)}>{PARTNER_LABEL[s]} ({counts.get(s) ?? 0})</a>)}
      </div>
      <Table head={['Registered', 'Institute', 'Registered by', 'Page on the site', 'Status']} empty={status === 'PENDING' ? 'No registrations waiting. Institutes register at /partners/register.' : `No ${PARTNER_LABEL[status].toLowerCase()} accounts.`}>
        {rows.map(({ a, inst, instId }) => (
          <tr key={a.id} className="hover:bg-surface-100">
            <td className="px-4 py-3 whitespace-nowrap">{fmtDate(a.createdAt)}</td>
            <td className="px-4 py-3"><a href={`/admin/partners/${a.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{a.application.name}</a><span className="block text-xs text-ink-muted">{a.application.city} · MTI {a.application.mtiNumber}</span></td>
            <td className="px-4 py-3">{a.name}{a.designation && <span className="text-ink-muted">, {a.designation}</span>}<span className="block text-xs text-ink-muted">{a.phone}</span></td>
            <td className="px-4 py-3">{instId ? <a href={`/admin/institutes/${instId}`} className="font-bold text-ocean-600">{inst}</a> : a.claimInstituteId ? <Badge tone="blue">Already listed</Badge> : <span className="text-ink-muted">New</span>}</td>
            <td className="px-4 py-3"><Badge tone={PARTNER_TONE[a.status]}>{PARTNER_LABEL[a.status]}</Badge></td>
          </tr>
        ))}
      </Table>
    </>
  );
}
