// Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reminderType } from '../src/docklock/reminderRules';
import { evaluateItem } from '../src/docklock/checklistRules';
import { linkState } from '../src/docklock/shareRules';

test('reminders: only the most urgent threshold reached', () => {
  assert.equal(reminderType(120, 90), null);
  assert.equal(reminderType(90, 90), 'EXPIRY_90D');
  assert.equal(reminderType(45, 90), 'EXPIRY_90D');
  assert.equal(reminderType(30, 90), 'EXPIRY_30D');
  assert.equal(reminderType(5, 90), 'EXPIRY_7D');
  assert.equal(reminderType(0, 90), 'EXPIRY_7D');
  assert.equal(reminderType(-1, 90), 'EXPIRED');
  assert.equal(reminderType(-31, 90), null);
});
test('reminders respect a shorter warning period', () => {
  assert.equal(reminderType(60, 30), null);
  assert.equal(reminderType(25, 30), 'EXPIRY_30D');
  assert.equal(reminderType(25, 7), null);
  assert.equal(reminderType(6, 7), 'EXPIRY_7D');
});
test('checklist: missing, expired, best document wins', () => {
  const docs = [
    { category: 'Passport', status: 'EXPIRED' as const, expiryDate: '2025-01-01' },
    { category: 'Passport', status: 'VALID' as const, expiryDate: '2032-01-01' },
    { category: 'Medical Certificate', status: 'EXPIRED' as const, expiryDate: '2026-01-01' },
    { category: 'COC', status: 'EXPIRING' as const, expiryDate: '2027-01-01' },
    { category: 'Educational Documents', status: 'NO_EXPIRY' as const, expiryDate: null },
  ];
  assert.equal(evaluateItem('Passport', docs).state, 'UPLOADED');
  assert.equal(evaluateItem('passport', docs).best?.expiryDate, '2032-01-01');
  assert.equal(evaluateItem('Medical Certificate', docs).state, 'EXPIRED');
  assert.equal(evaluateItem('COC', docs).state, 'EXPIRING');
  assert.equal(evaluateItem('Educational Documents', docs).state, 'UPLOADED');
  assert.equal(evaluateItem('INDOS Certificate', docs).state, 'MISSING');
});
test('share link state: revoked beats expiry, expiry is exact', () => {
  const now = Date.parse('2026-11-19T10:00:00Z');
  assert.equal(linkState({ revokedAt: null, expiresAt: null }, now), 'ACTIVE');
  assert.equal(linkState({ revokedAt: null, expiresAt: new Date(now + 1000) }, now), 'ACTIVE');
  assert.equal(linkState({ revokedAt: null, expiresAt: new Date(now) }, now), 'EXPIRED');
  assert.equal(linkState({ revokedAt: new Date(now - 5), expiresAt: new Date(now + 1e9) }, now), 'REVOKED');
});
