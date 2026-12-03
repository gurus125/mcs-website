import { CalendarClock, FolderLock, Link2 } from 'lucide-react';
import { DockLockLogo } from '@/docklock/ui/Brand';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-dl-bg lg:grid lg:grid-cols-[minmax(380px,520px)_1fr]">
      <aside className="hidden flex-col justify-between bg-dl-ink p-10 text-white lg:flex">
        <DockLockLogo light />
        <div>
          <h2 className="text-[30px] font-extrabold leading-9 tracking-[-0.6px]">Upload your documents once. Share exactly what is needed.</h2>
          <ul className="mt-8 grid gap-5 text-[15px] text-[#C3D2E0]">
            <li className="flex gap-3"><FolderLock className="shrink-0 text-[#22A6C2]" aria-hidden />CDC, passport, COC, STCW and medical certificates in one private wallet.</li>
            <li className="flex gap-3"><CalendarClock className="shrink-0 text-[#22A6C2]" aria-hidden />See what has expired or is about to, before a course or joining.</li>
            <li className="flex gap-3"><Link2 className="shrink-0 text-[#22A6C2]" aria-hidden />Send institutes and companies one secure link you can switch off any time.</li>
          </ul>
        </div>
        <p className="text-xs text-[#9FB4C9]">DockLock is part of Marine Consultancy Services. <a href="/" className="underline hover:text-white">Back to main website</a></p>
      </aside>
      <main className="flex min-h-screen flex-col px-4 py-6 sm:px-8">
        <div className="flex items-center justify-between lg:hidden"><DockLockLogo /><a href="/" className="text-sm font-bold text-dl-muted">Main site</a></div>
        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">{children}</div>
      </main>
    </div>
  );
}
