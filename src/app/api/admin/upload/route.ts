import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { currentUser } from '@/lib/auth';
import { MAX_UPLOAD_BYTES, UPLOAD_ROOT, sniffImage } from '@/lib/uploads';

export const runtime = 'nodejs';

export async function POST(req: Request) {
  const user = await currentUser();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  const form = await req.formData();
  const file = form.get('file');
  if (!(file instanceof File)) return NextResponse.json({ error: 'No file received' }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return NextResponse.json({ error: 'Image must be 5 MB or smaller' }, { status: 413 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffImage(bytes);
  if (!kind) return NextResponse.json({ error: 'Only JPG, PNG or WebP images are allowed' }, { status: 415 });
  const now = new Date();
  const sub = `${now.getFullYear()}/${String(now.getMonth() + 1).padStart(2, '0')}`;
  const name = `${crypto.randomUUID()}.${kind.ext}`;
  await mkdir(path.join(UPLOAD_ROOT, sub), { recursive: true });
  await writeFile(path.join(UPLOAD_ROOT, sub, name), bytes);
  return NextResponse.json({ url: `/uploads/${sub}/${name}` });
}
