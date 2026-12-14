import { BadgeCheck, CalendarDays, Scale, Ship } from 'lucide-react';
import { Navbar } from './Navbar';
import { SearchPanel } from './SearchPanel';
import { Photo } from './Photo';

export function Hero({ image, popular, title, subtitle, cities, logo }: { image: string; popular: string[]; title: string; subtitle: string; cities: string[]; logo?: string }) {
  return (
    <section className="on-dark relative bg-navy-900 text-white">
      <div className="absolute inset-0 overflow-hidden">
        <Photo src={image} alt="Merchant ship at sea" priority className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-r from-navy-900/90 via-navy-900/55 to-navy-900/10" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-navy-900/60 to-transparent" />
      </div>
      <Navbar overlay logo={logo} />
      <div className="wrap relative pb-[330px] pt-28 min-[641px]:pb-[230px] min-[641px]:pt-[200px] min-[1081px]:pb-[232px]">
        <span className="pill bg-accent-500 text-navy-900"><Ship size={14} aria-hidden />Courses · Jobs · Ship registration</span>
        <h1 className="mt-4 max-w-[700px] text-[38px] font-extrabold leading-[42px] tracking-[-1px] min-[641px]:text-[60px] min-[641px]:leading-[64px] min-[641px]:tracking-[-1.5px]">
          {title.includes('Right Training') ? <>{title.split('Right Training')[0]}<em className="not-italic text-accent-500">Right Training{title.split('Right Training')[1]}</em></> : title}
        </h1>
        <p className="mt-5 max-w-[540px] text-base leading-[26px] text-on-navy-muted min-[641px]:text-lg min-[641px]:leading-7">{subtitle}</p>
        <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-3 text-[13px] font-semibold min-[641px]:gap-x-6 min-[641px]:text-sm">
          <li className="inline-flex items-center gap-2"><BadgeCheck size={18} className="text-accent-500" aria-hidden />DG Shipping approved institutes</li>
          <li className="inline-flex items-center gap-2"><Scale size={18} className="text-accent-500" aria-hidden />Compare up to 4 courses</li>
          <li className="inline-flex items-center gap-2"><CalendarDays size={18} className="text-accent-500" aria-hidden />Live batch dates</li>
        </ul>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 translate-y-[62%] min-[641px]:translate-y-[60%] min-[1081px]:translate-y-1/2"><div className="wrap"><SearchPanel popular={popular} cities={cities} /></div></div>
    </section>
  );
}
