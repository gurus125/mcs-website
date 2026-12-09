import 'server-only';
import { allOfferings } from '@/lib/catalog';
import type { FromTag } from '@/lib/booking';
import { renewalFor, renewalWording, type RenewalOffer } from '../renewal';

/**
 * Loads the courses institutes offer and their open batches once, then answers for any wallet document.
 * `from` tags the links so bookings and "ask for dates" enquiries can be traced back to the wallet or to a reminder email.
 */
export async function loadRenewals(from: FromTag) {
  const offerings = await allOfferings();
  const courses = [...new Map(offerings.map((o) => [o.course.slug, { id: o.course.id, slug: o.course.slug, title: o.course.title, code: o.course.code }])).values()];
  const open = offerings.flatMap((o) => o.upcoming.filter((b) => b.seatsLeft > 0).map((b) => ({ slug: o.course.slug, date: b.startDate, city: o.institute.city })))
    .sort((a, b) => a.date.getTime() - b.date.getTime());

  return (doc: { name: string; category: string }, department: string | null | undefined): RenewalOffer | null => {
    const r = renewalFor(doc, department, courses);
    if (!r) return null;
    const slugs = r.courses.map((c) => c.slug);
    const mine = open.filter((b) => slugs.includes(b.slug));
    const only = r.courses.length === 1 ? courses.find((c) => c.slug === slugs[0]) : undefined;
    const href = mine.length ? `/batches?course=${encodeURIComponent(slugs.join(','))}&from=${from}`
      : only ? `/enquire?type=COURSE&course=${only.id}&from=${from}` : `/enquire?type=COURSE&q=${encodeURIComponent(r.need)}&from=${from}`;
    return { ...r, ...renewalWording(r, mine.length), href, next: mine[0] ? { date: mine[0].date, city: mine[0].city } : null, dates: mine.length };
  };
}
