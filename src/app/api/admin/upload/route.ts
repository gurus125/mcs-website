import { NextResponse } from 'next/server';
import { currentUser } from '@/lib/auth';
import { saveImageUpload } from '@/lib/imageUpload';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  if (!(await currentUser())) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  return saveImageUpload(req);
}
