import 'server-only';
import { db } from '@/db';
import { sendEmail } from '@/docklock/server/mailer';

const LABEL = { COURSE: 'Course enquiry', JOB: 'Job application', REGISTRATION: 'Ship registration request', GENERAL: 'Contact message', BOOKING: 'Seat booking request' } as const;

/** Emails staff about a new enquiry or seat booking (addresses from Admin > Site photos & contact). Never blocks the visitor. */
export async function alertStaff(e: { id: string; type: keyof typeof LABEL; name: string; phone: string; about?: string }) {
  try {
    const row = await db.query.settings.findFirst({ where: (t, { eq }) => eq(t.key, 'alert_emails') });
    const to = (row?.value ?? '').split(/[,\s]+/).map((x) => x.trim()).filter((x) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(x)).slice(0, 10);
    if (!to.length) return;
    const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
    const text = `New ${LABEL[e.type].toLowerCase()} on the website.\n\nName: ${e.name}\nPhone: ${e.phone}${e.about ? `\nAbout: ${e.about}` : ''}\n\nOpen it in the admin panel: ${base}/admin/${e.type === 'BOOKING' ? 'bookings' : 'enquiries'}/${e.id}`;
    await Promise.all(to.map((addr) => sendEmail(addr, `${LABEL[e.type]}: ${e.name}`, text)));
  } catch {
    console.error('[enquiries] staff alert failed'); // the enquiry itself is already saved
  }
}
