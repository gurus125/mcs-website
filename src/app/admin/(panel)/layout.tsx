import type { Metadata } from 'next';
import { eq, count } from 'drizzle-orm';
import { db, schema } from '@/db';
import { requireUser } from '@/lib/auth';
import { logout } from '../login/actions';
import { Sidebar } from './Sidebar';

export const metadata: Metadata = { title: 'Admin · Marine Consultancy Services', robots: { index: false } };
export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const [{ n }] = await db.select({ n: count() }).from(schema.enquiries).where(eq(schema.enquiries.status, 'NEW'));
  const [{ b }] = await db.select({ b: count() }).from(schema.bookings).where(eq(schema.bookings.status, 'REQUESTED'));
  const [{ r }] = await db.select({ r: count() }).from(schema.reviews).where(eq(schema.reviews.status, 'PENDING'));
  const [{ pp }] = await db.select({ pp: count() }).from(schema.partnerAccounts).where(eq(schema.partnerAccounts.status, 'PENDING'));
  return (
    <div className="min-h-screen bg-surface-100 lg:flex">
      <Sidebar user={user} newCount={n} newBookings={b} pendingReviews={r} pendingPartners={pp} logout={logout} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8"><div className="mx-auto max-w-[1100px]">{children}</div></main>
    </div>
  );
}
