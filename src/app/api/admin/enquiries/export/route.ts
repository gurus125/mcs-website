import { currentUser } from '@/lib/auth';
import { findEnquiries } from '@/lib/enquiryQuery';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Spreadsheet-safe CSV cell: quoted, and formulas neutralised so Excel cannot execute them. */
const cell = (v: unknown) => { let s = v == null ? '' : String(v); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };

export async function GET(req: Request) {
  const u = await currentUser();
  if (!u) return new Response('Not signed in', { status: 401 });
  const sp = new URL(req.url).searchParams;
  const { rows } = await findEnquiries({ status: sp.get('status') ?? undefined, type: sp.get('type') ?? undefined, job: sp.get('job') ?? undefined, q: sp.get('q') ?? undefined }, 1, 10000);
  const head = ['Received', 'Type', 'Status', 'Name', 'Phone', 'Email', 'Course', 'Institute', 'Job', 'Service', 'Message', 'Assigned to', 'Notes', 'Has CV', 'DockLock link'];
  const lines = rows.map((e) => [
    e.createdAt.toISOString().replace('T', ' ').slice(0, 16), e.type, e.status, e.name, e.phone, e.email, e.courseType?.title ?? e.details.course, e.details.institute, e.job?.title ?? e.details.position,
    e.details.service, e.message, e.assignedTo?.name, e.notes, e.attachmentPath ? 'yes' : '', e.details.docklockLink,
  ].map(cell).join(','));
  const csv = '﻿' + [head.map(cell).join(','), ...lines].join('\r\n'); // BOM so Excel reads UTF-8
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="enquiries-${new Date().toISOString().slice(0, 10)}.csv"`, 'Cache-Control': 'private, no-store' } });
}
