import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { partnerResetByEmail } from '@/lib/partnerAuth';
import { getSettings } from '@/lib/settings';
import { ForgotForm } from './ForgotForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Reset partner password · Marine Consultancy Services', robots: { index: false } };

export default async function PartnerForgotPage() {
  const s = await getSettings();
  const phone = s.contact_phone ? <> on <a href={`tel:${s.contact_phone.replace(/[^\d+]/g, '')}`} className="font-bold text-ocean-600">{s.contact_phone}</a></> : null;
  return (
    <SitePage title="Reset your password" sub="For institute partner accounts." crumbs={[['Home', '/'], ['For institutes', '/for-institutes'], ['Sign in', '/partners/login'], ['Reset password']]}>
      <div className="wrap py-10">
        <div className="mx-auto grid max-w-[460px] gap-5 rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8">
          {partnerResetByEmail()
            ? <><p className="text-ink">Enter the email you registered with. We will send you a link to choose a new password.</p><ForgotForm /></>
            : <p className="text-ink">Please call or WhatsApp us{phone} and we will set a new password after checking it is you.</p>}
          <p className="border-t border-line pt-4 text-sm text-ink-muted">Remembered it? <a href="/partners/login" className="font-bold text-ocean-600 underline">Back to sign in</a>. Email not arriving? Call or WhatsApp us{phone}.</p>
        </div>
      </div>
    </SitePage>
  );
}
