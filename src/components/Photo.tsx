/** Photo with a navy fallback, so layout holds when there is no image or it fails to load. */
export function Photo({ src, alt = '', className = '', priority = false }: { src?: string | null; alt?: string; className?: string; priority?: boolean }) {
  // Callers that place the photo themselves (absolute/fixed) keep that; `relative` would otherwise override it and collapse the box to zero height.
  const position = /(^|\s)(absolute|fixed)(\s|$)/.test(className) ? '' : 'relative ';
  return (
    <div className={`${position}overflow-hidden bg-gradient-to-b from-navy-800 to-ocean-600 ${className}`}>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={alt} loading={priority ? 'eager' : 'lazy'} decoding="async" className="absolute inset-0 h-full w-full object-cover text-transparent transition-transform duration-700 group-hover:scale-105" />
      )}
    </div>
  );
}
