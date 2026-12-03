import 'server-only';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

/** Private storage for CVs attached to job applications (outside the public folder; staff-only download). */
const ROOT = path.resolve(process.env.PRIVATE_STORAGE_DIR || './private-storage', 'enquiries');
export const MAX_CV_BYTES = 5 * 1024 * 1024;
const MIME = { pdf: 'application/pdf', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', doc: 'application/msword' } as const;

/** PDF, DOCX or DOC, detected from the file's bytes. */
export function sniffCv(b: Uint8Array): keyof typeof MIME | null {
  const head = String.fromCharCode(...b.slice(0, 8));
  if (head.startsWith('%PDF-')) return 'pdf';
  if (b[0] === 0xd0 && b[1] === 0xcf && b[2] === 0x11 && b[3] === 0xe0) return 'doc';
  if (b[0] === 0x50 && b[1] === 0x4b && b[2] === 0x03 && b[3] === 0x04) {
    const chunk = Buffer.from(b.slice(0, 8192)).toString('latin1');
    if (chunk.includes('[Content_Types].xml') || chunk.includes('word/')) return 'docx';
  }
  return null;
}

/** Checks size and real file type without saving. Returns an error message, or null when the CV is acceptable. */
export async function checkCv(file: File): Promise<string | null> {
  if (file.size > MAX_CV_BYTES) return 'CV must be 5 MB or smaller.';
  return sniffCv(new Uint8Array(await file.slice(0, 8192).arrayBuffer())) ? null : 'CV must be a PDF or Word document.';
}

export async function saveCv(file: File | null) {
  if (!file || file.size === 0) return { none: true } as const;
  if (file.size > MAX_CV_BYTES) return { error: 'CV must be 5 MB or smaller.' } as const;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const ext = sniffCv(bytes);
  if (!ext) return { error: 'CV must be a PDF or Word document.' } as const;
  const key = `${crypto.randomUUID()}.${ext}`;
  await mkdir(ROOT, { recursive: true });
  await writeFile(path.join(ROOT, key), bytes, { mode: 0o600 });
  const base = (file.name || 'cv').replace(/\.[^.]+$/, '').replace(/[^\w\s().-]/g, '').trim().slice(0, 60) || 'cv';
  return { key, name: `${base}.${ext}`, mime: MIME[ext] } as const;
}

export async function readCv(key: string) {
  if (!/^[0-9a-f-]{36}\.(pdf|docx|doc)$/.test(key)) throw new Error('bad key');
  return readFile(path.join(ROOT, key));
}
