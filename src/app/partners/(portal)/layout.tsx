import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { currentPartner, isActivePartner } from '@/lib/partnerAuth';
import { waitingCount } from '@/lib/partnerData';
import { getSettings } from '@/lib/settings';
import { logoutPartner } from '../actions';
import { PortalNav } from './ui';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Partner portal · Marine Consultancy Services', robots: { index: false, follow: false } };

export default async function PortalLayout({ children }: { children: ReactNode }) {
  const p = await currentPartner();
  if (!p) redirect('/partners/login');
  const active = isActivePartner(p);
  const [waiting, s] = await Promise.all([active ? waitingCount(p.institute.id) : 0, getSettings()]);
  return (
    <div className="flex min-h-screen flex-col bg-surface-100">
      <header className="on-dark bg-navy-900 text-white">
        <div className="wrap flex flex-wrap items-center justify-between gap-3 pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <Logo light src={s.logo_image} />
            <span className="hidden rounded-full border border-white/25 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.8px] text-on-navy-muted min-[641px]:inline">Partner portal</span>
          </div>
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden max-w-[280px] truncate text-sm font-bold text-on-navy-muted min-[769px]:block">{p.institute?.name ?? p.account.application.name}</span>
            <form action={logoutPartner}><button type="submit" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-white/25 px-3 text-sm font-bold text-white hover:bg-white/10"><LogOut size={15} aria-hidden />Sign out</button></form>
          </div>
        </div>
        <div className="wrap mt-3">{active ? <PortalNav waiting={waiting} /> : <div className="h-3" />}</div>
      </header>
      <main className="wrap flex-1 py-8">{children}</main>
      <footer className="border-t border-line bg-white py-5 text-sm text-ink-muted">
        <div className="wrap flex flex-wrap justify-between gap-2">
          <span>Need help? {s.contact_phone ? <>Call <a className="font-bold text-ocean-600" href={`tel:${s.contact_phone.replace(/[^\d+]/g, '')}`}>{s.contact_phone}</a>{s.contact_email ? ' or email ' : ''}</> : s.contact_email ? 'Email ' : <a className="font-bold text-ocean-600" href="/contact?topic=institute">Contact us</a>}{s.contact_email && <a className="font-bold text-ocean-600" href={`mailto:${s.contact_email}`}>{s.contact_email}</a>}</span>
          <a href="/for-institutes" className="font-bold text-ocean-600">How the partnership works</a>
        </div>
      </footer>
    </div>
  );
}
