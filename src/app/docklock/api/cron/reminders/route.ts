import { timingSafeEqual } from 'node:crypto';
import { runReminders } from '@/docklock/server/reminders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Runs expiry reminders. Call once a day from a scheduler (Windows Task Scheduler, cron, or Vercel Cron):
 *   POST /docklock/api/cron/reminders   with header   Authorization: Bearer <CRON_SECRET>
 * Safe to call more than once a day: reminders are never duplicated.
 */
export async function POST(req: Request) {
  const secret = process.env.CRON_SECRET;
  const given = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
  const ok = !!secret && secret.length >= 16 && given.length === secret.length && timingSafeEqual(Buffer.from(given), Buffer.from(secret));
  if (!ok) return Response.json({ error: 'Not authorised' }, { status: 401 });
  const r = await runReminders();
  return Response.json(r, { headers: { 'Cache-Control': 'no-store' } });
}
