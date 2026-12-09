import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { requireSeafarer } from '@/docklock/server/session';
import { DockLockLogo } from '@/docklock/ui/Brand';
import { Notice, dlBtn } from '@/docklock/ui/controls';
import { DlForm, DlSubmit } from '@/docklock/ui/form';
import { ProfileFields } from '@/docklock/ui/ProfileFields';
import { onboardingAction, skipOnboardingAction } from '../app/actions';

export const metadata: Metadata = { title: 'Welcome · DockLock', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function Onboarding({ searchParams }: { searchParams: { verified?: string } }) {
  const s = await requireSeafarer({ allowNotOnboarded: true });
  if (s.profile?.onboardedAt) redirect('/docklock/app');
  return (
    <main className="min-h-screen bg-dl-bg px-4 py-6">
      <div className="mx-auto max-w-[520px]">
        <DockLockLogo href="/docklock/app" />
        {searchParams.verified && <div className="mt-6"><Notice tone="ok">Your email is confirmed.</Notice></div>}
        <div className={`${searchParams.verified ? 'mt-4' : 'mt-8'} rounded-2xl border border-dl-line bg-white p-6 sm:p-8`}>
          <p className="text-sm font-bold text-dl-primary">Step 1 of 1 · optional</p>
          <h1 className="mt-1 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">Welcome aboard, {s.profile!.fullName.split(' ')[0]}</h1>
          <p className="mb-6 mt-1 text-dl-muted">A few details help institutes recognise your documents. You can skip this and add them later.</p>
          <DlForm action={onboardingAction}>
            <ProfileFields p={s.profile!} />
            <DlSubmit pendingText="Saving…">Save and continue</DlSubmit>
          </DlForm>
          <form action={skipOnboardingAction} className="mt-3"><button className={`${dlBtn.secondary} w-full`}>Skip for now</button></form>
        </div>
      </div>
    </main>
  );
}
