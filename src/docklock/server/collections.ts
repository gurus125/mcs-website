import 'server-only';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';

const C = schema.dlCollections, CD = schema.dlCollectionDocuments, D = schema.dlDocuments;

export const COLLECTION_SUGGESTIONS = ['Course Admission Pack', 'Company Joining Pack', 'Recruitment Documents', 'Visa Application Pack', 'General Documents'];

export const collectionInput = z.object({
  name: z.string().trim().min(2, 'Give the collection a name.').max(80, 'Name is too long.'),
  description: z.string().trim().max(300, 'Description is too long.').optional().transform((v) => v || null),
  documentIds: z.array(z.string().uuid()).max(100, 'A collection can hold up to 100 documents.'),
});

/** Collections are only references to documents; files are never copied. */
export async function listCollections(userId: string) {
  return db.select({ id: C.id, name: C.name, description: C.description, updatedAt: C.updatedAt, docCount: sql<number>`(select count(*) from ${CD} where ${CD.collectionId} = ${C.id})` })
    .from(C).where(eq(C.userId, userId)).orderBy(desc(C.updatedAt));
}

export async function getCollection(userId: string, id: string) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const c = await db.query.dlCollections.findFirst({ where: and(eq(C.id, id), eq(C.userId, userId)) });
  if (!c) return null;
  const docs = await db.select({ id: D.id, name: D.name, category: D.category, expiryDate: D.expiryDate })
    .from(CD).innerJoin(D, eq(D.id, CD.documentId)).where(and(eq(CD.collectionId, id), eq(D.userId, userId))).orderBy(asc(D.name));
  return { ...c, docs, documentIds: docs.map((d) => d.id) };
}

async function ownedIds(userId: string, ids: string[]) {
  if (ids.length === 0) return [];
  return (await db.select({ id: D.id }).from(D).where(and(eq(D.userId, userId), inArray(D.id, ids)))).map((r) => r.id);
}

export async function saveCollection(userId: string, id: string | null, input: z.infer<typeof collectionInput>) {
  const ids = [...new Set(input.documentIds)];
  const owned = await ownedIds(userId, ids);
  if (owned.length !== ids.length) return { error: 'Some selected documents were not found in your wallet.' } as const;
  let cid = id;
  if (id) {
    const c = await db.query.dlCollections.findFirst({ where: and(eq(C.id, id), eq(C.userId, userId)) });
    if (!c) return { error: 'Collection not found.' } as const;
    await db.update(C).set({ name: input.name, description: input.description }).where(and(eq(C.id, id), eq(C.userId, userId)));
    await db.delete(CD).where(eq(CD.collectionId, id));
  } else {
    cid = (await db.insert(C).values({ userId, name: input.name, description: input.description }).returning({ id: C.id }))[0].id;
  }
  if (owned.length) await db.insert(CD).values(owned.map((documentId) => ({ collectionId: cid!, documentId })));
  return { id: cid! } as const;
}

export async function deleteCollection(userId: string, id: string) {
  await db.delete(C).where(and(eq(C.id, id), eq(C.userId, userId))); // documents themselves are untouched
}
