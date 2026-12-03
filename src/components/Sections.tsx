import { ArrowRight, Clock, Flame } from 'lucide-react';
import { Photo } from './Photo';
import { inr } from '@/lib/utils';
import type { getPopularCourses } from '@/lib/content';

export function SectionHeading({ eyebrow, title, sub, action, href = '#' }: { eyebrow: string; title: string; sub?: string; action?: string; href?: string }) {
  return (
    <div className="mb-8 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end sm:gap-6">
      <div><span className="eyebrow">{eyebrow}</span><h2 className="mt-1.5 text-[30px] font-extrabold leading-9 tracking-[-1px] text-navy-900 min-[641px]:text-[40px] min-[641px]:leading-[46px]">{title}</h2>{sub && <p className="mt-2 max-w-[560px] text-ink-muted">{sub}</p>}</div>
      {action && <a href={href} className="inline-flex items-center gap-1.5 whitespace-nowrap font-bold text-ocean-600 transition-all hover:gap-2.5">{action}<ArrowRight size={18} aria-hidden /></a>}
    </div>
  );
}

export function Categories({ images }: { images: { courses: string; jobs: string; registration: string } }) {
  const cats = [
    { title: 'Marine Courses', text: 'Merchant Navy training programmes: pre-sea, STCW, rating and upgrade courses.', tag: 'Pre-sea · STCW · Ratings', img: images.courses, href: '/courses' },
    { title: 'Maritime Jobs', text: 'Offshore and onshore roles with verified employers, from rigs and AHTS to shore management.', tag: 'Offshore · Onshore', img: images.jobs, href: '/jobs' },
    { title: 'Ship Registration', text: 'Register, transfer or rename a vessel, and flag in or out, with one team handling the paperwork.', tag: 'Registration · Flag services', img: images.registration, href: '/ship-registration' },
  ];
  return (
    <section className="py-[72px] pt-[calc(72px+260px)] min-[641px]:pt-[calc(72px+120px)] min-[1081px]:pt-[calc(72px+96px)]">
      <div className="wrap">
        <SectionHeading eyebrow="Explore categories" title="Find the right path to sea" sub="Three services, one trusted desk: train, work and register." />
        <div className="grid gap-6 min-[1081px]:grid-cols-3">
          {cats.map((c) => (
            <a key={c.title} href={c.href} className="on-dark group relative flex min-h-[280px] flex-col justify-end overflow-hidden rounded-lg bg-navy-800 text-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-md min-[1081px]:min-h-[360px]">
              <Photo src={c.img} alt="" className="absolute inset-0" />
              <div className="absolute inset-0 bg-gradient-to-b from-navy-900/0 via-navy-900/20 to-navy-900/90" />
              <div className="relative p-6 pr-20">
                <span className="pill bg-navy-900/70 text-white backdrop-blur">{c.tag}</span>
                <h3 className="mb-1.5 mt-2.5 text-[28px] font-bold leading-[34px] tracking-[-0.5px]">{c.title}</h3>
                <p className="text-on-navy-muted">{c.text}</p>
              </div>
              <span className="absolute bottom-6 right-6 grid h-12 w-12 place-items-center rounded-full bg-accent-500 text-navy-900 transition group-hover:translate-x-1"><ArrowRight size={22} aria-hidden /></span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

type Course = Awaited<ReturnType<typeof getPopularCourses>>[number];
export function PopularCourses({ courses }: { courses: Course[] }) {
  return (
    <section id="courses" className="pb-[72px]">
      <div className="wrap">
        <SectionHeading eyebrow="Popular courses" title="What cadets are searching for" action="View all courses" href="/courses" />
        {courses.length === 0 ? (
          <Empty text="Courses will appear here as soon as they are added." />
        ) : (
          <div className="grid gap-6 min-[641px]:grid-cols-2 min-[1081px]:grid-cols-3">
            {courses.map((c) => (
              <article key={c.id} className="card group flex flex-col">
                <div className="relative">
                  <Photo src={c.imageUrl} alt={c.title} className="aspect-[16/10]" />
                  <div className="absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
                    {c.tag ? <span className="pill bg-accent-500 text-navy-900"><Flame size={13} aria-hidden />{c.tag}</span> : <span />}
                    <span className="pill bg-navy-900/75 text-white backdrop-blur"><Clock size={13} aria-hidden />{c.duration}</span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="mb-1.5 text-xl font-bold leading-7 text-navy-900">{c.title}</h3>
                  <p className="text-sm leading-[22px] text-ink-muted">{c.summary}</p>
                  <div className="mb-4 mt-3.5 flex items-center gap-2 text-[13px] font-bold text-ink-muted">
                    <span className="flex items-end gap-[3px]" aria-hidden>{[1, 2, 3, 4, 5].map((i) => <i key={i} style={{ height: 6 + i * 3 }} className={`block w-1 rounded-sm ${i <= c.demand ? 'bg-accent-600' : 'bg-line-strong/50'}`} />)}</span>
                    {c.demand >= 5 ? 'Very popular' : c.demand >= 4 ? 'Popular' : 'Steady interest'}{c.instituteCount > 0 && ` · ${c.instituteCount} institute${c.instituteCount > 1 ? 's' : ''}`}
                  </div>
                  <div className="mt-auto flex items-end justify-between gap-3 border-t border-line pt-4">
                    {c.minFee != null ? (
                      <div><div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">Starting from</div><div className="text-2xl font-extrabold leading-7 tracking-[-0.4px] text-navy-900">{inr(c.minFee)}</div></div>
                    ) : <div className="text-sm font-bold text-ink-muted">Fees on request</div>}
                    <a href={`/courses?course=${c.slug}`} className="btn btn-outline btn-sm">Explore<ArrowRight size={16} aria-hidden /></a>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Empty({ text }: { text: string }) {
  return <p className="rounded-lg border-2 border-dashed border-line-strong/60 bg-white px-6 py-10 text-center font-semibold text-ink-muted">{text}</p>;
}
