import 'server-only';

export type MailResult = { sent: true } | { sent: false; reason: 'not_configured' | 'failed' };

import { appendFile, mkdir } from 'node:fs/promises';

/** Development/testing only: EMAIL_TRANSPORT=file writes emails to data/outbox.jsonl instead of sending them. */
const fileTransport = () => process.env.EMAIL_TRANSPORT === 'file' && process.env.NODE_ENV !== 'production' || process.env.EMAIL_TRANSPORT === 'file-test';

export const emailConfigured = () => fileTransport() || Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

/**
 * Sends an email through Resend (https://resend.com) when RESEND_API_KEY and EMAIL_FROM are set.
 * Without them nothing is sent and callers must tell the user honestly.
 */
export async function sendEmail(to: string, subject: string, text: string, html?: string): Promise<MailResult> {
  if (!emailConfigured()) return { sent: false, reason: 'not_configured' };
  if (fileTransport()) {
    await mkdir('data', { recursive: true });
    await appendFile('data/outbox.jsonl', JSON.stringify({ to, subject, text, at: new Date().toISOString() }) + '\n');
    return { sent: true };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: process.env.EMAIL_FROM, to: [to], subject, text, html }),
    });
    if (!res.ok) {
      console.error('[docklock] email send failed with status', res.status); // no addresses or content in logs
      return { sent: false, reason: 'failed' };
    }
    return { sent: true };
  } catch {
    console.error('[docklock] email send failed (network)');
    return { sent: false, reason: 'failed' };
  }
}
