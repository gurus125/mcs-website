import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BOOKING_STATUS } from '../src/lib/booking';
import { MTI_RE, batchDateOk, canReply, contactShared, instituteFeeSource, istDay, profileGaps, requestState, seatsAfterConfirm } from '../src/lib/partnerRules';

test('the institute sees the seafarer’s phone and email only once the seat is paid', () => {
  const shared = BOOKING_STATUS.filter(contactShared);
  assert.deepEqual(shared, ['PAID', 'ATTENDED']);
});

test('an institute answers a seat request once, only while it is waiting', () => {
  assert.equal(canReply({ status: 'REQUESTED', instituteReply: null }), true);
  assert.equal(canReply({ status: 'REQUESTED', instituteReply: 'FULL' }), false);
  assert.equal(canReply({ status: 'REQUESTED', instituteReply: 'CONFIRMED' }), false);
  for (const s of ['CONFIRMED', 'PAID', 'ATTENDED', 'CANCELLED'] as const) assert.equal(canReply({ status: s, instituteReply: null }), false, s);
});

test('holding a seat takes one seat, never below zero', () => {
  assert.equal(seatsAfterConfirm(5), 4);
  assert.equal(seatsAfterConfirm(1), 0);
  assert.equal(seatsAfterConfirm(0), 0);
});

test('request state wording for the institute', () => {
  assert.equal(requestState({ status: 'REQUESTED', instituteReply: null }).label, 'Waiting for you');
  assert.equal(requestState({ status: 'REQUESTED', instituteReply: 'FULL' }).label, 'You said the batch is full');
  assert.equal(requestState({ status: 'CONFIRMED', instituteReply: 'CONFIRMED' }).label, 'Seat held');
  assert.match(requestState({ status: 'PAID', instituteReply: 'CONFIRMED' }).hint, /contact details/);
  assert.equal(requestState({ status: 'CANCELLED', instituteReply: null }).tone, 'grey');
});

test('MTI number is exactly six digits', () => {
  assert.ok(MTI_RE.test('303008'));
  for (const bad of ['30300', '3030081', 'MTI303', '303 008', '']) assert.ok(!MTI_RE.test(bad), bad);
});

test('India date: rolls over at midnight IST, not UTC', () => {
  assert.equal(istDay(new Date('2026-12-10T18:29:00Z')), '2026-12-10'); // 23:59 IST
  assert.equal(istDay(new Date('2026-12-10T18:31:00Z')), '2026-12-11'); // 00:01 IST next day
});

test('a new batch starts today or later', () => {
  const now = new Date('2026-12-11T06:00:00Z');
  assert.equal(batchDateOk('2026-12-11', now), true);
  assert.equal(batchDateOk('2027-01-05', now), true);
  assert.equal(batchDateOk('2026-12-10', now), false);
  assert.equal(batchDateOk('11/12/2026', now), false);
  assert.equal(batchDateOk('', now), false);
});

test('fee source credits the institute with the date', () => {
  assert.equal(instituteFeeSource('2026-12-11'), 'The institute, 11 Dec 2026');
});

test('profile checklist: courses and batches first, empty when complete', () => {
  const empty = { logoUrl: null, coverUrl: null, about: null, phone: null, email: null, website: null, facilities: [] };
  const gaps = profileGaps(empty, []);
  assert.equal(gaps[0].label, 'List at least one course');
  assert.ok(gaps.length >= 6);
  const full = { logoUrl: '/uploads/a.png', coverUrl: '/uploads/b.jpg', about: 'x'.repeat(100), phone: '033 2400 0000', email: 'a@b.in', website: 'www.b.in', facilities: ['Simulator'] };
  assert.deepEqual(profileGaps(full, [{ published: true, fee: 12000, upcomingBatches: 2 }]), []);
  assert.deepEqual(profileGaps(full, [{ published: true, fee: null, upcomingBatches: 0 }]).map((g) => g.href), ['/partners/courses', '/partners/courses']);
  // Hidden courses do not count as listed.
  assert.equal(profileGaps(full, [{ published: false, fee: 1, upcomingBatches: 1 }])[0].label, 'List at least one course');
});
