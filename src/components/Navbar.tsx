'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { LockKeyhole, Menu, X } from 'lucide-react';
import { Logo } from './Logo';

const links = [['Home', '/'], ['Courses', '/courses'], ['Batch Calendar', '/batches'], ['Jobs', '/jobs'], ['Ship Registration', '/ship-registration'], ['Institutes', '/institutes'], ['About Us', '/about'], ['Contact', '/contact']] as const;

/** Main navigation. `overlay` sits transparent over the homepage hero; inner pages use the solid bar. */
export function Navbar({ overlay = false, logo }: { overlay?: boolean; logo?: string | null }) {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const isActive = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));
  return (
    <header className={overlay ? 'on-dark absolute inset-x-0 top-0 z-30 bg-gradient-to-b from-navy-900/75 to-transparent' : 'on-dark sticky top-0 z-30 bg-navy-900 shadow-sm'}>
      <div className="wrap flex h-[72px] items-center gap-4">
        <Logo light src={logo} />
        <nav aria-label="Main" className="ml-2 hidden flex-1 xl:flex">
          {links.map(([l, h]) => (
            <a key={l} href={h} aria-current={isActive(h) ? 'page' : undefined} className={`whitespace-nowrap rounded-full px-[11px] py-2.5 text-sm font-bold text-white transition hover:bg-white/15 ${isActive(h) ? 'bg-white/20' : ''}`}>{l}</a>
          ))}
        </nav>
        <div className="ml-auto hidden items-center gap-2 xl:flex">
          <a href="/docklock" className="btn btn-sm border-[#22A6C2] bg-[#0E7490] text-white hover:bg-[#155E75]" title="DockLock: your seafarer document wallet"><LockKeyhole size={16} aria-hidden />DockLock</a>
          <a href="/contact" className="btn btn-sm btn-accent">Get Started</a>
        </div>
        <button className="ml-auto grid h-11 w-11 place-items-center rounded-xl text-white xl:hidden" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>
      {open && (
        <div className="absolute inset-x-0 top-[72px] grid gap-1 bg-white px-4 pb-5 pt-2 shadow-md xl:hidden">
          {links.map(([l, h]) => <a key={l} href={h} onClick={() => setOpen(false)} className={`rounded-xl p-3.5 font-bold hover:bg-ocean-50 ${isActive(h) ? 'bg-ocean-50 text-ocean-600' : 'text-navy-900'}`}>{l}</a>)}
          <a href="/for-institutes" onClick={() => setOpen(false)} className={`rounded-xl p-3.5 text-sm font-bold hover:bg-ocean-50 ${isActive('/for-institutes') ? 'bg-ocean-50 text-ocean-600' : 'text-ink-muted'}`}>For training institutes</a>
          <div className="mt-2 flex gap-3"><a href="/docklock" className="btn flex-1 bg-[#0E7490] text-white hover:bg-[#155E75]"><LockKeyhole size={16} aria-hidden />DockLock</a><a href="/contact" className="btn btn-accent flex-1">Get Started</a></div>
        </div>
      )}
    </header>
  );
}
