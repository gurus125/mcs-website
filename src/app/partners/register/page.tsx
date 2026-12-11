import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { asc, eq } from 'drizzle-orm';
import { CheckCircle2 } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { db, schema } from '@/db';
import { currentPartner } from '@/lib/partnerAuth';
import { RegisterForm } from './RegisterForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Register your institute · Marine Consultancy Services',
  description: 'Free registration for DG Shipping approved maritime training institutes. List your courses and batch dates and receive seat requests from seafarers.',
};

const NEXT = [
  ['We check your institute', 'We confirm your MTI number and call the institute phone number you give us.'],
  ['You list fees and batch dates', 'From your partner portal. Changes show on the website straight away.'],
  ['Seat requests come to you', 'By email and in your portal. You hold a seat or tell us the batch is full.'],
];

export default async function RegisterPage() {
  if (await currentPartner()) redirect('/partners');
  const courses = await db.select({ id: schema.courseTypes.id, title: schema.courseTypes.title, code: schema.courseTypes.code, category: schema.courseTypes.category })
    .from(schema.courseTypes).where(eq(schema.courseTypes.published, true)).orderBy(asc(schema.courseTypes.category), asc(schema.courseTypes.title));
  return (
    <SitePage title="Register your institute" sub="For DG Shipping approved maritime training institutes. Free to register." crumbs={[['Home', '/'], ['For institutes', '/for-institutes'], ['Register']]}>
      <div className="wrap grid gap-8 py-10 min-[1025px]:grid-cols-[minmax(0,1fr)_340px] min-[1025px]:items-start">
        <RegisterForm courses={courses} />
        <aside className="grid gap-4 min-[1025px]:sticky min-[1025px]:top-24">
          <div className="rounded-lg border border-line bg-white p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-navy-900">What happens next</h2>
            <ol className="mt-4 grid gap-4">
              {NEXT.map(([t, d], i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ocean-50 text-sm font-extrabold text-ocean-600">{i + 1}</span>
                  <span><b className="block text-sm text-navy-900">{t}</b><span className="text-sm text-ink-muted">{d}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-lg border border-line bg-surface-100 p-6 text-sm text-ink">
            <p className="flex gap-2"><CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" aria-hidden /><span><b className="text-navy-900">Already on our site?</b> Register with the same MTI number. We link your account to your existing page instead of making a new one.</span></p>
            <p className="mt-4">Already registered? <a href="/partners/login" className="font-bold text-ocean-600 underline">Sign in</a></p>
          </div>
        </aside>
      </div>
    </SitePage>
  );
}
