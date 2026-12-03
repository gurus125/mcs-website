import { zipSync } from 'fflate';
import { resolveShare, logAccess } from '@/docklock/server/shares';
import { getFile } from '@/docklock/server/storage';
import { fileResponse } from '@/docklock/server/fileResponse';
import { publicLimited, userAgent } from '@/docklock/server/publicGuard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_ZIP_BYTES = 150 * 1024 * 1024;

// Every document in the share as one ZIP file.
export async function GET() {
  return new Response('Use the Download all button on the share page.', { status: 405 });
}

export async function POST(_: Request, { params }: { params: { token: string } }) {
  if (publicLimited('hit')) return new Response('Too many requests. Please wait a few minutes.', { status: 429 });
  const share = await resolveShare(params.token);
  if (!share.ok) {
    if (share.reason === 'INVALID') publicLimited('miss');
    if (share.linkId) await logAccess(share.linkId, 'DENIED', userAgent());
    return new Response('This link is no longer active.', { status: share.reason === 'INVALID' ? 404 : 410 });
  }
  if (share.docs.reduce((s, d) => s + d.fileSize, 0) > MAX_ZIP_BYTES) return new Response('Too large to download at once. Please download documents one by one.', { status: 413 });
  const used = new Set<string>();
  const files: Record<string, Uint8Array> = {};
  for (const d of share.docs) {
    const ext = d.originalFilename.split('.').pop();
    const base = d.name.replace(/[^\w\s().-]/g, '').trim() || 'document';
    let name = `${base}.${ext}`;
    for (let i = 2; used.has(name.toLowerCase()); i++) name = `${base} (${i}).${ext}`;
    used.add(name.toLowerCase());
    files[name] = new Uint8Array(await getFile(d.storagePath));
  }
  const zip = zipSync(files, { level: 0 }); // PDFs/JPGs are already compressed
  await logAccess(share.linkId, 'DOWNLOAD_ALL', userAgent());
  const who = share.ownerName.replace(/[^\w\s-]/g, '').trim().replace(/\s+/g, '-') || 'documents';
  return fileResponse(zip, 'application/zip', `${who}-documents.zip`, true);
}
