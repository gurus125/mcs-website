import type { Metadata } from 'next';
import { FolderPlus, ListChecks, Plus } from 'lucide-react';
import { requireSeafarer } from '@/docklock/server/session';
import { listCollections } from '@/docklock/server/collections';
import { Notice, dlBtn } from '@/docklock/ui/controls';

export const metadata: Metadata = { title: 'Collections · DockLock' };

export default async function CollectionsPage({ searchParams }: { searchParams: { deleted?: string } }) {
  const me = await requireSeafarer();
  const list = await listCollections(me.id);
  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Collections</h1><p className="text-dl-muted">Saved sets of documents you send often, ready to share in two taps.</p></div>
        <a href="/docklock/app/collections/new" className={dlBtn.primary}><Plus size={20} aria-hidden />New collection</a>
      </div>
      {searchParams.deleted && <div className="mb-4"><Notice tone="ok">Collection deleted. Your documents were not touched.</Notice></div>}
      {list.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-dl-line bg-white px-6 py-12 text-center">
          <FolderPlus size={36} className="mx-auto text-dl-primary" aria-hidden />
          <p className="mx-auto mt-3 max-w-[440px] text-sm font-semibold text-dl-muted">Create a collection such as &quot;Company Joining Pack&quot; once, then share the whole set whenever a company asks.</p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((c) => (
            <li key={c.id}><a href={`/docklock/app/collections/${c.id}`} className="block h-full rounded-2xl border border-dl-line bg-white p-5 hover:border-dl-primary">
              <span className="block font-extrabold text-dl-ink">{c.name}</span>
              {c.description && <span className="mt-1 block text-sm text-dl-muted">{c.description}</span>}
              <span className="mt-2 block text-xs font-bold text-dl-primary">{c.docCount} document{c.docCount === 1 ? '' : 's'}</span>
            </a></li>
          ))}
        </ul>
      )}
      <a href="/docklock/app/checklists" className="mt-8 flex items-center gap-4 rounded-2xl border border-dl-line bg-white p-5 hover:border-dl-primary">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-dl-soft text-dl-primary"><ListChecks size={22} aria-hidden /></span>
        <span><span className="block font-extrabold text-dl-ink">Document checklists</span><span className="text-sm text-dl-muted">Check what is uploaded, missing or expired for a course or joining.</span></span>
      </a>
    </>
  );
}
