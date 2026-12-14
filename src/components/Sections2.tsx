import { ArrowRight, BadgeCheck, Bookmark, Building2, CalendarDays, Clock, Flag, Flame, Instagram, Linkedin, MapPin, Scale, Search, ShieldCheck, Ship, Star, Twitter, Waves, Youtube, Mail, Phone } from 'lucide-react';
import { Photo } from './Photo';
import { Logo } from './Logo';
import { SectionHeading } from './Sections';
import { timeAgo } from '@/lib/utils';
import type { Job, Testimonial } from '@/db/schema';
import type { getFeaturedInstitutes } from '@/lib/content';
import type { Settings } from '@/lib/settings';

type Inst = Awaited<ReturnType<typeof getFeaturedInstitutes>>[number];
export function Institutes({ items }: { items: Inst[] }) {
  if (items.length === 0) return null;
  return (
    <section id="institutes" className="pb-[72px]">
      <div className="wrap">
        <SectionHeading eyebrow="Featured institutes" title="Trusted training institutes" sub="Verified by our team against DG Shipping approvals before they carry the badge." action="Browse all institutes" href="/institutes" />
        <div className="grid gap-6 min-[641px]:grid-cols-2 min-[1081px]:grid-cols-3">
          {items.map((i) => (
            <article key={i.id} className="card group flex flex-col">
              <Photo src={i.coverUrl} alt={i.name} className="h-[150px]" />
              <div className="relative -mt-8 flex flex-1 flex-col px-6 pb-6">
                <div className="flex items-end justify-between">
                  {i.logoUrl
                    // eslint-disable-next-line @next/next/no-img-element
                    ? <img src={i.logoUrl} alt="" className="h-16 w-16 rounded-[18px] border-[3px] border-white bg-white object-contain shadow-sm" />
                    : <div style={{ background: i.color }} aria-hidden className="grid h-16 w-16 place-items-center rounded-[18px] border-[3px] border-white text-[22px] font-extrabold tracking-[-0.5px] text-white shadow-sm">{i.shortName}</div>}
                  {i.verified && <span className="pill bg-success-bg text-success"><BadgeCheck size={14} aria-hidden />Verified</span>}
                </div>
                <h3 className="mb-1 mt-3 text-xl font-bold leading-7 text-navy-900">{i.name}</h3>
                <div className="flex flex-wrap items-center gap-3.5 text-[13px] font-semibold text-ink-muted">
                  <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-ocean-500" aria-hidden />{i.city}, {i.state}</span>
                  {i.approvedRating && <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-navy-900"><Star size={15} fill="#F4A340" color="#E08A1E" aria-hidden />{i.approvedRating.rating.toFixed(1)}<small className="font-semibold text-ink-muted">({i.approvedRating.count})</small></span>}
                </div>
                {!i.approvedRating && <span className="pill mt-2 self-start border border-line-strong bg-surface-100 text-ink-muted">No reviews yet</span>}
                <div className="mb-[18px] mt-3.5 flex flex-wrap gap-1.5" aria-label="Available courses">
                  {i.courseCodes.slice(0, 4).map((t) => <span key={t} className="rounded-lg bg-surface-100 px-2.5 py-1 text-xs font-bold text-navy-900">{t}</span>)}
                  {i.courseCount > 0 && <span className="rounded-lg bg-ocean-50 px-2.5 py-1 text-xs font-bold text-ocean-600">{i.courseCount} course{i.courseCount > 1 ? 's' : ''}</span>}
                </div>
                <a href={`/institutes/${i.slug}`} className="btn btn-outline mt-auto w-full">View Institute<ArrowRight size={16} aria-hidden /></a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Shown wherever the job board is empty: a real next step for seafarers and employers instead of a blank list. */
export function NoJobsYet() {
  return (
    <div className="grid gap-5 rounded-lg border border-line bg-white p-6 shadow-sm min-[769px]:grid-cols-[minmax(0,1fr)_auto] min-[769px]:items-center min-[769px]:p-8">
      <div>
        <h3 className="text-xl font-extrabold text-navy-900">Looking for your next contract?</h3>
        <p className="mt-1.5 max-w-[620px] text-ink-muted">Openings are posted here as employers share them with us. Send us your CV now and we will call you when a role that fits your rank and certificates comes in.</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <a href="/enquire?type=JOB" className="btn btn-accent">Send my CV<ArrowRight size={16} aria-hidden /></a>
        <a href="/contact?topic=job" className="btn btn-outline">Hiring? Post a job</a>
      </div>
    </div>
  );
}

export function JobsPreview({ jobs }: { jobs: Job[] }) {
  return (
    <section id="jobs" className="pb-[72px]">
      <div className="wrap">
        <SectionHeading eyebrow="Maritime jobs" title="Latest offshore and onshore openings" action="Browse all jobs" href="/jobs" />
        {jobs.length === 0 ? <NoJobsYet /> : (
          <div className="grid gap-4">
            {jobs.map((j) => {
              const off = j.sector === 'OFFSHORE';
              return (
                <article key={j.id} className="grid overflow-hidden rounded-lg border border-line bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-ocean-100 hover:shadow-md min-[1081px]:grid-cols-[1fr_272px]">
                  <div className="flex min-w-0 flex-col gap-3 p-6">
                    <div className="flex flex-wrap items-center gap-2.5">
                      {j.companyLogoUrl
                        // eslint-disable-next-line @next/next/no-img-element
                        ? <img src={j.companyLogoUrl} alt="" className="h-8 w-8 rounded-[10px] object-contain" />
                        : <span style={{ background: j.companyColor }} aria-hidden className="grid h-8 w-8 place-items-center rounded-[10px] text-xs font-extrabold text-white">{j.companyShort}</span>}
                      <b className="text-sm text-navy-900">{j.company}</b>
                      {j.verified && <span className="pill bg-success-bg text-success"><BadgeCheck size={14} aria-hidden />Verified employer</span>}
                    </div>
                    <h3 className="text-xl font-bold leading-7 text-navy-900"><a href={`/jobs/${j.slug}`} className="hover:text-ocean-600">{j.title}</a></h3>
                    <div className="flex flex-wrap gap-2">
                      <span className={`pill ${off ? 'bg-navy-900 text-white' : 'bg-ocean-50 text-ocean-600'}`}>{off ? <Waves size={13} aria-hidden /> : <Building2 size={13} aria-hidden />}{off ? 'Offshore' : 'Onshore'}</span>
                      {j.urgent && <span className="pill bg-accent-500 text-navy-900"><Flame size={13} aria-hidden />Urgent hiring</span>}
                      {j.contractType && <span className="pill border border-line-strong bg-surface-100 text-ink-muted">{j.contractType}</span>}
                    </div>
                    <div className="flex flex-wrap gap-x-3.5 gap-y-2 text-[13px] font-semibold text-ink-muted">
                      <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-ocean-500" aria-hidden />{j.location}</span>
                      {j.vessel && <span className="inline-flex items-center gap-1.5"><Ship size={14} className="text-ocean-500" aria-hidden />{j.vessel}</span>}
                      {j.flag && <span className="inline-flex items-center gap-1.5"><Flag size={14} className="text-ocean-500" aria-hidden />Flag: {j.flag}</span>}
                      {j.rotation && <span className="inline-flex items-center gap-1.5"><Clock size={14} className="text-ocean-500" aria-hidden />{j.rotation}</span>}
                    </div>
                    {j.certificates.length > 0 && <div className="flex flex-wrap gap-1.5" aria-label="Required certificates">{j.certificates.map((c) => <span key={c} className="rounded-lg bg-surface-100 px-2.5 py-1 text-xs font-bold text-navy-900">{c}</span>)}</div>}
                  </div>
                  <div className="flex flex-row items-center justify-between gap-4 border-t border-line p-6 max-sm:flex-col max-sm:items-stretch min-[1081px]:flex-col min-[1081px]:items-end min-[1081px]:border-l min-[1081px]:border-t-0 min-[1081px]:text-right">
                    <div>{j.salary && <><div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">Salary</div><div className="text-lg font-extrabold leading-6 text-navy-900">{j.salary}</div></>}<div className="mt-1 text-xs text-ink-muted">Posted {timeAgo(j.createdAt)}</div></div>
                    <div className="grid w-full gap-2 min-[641px]:w-auto min-[1081px]:w-full">
                      <a href={`/jobs/${j.slug}`} className="btn btn-accent btn-sm">View &amp; Apply</a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}

export function RegistrationBand({ image }: { image: string }) {
  return (
    <section id="registration" className="pb-[72px]">
      <div className="wrap">
        <div className="on-dark grid items-center gap-8 overflow-hidden rounded-xl bg-navy-900 p-7 text-white min-[641px]:p-14 min-[1081px]:grid-cols-[1.2fr_1fr]">
          <div>
            <span className="eyebrow">Ship registration</span>
            <h2 className="mb-3 mt-2 text-[30px] font-extrabold leading-9 tracking-[-1px] min-[641px]:text-[40px] min-[641px]:leading-[46px]">Register your vessel without the paperwork maze</h2>
            <p className="mb-6 max-w-[480px] text-lg leading-7 text-on-navy-muted">Name approval, documents, survey coordination, flag changes and follow-up with the Registrar, handled by one team.</p>
            <div className="flex flex-wrap gap-3"><a href="/ship-registration" className="btn btn-accent btn-lg">Start registration<ArrowRight size={18} aria-hidden /></a></div>
          </div>
          <Photo src={image} alt="Ship at sea" className="aspect-[3/2] rounded-lg" />
        </div>
      </div>
    </section>
  );
}

const steps = [
  [Search, 'Search your desired course', 'Type a course, or pick from popular programmes.'],
  [CalendarDays, 'Choose your city and batch', 'Filter by city, budget and preferred start date.'],
  [Scale, 'Compare different institutes', 'Fees, facilities, accreditation and ratings side by side.'],
  [Mail, 'Enquire with your preferred institute', 'Send one enquiry and hear back directly.'],
] as const;
export function HowItWorks() {
  return (
    <section className="border-y border-line bg-white py-[72px]">
      <div className="wrap">
        <div className="mx-auto mb-14 max-w-[620px] text-center"><span className="eyebrow">How it works</span><h2 className="mt-1.5 text-[30px] font-extrabold leading-9 tracking-[-1px] text-navy-900 min-[641px]:text-[40px] min-[641px]:leading-[46px]">Booking a course, as simple as booking a hotel</h2></div>
        <ol className="relative grid gap-9 min-[641px]:grid-cols-2 min-[1081px]:grid-cols-4 min-[1081px]:gap-6">
          <div aria-hidden className="absolute left-[12%] right-[12%] top-9 hidden border-t-2 border-dashed border-ocean-100 min-[1081px]:block" />
          {steps.map(([Icon, t, d], i) => (
            <li key={t} className="group relative grid grid-cols-[72px_1fr] items-center gap-4 min-[641px]:block min-[641px]:text-center">
              <div className="relative grid h-[72px] w-[72px] place-items-center rounded-3xl border border-line bg-white text-ocean-500 shadow-md transition group-hover:-translate-y-1 group-hover:-rotate-3 min-[641px]:mx-auto min-[641px]:mb-5"><Icon size={30} aria-hidden /><span className="absolute -right-2 -top-2 grid h-[26px] w-[26px] place-items-center rounded-full bg-accent-500 text-[13px] font-extrabold text-navy-900">{i + 1}</span></div>
              <div><h3 className="text-[17px] font-bold leading-6 text-navy-900">{t}</h3><p className="mt-1.5 text-sm leading-[22px] text-ink-muted">{d}</p></div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const benefits = [
  [Scale, 'Compare institutes easily', 'Put up to four courses side by side and see the best value at a glance.'],
  [CalendarDays, 'Discover upcoming batches', 'Live batch dates and seat availability, so you never chase a closed intake.'],
  [ShieldCheck, 'Transparent course information', 'Clear fees, eligibility and accreditation. Verified badges only where earned.'],
  [MapPin, 'Find institutes across India', 'From Kolkata to Kochi, search every major maritime hub in one place.'],
] as const;
export function WhyUs() {
  return (
    <section className="on-dark bg-navy-900 py-[72px] text-white">
      <div className="wrap">
        <div className="mb-8"><span className="eyebrow">Why choose our platform</span><h2 className="mt-1.5 text-[30px] font-extrabold leading-9 tracking-[-1px] min-[641px]:text-[40px] min-[641px]:leading-[46px]">Built for seafarers and their families</h2></div>
        <div className="grid gap-6 min-[641px]:grid-cols-2 min-[1081px]:grid-cols-4">
          {benefits.map(([Icon, t, d]) => (
            <div key={t} className="rounded-lg border border-navy-700 bg-navy-800 p-6 transition duration-300 hover:-translate-y-1 hover:border-ocean-500">
              <div className="mb-[18px] grid h-[52px] w-[52px] place-items-center rounded-2xl bg-accent-500/15 text-accent-500"><Icon size={26} aria-hidden /></div>
              <h3 className="mb-1.5 text-[17px] font-bold leading-6">{t}</h3><p className="text-sm leading-[22px] text-on-navy-muted">{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

const avatarColors = ['#066A90', '#0A6A5C', '#8A4B12', '#1D3F63', '#8C2F39'];
export function Testimonials({ items }: { items: Testimonial[] }) {
  if (items.length === 0) return null;
  return (
    <section id="about" className="py-[72px]">
      <div className="wrap">
        <SectionHeading eyebrow="Testimonials" title="Cadets who found their course" />
        <div className="grid gap-6 min-[641px]:grid-cols-2 min-[1081px]:grid-cols-3">
          {items.map((t, idx) => (
            <figure key={t.id} className="m-0 flex flex-col gap-4 rounded-lg border border-line bg-white p-6 shadow-sm">
              <span className="flex gap-0.5 text-accent-500" role="img" aria-label={`${t.rating} out of 5`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} fill={i <= t.rating ? 'currentColor' : 'none'} />)}</span>
              <blockquote className="m-0 text-base font-semibold leading-[26px] text-navy-900">“{t.text}”</blockquote>
              <figcaption className="mt-auto flex items-center gap-3">
                {t.photoUrl
                  // eslint-disable-next-line @next/next/no-img-element
                  ? <img src={t.photoUrl} alt="" className="h-11 w-11 rounded-full object-cover" />
                  : <span style={{ background: avatarColors[idx % avatarColors.length] }} className="grid h-11 w-11 place-items-center rounded-full text-[15px] font-extrabold text-white">{t.name.split(' ').map((s) => s[0]).join('').slice(0, 2)}</span>}
                <span><b className="block leading-5 text-navy-900">{t.name}</b><span className="text-[13px] text-ink-muted">{t.role}</span></span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CtaBand({ image }: { image: string }) {
  return (
    <section className={'pt-[72px]'}>
      <div className="wrap">
        <div className="on-dark relative overflow-hidden rounded-xl bg-navy-900 px-5 py-8 text-white min-[641px]:p-16">
          <Photo src={image} alt="" className="absolute inset-0 opacity-60" />
          <div className="absolute inset-0 bg-gradient-to-r from-navy-900 from-30% to-navy-900/20" />
          <div className="relative max-w-[560px]">
            <h2 className="mb-3 text-[30px] font-extrabold leading-9 tracking-[-1px] min-[641px]:text-[40px] min-[641px]:leading-[46px]">Ready to set sail?</h2>
            <p className="mb-6 text-lg leading-7 text-on-navy-muted">Search courses, find a job or register your vessel. It is free for students and seafarers.</p>
            <div className="flex flex-wrap gap-3"><a href="/courses" className="btn btn-accent btn-lg">Explore Courses<ArrowRight size={18} aria-hidden /></a><a href="/contact" className="btn btn-onnavy btn-lg">Contact us</a></div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Footer({ s }: { s: Settings }) {
  const col = (h: string, items: [string, string][]) => <div><h4 className="mb-4 text-sm font-bold tracking-[0.4px] text-white">{h}</h4><ul className="grid gap-2.5 text-sm">{items.map(([l, href]) => <li key={l}><a href={href} className="hover:text-white">{l}</a></li>)}</ul></div>;
  const socials = ([[Instagram, s.social_instagram, 'Instagram'], [Linkedin, s.social_linkedin, 'LinkedIn'], [Youtube, s.social_youtube, 'YouTube'], [Twitter, s.social_twitter, 'X']] as const).filter(([, url]) => url);
  return (
    <footer id="contact" className="on-dark mt-[72px] bg-navy-900 pb-7 pt-16 text-on-navy-muted">
      <div className="wrap">
        <div className="grid gap-8 min-[641px]:grid-cols-2 min-[1081px]:grid-cols-[1.6fr_1fr_1fr_1fr]">
          <div><Logo light src={s.logo_image} /><p className="mt-4 max-w-[320px] text-sm leading-[22px]">One desk for Merchant Navy training, offshore and onshore jobs, and ship registration across India.</p>
            {socials.length > 0 && <div className="mt-5 flex gap-2.5">{socials.map(([Icon, url, name]) => <a key={name} href={url} aria-label={name} target="_blank" rel="noreferrer" className="grid h-10 w-10 place-items-center rounded-full border border-navy-700 text-white transition hover:bg-navy-700"><Icon size={18} /></a>)}</div>}</div>
          {col('Services', [['Marine courses', '/courses'], ['Batch calendar', '/batches'], ['Institutes', '/institutes'], ['Maritime jobs', '/jobs'], ['Ship registration', '/ship-registration'], ['Flag services', '/ship-registration#flag'], ['DockLock document wallet', '/docklock']])}
          {col('Company', [['About Us', '/about'], ['Contact', '/contact'], ['For institutes', '/for-institutes'], ['Post a job', '/contact?topic=job'], ['Privacy Policy', '/privacy'], ['Terms of Use', '/terms'], ['Staff login', '/admin']])}
          <div><h4 className="mb-4 text-sm font-bold tracking-[0.4px] text-white">Contact</h4>
            <ul className="grid gap-2.5 text-sm">
              {s.contact_phone && <li className="flex gap-2"><Phone size={16} className="mt-0.5 shrink-0" aria-hidden /><a href={`tel:${s.contact_phone.replace(/\s/g, '')}`} className="hover:text-white">{s.contact_phone}</a></li>}
              {s.contact_email && <li className="flex gap-2"><Mail size={16} className="mt-0.5 shrink-0" aria-hidden /><a href={`mailto:${s.contact_email}`} className="hover:text-white">{s.contact_email}</a></li>}
              {s.contact_address && <li className="flex gap-2"><MapPin size={16} className="mt-0.5 shrink-0" aria-hidden /><span className="whitespace-pre-line">{s.contact_address}</span></li>}
              <li><a href="/contact" className="font-bold text-accent-500 hover:text-white">Send us a message →</a></li>
            </ul>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap justify-between gap-4 border-t border-navy-700 pt-6 text-[13px]"><span>© {new Date().getFullYear()} Marine Consultancy Services. All rights reserved.</span><span>Made for seafarers across India</span></div>
        {s.photo_credits && <p className="mt-4 text-xs leading-5 opacity-80">{s.photo_credits}</p>}
      </div>
    </footer>
  );
}
