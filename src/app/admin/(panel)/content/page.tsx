import { requireUser } from '@/lib/auth';
import { CONTENT_FIELDS, getContent, pairs } from '@/lib/pageContent';
import { Card, Field, PageHeader, inputCls } from '@/components/admin/fields';
import { ActionForm, SubmitButton } from '@/components/admin/form';
import { PairsEditor } from '@/components/admin/PairsEditor';
import { saveContent } from './actions';

const PAGES = [['Homepage', '/'], ['About Us', '/about'], ['Ship Registration', '/ship-registration'], ['For Institutes', '/for-institutes'], ['Contact', '/contact'], ['Legal', '/privacy']] as const;

export default async function ContentPage({ searchParams }: { searchParams: { page?: string } }) {
  await requireUser();
  const page = PAGES.find(([p]) => p === searchParams.page)?.[0] ?? 'Homepage';
  const c = await getContent();
  const fields = CONTENT_FIELDS.filter((f) => f.page === page);
  const tab = (on: boolean) => `rounded-full px-3.5 py-2 text-xs font-bold ${on ? 'bg-navy-900 text-white' : 'border border-line bg-white text-ink-muted hover:text-navy-900'}`;
  return (
    <>
      <PageHeader title="Page content" sub="Edit the text on the website's pages. Leaving a field empty restores the original text." />
      <nav className="mb-5 flex flex-wrap gap-2">{PAGES.map(([p]) => <a key={p} href={`/admin/content?page=${encodeURIComponent(p)}`} className={tab(p === page)}>{p}</a>)}</nav>
      <ActionForm action={saveContent.bind(null, page)} key={page}>
        <Card title={page}>
          <div className="grid gap-5">
            {fields.map((f) => (
              <Field key={f.key} label={f.label} hint={f.kind === 'textarea' ? 'Leave a blank line between paragraphs. Start a line with "## " for a heading.' : undefined}>
                {f.kind === 'pairs' ? <PairsEditor name={f.key} initial={pairs(c[f.key])} titleLabel={f.key.includes('faqs') ? 'Question' : 'Title'} textLabel={f.key.includes('faqs') ? 'Answer' : 'Description'} />
                  : f.kind === 'textarea' ? <textarea name={f.key} defaultValue={c[f.key]} rows={f.page === 'Legal' ? 18 : 6} className={inputCls} />
                  : <input name={f.key} defaultValue={c[f.key]} maxLength={200} className={inputCls} />}
              </Field>
            ))}
          </div>
        </Card>
        <div className="flex flex-wrap items-center gap-3"><SubmitButton>Save {page}</SubmitButton><a href={PAGES.find(([p]) => p === page)![1]} target="_blank" className="text-sm font-bold text-ocean-600">View page ↗</a></div>
        {page === 'Legal' && <p className="text-xs text-ink-muted">The Privacy Policy and Terms are starting drafts. Have them reviewed by a legal adviser before launch.</p>}
      </ActionForm>
    </>
  );
}
