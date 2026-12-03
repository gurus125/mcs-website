import 'server-only';
import { headers } from 'next/headers';
import { rateLimited } from '@/lib/ratelimit';
import { clientIp } from './http';

/**
 * Abuse protection for public share URLs (per IP, per server process):
 * - 120 page/file requests per 10 minutes
 * - 20 requests with unknown tokens per 10 minutes (makes guessing pointless on top of 256-bit tokens)
 */
export function publicLimited(kind: 'hit' | 'miss') {
  const ip = clientIp();
  return kind === 'hit' ? rateLimited(`share-hit:${ip}`, 120, 10 * 60_000) : rateLimited(`share-miss:${ip}`, 20, 10 * 60_000);
}
export const userAgent = () => headers().get('user-agent');
