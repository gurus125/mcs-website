export function Avatar({ name, hasPhoto, version, size = 40 }: { name: string; hasPhoto: boolean; version?: number; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  return hasPhoto
    // eslint-disable-next-line @next/next/no-img-element
    ? <img src={`/docklock/api/avatar?v=${version ?? 0}`} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" style={{ width: size, height: size }} />
    : <span aria-hidden className="grid shrink-0 place-items-center rounded-full bg-dl-primary font-extrabold text-white" style={{ width: size, height: size, fontSize: size * 0.38 }}>{initials || '?'}</span>;
}
