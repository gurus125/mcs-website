import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { RichText } from '@/components/RichText';
import { getContent } from '@/lib/pageContent';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Privacy Policy' };

export default async function Page() {
  const c = await getContent();
  return (
    <SitePage title="Privacy Policy" crumbs={[['Home', '/'], ['Privacy Policy']]}>
      <div className="wrap py-10"><article className="max-w-[760px] rounded-lg border border-line bg-white p-6 text-ink shadow-sm sm:p-10"><RichText text={c.content_privacy} /></article></div>
    </SitePage>
  );
}
