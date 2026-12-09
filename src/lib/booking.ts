// Seat-booking rules shared by the public form and the admin panel. Pure: unit tested in tests/booking.test.ts.
export const BOOKING_STATUS = ['REQUESTED', 'CONFIRMED', 'PAID', 'ATTENDED', 'CANCELLED'] as const;
export type BookingStatus = (typeof BOOKING_STATUS)[number];

export const BOOKING_LABEL: Record<BookingStatus, string> = {
  REQUESTED: 'Requested', CONFIRMED: 'Seat confirmed', PAID: 'Paid', ATTENDED: 'Attended', CANCELLED: 'Cancelled',
};
export const BOOKING_TONE = { REQUESTED: 'amber', CONFIRMED: 'blue', PAID: 'green', ATTENDED: 'navy', CANCELLED: 'grey' } as const;
/** What staff do next at each step. */
export const BOOKING_NEXT: Record<BookingStatus, string> = {
  REQUESTED: 'Call the institute, confirm the seat, then send the seafarer the payment details.',
  CONFIRMED: 'Seat is held. Collect the payment and record the amount.',
  PAID: 'Paid. After the batch starts, check attendance with the institute.',
  ATTENDED: 'Done. Record the commission once the institute settles it.',
  CANCELLED: 'Cancelled. Nothing more to do.',
};
/** Commission counts as earned only once money has changed hands. */
export const EARNING: BookingStatus[] = ['PAID', 'ATTENDED'];

/** Where a booking came from, so you can see whether DockLock reminders bring bookings. */
export const BOOKING_SOURCE = ['WEBSITE', 'DOCKLOCK', 'REMINDER'] as const;
export type BookingSource = (typeof BOOKING_SOURCE)[number];
export const SOURCE_LABEL: Record<BookingSource, string> = { WEBSITE: 'Website', DOCKLOCK: 'DockLock wallet', REMINDER: 'DockLock reminder email' };

/** The `from` tag DockLock adds to its links into the batch calendar; anything else is dropped. */
export type FromTag = 'docklock' | 'reminder';
export const fromTag = (v: unknown): FromTag | undefined => (v === 'docklock' || v === 'reminder' ? v : undefined);
export const sourceOf = (v: unknown): BookingSource => (v === 'docklock' ? 'DOCKLOCK' : v === 'reminder' ? 'REMINDER' : 'WEBSITE');

// No 0/O, 1/I/L: the code is read out over the phone.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function bookingRef(rand: (n: number) => number = (n) => Math.floor(Math.random() * n)) {
  let s = '';
  for (let i = 0; i < 6; i++) s += ALPHABET[rand(ALPHABET.length)];
  return `MCS-${s}`;
}

/** Digits only, with India's country code added to a bare 10-digit mobile. Empty if it cannot be a phone number. */
export function waNumber(phone: string | null | undefined) {
  const d = (phone ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (d.length < 8 || d.length > 15) return '';
  return d.length === 10 ? '91' + d : d;
}

/** wa.me link with a ready-to-send message, or null when there is no usable number. */
export function waLink(phone: string | null | undefined, text: string) {
  const n = waNumber(phone);
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : null;
}
