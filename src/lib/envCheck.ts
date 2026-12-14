/**
 * Checks the live-site settings in .env. Pure (no imports), so the website, the CLI (`npm run check`) and the tests share it.
 * Problems stop a production server from starting; warnings are printed but the site runs.
 */
export type EnvReport = { problems: string[]; warnings: string[] };

const PLACEHOLDER = /replace-with|your-domain|change-me|changeme|example\.com/i;

export function checkEnv(env: Record<string, string | undefined>): EnvReport {
  const problems: string[] = [];
  const warnings: string[] = [];
  const v = (k: string) => (env[k] ?? '').trim();

  const secret = v('AUTH_SECRET');
  if (!secret) problems.push('AUTH_SECRET is not set. Generate one: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"');
  else if (PLACEHOLDER.test(secret)) problems.push('AUTH_SECRET is still the example value from .env.example. Replace it with a long random string.');
  else if (secret.length < 32) problems.push('AUTH_SECRET must be at least 32 characters.');

  const url = v('APP_URL');
  if (!url) problems.push('APP_URL is not set. Use your real address, e.g. https://www.yourdomain.in');
  else if (PLACEHOLDER.test(url)) problems.push(`APP_URL is still the example value (${url}). Use your real address.`);
  else if (!/^https?:\/\/[^/\s]+/.test(url)) problems.push(`APP_URL must start with https:// (now: ${url}).`);
  else if (url.startsWith('http://') && !/localhost|127\.0\.0\.1/.test(url) && v('INSECURE_COOKIES') !== '1') problems.push(`APP_URL must use https:// on a live site (now: ${url}). Sign-in only works over HTTPS.`);

  const cron = v('CRON_SECRET');
  if (!cron) warnings.push('CRON_SECRET is not set, so DockLock expiry reminder emails will never run.');
  else if (PLACEHOLDER.test(cron) || cron.length < 16) problems.push('CRON_SECRET is still the example value or shorter than 16 characters.');

  const share = v('SHARE_LINK_SECRET');
  if (share && share.length < 32) problems.push('SHARE_LINK_SECRET, if set, must be at least 32 characters (or leave it empty to use AUTH_SECRET).');

  const transport = v('EMAIL_TRANSPORT');
  if (transport) warnings.push(`EMAIL_TRANSPORT=${transport} is a testing switch: emails are written to a file instead of being sent. Remove it on the live site.`);
  else if (!v('RESEND_API_KEY') || !v('EMAIL_FROM')) warnings.push('Email is not set up (RESEND_API_KEY and EMAIL_FROM): no enquiry alerts, booking confirmations, password-reset emails or expiry reminders will be sent.');
  else if (PLACEHOLDER.test(v('EMAIL_FROM'))) problems.push(`EMAIL_FROM is still the example address (${v('EMAIL_FROM')}). Use an address on the domain you verified in Resend.`);
  else if (!/@/.test(v('EMAIL_FROM'))) problems.push('EMAIL_FROM must contain an address, e.g. "Marine Consultancy Services <noreply@yourdomain.in>".');

  if (v('INSECURE_COOKIES') === '1') warnings.push('INSECURE_COOKIES=1 lets sign-in work over plain http. Remove it once the site is on HTTPS.');
  return { problems, warnings };
}
