import type { Metadata } from 'next';
import { Check } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { Photo } from '@/components/Photo';
import { RemoveFromCompare } from '@/components/courses/CompareTray';
import { RatingBox, Seats, Verified } from '@/components/courses/ui';
import { getOfferingsByIds, type OfferingCard } from '@/lib/catalog';
import { feeText, fmtDate, inr } from '@/lib/utils';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Compare courses', robots: { index: false } };

type Row = { label: string; cell: (o: OfferingCard) => React.ReactNode; key: (o: OfferingCard) => string | number | null; best?: 'min' | 'max'; bestLabel?: string };

export default async function ComparePage({ searchParams }: { searchParams: { ids?: string } }) {
  const ids = [...new Set((searchParams.ids ?? '').split(',').filter((x) => /^[0-9a-f-]{36}$/.test(x)))].slice(0, 4);
  const list = await getOfferingsByIds(ids);
  const rows: Row[] = [
    { label: 'Course fee', cell: (o) => <b className="text-lg">{feeText(o.fee)}</b>, key: (o) => o.fee, best: 'min', bestLabel: 'Lowest fee' },
    { label: 'Duration', cell: (o) => o.course.duration, key: (o) => o.course.duration },
    { label: 'City', cell: (o) => `${o.institute.city}, ${o.institute.state}`, key: (o) => o.institute.city },
    { label: 'Next batch', cell: (o) => o.next ? <><b>{fmtDate(o.next.startDate)}</b><div className="mt-1"><Seats left={o.next.seatsLeft} /></div></> : 'To be announced', key: (o) => o.next?.startDate.getTime() ?? null, best: 'min', bestLabel: 'Starts first' },
    { label: 'Mode', cell: (o) => o.mode || '—', key: (o) => o.mode ?? '' },
    { label: 'Eligibility', cell: (o) => o.eligibility || '—', key: (o) => o.eligibility ?? '' },
    { label: 'Accreditation', cell: (o) => o.accreditation || '—', key: (o) => o.accreditation ?? '' },
    { label: 'Facilities', cell: (o) => o.institute.facilities.length ? <><b>{o.institute.facilities.length}</b><div className="text-[13px] text-ink-muted">{o.institute.facilities.join(', ')}</div></> : '—', key: (o) => o.institute.facilities.length, best: 'max', bestLabel: 'Most facilities' },
    { label: 'Rating', cell: (o) => <RatingBox rating={o.rating} />, key: (o) => o.rating?.rating ?? null, best: 'max', bestLabel: 'Top rated' },
    { label: 'DG Shipping MTI No.', cell: (o) => o.institute.mtiNumber || '—', key: (o) => o.institute.mtiNumber ?? '' },
    { label: 'Verified', cell: (o) => (o.institute.verified ? <Verified /> : 'Not yet verified'), key: (o) => String(o.institute.verified) },
  ];
  const bestOf = (r: Row) => {
    if (!r.best) return null;
    const vals = list.map(r.key).filter((v): v is number => typeof v === 'number');
    if (vals.length < 2 || new Set(vals).size < 2) return null;
    return r.best === 'min' ? Math.min(...vals) : Math.max(...vals);
  };
  const differs = (r: Row) => new Set(list.map(r.key)).size > 1;
  const cols = `160px repeat(${Math.max(list.length, 1)}, minmax(210px, 1fr))`;
  return (
    <SitePage title="Compare courses" sub="Side by side, with the best value in each row highlighted." crumbs={[['Home', '/'], ['Courses', '/courses'], ['Compare']]}>
      <div className="wrap py-8">
        {list.length < 2 ? (
          <div className="rounded-lg border-2 border-dashed border-line-strong/60 bg-white px-6 py-12 text-center">
            <p className="font-bold text-navy-900">Choose at least two courses to compare.</p>
            <p className="mt-1 text-sm text-ink-muted">Use the Compare button on any course in the search results (up to 4).</p>
            <a href="/courses" className="btn btn-primary btn-sm mt-4">Browse courses</a>
          </div>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap gap-4 text-[13px] font-bold text-ink-muted"><span className="inline-flex items-center gap-2"><i className="h-4 w-4 rounded border border-ocean-100 bg-ocean-50" />Best in this row</span><span className="inline-flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-accent-500" />Values differ</span></div>
            <div className="overflow-x-auto rounded-lg border border-line bg-white shadow-sm">
              <div className="grid min-w-[700px]" style={{ gridTemplateColumns: cols }}>
                <div className="sticky left-0 z-10 border-b border-r border-line bg-white" />
                {list.map((o) => (
                  <div key={o.id} className="relative grid content-start gap-2 border-b border-line p-4">
                    <div className="relative"><Photo src={o.institute.coverUrl || o.course.imageUrl} alt="" className="h-24 rounded-md" /><div className="absolute right-2 top-2"><RemoveFromCompare id={o.id} nextIds={ids.filter((x) => x !== o.id)} /></div></div>
                    <a href={`/courses/${o.course.slug}/${o.institute.slug}`} className="font-bold leading-5 text-navy-900 hover:text-ocean-600">{o.institute.name}</a>
                    <span className="text-[13px] text-ink-muted">{o.course.title}</span>
                    <a href={`/enquire?type=COURSE&offering=${o.id}`} className="btn btn-outline btn-sm">Enquire Now</a>
                  </div>
                ))}
                {rows.map((r) => {
                  const best = bestOf(r); const dif = differs(r);
                  return [
                    <div key={r.label} className="sticky left-0 z-10 flex items-center gap-2 border-b border-r border-line bg-white px-4 py-3 text-[13px] font-bold text-ink-muted">{r.label}{dif && <i className="h-2 w-2 shrink-0 rounded-full bg-accent-500" title="Values differ" />}</div>,
                    ...list.map((o) => { const isBest = best !== null && r.key(o) === best; return (
                      <div key={r.label + o.id} className={`border-b border-line px-4 py-3 text-sm font-semibold text-navy-900 ${isBest ? 'bg-ocean-50' : ''}`}>
                        {isBest && <span className="mb-1 flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.3px] text-ocean-600"><Check size={12} aria-hidden />{r.bestLabel}</span>}{r.cell(o)}
                      </div>); }),
                  ];
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </SitePage>
  );
}
