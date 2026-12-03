import { currentSeafarer } from '@/docklock/server/session';
import { getFile } from '@/docklock/server/storage';
import { MIME_BY_EXT } from '@/docklock/server/files';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// The signed-in seafarer's own profile photo. Never public.
export async function GET() {
  const s = await currentSeafarer();
  const key = s?.profile?.avatarPath;
  if (!s || !key) return new Response('Not found', { status: 404 });
  try {
    const data = await getFile(key);
    return new Response(data, { headers: { 'Content-Type': MIME_BY_EXT[key.split('.').pop()!], 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
