import type { Metadata } from 'next';
import { asc, eq } from 'drizzle-orm';
import { ArrowRight } from 'lucide-react';
import { db, schema } from '@/db';
import { Badge, Card, inputCls } from '@/components/admin/fields';
import { ActionForm, SubmitButton } from '@/components/admin/form';
import { requirePartner } from '@/lib/partnerAuth';
import { instituteCourses } from '@/lib/partnerData';
import { feeText, fmtDate } from '@/lib/utils';
import { addCourse } from '../actions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Courses & batches · Partner portal', robots: { index: false, follow: false } };

export default async function CoursesPage() {
  const p = await requirePartner();
  const [courses, catalogue] = await Promise.all([
    instituteCourses(p.institute.id),
    db.select({ id: schema.courseTypes.id, title: schema.courseTypes.title, code: schema.courseTypes.code, category: schema.courseTypes.category })
      .from(schema.courseTypes).where(eq(schema.courseTypes.published, true)).orderBy(asc(schema.courseTypes.category), asc(schema.courseTypes.title)),
  ]);
  const have = new Set(courses.map((c) => c.courseTypeId));
  const groups = Object.entries(catalogue.filter((c) => !have.has(c.id)).reduce<Record<string, typeof catalogue>>((m, c) => ((m[c.category] ??= []).push(c), m), {}));
  const today = new Date(new Date().toDateString()).getTime();
  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-extrabold tracking-[-0.5px] text-navy-900">Courses & batches</h1>
        <p className="mt-1 max-w-[720px] text-sm text-ink-muted">What you list here is what seafarers see on the website. Keep fees and seats open up to date: a seafarer can only request a seat on a batch listed here.</p>
      </div>
      {courses.length === 0 && <p className="rounded-lg border border-line bg-white p-6 text-sm text-ink-muted shadow-sm">No courses yet. Add your first one below.</p>}
      <div className="grid gap-3">
        {courses.map((c) => {
          const up = c.batches.filter((b) => b.startDate.getTime() >= today);
          return (
            <a key={c.id} href={`/partners/courses/${c.id}`} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-line bg-white p-4 shadow-sm transition hover:border-ocean-500">
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-2"><b className="text-navy-900">{c.courseType.code}</b>{c.published ? <Badge tone="green">On the website</Badge> : <Badge>Hidden</Badge>}</span>
                <span className="block text-sm text-ink">{c.courseType.title}</span>
                <span className="mt-1 block text-sm text-ink-muted">{feeText(c.fee)} · {up.length ? `${up.length} upcoming batch${up.length === 1 ? '' : 'es'}, next ${fmtDate(up[0].startDate)}` : 'No upcoming batch'}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-sm font-bold text-ocean-600">Fee & batches<ArrowRight size={14} aria-hidden /></span>
            </a>
          );
        })}
      </div>
      <Card title="Add a course">
        {groups.length === 0 ? <p className="text-sm text-ink-muted">You already list every course in our catalogue. Missing one? Tell us and we will add it.</p> : (
          <ActionForm action={addCourse} className="grid gap-3 min-[641px]:grid-cols-[minmax(0,1fr)_auto] min-[641px]:items-end">
            <label className="block">
              <span className="mb-1 block text-[13px] font-bold text-navy-900">Course</span>
              <select name="courseTypeId" required defaultValue="" className={inputCls}>
                <option value="" disabled>Choose a course…</option>
                {groups.map(([cat, list]) => <optgroup key={cat} label={cat}>{list.map((c) => <option key={c.id} value={c.id}>{c.code}: {c.title}</option>)}</optgroup>)}
              </select>
            </label>
            <SubmitButton>Add course</SubmitButton>
          </ActionForm>
        )}
        <p className="mt-3 text-xs text-ink-muted">Course not in the list? <a href="/contact?topic=institute" className="font-bold text-ocean-600">Tell us</a> and we will add it to the catalogue.</p>
      </Card>
    </div>
  );
}
