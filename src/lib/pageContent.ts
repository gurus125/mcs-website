import 'server-only';
import { inArray } from 'drizzle-orm';
import { db, schema } from '@/db';

export type Pair = { title: string; text: string };

/**
 * Website text that staff can edit in Admin > Page content. Stored in the `settings` table under `content_*` keys.
 * Kinds: text (one line), textarea (paragraphs; lines starting with "## " become headings), pairs (title + text rows).
 */
export const CONTENT_FIELDS = [
  { key: 'content_home_title', page: 'Homepage', label: 'Hero headline', kind: 'text', def: 'Your Maritime Career Starts with the Right Training.' },
  { key: 'content_home_subtitle', page: 'Homepage', label: 'Hero subtitle', kind: 'text', def: 'Discover, explore and compare maritime training institutes and courses across India.' },

  { key: 'content_about_heading', page: 'About Us', label: 'Page heading', kind: 'text', def: 'One desk for every step of a maritime career and a vessel’s paperwork.' },
  { key: 'content_about_intro', page: 'About Us', label: 'Introduction', kind: 'textarea', def: 'Marine Consultancy Services connects seafarers with the right training and the right jobs, and helps owners register their ships, so nobody has to chase the process alone.' },
  { key: 'content_about_story', page: 'About Us', label: 'Our story', kind: 'textarea', def: 'Getting into the Merchant Navy, finding the next contract and registering a vessel all involve the same problems: scattered information, long phone chains and paperwork that nobody explains.\n\nWe bring them together. Students compare institutes the way travellers compare hotels. Seafarers and shore staff find offshore and onshore roles with clear terms. Owners get a single team to take a vessel from first enquiry to certificate of registry.' },
  { key: 'content_about_values', page: 'About Us', label: 'What we stand for', kind: 'pairs', def: JSON.stringify([
    { title: 'Verified or not shown', text: 'Institutes and employers carry a badge only after our checks.' },
    { title: 'Clear terms', text: 'Fees, salaries and rotations stated before you enquire.' },
    { title: 'Direct contact', text: 'Enquiries and applications go straight to the right people.' },
    { title: 'Your data, protected', text: 'Documents and CVs are shared only with your consent.' },
  ]) },

  { key: 'content_reg_intro', page: 'Ship Registration', label: 'Introduction', kind: 'textarea', def: 'From name approval to the certificate of registry, one team handles your documents, survey coordination, flag changes and follow-up with the Registrar.' },
  { key: 'content_reg_services', page: 'Ship Registration', label: 'Registration services', kind: 'pairs', def: JSON.stringify([
    { title: 'New registration', text: 'Name approval, survey coordination and the certificate of registry for a vessel entering the Indian register.' },
    { title: 'Provisional registration', text: 'A provisional certificate so a newly acquired vessel can sail while permanent papers are completed.' },
    { title: 'Transfer of ownership', text: 'Bill of sale, declarations and register updates when a registered vessel changes hands.' },
    { title: 'Change of name or port', text: 'Re-marking, fresh approvals and a revised certificate for a new name or port of registry.' },
  ]) },
  { key: 'content_flag_services', page: 'Ship Registration', label: 'Flag services', kind: 'pairs', def: JSON.stringify([
    { title: 'Flagging in', text: 'Bring a foreign-flagged vessel onto the Indian register: deletion certificate from the previous flag, survey and fresh registry papers.' },
    { title: 'Flagging out', text: 'Move a vessel to another register: clearances, mortgage and lien checks, and deletion from the current register.' },
    { title: 'Open registry advice', text: 'Compare registries against your trade, crew and financing needs before you decide.' },
    { title: 'Flag-state compliance', text: 'The inspections, certificates and crewing rules your flag requires, so the vessel is ready for port-state control.' },
  ]) },
  { key: 'content_reg_steps', page: 'Ship Registration', label: 'How it works (steps)', kind: 'pairs', def: JSON.stringify([
    { title: 'Share vessel details', text: 'Vessel type, tonnage, ownership and trading area. We confirm what applies to your case.' },
    { title: 'Name and eligibility check', text: 'We help propose and clear the vessel name and confirm the owner meets the eligibility rules.' },
    { title: 'Documents and survey', text: 'We collect and check your papers and coordinate tonnage measurement and survey.' },
    { title: 'Application and follow-up', text: 'We file with the Registrar and follow the file until queries are closed.' },
    { title: 'Certificate issued', text: 'Official number and marks are fixed and the certificate of registry is issued.' },
  ]) },
  { key: 'content_reg_documents', page: 'Ship Registration', label: 'Documents usually needed (one per line)', kind: 'textarea', def: 'Builder’s certificate or bill of sale\nProof of ownership and owner identity\nCompany incorporation papers (if a company owns the vessel)\nTonnage and survey documentation\nDeletion certificate from the previous registry (second-hand vessels)\nInsurance and P&I details' },
  { key: 'content_reg_faqs', page: 'Ship Registration', label: 'Frequently asked questions', kind: 'pairs', def: JSON.stringify([
    { title: 'Which vessels can you help register?', text: 'Cargo ships, tankers, offshore support vessels, tugs, passenger and fishing vessels. Share the details and we confirm what applies.' },
    { title: 'How long does registration take?', text: 'It depends on the vessel, survey slots and how complete the documents are. We give an indicative timeline after the first review.' },
    { title: 'Are fees fixed?', text: 'Authority fees are set by the government. Our service fee is quoted up front after a free first review.' },
  ]) },

  { key: 'content_partner_title', page: 'For Institutes', label: 'Page heading', kind: 'text', def: 'Fill your batches with seafarers who are ready to book.' },
  { key: 'content_partner_intro', page: 'For Institutes', label: 'Introduction', kind: 'textarea', def: 'Seafarers come to us to compare courses, check batch dates and renew certificates before they expire. List your institute and we send them to your batches as seat requests, follow up with them, and collect the fee.' },
  { key: 'content_partner_benefits', page: 'For Institutes', label: 'How we fill your seats (benefits)', kind: 'pairs', def: JSON.stringify([
    { title: 'Seafarers who need the course now', text: 'DockLock, our free certificate wallet, reminds seafarers before a certificate expires and links them straight to refresher batches. Yours are there when you list them.' },
    { title: 'Your batches on one calendar', text: 'Every listed batch appears on our batch calendar and course pages with its date, fee and seats open, next to the institutes a seafarer is comparing.' },
    { title: 'Seat requests, not cold enquiries', text: 'A seafarer picks your batch and asks for a seat. You get an email and answer in one click: hold a seat, or tell us the batch is full.' },
    { title: 'We do the chasing', text: 'We call the seafarer, answer their questions, help with documents and collect the fee. You receive a paid admission with the student’s contact details.' },
    { title: 'You stay in control', text: 'You set fees, batch dates and seats open from your own portal. Changes show on the website straight away.' },
    { title: 'A page seafarers trust', text: 'Your MTI number, a Verified badge once we have checked your approval, and student reviews we check before they appear.' },
  ]) },
  { key: 'content_partner_steps', page: 'For Institutes', label: 'How it works (steps)', kind: 'pairs', def: JSON.stringify([
    { title: 'Register free', text: 'Takes about five minutes: your MTI number, the courses you run and who answers seat requests.' },
    { title: 'We check your institute', text: 'We confirm your MTI number and call the institute on its official number before anything goes live.' },
    { title: 'List fees and batch dates', text: 'From your partner portal. Seafarers can request a seat as soon as a batch is listed.' },
    { title: 'Answer seat requests', text: 'Hold a seat in one click. We collect the fee from the seafarer.' },
    { title: 'Receive paid admissions', text: 'Once the fee is paid you see the student’s phone and email to complete admission.' },
  ]) },
  { key: 'content_partner_terms', page: 'For Institutes', label: 'What it costs', kind: 'textarea', def: 'Registering, listing your courses and receiving seat requests is free.\n\nWe earn a commission only on seats that are filled and paid through us. The rate is agreed with you in writing before your first booking.\n\nNo minimum number of seats and no lock-in: hide a course or close your account whenever you like.' },
  { key: 'content_partner_faqs', page: 'For Institutes', label: 'Frequently asked questions', kind: 'pairs', def: JSON.stringify([
    { title: 'Who can register?', text: 'Maritime training institutes approved by DG Shipping, with an MTI number. The person registering should work at the institute, usually in admissions.' },
    { title: 'Our institute is already on your website. Do we register again?', text: 'Yes, with the same MTI number. After checking, we link your account to your existing page, so you keep its reviews.' },
    { title: 'Do you share the seafarer’s contact details with us?', text: 'You see the seafarer’s name, rank, course and batch as soon as they ask for a seat. Their phone and email are shared once the fee is paid. Until then we handle the follow-up.' },
    { title: 'Who sets the fee?', text: 'You do. The fee you enter is what seafarers see, marked as coming from your institute with the date you set it.' },
    { title: 'What if the batch fills up?', text: 'Lower the seats open in your portal, or press Batch is full on a request. We offer the seafarer another date.' },
    { title: 'Can we stop?', text: 'Yes. Hide any course from your portal at any time, or ask us to close your account.' },
  ]) },

  { key: 'content_contact_intro', page: 'Contact', label: 'Introduction', kind: 'textarea', def: 'Questions about a course, a job, registering a vessel or listing your institute? Send us a message and we usually reply within one working day.' },
  { key: 'content_office_hours', page: 'Contact', label: 'Office hours', kind: 'text', def: 'Monday to Saturday, 9:30 am to 6:00 pm IST' },

  { key: 'content_privacy', page: 'Legal', label: 'Privacy Policy', kind: 'textarea', def: [
    'This policy explains what personal information Marine Consultancy Services ("we") collects through this website and DockLock, and how it is used.',
    '## Information we collect', 'Enquiries and applications: your name, phone number, email (optional), your message, and any CV you upload. Reviews: your name, optional email and review text. DockLock accounts: your email, name, optional phone, rank, department and photo, and the documents you upload. Institute partner accounts: the name, designation, phone and email of the person who registers the institute, and what the institute publishes through its portal.',
    '## How we use it', 'To answer your enquiry, pass a job application to the employer you applied to, arrange a seat you request, publish reviews after checking them, run your DockLock wallet and manage institute listings. We send the emails the service needs: booking confirmations, sign-in, email-confirmation and password-reset links, and DockLock expiry reminders (which you can switch off in DockLock). We do not sell your information or use it for advertising.',
    '## Who else handles it', 'We use service providers to host this website and to send email. They process your information only to provide those services to us.',
    '## Seat requests', 'When you request a seat, we share your name, rank, course and batch with the institute so it can hold the seat. Your phone number and email are shared with the institute only once the fee is paid, so it can complete your admission. Your DockLock documents are never shared with institutes unless you send them a share link yourself.',
    '## DockLock documents', 'Documents are stored privately and are visible only to you, and to anyone holding a share link you create, until it expires or you turn it off. You can delete any document, or your whole account, at any time.',
    '## Cookies', 'We use only the cookies needed to keep you signed in (staff, DockLock and institute partner accounts). We do not use advertising or tracking cookies.',
    '## How long we keep data', 'Enquiries are kept while we are handling them and for our records afterwards. DockLock data is kept until you delete it or your account.',
    '## Your choices', 'You can ask us to see, correct or delete your information, or withdraw your consent, by contacting us using the details on our Contact page.',
    '## Questions and complaints', 'Write to us using the details on our Contact page. We will reply as quickly as we can and in any case within the time the law requires.',
  ].join('\n\n') },
  { key: 'content_terms', page: 'Legal', label: 'Terms of Use', kind: 'textarea', def: [
    'By using this website you agree to these terms.',
    '## Listings', 'Course, institute and job information is provided by institutes, employers and our team. We check it where we can, but fees, batches, eligibility and vacancies can change; always confirm with the institute or employer before paying or travelling.',
    '## Seat requests', 'A seat request is not an admission. Your seat is confirmed only when the institute holds it and the course fee is paid. Fees are set by the institute.',
    '## Institute partners', 'Institutes that register are responsible for the courses, fees, batch dates and details they publish, and must hold valid DG Shipping approval for every course they list. We may hide or correct a listing that is wrong. Our commission on seats filled through us is agreed with each institute in writing.',
    '## Verified badges', 'A Verified badge means our team has checked the institute or employer against the information available to us. It is not a guarantee of quality or of an outcome.',
    '## Ship registration information', 'Process and document lists are indicative. Requirements are set by the relevant authorities and may differ for your vessel.',
    '## Reviews', 'Reviews are the opinions of their authors. We may decline reviews that are abusive, off-topic or not genuine.',
    '## DockLock', 'You are responsible for the documents you upload and for who you share links with. Anyone holding an active share link can open the documents in it.',
    '## Contact', 'Questions about these terms: use the details on our Contact page.',
  ].join('\n\n') },
] as const;

export type ContentKey = (typeof CONTENT_FIELDS)[number]['key'];
export type Content = Record<ContentKey, string>;

export async function getContent(): Promise<Content> {
  const keys = CONTENT_FIELDS.map((f) => f.key);
  const rows = await db.select().from(schema.settings).where(inArray(schema.settings.key, keys as unknown as string[]));
  const saved = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(CONTENT_FIELDS.map((f) => [f.key, saved.get(f.key)?.trim() ? saved.get(f.key)! : f.def])) as Content;
}

export function pairs(v: string): Pair[] {
  try {
    const a = JSON.parse(v);
    return Array.isArray(a) ? a.filter((x) => x && typeof x.title === 'string').map((x) => ({ title: String(x.title), text: String(x.text ?? '') })) : [];
  } catch { return []; }
}
