import type { Metadata } from 'next';
import { asc, eq } from 'drizzle-orm';
import { Logo } from '@/components/Logo';
import { db, schema } from '@/db';
import { fromTag } from '@/lib/booking';
import { getSettings } from '@/lib/settings';
import { EnquiryForm } from './EnquiryForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Enquire · Marine Consultancy Services' };

const TITLES = {
  COURSE: ['Course enquiry', 'Tell us which course you are interested in and we will share fees, batches and the best-fit institutes.'],
  JOB: ['Apply for a job', 'Share your details and certificates. We forward suitable profiles to the employer.'],
  REGISTRATION: ['Ship registration & flag services', 'Free first review: share the basics about your vessel and we reply within one working day.'],
  GENERAL: ['Contact us', 'Questions, partnerships, listing your institute or posting a job: we are happy to help.'],
} as const;

type SP = Record<string, string | undefined>;

export default async function EnquirePage({ searchParams }: { searchParams: SP }) {
  const t = String(searchParams.type || 'GENERAL').toUpperCase();
  const type = (t in TITLES ? t : 'GENERAL') as keyof typeof TITLES;
  const defaults: Record<string, string> = { course: searchParams.q || '', city: searchParams.city && !searchParams.city.startsWith('Any') ? searchParams.city : '', month: searchParams.month || '', budget: searchParams.budget && !searchParams.budget.startsWith('Any') ? searchParams.budget : '' };

  // "Ask for dates" in DockLock lands here when no batch is listed: staff see where the request came from.
  const from = type === 'COURSE' ? fromTag(searchParams.from) : undefined;
  if (from) defaults.topic = from === 'reminder' ? 'Renewal dates wanted (from a DockLock reminder email)' : 'Renewal dates wanted (from the DockLock wallet)';

  let courseTypeId: string | undefined;
  let jobId: string | undefined;
  let offeringId: string | undefined;
  if (searchParams.offering) {
    const o = await db.query.offerings.findFirst({ where: eq(schema.offerings.id, searchParams.offering), with: { courseType: true, institute: true } });
    if (o) { offeringId = o.id; courseTypeId = o.courseTypeId; defaults.course = o.courseType.title; defaults.institute = `${o.institute.name}, ${o.institute.city}`; }
  }
  if (searchParams.course) {
    const c = await db.query.courseTypes.findFirst({ where: eq(schema.courseTypes.id, searchParams.course) });
    if (c) { courseTypeId = c.id; defaults.course = c.title; }
  }
  if (searchParams.institute) {
    const i = await db.query.institutes.findFirst({ where: eq(schema.institutes.id, searchParams.institute) });
    if (i) defaults.institute = i.name;
  }
  if (searchParams.job) {
    const j = await db.query.jobs.findFirst({ where: eq(schema.jobs.id, searchParams.job) });
    if (j) { jobId = j.id; defaults.position = `${j.title} · ${j.company}`; }
  }
  const courseOptions = type === 'COURSE' ? (await db.select({ title: schema.courseTypes.title }).from(schema.courseTypes).where(eq(schema.courseTypes.published, true)).orderBy(asc(schema.courseTypes.title))).map((c) => c.title) : [];
  const [title, sub] = TITLES[type];

  return (
    <main className="min-h-screen pb-16">
      <header className="on-dark bg-navy-900 pb-28 text-white">
        <div className="wrap flex h-[72px] items-center justify-between"><Logo light src={(await getSettings()).logo_image} /><a href="/" className="text-sm font-bold text-on-navy-muted hover:text-white">← Back to home</a></div>
        <div className="wrap pt-10"><h1 className="text-[32px] font-extrabold leading-10 tracking-[-1px] min-[641px]:text-[44px] min-[641px]:leading-[50px]">{title}</h1><p className="mt-3 max-w-[620px] text-on-navy-muted">{sub}</p></div>
      </header>
      <div className="wrap -mt-20 max-w-[760px]">
        <EnquiryForm type={type} defaults={defaults} courseTypeId={courseTypeId} offeringId={offeringId} jobId={jobId} courseOptions={courseOptions} />
      </div>
    </main>
  );
}
