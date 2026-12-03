import 'server-only';

export type FileKind = { ext: 'pdf' | 'jpg' | 'png'; mime: 'application/pdf' | 'image/jpeg' | 'image/png' };

/** Identifies PDF/JPEG/PNG from the file's first bytes. The filename and browser-sent type are never trusted. */
export function sniffDocument(b: Uint8Array): FileKind | null {
  if (b.length >= 5 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46 && b[4] === 0x2d) return { ext: 'pdf', mime: 'application/pdf' };
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return { ext: 'png', mime: 'image/png' };
  return null;
}

export const MIME_BY_EXT: Record<string, string> = { pdf: 'application/pdf', jpg: 'image/jpeg', png: 'image/png' };
