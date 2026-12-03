import { DockLockLogo } from '@/docklock/ui/Brand';
import { dlBtn } from '@/docklock/ui/controls';

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-dl-bg px-4 text-center">
      <div className="max-w-[440px]"><div className="flex justify-center"><DockLockLogo href="/docklock/app" /></div>
        <h1 className="mt-8 text-2xl font-extrabold text-dl-ink">Not found</h1>
        <p className="mt-2 text-dl-muted">This document, link or page does not exist, or it is not in your wallet.</p>
        <a href="/docklock/app" className={`${dlBtn.primary} mt-6`}>Back to DockLock</a></div>
    </main>
  );
}
