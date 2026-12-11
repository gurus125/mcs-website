'use client';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { BookOpen, Briefcase, Building2, ExternalLink, Handshake, FileText, Image as ImageIcon, Inbox, LayoutDashboard, LogOut, Menu, MessageSquareQuote, Star, Ticket, Users, X } from 'lucide-react';
import { LogoMark } from '@/components/Logo';

const NAV = [
  ['/admin', 'Dashboard', LayoutDashboard],
  ['/admin/enquiries', 'Enquiries', Inbox],
  ['/admin/bookings', 'Seat bookings', Ticket],
  ['/admin/courses', 'Course catalogue', BookOpen],
  ['/admin/institutes', 'Institutes', Building2],
  ['/admin/partners', 'Institute partners', Handshake],
  ['/admin/jobs', 'Jobs', Briefcase],
  ['/admin/reviews', 'Reviews', Star],
  ['/admin/testimonials', 'Testimonials', MessageSquareQuote],
  ['/admin/content', 'Page content', FileText],
  ['/admin/settings', 'Site photos & contact', ImageIcon, 'ADMIN'],
  ['/admin/users', 'Staff accounts', Users, 'ADMIN'],
] as const;

export function Sidebar({ user, newCount, newBookings, pendingReviews, pendingPartners, logout }: { user: { name: string; role: string }; newCount: number; newBookings: number; pendingReviews: number; pendingPartners: number; logout: () => Promise<void> }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => !n[3] || n[3] === user.role);
  const active = (href: string) => (href === '/admin' ? path === href : path.startsWith(href));
  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center gap-3 bg-navy-900 px-4 text-white lg:hidden">
        <button onClick={() => setOpen(!open)} aria-label="Menu" className="grid h-10 w-10 place-items-center rounded-md">{open ? <X /> : <Menu />}</button>
        <LogoMark size={28} onDark /><b className="text-sm">Admin</b>
      </div>
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 flex-col bg-navy-900 text-on-navy-muted lg:sticky lg:top-0 lg:flex lg:h-screen ${open ? 'flex' : 'hidden'}`}>
        <div className="flex items-center gap-2.5 px-5 py-5 text-white"><LogoMark size={32} onDark /><span className="text-[15px] font-extrabold leading-4">Marine Consultancy<small className="block text-[10px] font-bold tracking-[2px] text-on-navy-muted">ADMIN PANEL</small></span></div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3">
          {items.map(([href, label, Icon]) => (
            <a key={href} href={href} onClick={() => setOpen(false)} className={`flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-bold transition ${active(href) ? 'bg-ocean-500 text-white' : 'hover:bg-navy-800 hover:text-white'}`}>
              <Icon size={18} aria-hidden />{label}
              {href === '/admin/enquiries' && newCount > 0 && <span className="ml-auto rounded-full bg-accent-500 px-2 text-xs text-navy-900">{newCount}</span>}
              {href === '/admin/bookings' && newBookings > 0 && <span className="ml-auto rounded-full bg-accent-500 px-2 text-xs text-navy-900">{newBookings}</span>}
              {href === '/admin/partners' && pendingPartners > 0 && <span className="ml-auto rounded-full bg-accent-500 px-2 text-xs text-navy-900">{pendingPartners}</span>}
              {href === '/admin/reviews' && pendingReviews > 0 && <span className="ml-auto rounded-full bg-accent-500 px-2 text-xs text-navy-900">{pendingReviews}</span>}
            </a>
          ))}
        </nav>
        <div className="border-t border-navy-700 p-4 text-sm">
          <a href="/" target="_blank" className="mb-3 flex items-center gap-2 font-bold hover:text-white"><ExternalLink size={16} aria-hidden />View website</a>
          <div className="font-bold text-white">{user.name}</div>
          <div className="text-xs">{user.role === 'ADMIN' ? 'Admin' : 'Staff'}</div>
          <form action={logout}><button className="mt-3 flex items-center gap-2 font-bold hover:text-white"><LogOut size={16} aria-hidden />Sign out</button></form>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-30 bg-navy-900/50 lg:hidden" onClick={() => setOpen(false)} />}
    </>
  );
}
