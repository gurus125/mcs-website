'use client';
import { useEffect } from 'react';
import { LifeBuoy } from 'lucide-react';

/** Shown when a page fails to load (for example the database is briefly unavailable). The header and footer are not shown because they may be what failed. */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <main className="grid min-h-screen place-items-center bg-surface-100 px-4 py-16 text-center">
      <div className="max-w-[520px]">
        <LifeBuoy size={56} className="mx-auto text-accent-500" aria-hidden />
        <h1 className="mt-4 text-[30px] font-extrabold tracking-[-0.6px] text-navy-900">Something went wrong on our side</h1>
        <p className="mt-2 text-ink-muted">This page could not load just now. Please try again in a moment. If it keeps happening, contact us and we will help you directly.</p>
        {error.digest && <p className="mt-2 text-xs text-ink-muted">Reference: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={reset} className="btn btn-primary">Try again</button>
          <a href="/" className="btn btn-outline">Back to home</a>
          <a href="/contact" className="btn btn-outline">Contact us</a>
        </div>
      </div>
    </main>
  );
}
