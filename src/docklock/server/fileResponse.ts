import 'server-only';

/** RFC 6266 Content-Disposition with a safe ASCII fallback and a UTF-8 name. */
function disposition(kind: 'inline' | 'attachment', filename: string) {
  const ascii = filename.replace(/[^\x20-\x7e]/g, '_').replace(/["\\]/g, '_');
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`;
}

/** Response for a private document. Never cached by shared caches; only framed by this site. */
export function fileResponse(data: Uint8Array | Buffer, mime: string, filename: string, download: boolean) {
  return new Response(data, {
    headers: {
      'Content-Type': mime,
      'Content-Length': String(data.byteLength),
      'Content-Disposition': disposition(download ? 'attachment' : 'inline', filename),
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
      'Content-Security-Policy': "frame-ancestors 'self'",
      'Referrer-Policy': 'no-referrer',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
