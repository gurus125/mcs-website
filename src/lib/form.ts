import 'server-only';
import { z } from 'zod';

/** Reads a FormData into a plain object; checkboxes become booleans. */
export function readForm(fd: FormData, checkboxes: string[] = []) {
  const o: Record<string, unknown> = {};
  for (const [k, v] of fd.entries()) if (typeof v === 'string' && !k.startsWith('$ACTION')) o[k] = v.trim();
  for (const c of checkboxes) o[c] = fd.get(c) === 'on';
  return o;
}

export const opt = z.string().trim().max(5000).optional().transform((v) => (v ? v : null));
export const req = (label: string, max = 300) => z.string({ required_error: `${label} is required.` }).trim().min(1, `${label} is required.`).max(max, `${label} is too long.`);
export const imageUrl = z.string().trim().optional().transform((v) => v || null).refine((v) => !v || /^(https:\/\/|\/uploads\/)/.test(v), 'Images must be an uploaded photo or an https:// link.');
export const optInt = (label: string, min = 0, max = 1e9) => z.string().optional().transform((v, ctx) => {
  if (!v) return null;
  const n = Number(v.replace(/[,\s₹]/g, ''));
  if (!Number.isFinite(n) || n < min || n > max) { ctx.addIssue({ code: 'custom', message: `${label} must be a number between ${min} and ${max}.` }); return z.NEVER; }
  return Math.round(n);
});
export const color = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, 'Colour must look like #066A90.').default('#066A90');

export function firstError(e: z.ZodError) { return e.issues[0]?.message || 'Please check the form.'; }
