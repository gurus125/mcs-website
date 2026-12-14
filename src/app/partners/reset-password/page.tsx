import type { Metadata } from 'next';
import { SitePage } from '@/components/SitePage';
import { partnerResetTokenValid } from '@/lib/partnerAuth';
import { ResetForm } from './ResetForm';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Choose a new password · Marine Consultancy Services', robots: { index: false } };

export default async function PartnerResetPage({ searchParams }: { searchParams: { token?: string } }) {
  const token = String(searchParams.token ?? '');
  const valid = await partnerResetTokenValid(token);
  return (
    <SitePage title="Choose a new password" sub="For institute partner accounts." crumbs={[['Home', '/'], ['For institutes', '/for-institutes'], ['Sign in', '/partners/login'], ['New password']]}>
      <div className="wrap py-10">
        <div className="mx-auto grid max-w-[460px] gap-5 rounded-lg border border-line bg-white p-6 shadow-sm min-[641px]:p-8">
          {valid
            ? <ResetForm token={token} />
            : <>
                <p role="alert" className="rounded-md bg-danger-bg px-4 py-3 text-sm font-bold text-danger">This reset link is invalid, already used or has expired. Links work once, for 1 hour.</p>
                <a href="/partners/forgot-password" className="btn btn-primary btn-lg w-full">Ask for a new link</a>
              </>}
        </div>
      </div>
    </SitePage>
  );
}
