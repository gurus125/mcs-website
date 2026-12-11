import { and, desc, eq, inArray, like, or, sql, type SQL } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, PageHeader, Table, btn, inputCls } from '@/components/admin/fields';
import { BOOKING_LABEL, BOOKING_STATUS, BOOKING_TONE, EARNING, SOURCE_LABEL, type BookingStatus } from '@/lib/booking';
import { fmtDate, inr } from '@/lib/utils';

type SP = { status?: string; q?: string; page?: string };
const B = schema.bookings;
const PAGE_SIZE = 50;

export default async function BookingsPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const status = BOOKING_STATUS.includes(searchParams.status as BookingStatus) ? (searchParams.status as BookingStatus) : undefined;
  const q = searchParams.q?.trim().toLowerCase().replace(/[%_]/g, '');
  const w: SQL[] = [];
  if (status) w.push(eq(B.status, status));
  if (q) { const p = `%${q}%`; w.push(or(like(sql`lower(${B.name})`, p), like(B.phone, p), like(sql`lower(${B.ref})`, p), like(sql`lower(${B.courseTitle})`, p), like(sql`lower(${B.courseCode})`, p), like(sql`lower(${B.instituteName})`, p))!); }
  const where = w.length ? and(...w) : undefined;
  const page = Math.max(1, Number(searchParams.page) || 1);

  const [counts, sources, [{ total }], rows, [money]] = await Promise.all([
    db.select({ status: B.status, n: sql<number>`count(*)` }).from(B).groupBy(B.status),
    db.select({ source: B.source, n: sql<number>`count(*)` }).from(B).groupBy(B.source),
    db.select({ total: sql<number>`count(*)` }).from(B).where(where),
    db.query.bookings.findMany({ where, orderBy: [desc(B.createdAt)], limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, with: { assignedTo: { columns: { name: true } } } }),
    db.select({ paid: sql<number>`coalesce(sum(${B.amountPaid}), 0)`, commission: sql<number>`coalesce(sum(${B.commission}), 0)`, n: sql<number>`count(*)` }).from(B).where(inArray(B.status, EARNING)),
  ]);
  const n = (s: BookingStatus) => counts.find((c) => c.status === s)?.n ?? 0;
  const all = counts.reduce((a, c) => a + c.n, 0);
  const fromReminder = sources.find((x) => x.source === 'REMINDER')?.n ?? 0;
  const fromWallet = sources.find((x) => x.source === 'DOCKLOCK')?.n ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (patch: SP) => { const p = new URLSearchParams(Object.entries({ status: searchParams.status, q: searchParams.q, ...patch }).filter(([, x]) => x) as [string, string][]).toString(); return `/admin/bookings${p ? '?' + p : ''}`; };
  const tab = (active: boolean) => `rounded-full px-3 py-1.5 text-xs font-bold ${active ? 'bg-navy-900 text-white' : 'bg-white text-ink-muted border border-line hover:text-navy-900'}`;
  const stats = [['Waiting for us', n('REQUESTED')], ['Seat confirmed, not paid', n('CONFIRMED')], ['Paid bookings', money.n], ['Collected from seafarers', inr(money.paid)], ['Commission earned', inr(money.commission)]] as const;

  return (
    <>
      <PageHeader title="Seat bookings" sub="Seat requests from the batch calendar. Confirm with the institute, collect payment, then record the commission." >
        <a href="/batches" target="_blank" className={btn.outline}>Open batch calendar</a>
      </PageHeader>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map(([l, v]) => <div key={l} className="rounded-lg border border-line bg-white p-4 shadow-sm"><div className="text-2xl font-extrabold text-navy-900">{v}</div><div className="text-xs font-bold text-ink-muted">{l}</div></div>)}
      </div>
      {fromReminder + fromWallet > 0 && <p className="-mt-3 mb-6 text-sm text-ink-muted"><b className="text-navy-900">{fromReminder + fromWallet} of {all}</b> booking{all === 1 ? '' : 's'} came from DockLock: {fromReminder} from expiry reminder emails, {fromWallet} from inside the wallet.</p>}
      <form className="mb-4 flex gap-2" role="search">
        {status && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={searchParams.q} placeholder="Search name, phone, reference, course, institute…" className={`${inputCls} max-w-[420px]`} aria-label="Search bookings" />
        <button className={btn.primary}>Search</button>{searchParams.q && <a href={link({ q: undefined })} className={btn.outline}>Clear</a>}
      </form>
      <div className="mb-5 flex flex-wrap gap-2">
        <a href={link({ status: undefined })} className={tab(!status)}>All ({all})</a>
        {BOOKING_STATUS.map((s) => <a key={s} href={link({ status: s })} className={tab(status === s)}>{BOOKING_LABEL[s]} ({n(s)})</a>)}
      </div>
      <Table head={['Requested', 'Ref', 'Name', 'Phone', 'Course', 'Batch', 'Status']} empty={all ? 'No bookings match.' : 'No bookings yet. They appear here when someone requests a seat on the batch calendar.'}>
        {rows.map((b) => (
          <tr key={b.id} className={`hover:bg-surface-100 ${b.status === 'REQUESTED' ? 'font-semibold' : ''}`}>
            <td className="whitespace-nowrap px-4 py-3">{fmtDate(b.createdAt)}</td>
            <td className="whitespace-nowrap px-4 py-3"><span className="font-mono text-xs">{b.ref}</span></td>
            <td className="px-4 py-3"><a href={`/admin/bookings/${b.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{b.name}</a>{b.assignedTo && <span className="block text-xs font-normal text-ink-muted">{b.assignedTo.name}</span>}</td>
            <td className="whitespace-nowrap px-4 py-3"><a href={`tel:${b.phone}`} className="hover:text-ocean-600">{b.phone}</a></td>
            <td className="max-w-[230px] px-4 py-3"><span className="block truncate">{b.courseCode} · {b.instituteName}</span><span className="block truncate text-xs font-normal text-ink-muted">{b.instituteCity}{b.source !== 'WEBSITE' && <span className="font-bold text-ocean-600" title={`Came from: ${SOURCE_LABEL[b.source]}`}> · {b.source === 'REMINDER' ? 'via reminder email' : 'via DockLock wallet'}</span>}</span></td>
            <td className="whitespace-nowrap px-4 py-3">{fmtDate(b.batchDate)}</td>
            <td className="whitespace-nowrap px-4 py-3"><Badge tone={BOOKING_TONE[b.status]}>{BOOKING_LABEL[b.status]}</Badge>{(b.status === 'REQUESTED' || b.status === 'CONFIRMED') && b.instituteReply && <span className={`mt-1 block text-xs font-bold ${b.instituteReply === 'FULL' ? 'text-[#8A5300]' : 'text-success'}`}>{b.instituteReply === 'FULL' ? 'Institute: batch full' : 'Held by the institute'}</span>}{b.commission != null && <span className="mt-1 block text-xs font-normal text-ink-muted">{inr(b.commission)} commission</span>}</td>
          </tr>
        ))}
      </Table>
      {pages > 1 && <nav className="mt-4 flex items-center gap-3 text-sm font-bold" aria-label="Pages">{page > 1 && <a href={link({ page: String(page - 1) })} className={btn.outline}>← Newer</a>}<span className="text-ink-muted">Page {page} of {pages}</span>{page < pages && <a href={link({ page: String(page + 1) })} className={btn.outline}>Older →</a>}</nav>}
    </>
  );
}
