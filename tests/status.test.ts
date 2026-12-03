// Run: npx tsx --test tests/status.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { daysBetween, docStatus, todayISO } from '../src/docklock/status';

const T = '2026-11-19';
test('no expiry date is never expired', () => { assert.equal(docStatus(null, T), 'NO_EXPIRY'); assert.equal(docStatus('', T), 'NO_EXPIRY'); });
test('yesterday is expired, today is still expiring', () => { assert.equal(docStatus('2026-11-18', T), 'EXPIRED'); assert.equal(docStatus('2026-11-19', T), 'EXPIRING'); });
test('90-day window boundary', () => { assert.equal(docStatus('2027-02-17', T), 'EXPIRING'); assert.equal(daysBetween(T, '2027-02-17'), 90); assert.equal(docStatus('2027-02-18', T), 'VALID'); });
test('custom warning window', () => { assert.equal(docStatus('2026-12-25', T, 30), 'VALID'); assert.equal(docStatus('2026-12-19', T, 30), 'EXPIRING'); });
test('leap year and month ends', () => { assert.equal(daysBetween('2028-02-28', '2028-03-01'), 2); assert.equal(daysBetween('2026-12-31', '2027-01-01'), 1); });
test('today uses India time, not UTC', () => { assert.equal(todayISO('Asia/Kolkata', new Date('2026-11-18T20:00:00Z')), '2026-11-19'); });
