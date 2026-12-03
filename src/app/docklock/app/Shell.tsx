'use client';
import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { CalendarClock, FolderOpen, FolderPlus, LayoutDashboard, LogOut, Menu, Settings, Share2, UserRound, X, type LucideIcon } from 'lucide-react';
import { NAV } from '@/docklock/config';
import { DockLockLogo } from '@/docklock/ui/Brand';
import { Avatar } from '@/docklock/ui/Avatar';

const ICONS: Record<string, LucideIcon> = { dashboard: LayoutDashboard, documents: FolderOpen, share: Share2, collections: FolderPlus, expiry: CalendarClock, profile: UserRound, settings: Settings };

type Props = { name: string; rank: string | null; hasPhoto: boolean; photoVersion: number; logout: () => Promise<void>; children: React.ReactNode };

export function Shell({ name, rank, hasPhoto, photoVersion, logout, children }: Props) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const items = NAV.filter((n) => n.ready);
  const primary = items.filter((n) => ['dashboard', 'documents', 'share', 'expiry'].includes(n.icon));
  const secondary = items.filter((n) => !primary.includes(n));
  const active = (href: string) => (href === '/docklock/app' ? path === href : path.startsWith(href));
  return (
    <div className="min-h-screen bg-dl-bg lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-dl-line bg-white lg:flex">
        <div className="px-5 py-5"><DockLockLogo href="/docklock/app" /></div>
        <nav className="flex-1 space-y-1 px-3" aria-label="DockLock">
          {items.map((n) => { const I = ICONS[n.icon]; const on = active(n.href); return (
            <a key={n.href} href={n.href} aria-current={on ? 'page' : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-bold transition ${on ? 'bg-dl-soft text-dl-primary' : 'text-dl-muted hover:bg-dl-bg hover:text-dl-ink'}`}>
              <I size={19} aria-hidden />{n.label}
            </a>); })}
        </nav>
        <div className="border-t border-dl-line p-4">
          <div className="flex items-center gap-3"><Avatar name={name} hasPhoto={hasPhoto} version={photoVersion} /><div className="min-w-0"><div className="truncate text-sm font-bold text-dl-ink">{name}</div>{rank && <div className="truncate text-xs text-dl-muted">{rank}</div>}</div></div>
          <form action={logout}><button className="mt-3 flex items-center gap-2 text-sm font-bold text-dl-muted hover:text-dl-ink"><LogOut size={16} aria-hidden />Sign out</button></form>
          <a href="/" className="mt-2 block text-xs font-semibold text-dl-muted hover:text-dl-ink">← Marine Consultancy Services</a>
        </div>
      </aside>

      <div className="min-w-0 pb-24 lg:pb-0">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-dl-line bg-white/95 px-4 backdrop-blur lg:hidden">
          <DockLockLogo href="/docklock/app" />
          <form action={logout}><button aria-label="Sign out" className="grid h-10 w-10 place-items-center rounded-xl text-dl-muted"><LogOut size={20} /></button></form>
        </header>
        <main className="mx-auto max-w-[1080px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>

      {more && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-label="More">
          <button className="absolute inset-0 bg-dl-ink/40" aria-label="Close menu" onClick={() => setMore(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-white p-4 pb-[calc(env(safe-area-inset-bottom)+16px)]">
            <div className="mb-2 flex items-center justify-between px-2"><b className="text-dl-ink">More</b><button onClick={() => setMore(false)} aria-label="Close" className="grid h-10 w-10 place-items-center rounded-xl text-dl-muted"><X size={20} /></button></div>
            {secondary.map((n) => { const I = ICONS[n.icon]; return <a key={n.href} href={n.href} className={`flex items-center gap-3 rounded-xl px-3 py-3.5 font-bold ${active(n.href) ? 'bg-dl-soft text-dl-primary' : 'text-dl-ink'}`}><I size={20} aria-hidden />{n.label}</a>; })}
            <a href="/docklock/app/checklists" className={`flex items-center gap-3 rounded-xl px-3 py-3.5 font-bold ${active('/docklock/app/checklists') ? 'bg-dl-soft text-dl-primary' : 'text-dl-ink'}`}><FolderPlus size={20} aria-hidden />Checklists</a>
            <form action={logout}><button className="flex w-full items-center gap-3 rounded-xl px-3 py-3.5 font-bold text-dl-muted"><LogOut size={20} aria-hidden />Sign out</button></form>
          </div>
        </div>
      )}
      <nav aria-label="DockLock" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-dl-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
        {primary.map((n) => { const I = ICONS[n.icon]; const on = active(n.href); return (
          <a key={n.href} href={n.href} aria-current={on ? 'page' : undefined} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${on ? 'text-dl-primary' : 'text-dl-muted'}`}>
            <I size={21} aria-hidden />{n.label.replace('My ', '').replace(' Documents', '').replace(' Tracker', '')}
          </a>); })}
        <button type="button" onClick={() => setMore(true)} aria-expanded={more} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold ${secondary.some((n) => active(n.href)) || active('/docklock/app/checklists') ? 'text-dl-primary' : 'text-dl-muted'}`}><Menu size={21} aria-hidden />More</button>
      </nav>
    </div>
  );
}
