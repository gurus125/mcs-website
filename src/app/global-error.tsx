'use client';

/** Last-resort error screen, used only if the site's main layout itself fails. It cannot rely on the site's styles, so it is styled inline. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#071D35', color: '#fff', fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif', textAlign: 'center', padding: 24 }}>
        <div style={{ maxWidth: 480 }}>
          <h1 style={{ fontSize: 28, margin: '0 0 8px' }}>Marine Consultancy Services</h1>
          <p style={{ opacity: 0.85, lineHeight: 1.5 }}>The website is having a problem right now. Please try again in a few minutes.</p>
          {error.digest && <p style={{ opacity: 0.6, fontSize: 12 }}>Reference: {error.digest}</p>}
          <p style={{ marginTop: 24, display: 'flex', gap: 12, justifyContent: 'center' }}>
            <button type="button" onClick={reset} style={{ background: '#F4A340', color: '#071D35', border: 0, borderRadius: 8, padding: '12px 20px', fontWeight: 700, cursor: 'pointer' }}>Try again</button>
            <a href="/" style={{ color: '#fff', border: '1px solid rgba(255,255,255,.4)', borderRadius: 8, padding: '12px 20px', textDecoration: 'none', fontWeight: 700 }}>Home</a>
          </p>
        </div>
      </body>
    </html>
  );
}
