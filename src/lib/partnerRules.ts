// Institute partner rules shared by the portal, the admin panel and the schema. Pure: unit tested in tests/partner.test.ts.
import type { BookingStatus } from './booking';

/** PENDING: registered, waiting for staff. APPROVED: can manage its institute. REJECTED: can sign in only to read why. DISABLED: cannot sign in. */
export const PARTNER_STATUS = ['PENDING', 'APPROVED', 'REJECTED', 'DISABLED'] as const;
export type PartnerStatus = (typeof PARTNER_STATUS)[number];
export const PARTNER_LABEL: Record<PartnerStatus, string> = { PENDING: 'Waiting for review', APPROVED: 'Approved', REJECTED: 'Not approved', DISABLED: 'Disabled' };
export const PARTNER_TONE = { PENDING: 'amber', APPROVED: 'green', REJECTED: 'red', DISABLED: 'grey' } as const;

/** What the institute answered to a seat request: it holds a seat, or the batch is full. */
export const INSTITUTE_REPLY = ['CONFIRMED', 'FULL'] as const;
export type InstituteReply = (typeof INSTITUTE_REPLY)[number];
export const REPLY_LABEL: Record<InstituteReply, string> = { CONFIRMED: 'Institute confirmed the seat', FULL: 'Institute says the batch is full' };

/** DG Shipping Maritime Training Institute number: 6 digits. */
export const MTI_RE = /^\d{6}$/;

/** Shown on an institute's public profile once it keeps its own details. */
export const PARTNER_SOURCE = 'the institute, through its Marine Consultancy Services partner account';

/** What an application from the registration form holds until staff approve it. */
export type PartnerApplication = {
  name: string; mtiNumber: string; city: string; state: string; address: string | null; phone: string;
  email: string | null; website: string | null; established: number | null; about: string | null; courseTypeIds: string[];
};

/**
 * The institute sees the seafarer's phone and email only once the seat is paid. Until then Marine Consultancy
 * Services handles the contact, which is what the institute is partnering for and how the booking stays with us.
 */
export const contactShared = (status: BookingStatus) => status === 'PAID' || status === 'ATTENDED';

/** An institute answers a seat request once, while it is still waiting. */
export const canReply = (b: { status: BookingStatus; instituteReply: InstituteReply | null }) => b.status === 'REQUESTED' && !b.instituteReply;

/** Seats left on the batch after the institute holds one more seat. */
export const seatsAfterConfirm = (left: number) => Math.max(0, left - 1);

/** How a seat request reads in the institute's portal. */
export function requestState(b: { status: BookingStatus; instituteReply: InstituteReply | null }): { label: string; tone: 'amber' | 'blue' | 'green' | 'navy' | 'grey'; hint: string } {
  switch (b.status) {
    case 'CANCELLED': return { label: 'Cancelled', tone: 'grey', hint: 'The seafarer will not join. If you held a seat, add it back under Courses & batches.' };
    case 'ATTENDED': return { label: 'Joined', tone: 'navy', hint: 'The seafarer joined the batch.' };
    case 'PAID': return { label: 'Paid', tone: 'green', hint: 'The fee is paid. The seafarer’s contact details are shown so you can complete admission.' };
    case 'CONFIRMED': return { label: 'Seat held', tone: 'blue', hint: 'We are collecting the fee from the seafarer. You will see their contact details once it is paid.' };
    default:
      return b.instituteReply === 'FULL'
        ? { label: 'You said the batch is full', tone: 'grey', hint: 'We will offer the seafarer another date.' }
        : { label: 'Waiting for you', tone: 'amber', hint: 'Hold a seat for this seafarer, or tell us the batch is full.' };
  }
}

/** Today's date in India as YYYY-MM-DD, whatever time zone the server runs in. */
export const istDay = (now = new Date()) => new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);

/** A new batch can start today or later (India time). */
export const batchDateOk = (ymd: string, now = new Date()) => /^\d{4}-\d{2}-\d{2}$/.test(ymd) && !Number.isNaN(Date.parse(ymd)) && ymd >= istDay(now);

/** The fee source line shown to seafarers when the institute itself sets or changes a fee. */
export const instituteFeeSource = (ymd: string) => `The institute, ${new Date(ymd + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}`;

type ProfileInput = { logoUrl: string | null; coverUrl: string | null; about: string | null; phone: string | null; email: string | null; website: string | null; facilities: string[] };
type CourseInput = { published: boolean; fee: number | null; upcomingBatches: number };

/** What a seafarer would find missing on the institute's page, most important first. Empty when the profile is complete. */
export function profileGaps(i: ProfileInput, courses: CourseInput[]): { label: string; href: string }[] {
  const live = courses.filter((c) => c.published);
  const gaps: [boolean, string, string][] = [
    [live.length > 0, 'List at least one course', '/partners/courses'],
    [live.some((c) => c.upcomingBatches > 0), 'Add an upcoming batch date (seafarers can only request a seat on a listed batch)', '/partners/courses'],
    [live.length === 0 || live.every((c) => c.fee != null), 'Add your fee to every course (courses without a fee get fewer requests)', '/partners/courses'],
    [!!i.about && i.about.length >= 80, 'Write a few lines about the institute', '/partners/profile'],
    [!!i.logoUrl, 'Upload your logo', '/partners/profile'],
    [!!i.coverUrl, 'Upload a campus photo', '/partners/profile'],
    [i.facilities.length > 0, 'List your facilities (simulators, hostel…)', '/partners/profile'],
    [!!i.phone && !!i.email, 'Add the institute phone and email', '/partners/profile'],
    [!!i.website, 'Add your website', '/partners/profile'],
  ];
  return gaps.filter(([ok]) => !ok).map(([, label, href]) => ({ label, href }));
}
