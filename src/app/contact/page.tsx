import type { Metadata } from 'next';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { SitePage } from '@/components/SitePage';
import { EnquiryForm } from '@/app/enquire/EnquiryForm';
import { getContent } from '@/lib/pageContent';
import { getSettings } from '@/lib/settings';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Contact Marine Consultancy Services', description: 'Questions about courses, jobs, ship registration or listing your institute: get in touch.' };

const TOPICS: Record<string, string> = { institute: 'List my institute', correction: 'Correct institute details', job: 'Post a job', general: 'General question' };

export default async function ContactPage({ searchParams }: { searchParams: { topic?: string } }) {
  const [c, s] = await Promise.all([getContent(), getSettings()]);
  const topic = TOPICS[searchParams.topic ?? ''] ?? '';
  const wa = s.contact_whatsapp.replace(/\D/g, '');
  const rows = [
    s.contact_phone && [Phone, 'Phone', <a key="p" href={`tel:${s.contact_phone.replace(/\s/g, '')}`} className="hover:text-ocean-600">{s.contact_phone}</a>],
    wa && [MessageCircle, 'WhatsApp', <a key="w" href={`https://wa.me/${wa}`} target="_blank" rel="noopener noreferrer" className="hover:text-ocean-600">Chat on WhatsApp</a>],
    s.contact_email && [Mail, 'Email', <a key="e" href={`mailto:${s.contact_email}`} className="break-all hover:text-ocean-600">{s.contact_email}</a>],
    s.contact_address && [MapPin, 'Office', <span key="a" className="whitespace-pre-line">{s.contact_address}</span>],
    c.content_office_hours && [Clock, 'Hours', c.content_office_hours],
  ].filter(Boolean) as [typeof Phone, string, React.ReactNode][];
  return (
    <SitePage title="Contact us" sub={c.content_contact_intro} crumbs={[['Home', '/'], ['Contact']]}>
      <div className="wrap grid gap-6 py-8 lg:grid-cols-[1fr_380px]">
        <section className="rounded-lg border border-line bg-white p-6 shadow-sm sm:p-8">
          <h2 className="mb-5 text-[22px] font-extrabold text-navy-900">{topic || 'Send us a message'}</h2>
          {searchParams.topic === 'institute' && <p className="-mt-2 mb-5 rounded-md bg-ocean-50 px-4 py-3 text-sm text-navy-900">Institutes can now <a href="/partners/register" className="font-bold text-ocean-600 underline">register online</a> and manage their own courses, batches and seat requests. <a href="/for-institutes" className="font-bold text-ocean-600 underline">See how it works</a>, or send us a message below.</p>}
          <EnquiryForm type="GENERAL" compact defaults={{ topic }} />
        </section>
        <aside className="grid content-start gap-4">
          <div className="rounded-lg border border-line bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-extrabold text-navy-900">Reach us directly</h2>
            {rows.length === 0 ? <p className="text-sm text-ink-muted">Use the form and we will get back to you.</p> : <ul className="grid gap-4">{rows.map(([I, l, v]) => <li key={l} className="flex gap-3"><I size={20} className="mt-0.5 shrink-0 text-ocean-500" aria-hidden /><div><div className="text-xs font-bold uppercase tracking-[0.5px] text-ink-muted">{l}</div><div className="font-bold text-navy-900">{v}</div></div></li>)}</ul>}
          </div>
          <div className="rounded-lg border border-line bg-white p-6 text-sm shadow-sm"><b className="text-navy-900">Looking for something specific?</b>
            <ul className="mt-2 grid gap-1.5 font-bold text-ocean-600"><li><a href="/courses" className="hover:underline">Find a course →</a></li><li><a href="/jobs" className="hover:underline">Apply for a job →</a></li><li><a href="/ship-registration" className="hover:underline">Register a vessel →</a></li></ul></div>
        </aside>
      </div>
    </SitePage>
  );
}
