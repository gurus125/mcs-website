import { currentSeafarer, needsEmailVerification } from '@/docklock/server/session';
import { readOwnDocumentFile } from '@/docklock/server/documents';
import { fileResponse } from '@/docklock/server/fileResponse';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// A seafarer's own document file. ?download=1 forces a download; otherwise it opens inline for preview.
export async function GET(req: Request, { params }: { params: { id: string } }) {
  const me = await currentSeafarer();
  if (!me || needsEmailVerification(me)) return new Response('Not found', { status: 404 });
  const r = await readOwnDocumentFile(me.id, params.id).catch(() => null);
  if (!r) return new Response('Not found', { status: 404 }); // same answer for "missing" and "not yours"
  return fileResponse(r.data, r.doc.mimeType, r.doc.originalFilename, new URL(req.url).searchParams.get('download') === '1');
}
