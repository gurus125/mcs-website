import 'server-only';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, schema } from '@/db';
import { evaluateItem } from '../checklistRules';
import { listDocuments } from './documents';

const CL = schema.dlChecklists, CI = schema.dlChecklistItems;

export const checklistInput = z.object({
  name: z.string().trim().min(2, 'Give the checklist a name.').max(80, 'Name is too long.'),
  purpose: z.string().trim().max(80).optional().transform((v) => v || null),
  items: z.array(z.string().trim().min(2).max(60)).min(1, 'Add at least one document type.').max(40, 'A checklist can have up to 40 items.'),
});

export async function listChecklists(userId: string) {
  return db.select({ id: CL.id, name: CL.name, purpose: CL.purpose, createdAt: CL.createdAt, itemCount: sql<number>`(select count(*) from ${CI} where ${CI.checklistId} = ${CL.id})` })
    .from(CL).where(eq(CL.userId, userId)).orderBy(desc(CL.createdAt));
}

export async function saveChecklist(userId: string, id: string | null, input: z.infer<typeof checklistInput>) {
  const items = [...new Map(input.items.map((i) => [i.toLowerCase(), i])).values()];
  let cid = id;
  if (id) {
    const c = await db.query.dlChecklists.findFirst({ where: and(eq(CL.id, id), eq(CL.userId, userId)) });
    if (!c) return { error: 'Checklist not found.' } as const;
    await db.update(CL).set({ name: input.name, purpose: input.purpose }).where(eq(CL.id, id));
    await db.delete(CI).where(eq(CI.checklistId, id));
  } else {
    cid = (await db.insert(CL).values({ userId, name: input.name, purpose: input.purpose }).returning({ id: CL.id }))[0].id;
  }
  await db.insert(CI).values(items.map((documentCategory) => ({ checklistId: cid!, documentCategory, required: true })));
  return { id: cid! } as const;
}

export async function deleteChecklist(userId: string, id: string) {
  await db.delete(CL).where(and(eq(CL.id, id), eq(CL.userId, userId)));
}

/** The checklist with each item matched against the user's wallet. */
export async function evaluateChecklist(userId: string, id: string, warnDays: number) {
  if (!/^[0-9a-f-]{36}$/.test(id)) return null;
  const c = await db.query.dlChecklists.findFirst({ where: and(eq(CL.id, id), eq(CL.userId, userId)) });
  if (!c) return null;
  const items = await db.select().from(CI).where(eq(CI.checklistId, id)).orderBy(asc(CI.createdAt), asc(sql`rowid`));
  const docs = await listDocuments(userId, {}, warnDays);
  const rows = items.map((i) => ({ id: i.id, category: i.documentCategory, ...evaluateItem(i.documentCategory, docs) }));
  const summary = { UPLOADED: 0, EXPIRING: 0, EXPIRED: 0, MISSING: 0 };
  for (const r of rows) summary[r.state]++;
  return { checklist: c, rows, summary };
}
