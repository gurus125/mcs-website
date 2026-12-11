import { NextResponse } from 'next/server';
import { currentPartner, isActivePartner } from '@/lib/partnerAuth';
import { rateLimited } from '@/lib/ratelimit';
import { saveImageUpload } from '@/lib/imageUpload';

export const runtime = 'nodejs';

/** Logo and cover photos for an approved institute partner's own profile. */
export async function POST(req: Request) {
  const p = await currentPartner();
  if (!p || !isActivePartner(p)) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  if (rateLimited(`partner-upload:${p.account.id}`, 30, 60 * 60_000)) return NextResponse.json({ error: 'Too many uploads. Try again in an hour.' }, { status: 429 });
  return saveImageUpload(req);
}
