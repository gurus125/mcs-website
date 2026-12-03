// Imports institutes and their approved courses from a reviewed JSON file (for example imports/west-bengal.json).
//   npm run import-institutes -- imports/west-bengal.json            (adds what is missing)
//   npm run import-institutes -- imports/west-bengal.json --dry-run  (only reports what it would add)
//
// Safe to run again: institutes are matched by DG Shipping MTI number and courses by name or code.
// Existing records are not overwritten, so edits made by staff in the admin panel are kept:
// it adds missing institutes, courses and course listings, fills in a fee only where a listing
// still has none ("Fee on request"), and applies a listed fix only while the field still holds the old value.
import './env';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { and, eq, isNull } from 'drizzle-orm';
import { db, schema } from '../src/db';

const Course = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/), title: z.string().min(2).max(150), code: z.string().min(1).max(30),
  category: z.string().min(2).max(80), duration: z.string().min(1).max(40), summary: z.string().min(5).max(300), featured: z.boolean().default(false),
});
const Offering = z.object({ course: z.string(), fee: z.number().int().positive().nullable().default(null), feeSource: z.string().max(200).nullable().default(null), feeNote: z.string().max(200).nullable().default(null) });
const Institute = z.object({
  mtiNumber: z.string().regex(/^\d{6}$/), name: z.string().min(2).max(150), shortName: z.string().min(1).max(3), color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  city: z.string().min(2).max(80), state: z.string().min(2).max(80), address: z.string().max(400).nullable(), phone: z.string().max(120).nullable(),
  email: z.string().max(200).nullable(), website: z.string().max(200).nullable(), sourceNote: z.string().max(300), checkedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  publish: z.boolean(), offerings: z.array(Offering),
});
const Fix = z.object({ mtiNumber: z.string().regex(/^\d{6}$/), field: z.enum(['website', 'phone', 'email', 'address', 'sourceNote']), ifCurrently: z.string().nullable(), setTo: z.string().max(400).nullable(), why: z.string().max(300) });
const File = z.object({ accreditation: z.string().max(200).optional(), courses: z.array(Course), institutes: z.array(Institute), fixes: z.array(Fix).default([]) });

const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
const norm = (s: string) => s.trim().toLowerCase();

