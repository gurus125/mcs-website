import type { Metadata } from 'next';
import { ArrowRight, CalendarClock, FolderLock, Link2, ShieldCheck, Smartphone } from 'lucide-react';
import { NAV } from '@/docklock/config';
import { currentSeafarer } from '@/docklock/server/session';
import { DockLockLogo } from '@/docklock/ui/Brand';
import { dlBtn } from '@/docklock/ui/controls';

export const metadata: Metadata = {
  title: 'DockLock · Seafarer document wallet',
  description: 'Keep your CDC, passport, COC, STCW and medical certificates in one private wallet, track expiry dates and share exactly what is needed through one secure link.',
};
export const dynamic = 'force-dynamic';

const ready = (href: string) => NAV.find((n) => n.href === href)?.ready ?? false;

export default async function DockLockHome() {
  const me = await currentSeafarer();
  const features = [
    { Icon: FolderLock, title: 'Personal document wallet', text: 'CDC, passport, INDOS, COC, COP, STCW, medical, GMDSS and course certificates in one private place.', live: ready('/docklock/app/documents') },
    { Icon: CalendarClock, title: 'Expiry tracking', text: 'Green, amber and red at a glance, so an expired certificate never surprises you before a course or joining.', live: ready('/docklock/app/expiry') },
    { Icon: Link2, title: 'One secure link', text: 'Pick the documents an institute or company needs and send one link on WhatsApp or email. Switch it off any time.', live: ready('/docklock/app/share') },
  ];
  return (
    <div className="min-h-screen bg-dl-bg">
      <header className="bg-dl-ink text-white">
        <div className="mx-auto flex h-[72px] max-w-[1120px] items-center justify-between px-4 sm:px-6">
          <DockLockLogo light />
          <nav className="flex items-center gap-2">
            <a href="/" className="hidden px-3 text-sm font-bold text-[#9FB4C9] hover:text-white sm:block">Main website</a>
            {me ? <a href="/docklock/app" className={`${dlBtn.primary} h-10 whitespace-nowrap px-4 text-sm`}>Open my wallet</a>
              : <><a href="/docklock/login" className="whitespace-nowrap px-2 text-sm font-bold text-white hover:text-[#7FD3E4] sm:px-3">Sign in</a><a href="/docklock/signup" className={`${dlBtn.primary} h-10 whitespace-nowrap px-4 text-sm`}>Sign up</a></>}
          </nav>
        </div>
        <div className="mx-auto max-w-[1120px] px-4 pb-20 pt-14 sm:px-6 sm:pt-20">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-[#7FD3E4]"><ShieldCheck size={14} aria-hidden />Private by default · free for seafarers</span>
          <h1 className="mt-5 max-w-[720px] text-[36px] font-extrabold leading-[42px] tracking-[-1px] sm:text-[52px] sm:leading-[58px]">Upload your documents once. Share exactly what is needed.</h1>
          <p className="mt-5 max-w-[580px] text-lg leading-7 text-[#C3D2E0]">No more searching through WhatsApp, email and your gallery for a CDC or medical certificate. DockLock keeps them organised, tracks expiry dates and shares them through one link you control.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href={me ? '/docklock/app' : '/docklock/signup'} className={dlBtn.primary}>{me ? 'Open my wallet' : 'Create free account'}<ArrowRight size={18} aria-hidden /></a>
            {!me && <a href="/docklock/login" className="inline-flex h-12 items-center rounded-xl border-2 border-white/30 px-5 font-bold text-white hover:bg-white/10">I already have an account</a>}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1120px] px-4 py-16 sm:px-6">
        <div className="grid gap-5 md:grid-cols-3">
          {features.map(({ Icon, title, text, live }) => (
            <div key={title} className="rounded-2xl border border-dl-line bg-white p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-dl-soft text-dl-primary"><Icon size={22} aria-hidden /></span>
              <h2 className="mt-4 text-lg font-extrabold text-dl-ink">{title}</h2>
              <p className="mt-1.5 text-sm leading-6 text-dl-muted">{text}</p>
              <span className={`mt-4 inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${live ? 'bg-dl-ok-bg text-dl-ok' : 'bg-dl-none-bg text-dl-none'}`}>{live ? 'Available now' : 'Coming soon'}</span>
            </div>
          ))}
        </div>
        <div className="mt-10 grid gap-4 rounded-2xl border border-dl-line bg-white p-6 sm:grid-cols-2">
          <p className="flex gap-3 text-sm leading-6 text-dl-muted"><ShieldCheck className="shrink-0 text-dl-primary" aria-hidden /><span><b className="text-dl-ink">Your documents stay private.</b> They are stored outside the public website and are only ever shown to you, or to someone holding a link you created, until it expires or you revoke it.</span></p>
          <p className="flex gap-3 text-sm leading-6 text-dl-muted"><Smartphone className="shrink-0 text-dl-primary" aria-hidden /><span><b className="text-dl-ink">Built for your phone.</b> Works in the browser on any phone or computer. Nothing to install.</span></p>
        </div>
      </main>
    </div>
  );
}
