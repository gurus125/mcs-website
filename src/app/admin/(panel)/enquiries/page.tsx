import { requireUser } from '@/lib/auth';
import { Badge, PageHeader, Table, btn, inputCls } from '@/components/admin/fields';
import { PAGE_SIZE, findEnquiries } from '@/lib/enquiryQuery';
import { fmtDate } from '@/lib/utils';
import { STATUS_TONE, TYPE_LABEL } from './meta';

type SP = { status?: string; type?: string; job?: string; q?: string; page?: string };

export default async function EnquiriesPage({ searchParams }: { searchParams: SP }) {
  await requireUser();
  const page = Math.max(1, Number(searchParams.page) || 1);
  const { rows, total } = await findEnquiries(searchParams, page);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const link = (k: keyof SP, v?: string) => { const p = new URLSearchParams(Object.entries({ ...searchParams, page: k === 'page' ? searchParams.page : undefined, [k]: v }).filter(([, x]) => x) as [string, string][]); const s = p.toString(); return `/admin/enquiries${s ? '?' + s : ''}`; };
  const exportQs = new URLSearchParams(Object.entries({ status: searchParams.status, type: searchParams.type, job: searchParams.job, q: searchParams.q }).filter(([, x]) => x) as [string, string][]).toString();
  const tab = (active: boolean) => `rounded-full px-3 py-1.5 text-xs font-bold ${active ? 'bg-navy-900 text-white' : 'bg-white text-ink-muted border border-line hover:text-navy-900'}`;
  return (
    <>
      <PageHeader title="Enquiries" sub="Course enquiries, job applications and ship registration requests from the website.">
        <a href={`/api/admin/enquiries/export${exportQs ? '?' + exportQs : ''}`} className={btn.outline}>Export CSV</a>
      </PageHeader>
      <form className="mb-4 flex gap-2" role="search">
        {searchParams.status && <input type="hidden" name="status" value={searchParams.status} />}{searchParams.type && <input type="hidden" name="type" value={searchParams.type} />}
        <input name="q" defaultValue={searchParams.q} placeholder="Search name, phone, email, course, message…" className={`${inputCls} max-w-[420px]`} aria-label="Search enquiries" />
        <button className={btn.primary}>Search</button>{searchParams.q && <a href={link('q')} className={btn.outline}>Clear</a>}
      </form>
      <div className="mb-3 flex flex-wrap gap-2">
        <a href={link('status')} className={tab(!searchParams.status)}>All statuses</a>
        {(['NEW', 'CONTACTED', 'CLOSED'] as const).map((s) => <a key={s} href={link('status', s)} className={tab(searchParams.status === s)}>{s[0] + s.slice(1).toLowerCase()}</a>)}
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        <a href={link('type')} className={tab(!searchParams.type)}>All types</a>
        {Object.entries(TYPE_LABEL).map(([k, l]) => <a key={k} href={link('type', k)} className={tab(searchParams.type === k)}>{l}</a>)}
      </div>
      <p className="mb-2 text-sm font-bold text-ink-muted">{total} enquir{total === 1 ? 'y' : 'ies'}</p>
      <Table head={['Received', 'Type', 'Name', 'Phone', 'About', 'Assigned', 'Status']} empty="No enquiries match.">
        {rows.map((e) => (
          <tr key={e.id} className={`hover:bg-surface-100 ${e.status === 'NEW' ? 'font-semibold' : ''}`}>
            <td className="whitespace-nowrap px-4 py-3">{fmtDate(e.createdAt)}</td>
            <td className="px-4 py-3">{TYPE_LABEL[e.type]}</td>
            <td className="px-4 py-3"><a href={`/admin/enquiries/${e.id}`} className="font-bold text-navy-900 hover:text-ocean-600">{e.name}</a>{e.attachmentPath && <span className="ml-1.5 text-xs font-bold text-ocean-600">CV</span>}</td>
            <td className="whitespace-nowrap px-4 py-3"><a href={`tel:${e.phone}`} className="hover:text-ocean-600">{e.phone}</a></td>
            <td className="max-w-[220px] truncate px-4 py-3 text-ink-muted">{e.job?.title || e.courseType?.title || e.details.course || e.details.service || e.message || '—'}</td>
            <td className="px-4 py-3">{e.assignedTo?.name ?? '—'}</td>
            <td className="px-4 py-3"><Badge tone={STATUS_TONE[e.status]}>{e.status}</Badge></td>
          </tr>
        ))}
      </Table>
      {pages > 1 && <nav className="mt-4 flex items-center gap-3 text-sm font-bold" aria-label="Pages">{page > 1 && <a href={link('page', String(page - 1))} className={btn.outline}>← Newer</a>}<span className="text-ink-muted">Page {page} of {pages}</span>{page < pages && <a href={link('page', String(page + 1))} className={btn.outline}>Older →</a>}</nav>}
    </>
  );
}
