export function LogoMark({ size = 36, onDark = false }: { size?: number; onDark?: boolean }) {
  const spokes = [0, 45, 90, 135, 180, 225, 270, 315];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect width="40" height="40" rx="12" fill={onDark ? '#087EAA' : '#071D35'} />
      <g transform="translate(20 20)" stroke="#fff" strokeWidth="2.2" strokeLinecap="round">
        {spokes.map((a) => <line key={a} x1="0" y1="-6" x2="0" y2="-14" transform={`rotate(${a})`} />)}
        {spokes.map((a) => <circle key={'k' + a} cx="0" cy="-15.5" r="1.6" fill="#fff" stroke="none" transform={`rotate(${a})`} />)}
        <circle r="8" fill="none" /><circle r="2.6" fill="#F4A340" stroke="none" />
      </g>
    </svg>
  );
}

/** The company logo: an uploaded logo (Admin → Site photos & contact) when there is one, otherwise the ship's-wheel mark and name. */
export function Logo({ light = false, src }: { light?: boolean; src?: string | null }) {
  if (src) {
    return (
      <a href="/" aria-label="Marine Consultancy Services home" className="inline-flex shrink-0 items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="Marine Consultancy Services" className="h-10 w-auto max-w-[210px] object-contain" />
      </a>
    );
  }
  return (
    <a href="/" aria-label="Marine Consultancy Services home" className={`inline-flex items-center gap-2.5 text-[17px] font-extrabold leading-[18px] tracking-[-0.3px] ${light ? 'text-white' : 'text-navy-900'}`}>
      <LogoMark onDark={light} />
      <span>Marine Consultancy<small className={`mt-px block text-[10px] font-bold uppercase tracking-[3.2px] ${light ? 'text-on-navy-muted' : 'text-ink-muted'}`}>Services</small></span>
    </a>
  );
}
