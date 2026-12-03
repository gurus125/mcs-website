// Share-link options and status (pure; safe in the browser).
export const SHARE_PURPOSES = ['Course Admission', 'Company Joining', 'Recruitment', 'Visa Application', 'General Document Submission'] as const;

export const SHARE_DURATIONS = [
  ['1d', '24 hours'], ['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['never', 'Until I turn it off'],
] as const;
export type ShareDuration = (typeof SHARE_DURATIONS)[number][0];

export const durationMs: Record<ShareDuration, number | null> = { '1d': 86400_000, '7d': 7 * 86400_000, '30d': 30 * 86400_000, '90d': 90 * 86400_000, never: null };

export type LinkState = 'ACTIVE' | 'EXPIRED' | 'REVOKED';
export function linkState(l: { revokedAt: Date | null; expiresAt: Date | null }, now = Date.now()): LinkState {
  if (l.revokedAt) return 'REVOKED';
  if (l.expiresAt && l.expiresAt.getTime() <= now) return 'EXPIRED';
  return 'ACTIVE';
}

export const MAX_DOCS_PER_LINK = 30;
