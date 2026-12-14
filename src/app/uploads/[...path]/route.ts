import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { MIME, UPLOAD_ROOT } from '@/lib/uploads';

export const runtime = 'nodejs';

// Serves photos uploaded in the admin panel and partner portal from UPLOAD_DIR.
// Names are random UUIDs written once, so they can be cached for a long time.
const NAME = /^\d{4}\/\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

export async function GET(_: Request, { params }: { params: { path: string[] } }) {
  const rel = params.path.join('/');
  if (!NAME.test(rel)) return new Response('Not found', { status: 404 });
  const file = path.join(UPLOAD_ROOT, rel);
  if (!file.startsWith(UPLOAD_ROOT + path.sep)) return new Response('Not found', { status: 404 });
  try {
    const s = await stat(file);
    if (!s.isFile()) throw new Error('not a file');
    const body = await readFile(file);
    return new Response(body, {
      headers: {
        'Content-Type': MIME[rel.split('.').pop() as string],
        'Content-Length': String(s.size),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
        'Content-Security-Policy': "default-src 'none'; sandbox",
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
