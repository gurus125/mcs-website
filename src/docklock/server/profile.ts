import 'server-only';
import { eq } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { MAX_AVATAR_BYTES } from '../config';
import { sniffDocument } from './files';
import { deleteFile, putFile } from './storage';

const optText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || null);

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name.').max(120),
  phone: z.string().trim().optional().transform((v) => v || null).refine((v) => !v || /^[+\d][\d\s-]{6,18}$/.test(v), 'Phone number looks wrong.'),
  rank: optText(80),
  department: z.enum(['DECK', 'ENGINE', 'OTHER', '']).optional().transform((v) => (v ? v : null)),
});

export async function updateProfile(userId: string, data: z.infer<typeof profileSchema>, markOnboarded = false) {
  await db.update(schema.dlProfiles)
    .set({ ...data, ...(markOnboarded ? { onboardedAt: new Date() } : {}) })
    .where(eq(schema.dlProfiles.userId, userId));
}

export async function markOnboarded(userId: string) {
  await db.update(schema.dlProfiles).set({ onboardedAt: new Date() }).where(eq(schema.dlProfiles.userId, userId));
}

export async function updatePreferences(userId: string, expiryWarningDays: number, reminderEmails: boolean) {
  await db.update(schema.dlProfiles).set({ expiryWarningDays, reminderEmails }).where(eq(schema.dlProfiles.userId, userId));
}

/** Validates and stores a profile photo (JPG/PNG only), replacing any previous one. */
export async function setAvatar(userId: string, file: File | null) {
  if (!file || file.size === 0) return { ok: true } as const;
  if (file.size > MAX_AVATAR_BYTES) return { error: 'Profile photo must be 3 MB or smaller.' } as const;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffDocument(bytes);
  if (!kind || kind.ext === 'pdf') return { error: 'Profile photo must be a JPG or PNG image.' } as const;
  const key = await putFile(userId, 'avatars', kind.ext, bytes);
  const prev = await db.query.dlProfiles.findFirst({ where: eq(schema.dlProfiles.userId, userId), columns: { avatarPath: true } });
  await db.update(schema.dlProfiles).set({ avatarPath: key }).where(eq(schema.dlProfiles.userId, userId));
  await deleteFile(prev?.avatarPath);
  return { ok: true } as const;
}

export async function removeAvatar(userId: string) {
  const prev = await db.query.dlProfiles.findFirst({ where: eq(schema.dlProfiles.userId, userId), columns: { avatarPath: true } });
  await db.update(schema.dlProfiles).set({ avatarPath: null }).where(eq(schema.dlProfiles.userId, userId));
  await deleteFile(prev?.avatarPath);
}
