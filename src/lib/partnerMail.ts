import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { sendEmail } from '@/docklock/server/mailer';
import { fmtDate } from './utils';

const base = () => (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');

/** Tells an applicant what staff decided. Does nothing when the site cannot send email. */
export async function emailPartnerDecision(a: { email: string; name: string; staffNote: string | null }, approved: boolean, instituteName: string) {
  const text = approved
    ? `Hello ${a.name},\n\n${instituteName} is now a partner institute on Marine Consultancy Services.\n\nSign in to list your courses and batch dates and to answer seat requests:\n${base()}/partners/login\n\nWhen a seafarer asks for a seat in one of your batches, we email you and the request waits in your portal under Seat requests.\n\nMarine Consultancy Services`
    : `Hello ${a.name},\n\nWe could not approve the partner registration for ${instituteName}.\n\n${a.staffNote ? `Reason: ${a.staffNote}\n\n` : ''}If something was missing or wrong, reply to this email or contact us: ${base()}/contact?topic=institute\n\nMarine Consultancy Services`;
  try { await sendEmail(a.email, approved ? 'Your institute is approved' : 'About your institute registration', text); } catch { console.error('[partners] decision email failed'); }
}

/**
 * Tells an institute's approved partner accounts that a seafarer asked for a seat. Only the course, date, name and rank:
 * the seafarer's phone and email stay with us until the seat is paid.
 */
export async function emailInstituteOfRequest(instituteId: string, r: { ref: string; course: string; date: Date; name: string; rank: string | null }) {
  try {
    const to = await db.select({ email: schema.partnerAccounts.email }).from(schema.partnerAccounts)
      .where(and(eq(schema.partnerAccounts.instituteId, instituteId), eq(schema.partnerAccounts.status, 'APPROVED')));
    if (!to.length) return;
    const text = `A seafarer asked for a seat through Marine Consultancy Services.\n\nCourse: ${r.course}\nBatch starting: ${fmtDate(r.date)}\nSeafarer: ${r.name}${r.rank ? `, ${r.rank}` : ''}\nReference: ${r.ref}\n\nPlease hold a seat or tell us the batch is full:\n${base()}/partners/requests\n\nWe call the seafarer, collect the fee and share their contact details with you once it is paid.`;
    await Promise.all(to.slice(0, 5).map((x) => sendEmail(x.email, `Seat request ${r.ref}: ${r.course}`, text)));
  } catch {
    console.error('[partners] request email failed'); // the booking itself is already saved
  }
}
