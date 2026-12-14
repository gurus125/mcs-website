// Keeps running and does the daily jobs:  npm run scheduler
//   • DockLock expiry reminder emails at REMINDER_TIME (default 08:00)
//   • a backup at BACKUP_TIME (default 02:30)
// Times are India time (DOCKLOCK_TIMEZONE, default Asia/Kolkata). Started automatically by docker-compose.
// Without Docker, run it with a process manager, or schedule `npm run reminders` and `npm run backup` once a day instead.
import './env';
import { backup } from './backup';

const tz = process.env.DOCKLOCK_TIMEZONE || 'Asia/Kolkata';
const site = (process.env.INTERNAL_URL || process.env.APP_URL || 'http://localhost:3000').replace(/\/+$/, '');
const hhmm = (v: string | undefined, def: string) => {
  const m = (v || def).trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) throw new Error(`Time "${v}" must look like 08:00`);
  return `${m[1].padStart(2, '0')}:${m[2]}`;
};
// catchUp: after a restart, still run today's job if its time has passed. Reminders are never sent twice, so they catch up; backups do not.
const jobs = [
  { name: 'reminders', at: hhmm(process.env.REMINDER_TIME, '08:00'), catchUp: true, run: reminders },
  { name: 'backup', at: hhmm(process.env.BACKUP_TIME, '02:30'), catchUp: false, run: async () => `saved ${await backup()}` },
];
const lastRun = new Map<string, string>();
/** After a failure (e.g. the website was still starting), try again every 5 minutes, at most 12 times that day. */
const failures = new Map<string, { day: string; count: number; next: number }>();
const RETRY_MS = 5 * 60_000, MAX_TRIES = 12;

function now() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

async function reminders() {
  if (!process.env.CRON_SECRET) return 'skipped: CRON_SECRET is not set';
  const res = await fetch(`${site}/docklock/api/cron/reminders`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.CRON_SECRET}` } });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`HTTP ${res.status} ${JSON.stringify(body)}`);
  return body.configured ? `${body.remindersSent} sent to ${body.usersEmailed} seafarer(s), ${body.failed} failed` : 'email is not set up, nothing sent';
}

async function tick() {
  const { day, time } = now();
  for (const j of jobs) {
    // Runs once a day, at the set time (checked every minute).
    if (time < j.at || lastRun.get(j.name) === day) continue;
    const f = failures.get(j.name);
    if (f && f.day === day && Date.now() < f.next) continue;
    lastRun.set(j.name, day);
    try {
      console.log(`[scheduler] ${day} ${time} ${j.name}: ${await j.run()}`);
      failures.delete(j.name);
    } catch (e) {
      const count = f && f.day === day ? f.count + 1 : 1;
      const again = count < MAX_TRIES;
      if (again) { lastRun.delete(j.name); failures.set(j.name, { day, count, next: Date.now() + RETRY_MS }); }
      console.error(`[scheduler] ${day} ${time} ${j.name} FAILED (try ${count}): ${(e as Error).message}${again ? '. Trying again in 5 minutes.' : '. Giving up for today.'}`);
    }
  }
}

const start = now();
for (const j of jobs) if (!j.catchUp && start.time >= j.at) lastRun.set(j.name, start.day);
console.log(`[scheduler] running (${tz}). ${jobs.map((j) => `${j.name} daily at ${j.at}`).join(', ')}. Site: ${site}`);
// The first check is a minute after start, so the website has time to come up.
setInterval(() => void tick(), 60_000);