async function main() {
  const file = process.argv[2];
  const dry = process.argv.includes('--dry-run');
  if (!file) throw new Error('Give the file to import, e.g.  npm run import-institutes -- imports/west-bengal.json');
  const data = File.parse(JSON.parse(readFileSync(file, 'utf8')));
  const by = `Import: ${file.split(/[\\/]/).pop()}`;
  const count = { coursesAdded: 0, coursesMatched: 0, institutesAdded: 0, institutesKept: 0, listingsAdded: 0, listingsKept: 0, feesFilled: 0, fixesApplied: 0 };

  await db.transaction(async (tx) => {
    // Courses: reuse an existing course with the same slug, name or code.
    const existing = await tx.select().from(schema.courseTypes);
    const courseId = new Map<string, string>();
    for (const c of data.courses) {
      const hit = existing.find((e) => e.slug === c.slug || norm(e.title) === norm(c.title) || norm(e.code) === norm(c.code));
      if (hit) { courseId.set(c.slug, hit.id); count.coursesMatched++; continue; }
      count.coursesAdded++;
      if (dry) { courseId.set(c.slug, `new:${c.slug}`); continue; }
      const [row] = await tx.insert(schema.courseTypes).values({ ...c, published: true, createdBy: by, updatedBy: by }).returning({ id: schema.courseTypes.id });
      courseId.set(c.slug, row.id);
    }

    const insts = await tx.select({ id: schema.institutes.id, slug: schema.institutes.slug, mti: schema.institutes.mtiNumber, name: schema.institutes.name }).from(schema.institutes);
    const slugs = new Set(insts.map((i) => i.slug));
    const existingOfferings = new Map((await tx.select({ id: schema.offerings.id, c: schema.offerings.courseTypeId, i: schema.offerings.instituteId, fee: schema.offerings.fee }).from(schema.offerings)).map((o) => [`${o.c}|${o.i}`, o]));
    const pairs = new Set(existingOfferings.keys());

    for (const i of data.institutes) {
      let inst = insts.find((x) => x.mti === i.mtiNumber);
      if (inst) count.institutesKept++;
      else {
        count.institutesAdded++;
        let slug = slugify(i.name);
        if (slugs.has(slug)) slug = slugify(`${i.name} ${i.city}`);
        if (slugs.has(slug)) slug = slugify(`${i.name} ${i.mtiNumber}`);
        slugs.add(slug);
        if (dry) inst = { id: `new:${i.mtiNumber}`, slug, mti: i.mtiNumber, name: i.name };
        else {
          const { offerings: _o, publish, checkedAt, ...fields } = i;
          const [row] = await tx.insert(schema.institutes).values({
            ...fields, slug, published: publish, verified: false, featured: false, facilities: [],
            checkedAt: new Date(checkedAt + 'T00:00:00Z'), createdBy: by, updatedBy: by,
          }).returning({ id: schema.institutes.id });
          inst = { id: row.id, slug, mti: i.mtiNumber, name: i.name };
        }
      }
      for (const o of i.offerings) {
        const cid = courseId.get(o.course);
        if (!cid) throw new Error(`${i.name}: course "${o.course}" is not in the file's course list.`);
        const key = `${cid}|${inst.id}`;
        if (pairs.has(key)) {
          count.listingsKept++;
          const ex = existingOfferings.get(key);
          // Fill a published fee only where the listing still shows "Fee on request"; never replace a fee staff entered.
          if (ex && ex.fee == null && o.fee != null) {
            count.feesFilled++;
            if (!dry) await tx.update(schema.offerings).set({ fee: o.fee, feeSource: o.feeSource, feeNote: o.feeNote, updatedBy: by }).where(and(eq(schema.offerings.id, ex.id), isNull(schema.offerings.fee)));
          }
          continue;
        }
        pairs.add(key);
        count.listingsAdded++;
        if (dry) continue;
        await tx.insert(schema.offerings).values({
          courseTypeId: cid, instituteId: inst.id, fee: o.fee, feeSource: o.fee == null ? null : o.feeSource, feeNote: o.fee == null ? null : o.feeNote,
          accreditation: data.accreditation ?? null, published: true, createdBy: by, updatedBy: by,
        });
      }
    }

    // Fixes: change a field only while it still holds the value the fix was written for.
    for (const f of data.fixes) {
      const [row] = await tx.select().from(schema.institutes).where(eq(schema.institutes.mtiNumber, f.mtiNumber));
      if (!row || (row[f.field] ?? null) !== f.ifCurrently) continue;
      count.fixesApplied++;
      console.log(`Fix for ${row.name}: ${f.field} → ${f.setTo ?? '(removed)'} (${f.why})`);
      if (!dry) await tx.update(schema.institutes).set({ [f.field]: f.setTo, updatedBy: by }).where(eq(schema.institutes.id, row.id));
    }
  });

  console.log(`${dry ? 'Dry run, nothing saved. Would add' : 'Added'}: ${count.institutesAdded} institutes, ${count.coursesAdded} courses, ${count.listingsAdded} course listings.`);
  console.log(`Already there (kept as they are): ${count.institutesKept} institutes, ${count.coursesMatched} courses, ${count.listingsKept} course listings.`);
  console.log(`${dry ? 'Would fill' : 'Filled'} ${count.feesFilled} fees that were "Fee on request"; ${count.fixesApplied} fixes ${dry ? 'to apply' : 'applied'}.`);
}
main().then(() => process.exit(0)).catch((e) => { console.error(e instanceof z.ZodError ? `The file has a problem: ${e.issues[0].path.join('.')}: ${e.issues[0].message}` : e.message ?? e); process.exit(1); });
