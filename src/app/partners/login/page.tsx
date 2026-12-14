import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SitePage } from '@/components/SitePage';
import { currentPartner, partnerResetByEmail } from '@/lib/partnerAuth';
import { getSettings } from '@/lib/settings';
import { LoginForm } from './LoginForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Institute partner sign-in · Marine Consultancy Services', robots: { index: false } };

export default async function PartnerLoginPage() {
  if (await currentPartner()) redirect('/partners');
  const s = await getSettings();
  return (
    <SitePage title="Institute partner sign-in" sub="Manage your courses, batch dates and seat requests." crumbs={[['Home', '/'], ['For institutes', '/for-institutes'], ['Sign in']]}>
      <div className="wrap py-10">
        <div className="mx-auto grid max-w-[460px] gap-5 rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8">
          <LoginForm />
          <p className="text-sm text-ink-muted">{partnerResetByEmail()
            ? <><a href="/partners/forgot-password" className="font-bold text-ocean-600 underline">Forgot your password?</a> We will email you a link to choose a new one.</>
            : <>Forgot your password? Call or WhatsApp us{s.contact_phone ? <> on <a href={`tel:${s.contact_phone.replace(/[^\d+]/g, '')}`} className="font-bold text-ocean-600">{s.contact_phone}</a></> : ''} and we will set a new one after checking it is you.</>}</p>
          <p className="border-t border-line pt-4 text-sm text-ink">New institute? <a href="/partners/register" className="font-bold text-ocean-600 underline">Register free</a> · <a href="/for-institutes" className="font-bold text-ocean-600 underline">Why partner with us</a></p>
        </div>
      </div>
    </SitePage>
  );
}
