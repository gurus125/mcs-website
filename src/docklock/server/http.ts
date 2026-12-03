import 'server-only';
import { headers } from 'next/headers';

export function clientIp() {
  const h = headers();
  return h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip') || 'local';
}

/**
 * Absolute base URL used in emails (reset links, share links). Taken from APP_URL, never from the
 * request's Host header, so an attacker cannot make the site email out links to their own domain.
 */
export function appUrl() {
  const u = process.env.APP_URL?.replace(/\/+$/, '');
  if (u) return u;
  if (process.env.NODE_ENV === 'production') throw new Error('APP_URL must be set in production (e.g. https://www.yoursite.com).');
  return 'http://localhost:3000';
}

export const isProduction = () => process.env.NODE_ENV === 'production';
