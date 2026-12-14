/**
 * The "Before you go live" list on the admin dashboard. Pure: the dashboard gathers the facts, this decides what is done.
 * Required items block launch; recommended ones make the site better but can follow later.
 */
export type LaunchFacts = {
  phone: string; whatsapp: string; email: string; address: string; alertEmails: string; logo: string; social: number;
  emailSending: boolean; appUrl: string;
  verifiedInstitutes: number; upcomingBatches: number; liveJobs: number; testimonials: number; featuredInstitutes: number;
  /** Items only a person can confirm, ticked by an admin on the dashboard. */
  confirmed: Set<string>;
};
export type LaunchItem = { id: string; label: string; detail: string; href?: string; done: boolean; required: boolean; manual?: boolean };

export const MANUAL_ITEMS = ['legal', 'partner_terms', 'test_booking'] as const;

export function launchItems(f: LaunchFacts): LaunchItem[] {
  const liveUrl = /^https:\/\//.test(f.appUrl) && !/localhost|your-domain|example\./.test(f.appUrl);
  return [
    { id: 'phone', required: true, done: !!f.phone.trim(), href: '/admin/settings', label: 'Phone number', detail: 'Shown in the footer, contact page and partner pages. Visitors who prefer to call need it.' },
    { id: 'whatsapp', required: true, done: /^\d{10,15}$/.test(f.whatsapp.replace(/\D/g, '')), href: '/admin/settings', label: 'WhatsApp number', detail: 'Digits only with country code, e.g. 919876543210. Powers the WhatsApp buttons and the booking confirmation button.' },
    { id: 'email', required: true, done: /@/.test(f.email), href: '/admin/settings', label: 'Contact email', detail: 'Shown on the contact page and in the footer.' },
    { id: 'address', required: true, done: !!f.address.trim(), href: '/admin/settings', label: 'Office address', detail: 'Builds trust with seafarers and institutes, and is expected on a business website in India.' },
    { id: 'sending', required: true, done: f.emailSending, label: 'Email sending switched on', detail: 'Set RESEND_API_KEY and EMAIL_FROM on the server (docs/DEPLOY.md, step 3). Without it: no enquiry alerts, booking emails, password resets or DockLock reminders.' },
    { id: 'alerts', required: true, done: /@/.test(f.alertEmails), href: '/admin/settings', label: 'Staff alert emails', detail: 'Who gets an email for every new enquiry, seat booking and institute registration.' },
    { id: 'url', required: true, done: liveUrl, label: 'Website address (APP_URL)', detail: `Must be your real https:// address on the server. Now: ${f.appUrl || 'not set'}.` },
    { id: 'verified', required: true, done: f.verifiedInstitutes > 0, href: '/admin/institutes', label: 'At least one verified institute', detail: 'Call the institute, confirm its courses and fees, then tick Verified. Seafarers filter by it.' },
    { id: 'batches', required: true, done: f.upcomingBatches > 0, href: '/admin/institutes', label: 'Upcoming batch dates', detail: 'The batch calendar and "Book this seat" only work with batch dates. Add them under Institutes, or ask partner institutes to add their own.' },
    { id: 'legal', required: true, manual: true, done: f.confirmed.has('legal'), href: '/admin/content', label: 'Privacy Policy and Terms checked by a lawyer', detail: 'The site ships with sensible starting drafts. Have them reviewed (Indian data protection law applies), then edit under Page content → Legal.' },
    { id: 'partner_terms', required: true, manual: true, done: f.confirmed.has('partner_terms'), href: '/for-institutes', label: 'Commission agreement ready for institutes', detail: 'The For Institutes page promises the rate is agreed in writing before the first seat request. Have that one-page agreement ready.' },
    { id: 'test_booking', required: true, manual: true, done: f.confirmed.has('test_booking'), href: '/batches', label: 'Test run on the live site', detail: 'On the live address: send an enquiry, book a seat, sign up to DockLock. Check the emails arrive, then delete the test entries.' },
    { id: 'logo', required: false, done: !!f.logo, href: '/admin/settings', label: 'Company logo', detail: 'Until you upload one, the site uses a ship’s-wheel mark with the company name.' },
    { id: 'jobs', required: false, done: f.liveJobs > 0, href: '/admin/jobs', label: 'Open jobs posted', detail: 'Without jobs the Jobs page asks seafarers to send their CV instead. Post real openings only.' },
    { id: 'testimonials', required: false, done: f.testimonials > 0, href: '/admin/testimonials', label: 'Real testimonials', detail: 'Two or three genuine quotes from students or institutes, with their permission. The section stays hidden until you add one.' },
    { id: 'featured', required: false, done: f.featuredInstitutes > 0, href: '/admin/institutes', label: 'Featured institutes chosen', detail: 'Pick the institutes for the homepage. Until then it shows verified institutes with the most courses.' },
    { id: 'social', required: false, done: f.social > 0, href: '/admin/settings', label: 'Social media links', detail: 'Instagram, LinkedIn, YouTube or X, shown in the footer.' },
  ];
}
