import { DL_BASE } from '../config';

/** DockLock mark: a padlock whose shackle is an anchor ring. */
export function DockLockMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="11" fill="#0E7490" />
      <path d="M14 18v-4a6 6 0 0 1 12 0v4" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
      <rect x="10.5" y="17.5" width="19" height="14" rx="3.5" fill="#fff" />
      <circle cx="20" cy="23.4" r="2.1" fill="#0E7490" />
      <path d="M20 25.2v3" stroke="#0E7490" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function DockLockLogo({ light = false, href = DL_BASE }: { light?: boolean; href?: string }) {
  return (
    <a href={href} className={`inline-flex items-center gap-2.5 ${light ? 'text-white' : 'text-dl-ink'}`} aria-label="DockLock home">
      <DockLockMark />
      <span className="leading-none">
        <span className="block text-[19px] font-extrabold tracking-[-0.4px]">Dock<span className="text-[#22A6C2]">Lock</span></span>
        <span className={`mt-0.5 hidden text-[10px] min-[420px]:block font-bold uppercase tracking-[1.8px] ${light ? 'text-[#9FB4C9]' : 'text-dl-muted'}`}>by Marine Consultancy</span>
      </span>
    </a>
  );
}
