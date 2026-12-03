import 'server-only';
import { and, count, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { MAX_DOCS_PER_LINK, SHARE_DURATIONS, durationMs, linkState, type ShareDuration } from '../shareRules';
import { randomToken, sha256 } from './crypto';
import { appUrl } from './http';
import { open, seal } from './secretbox';

const L = schema.dlShareLinks, SD = schema.dlSharedDocuments, D = schema.dlDocuments, LOG = schema.dlShareAccessLogs;

export const shareInput = z.object({
  documentIds: z.array(z.string().uuid()).min(1, 'Select at least one document to share.').max(MAX_DOCS_PER_LINK, `You can share up to ${MAX_DOCS_PER_LINK} documents in one link.`),
  purpose: z.string().trim().max(80, 'Purpose is too long.').optional().transform((v) => v || null),
  duration: z.enum(SHARE_DURATIONS.map(([k]) => k) as [ShareDuration, ...ShareDuration[]], { message: 'Choose how long the link should work.' }),
});

export const shareUrl = (token: string) => `${appUrl()}/share/${token}`;

/** Creates a link for documents the user owns. Every id is re-checked against the owner. */
export async function createShare(userId: string, input: z.infer<typeof shareInput>) {
  const ids = [...new Set(input.documentIds)];
  const owned = await db.select({ id: D.id }).from(D).where(and(eq(D.userId, userId), inArray(D.id, ids)));
  if (owned.length !== ids.length) return { error: 'Some selected documents were not found in your wallet.' } as const;
  const token = randomToken(32);
  const ms = durationMs[input.duration];
  const [link] = await db.insert(L).values({
    userId, tokenHash: sha256(token), tokenHint: token.slice(-4), tokenEnc: seal(token), purpose: input.purpose,
    expiresAt: ms ? new Date(Date.now() + ms) : null,
  }).returning({ id: L.id });
  await db.insert(SD).values(ids.map((documentId) => ({ shareLinkId: link.id, documentId })));
  return { id: link.id } as const;
}

export async function listShares(userId: string, limit?: number) {
  const q = db.select({
    id: L.id, purpose: L.purpose, tokenHint: L.tokenHint, expiresAt: L.expiresAt, revokedAt: L.revokedAt, createdAt: L.createdAt, lastAccessedAt: L.lastAccessedAt,
    docCount: sql<number>`(select count(*) from ${SD} where ${SD.shareLinkId} = ${L.id})`,
    views: sql<number>`(select count(*) from ${LOG} where ${LOG.shareLinkId} = ${L.id} and ${LOG.eventType} = 'VIEW')`,
    downloads: sql<number>`(select count(*) from ${LOG} where ${LOG.shareLinkId} = ${L.id} and ${LOG.eventType} in ('DOWNLOAD','DOWNLOAD_ALL'))`,
  }).from(L).where(eq(L.userId, userId)).orderBy(desc(L.createdAt));
  const rows = limit ? await q.limit(limit) : await q;
  return rows.map((r) => ({ ...r, state: linkState(r) }));
}

/** One link owned by `userId`, with its documents, the re-copyable URL and recent activity. */
export async function getShare(userId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const link = await db.query.dlShareLinks.findFirst({ where: and(eq(L.id, id), eq(L.userId, userId)) });
  if (!link) return null;
  const docs = await db.select({ id: D.id, name: D.name, category: D.category, mimeType: D.mimeType, expiryDate: D.expiryDate })
    .from(SD).innerJoin(D, eq(D.id, SD.documentId)).where(and(eq(SD.shareLinkId, id), eq(D.userId, userId)));
  const events = await db.select({ eventType: LOG.eventType, accessedAt: LOG.accessedAt, documentId: LOG.documentId, metadata: LOG.metadata })
    .from(LOG).where(eq(LOG.shareLinkId, id)).orderBy(desc(LOG.accessedAt)).limit(50);
  const [{ views }] = await db.select({ views: count() }).from(LOG).where(and(eq(LOG.shareLinkId, id), eq(LOG.eventType, 'VIEW')));
  const [{ downloads }] = await db.select({ downloads: count() }).from(LOG).where(and(eq(LOG.shareLinkId, id), inArray(LOG.eventType, ['DOWNLOAD', 'DOWNLOAD_ALL'])));
  const token = open(link.tokenEnc);
  return { link, state: linkState(link), url: token ? shareUrl(token) : null, docs, events, views, downloads };
}

export async function revokeShare(userId: string, id: string) {
  await db.update(L).set({ revokedAt: new Date() }).where(and(eq(L.id, id), eq(L.userId, userId), sql`${L.revokedAt} is null`));
}

/* ───────── Public access (no account) ───────── */

export type PublicShare =
  | { ok: true; linkId: string; ownerName: string; purpose: string | null; expiresAt: Date | null; docs: { id: string; name: string; category: string; mimeType: string; fileSize: number; expiryDate: string | null; storagePath: string; originalFilename: string }[] }
  | { ok: false; reason: 'INVALID' | 'EXPIRED' | 'REVOKED'; linkId?: string };

/** Validates a token from a URL. Only documents attached to this link AND still owned by its creator are returned. */
export async function resolveShare(token: string): Promise<PublicShare> {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return { ok: false, reason: 'INVALID' };
  const link = await db.query.dlShareLinks.findFirst({ where: eq(L.tokenHash, sha256(token)) });
  if (!link) return { ok: false, reason: 'INVALID' };
  const state = linkState(link);
  if (state !== 'ACTIVE') return { ok: false, reason: state, linkId: link.id };
  const owner = await db.query.dlProfiles.findFirst({ where: eq(schema.dlProfiles.userId, link.userId), columns: { fullName: true } });
  const docs = await db.select({ id: D.id, name: D.name, category: D.category, mimeType: D.mimeType, fileSize: D.fileSize, expiryDate: D.expiryDate, storagePath: D.storagePath, originalFilename: D.originalFilename })
    .from(SD).innerJoin(D, eq(D.id, SD.documentId)).where(and(eq(SD.shareLinkId, link.id), eq(D.userId, link.userId))).orderBy(D.name);
  return { ok: true, linkId: link.id, ownerName: owner?.fullName ?? 'A seafarer', purpose: link.purpose, expiresAt: link.expiresAt, docs };
}

type Event = 'VIEW' | 'PREVIEW' | 'DOWNLOAD' | 'DOWNLOAD_ALL' | 'DENIED';
/** Records an access event. Only non-sensitive technical data: device type. No IP address, no document content. */
export async function logAccess(linkId: string, eventType: Event, userAgent: string | null, documentId?: string) {
  const device = /mobile|android|iphone|ipad/i.test(userAgent ?? '') ? 'mobile' : 'desktop';
  await db.insert(LOG).values({ shareLinkId: linkId, eventType, documentId: documentId ?? null, metadata: { device } });
  if (eventType !== 'DENIED') await db.update(L).set({ lastAccessedAt: new Date() }).where(eq(L.id, linkId));
}
