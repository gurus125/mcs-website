import { eq } from 'drizzle-orm';
import { db, schema } from '@/db';
import { currentUser } from '@/lib/auth';
import { readCv } from '@/lib/attachments';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// CV attached to a job application. Staff only, always as a download.
export async function GET(_: Request, { params }: { params: { id: string } }) {
  const u = await currentUser();
  if (!u) return new Response('Not signed in', { status: 401 });
  const e = await db.query.enquiries.findFirst({ where: eq(schema.enquiries.id, params.id) });
  if (!e?.attachmentPath) return new Response('Not found', { status: 404 });
  try {
    const data = await readCv(e.attachmentPath);
    const name = (e.attachmentName || 'cv').replace(/[^\w\s().-]/g, '_');
    return new Response(data, { headers: { 'Content-Type': e.attachmentMime || 'application/octet-stream', 'Content-Disposition': `attachment; filename="${name}"`, 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
