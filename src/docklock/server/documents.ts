import 'server-only';
import { and, asc, desc, eq, like, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { DEFAULT_CATEGORIES, MAX_DOCUMENT_BYTES } from '../config';
import { docStatus, todayISO, type DocStatus } from '../status';
import { sniffDocument } from './files';
import { deleteFile, getFile, putFile } from './storage';

const T = schema.dlDocuments;

/* ---------- validation ---------- */
const optText = (max: number) => z.string().trim().max(max, 'Text is too long.').optional().transform((v) => v || null);
const optDate = (label: string) => z.string().trim().optional().transform((v, ctx) => {
  if (!v) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v + 'T00:00:00Z')) || v < '1950-01-01' || v > '2100-12-31') {
    ctx.addIssue({ code: 'custom', message: `${label} is not a valid date.` }); return z.NEVER;
  }
  return v;
});

export const documentInput = z.object({
  name: z.string().trim().min(2, 'Give the document a name, e.g. "Passport".').max(120, 'Name is too long.'),
  category: z.string().trim().min(2, 'Choose or type a document type.').max(60, 'Document type is too long.'),
  documentNumber: optText(60),
  issuingAuthority: optText(120),
  issueDate: optDate('Issue date'),
  expiryDate: optDate('Expiry date'),
  notes: optText(1000),
}).refine((d) => !d.issueDate || !d.expiryDate || d.issueDate <= d.expiryDate, { message: 'Expiry date cannot be before the issue date.' });

export type DocumentInput = z.infer<typeof documentInput>;

/** Checks size and real file type (from the bytes, not the name). */
async function readUpload(file: File | null) {
  if (!file || file.size === 0) return { error: 'Choose a file to upload.' } as const;
  if (file.size > MAX_DOCUMENT_BYTES) return { error: 'File is larger than 10 MB. Try a smaller scan or photo.' } as const;
  const bytes = new Uint8Array(await file.arrayBuffer());
  const kind = sniffDocument(bytes);
  if (!kind) return { error: 'Only PDF, JPG or PNG files can be uploaded.' } as const;
  const base = (file.name || 'document').replace(/\.[^.]+$/, '').replace(/[^\w\s().-]/g, '').trim().slice(0, 80) || 'document';
  return { bytes, kind, filename: `${base}.${kind.ext}` } as const;
}

/* ---------- categories ---------- */
export async function categoriesFor(userId: string) {
  const custom = await db.select({ name: schema.dlCustomCategories.name }).from(schema.dlCustomCategories)
    .where(eq(schema.dlCustomCategories.userId, userId)).orderBy(asc(schema.dlCustomCategories.name));
  return { defaults: [...DEFAULT_CATEGORIES] as string[], custom: custom.map((c) => c.name) };
}

async function rememberCategory(userId: string, category: string) {
  if ((DEFAULT_CATEGORIES as readonly string[]).includes(category)) return;
  await db.insert(schema.dlCustomCategories).values({ userId, name: category }).onConflictDoNothing();
}

/* ---------- queries (always scoped to userId) ---------- */
export type ListFilters = { q?: string; category?: string; status?: DocStatus | ''; sort?: 'newest' | 'oldest' | 'expiry' | 'name' };

export async function listDocuments(userId: string, f: ListFilters, warnDays: number) {
  const where = [eq(T.userId, userId)];
  if (f.q?.trim()) where.push(like(sql`lower(${T.name})`, `%${f.q.trim().toLowerCase().replace(/[%_]/g, '')}%`));
  if (f.category) where.push(eq(T.category, f.category));
  const order = f.sort === 'oldest' ? [asc(T.createdAt)]
    : f.sort === 'name' ? [asc(sql`lower(${T.name})`)]
    : f.sort === 'expiry' ? [sql`${T.expiryDate} is null`, asc(T.expiryDate)] // soonest first, no-expiry last
    : [desc(T.createdAt)];
  const rows = await db.select({
    id: T.id, name: T.name, category: T.category, documentNumber: T.documentNumber, expiryDate: T.expiryDate,
    mimeType: T.mimeType, fileSize: T.fileSize, createdAt: T.createdAt,
  }).from(T).where(and(...where)).orderBy(...order);
  const today = todayISO();
  const withStatus = rows.map((r) => ({ ...r, status: docStatus(r.expiryDate, today, warnDays) }));
  return f.status ? withStatus.filter((r) => r.status === f.status) : withStatus;
}

export async function countDocuments(userId: string) {
  const [{ n }] = await db.select({ n: sql<number>`count(*)` }).from(T).where(eq(T.userId, userId));
  return n;
}

/** One document owned by `userId`, or null (also null when it belongs to someone else). */
export async function getDocument(userId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  return (await db.query.dlDocuments.findFirst({ where: and(eq(T.id, id), eq(T.userId, userId)) })) ?? null;
}

/* ---------- mutations ---------- */
export async function createDocument(userId: string, input: DocumentInput, file: File | null) {
  const up = await readUpload(file);
  if (up.error !== undefined) return { error: up.error } as const;
  const key = await putFile(userId, 'docs', up.kind.ext, up.bytes);
  try {
    const [row] = await db.insert(T).values({
      ...input, userId, storagePath: key, originalFilename: up.filename, mimeType: up.kind.mime, fileSize: up.bytes.length,
    }).returning({ id: T.id });
    await rememberCategory(userId, input.category);
    return { id: row.id } as const;
  } catch (e) {
    await deleteFile(key); // never leave an orphaned file
    throw e;
  }
}

export async function updateDocument(userId: string, id: string, input: DocumentInput) {
  const doc = await getDocument(userId, id);
  if (!doc) return { error: 'Document not found.' } as const;
  await db.update(T).set(input).where(and(eq(T.id, id), eq(T.userId, userId)));
  await rememberCategory(userId, input.category);
  // A new expiry date means old reminder records no longer apply.
  if (doc.expiryDate !== input.expiryDate) {
    await db.delete(schema.dlNotifications).where(and(eq(schema.dlNotifications.documentId, id), eq(schema.dlNotifications.status, 'PENDING')));
  }
  return { ok: true } as const;
}

export async function replaceDocumentFile(userId: string, id: string, file: File | null) {
  const doc = await getDocument(userId, id);
  if (!doc) return { error: 'Document not found.' } as const;
  const up = await readUpload(file);
  if (up.error !== undefined) return { error: up.error } as const;
  const key = await putFile(userId, 'docs', up.kind.ext, up.bytes);
  await db.update(T).set({ storagePath: key, originalFilename: up.filename, mimeType: up.kind.mime, fileSize: up.bytes.length })
    .where(and(eq(T.id, id), eq(T.userId, userId)));
  await deleteFile(doc.storagePath);
  return { ok: true } as const;
}

/** Deletes the document, its file, and removes it from any share links and collections (cascade). */
export async function deleteDocument(userId: string, id: string) {
  const doc = await getDocument(userId, id);
  if (!doc) return { error: 'Document not found.' } as const;
  await db.delete(T).where(and(eq(T.id, id), eq(T.userId, userId)));
  await deleteFile(doc.storagePath);
  return { ok: true } as const;
}

/** File bytes for the owner only. */
export async function readOwnDocumentFile(userId: string, id: string) {
  const doc = await getDocument(userId, id);
  if (!doc) return null;
  return { doc, data: await getFile(doc.storagePath) };
}
