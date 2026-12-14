import type { ReactNode } from 'react';
import { Navbar } from './Navbar';
import { Footer } from './Sections2';
import { getSettings } from '@/lib/settings';

/** Standard inner page: solid navbar, optional navy page header, content, footer. */
export async function SitePage({ title, sub, crumbs, children, headerExtra }: { title?: string; sub?: string; crumbs?: [string, string?][]; children: ReactNode; headerExtra?: ReactNode }) {
  const s = await getSettings();
  return (
    <>
      <Navbar logo={s.logo_image} />
      {title && (
        <section className="on-dark bg-navy-900 pb-14 pt-8 text-white">
          <div className="wrap">
            {crumbs && <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1.5 text-[13px] text-on-navy-muted">{crumbs.map(([l, h], i) => <span key={i} className="flex items-center gap-1.5">{i > 0 && <span aria-hidden>›</span>}{h ? <a href={h} className="hover:text-white">{l}</a> : <b className="text-white">{l}</b>}</span>)}</nav>}
            <h1 className="max-w-[820px] text-[30px] font-extrabold leading-9 tracking-[-0.8px] min-[641px]:text-[40px] min-[641px]:leading-[46px]">{title}</h1>
            {sub && <p className="mt-3 max-w-[640px] text-on-navy-muted">{sub}</p>}
            {headerExtra}
          </div>
        </section>
      )}
      <main className="min-h-[50vh]">{children}</main>
      <Footer s={s} />
    </>
  );
}
