import { resolveShare, logAccess } from '@/docklock/server/shares';
import { getFile } from '@/docklock/server/storage';
import { fileResponse } from '@/docklock/server/fileResponse';
import { publicLimited, userAgent } from '@/docklock/server/publicGuard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// A single shared document. Access is re-validated on every request (revocation takes effect immediately).
export async function GET(req: Request, { params }: { params: { token: string; docId: string } }) {
  if (publicLimited('hit')) return new Response('Too many requests. Please wait a few minutes.', { status: 429 });
  const share = await resolveShare(params.token);
  if (!share.ok) {
    if (share.reason === 'INVALID') publicLimited('miss');
    if (share.linkId) await logAccess(share.linkId, 'DENIED', userAgent());
    return new Response(share.reason === 'INVALID' ? 'Not found' : 'This link is no longer active.', { status: share.reason === 'INVALID' ? 404 : 410 });
  }
  const doc = share.docs.find((d) => d.id === params.docId);
  if (!doc) return new Response('Not found', { status: 404 }); // not part of this share
  const download = new URL(req.url).searchParams.get('download') === '1';
  const data = await getFile(doc.storagePath);
  await logAccess(share.linkId, download ? 'DOWNLOAD' : 'PREVIEW', userAgent(), doc.id);
  return fileResponse(data, doc.mimeType, doc.originalFilename, download);
}
