import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bookingRef, waLink, waNumber } from '../src/lib/booking';

test('booking ref is MCS- plus six unambiguous characters', () => {
  for (let i = 0; i < 200; i++) assert.match(bookingRef(), /^MCS-[A-HJKMNP-Z2-9]{6}$/);
  assert.equal(bookingRef(() => 0), 'MCS-AAAAAA');
});

test('WhatsApp number: adds 91 to a 10-digit mobile, keeps a full number', () => {
  assert.equal(waNumber('98765 43210'), '919876543210');
  assert.equal(waNumber('098765-43210'), '919876543210');
  assert.equal(waNumber('+91 98765 43210'), '919876543210');
  assert.equal(waNumber('+44 20 7946 0958'), '442079460958');
  assert.equal(waNumber(''), '');
  assert.equal(waNumber('12345'), '');
  assert.equal(waNumber(null), '');
});

test('WhatsApp link encodes the message and is null without a number', () => {
  assert.equal(waLink('9876543210', 'Ref MCS-AB12CD & seat'), 'https://wa.me/919876543210?text=Ref%20MCS-AB12CD%20%26%20seat');
  assert.equal(waLink('', 'hi'), null);
});
