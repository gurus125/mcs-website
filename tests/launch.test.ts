import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkEnv } from '../src/lib/envCheck';
import { courseImage } from '../src/lib/courseImage';
import { launchItems, type LaunchFacts } from '../src/lib/launchChecklist';

const good = {
  AUTH_SECRET: 'a'.repeat(64), APP_URL: 'https://www.mcs.example-live.in', CRON_SECRET: 'b'.repeat(32),
  RESEND_API_KEY: 're_123', EMAIL_FROM: 'MCS <noreply@mcs.in>',
};

test('live settings: a complete .env passes', () => {
  assert.deepEqual(checkEnv(good), { problems: [], warnings: [] });
});

test('live settings: example values and short secrets stop the server', () => {
  const r = checkEnv({ ...good, AUTH_SECRET: 'replace-with-a-long-random-string-xxxxxxxxxxxxxxxx', APP_URL: 'https://www.your-domain.com', CRON_SECRET: 'short' });
  assert.equal(r.problems.length, 3);
  assert.equal(checkEnv({ ...good, AUTH_SECRET: 'x'.repeat(31) }).problems.length, 1);
  assert.equal(checkEnv({ ...good, AUTH_SECRET: '' }).problems.length, 1);
});

test('live settings: plain http is refused except on localhost or with INSECURE_COOKIES', () => {
  assert.equal(checkEnv({ ...good, APP_URL: 'http://www.mcs.in' }).problems.length, 1);
  assert.equal(checkEnv({ ...good, APP_URL: 'http://localhost:3000' }).problems.length, 0);
  const r = checkEnv({ ...good, APP_URL: 'http://1.2.3.4', INSECURE_COOKIES: '1' });
  assert.equal(r.problems.length, 0);
  assert.equal(r.warnings.length, 1);
  assert.equal(checkEnv({ ...good, APP_URL: 'www.mcs.in' }).problems.length, 1);
});

test('live settings: missing email or cron secret only warns', () => {
  const r = checkEnv({ AUTH_SECRET: good.AUTH_SECRET, APP_URL: good.APP_URL });
  assert.equal(r.problems.length, 0);
  assert.equal(r.warnings.length, 2);
  assert.equal(checkEnv({ ...good, EMAIL_TRANSPORT: 'file' }).warnings.length, 1);
  assert.equal(checkEnv({ ...good, EMAIL_FROM: 'MCS' }).problems.length, 1);
  assert.equal(checkEnv({ ...good, EMAIL_FROM: 'MCS <noreply@your-domain.com>' }).problems.length, 1);
  assert.equal(checkEnv({ ...good, SHARE_LINK_SECRET: 'short' }).problems.length, 1);
});

test('course photos: the course’s own photo wins, otherwise one that fits the category', () => {
  assert.equal(courseImage('/uploads/2026/12/x.jpg', 'Refresher'), '/uploads/2026/12/x.jpg');
  const fire = courseImage(null, 'STCW Refresher · Fire');
  const tanker = courseImage('', 'Tanker · Oil and Chemical');
  const presea = courseImage(null, 'Pre-sea · Deck');
  for (const u of [fire, tanker, presea]) assert.match(u, /^https:\/\/images\.unsplash\.com\/photo-/);
  assert.notEqual(fire, tanker);
  assert.equal(courseImage(null, 'Something new'), presea); // default is the ship photo
});

const facts = (over: Partial<LaunchFacts> = {}): LaunchFacts => ({
  phone: '+91 98765 43210', whatsapp: '+91 98765 43210', email: 'desk@mcs.in', address: 'Kolkata', alertEmails: 'desk@mcs.in', logo: '', social: 0,
  emailSending: true, appUrl: 'https://www.mcs.in', verifiedInstitutes: 2, upcomingBatches: 5, liveJobs: 0, testimonials: 0, featuredInstitutes: 0,
  confirmed: new Set(['legal', 'partner_terms', 'test_booking']), ...over,
});

test('launch checklist: everything required done when the facts are in', () => {
  const left = launchItems(facts()).filter((i) => i.required && !i.done);
  assert.deepEqual(left.map((i) => i.id), []);
});

test('launch checklist: empty site lists what is missing; recommended items never block', () => {
  const items = launchItems(facts({ phone: '', whatsapp: '98765', email: '', address: ' ', alertEmails: '', emailSending: false, appUrl: 'http://localhost:3000', verifiedInstitutes: 0, upcomingBatches: 0, confirmed: new Set() }));
  const left = items.filter((i) => i.required && !i.done).map((i) => i.id);
  assert.deepEqual(left, ['phone', 'whatsapp', 'email', 'address', 'sending', 'alerts', 'url', 'verified', 'batches', 'legal', 'partner_terms', 'test_booking']);
  assert.ok(items.filter((i) => !i.required).every((i) => !i.done));
  assert.equal(launchItems(facts({ appUrl: 'https://www.your-domain.com' })).find((i) => i.id === 'url')!.done, false);
});
