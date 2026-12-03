/** Renders admin-edited text safely: blank lines split paragraphs, "## " lines become headings. No HTML is interpreted. */
export function RichText({ text, className = '' }: { text: string; className?: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  return (
    <div className={`grid gap-4 ${className}`}>
      {blocks.map((b, i) => b.startsWith('## ')
        ? <h2 key={i} className="mt-2 text-xl font-extrabold text-navy-900">{b.slice(3)}</h2>
        : <p key={i} className="whitespace-pre-line leading-7">{b}</p>)}
    </div>
  );
}
