// Triggers the daily expiry reminders on a running DockLock site.  npm run reminders
// Schedule this once a day (Windows Task Scheduler or cron). Needs APP_URL and CRON_SECRET in .env.
import './env';

async function main() {
  const base = (process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
  if (!process.env.CRON_SECRET) throw new Error('Set CRON_SECRET in .env first (a random string of at least 16 characters).');
  const res = await fetch(`${base}/docklock/api/cron/reminders`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Reminder run failed (${res.status}): ${JSON.stringify(body)}`);
  console.log(body.configured ? `Reminders: ${body.remindersSent} sent to ${body.usersEmailed} seafarer(s), ${body.skipped} skipped (emails off), ${body.failed} failed.` : 'Email is not configured (RESEND_API_KEY / EMAIL_FROM), so no reminders were sent.');
}
main().catch((e) => { console.error(e.message || e); process.exit(1); });
