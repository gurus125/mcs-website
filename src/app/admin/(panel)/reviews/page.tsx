import { and, desc, eq, type SQL } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { Badge, PageHeader, btn } from '@/components/admin/fields';
import { ConfirmButton } from '@/components/admin/form';
import { fmtDate } from '@/lib/utils';
import { deleteReview, moderateReview } from './actions';

const TONE = { PENDING: 'amber', APPROVED: 'green', REJECTED: 'grey' } as const;

export default async function ReviewsPage({ searchParams }: { searchParams: { status?: string; institute?: string } }) {
  await requireUser();
  const status = (['PENDING', 'APPROVED', 'REJECTED'] as const).find((s) => s === searchParams.status) ?? 'PENDING';
  const where: SQL[] = [eq(schema.reviews.status, status)];
  if (searchParams.institute) where.push(eq(schema.reviews.instituteId, searchParams.institute));
  const rows = await db.select({ r: schema.reviews, inst: schema.institutes.name, slug: schema.institutes.slug, course: schema.courseTypes.title })
    .from(schema.reviews).innerJoin(schema.institutes, eq(schema.institutes.id, schema.reviews.instituteId)).leftJoin(schema.courseTypes, eq(schema.courseTypes.id, schema.reviews.courseTypeId))
    .where(and(...where)).orderBy(desc(schema.reviews.createdAt)).limit(200);
  const tab = (on: boolean) => `rounded-full px-3 py-1.5 text-xs font-bold ${on ? 'bg-navy-900 text-white' : 'border border-line bg-white text-ink-muted hover:text-navy-900'}`;
  return (
    <>
      <PageHeader title="Reviews" sub="Student reviews appear on institute pages, and count toward the rating, only after you approve them." />
      <div className="mb-5 flex gap-2">{(['PENDING', 'APPROVED', 'REJECTED'] as const).map((s) => <a key={s} href={`/admin/reviews?status=${s}`} className={tab(status === s)}>{s[0] + s.slice(1).toLowerCase()}</a>)}</div>
      {rows.length === 0 ? <p className="rounded-lg border border-line bg-white p-10 text-center font-semibold text-ink-muted">No {status.toLowerCase()} reviews.</p> : (
        <ul className="grid gap-4">
          {rows.map(({ r, inst, slug, course }) => (
            <li key={r.id} className="rounded-lg border border-line bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><b className="text-navy-900">{'★'.repeat(r.rating)}<span className="text-line-strong">{'★'.repeat(5 - r.rating)}</span> {r.title}</b>
                  <div className="text-xs text-ink-muted">{r.name}{r.email ? ` · ${r.email}` : ''} · <a href={`/institutes/${slug}`} target="_blank" className="font-bold text-ocean-600">{inst}</a>{course ? ` · ${course}` : ''} · {fmtDate(r.createdAt)}</div></div>
                <Badge tone={TONE[r.status]}>{r.status}</Badge>
              </div>
              <p className="mt-3 whitespace-pre-line text-sm text-ink">{r.body}</p>
              {r.moderatedBy && <p className="mt-2 text-xs text-ink-muted">{r.status === 'APPROVED' ? 'Approved' : 'Rejected'} by {r.moderatedBy}</p>}
              <div className="mt-4 flex flex-wrap gap-2">
                {r.status !== 'APPROVED' && <form action={moderateReview.bind(null, r.id, 'APPROVED')}><button className={btn.primary}>Approve</button></form>}
                {r.status !== 'REJECTED' && <form action={moderateReview.bind(null, r.id, 'REJECTED')}><button className={btn.outline}>Reject</button></form>}
                <ConfirmButton action={deleteReview.bind(null, r.id)} confirmText="Delete this review permanently?" />
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
