import type { Metadata } from 'next';
import { requireSeafarer } from '@/docklock/server/session';
import { logoutAction } from '../(auth)/actions';
import { Shell } from './Shell';

export const metadata: Metadata = { title: 'DockLock', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const s = await requireSeafarer();
  const p = s.profile!;
  return <Shell name={p.fullName} rank={p.rank} hasPhoto={!!p.avatarPath} photoVersion={p.updatedAt.getTime()} logout={logoutAction}>{children}</Shell>;
}
