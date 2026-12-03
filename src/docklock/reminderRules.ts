// Pure reminder rule (unit tested). See server/reminders.ts for how it is used.
const BASE_THRESHOLDS = [90, 30, 7];

/** The most urgent reminder a document has reached, or null. Expired reminders only within 30 days after expiry. */
export function reminderType(daysLeft: number, warnDays: number): string | null {
  if (daysLeft < 0) return daysLeft >= -30 ? 'EXPIRED' : null;
  const thresholds = BASE_THRESHOLDS.filter((t) => t <= Math.max(warnDays, 7));
  const hit = thresholds.filter((t) => daysLeft <= t).sort((a, b) => a - b)[0];
  return hit ? `EXPIRY_${hit}D` : null;
}

export const REMINDER_LABEL: Record<string, string> = { EXPIRY_90D: '90-day reminder', EXPIRY_30D: '30-day reminder', EXPIRY_7D: '7-day reminder', EXPIRED: 'Expired notice' };
