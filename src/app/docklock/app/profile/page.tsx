import type { Metadata } from 'next';
import { requireSeafarer } from '@/docklock/server/session';
import { Avatar } from '@/docklock/ui/Avatar';
import { DlCard } from '@/docklock/ui/controls';
import { DlForm, DlSubmit } from '@/docklock/ui/form';
import { ProfileFields } from '@/docklock/ui/ProfileFields';
import { profileAction } from '../actions';

export const metadata: Metadata = { title: 'My Profile · DockLock' };

export default async function ProfilePage() {
  const s = await requireSeafarer();
  const p = s.profile!;
  return (
    <>
      <h1 className="mb-6 text-[26px] font-extrabold tracking-[-0.5px] text-dl-ink">My Profile</h1>
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <DlCard>
          <DlForm action={profileAction}>
            <ProfileFields p={p} />
            {p.avatarPath && <label className="flex items-center gap-2 text-sm font-semibold text-dl-muted"><input type="checkbox" name="removePhoto" className="h-4 w-4 accent-dl-primary" />Remove current photo</label>}
            <DlSubmit pendingText="Saving…" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-dl-primary px-6 text-[15px] font-bold text-white hover:bg-dl-hover disabled:opacity-60 sm:justify-self-start">Save profile</DlSubmit>
          </DlForm>
        </DlCard>
        <DlCard className="self-start text-center">
          <div className="flex justify-center"><Avatar name={p.fullName} hasPhoto={!!p.avatarPath} version={p.updatedAt.getTime()} size={96} /></div>
          <div className="mt-3 text-lg font-extrabold text-dl-ink">{p.fullName}</div>
          <div className="text-sm text-dl-muted">{[p.rank, p.department && p.department[0] + p.department.slice(1).toLowerCase()].filter(Boolean).join(' · ') || 'Rank not added'}</div>
          <div className="mt-3 break-all text-sm text-dl-muted">{s.email}</div>
          <p className="mt-4 text-xs leading-5 text-dl-muted">Your name is shown to people you share documents with. Your email and phone are not.</p>
        </DlCard>
      </div>
    </>
  );
}
