// OPTIONAL: fills an EMPTY database with sample content so you can see the site working.
// Adds the course catalogue plus sample jobs and a testimonial (employers and testimonial are invented; delete before launch).
// It never adds institutes: add your real institutes in the admin panel.
//   npm run seed-demo
import './env';
import { count } from 'drizzle-orm';
import { db, schema } from '../src/db';

const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=72`;

async function main() {
  const [{ n }] = await db.select({ n: count() }).from(schema.courseTypes);
  if (n > 0) { console.log('Database already has courses; demo data not added.'); return; }

  await db.insert(schema.courseTypes).values([
    { slug: 'dns', title: 'Diploma in Nautical Science', code: 'DNS', category: 'Pre-sea · Deck', summary: 'Pre-sea deck cadet programme (DNS)', duration: '1 year', imageUrl: u('photo-1568347877321-f8935c7dc5a3'), tag: 'High demand', demand: 5, featured: true, sortOrder: 1 },
    { slug: 'gme', title: 'Graduate in Marine Engineering', code: 'GME', category: 'Pre-sea · Engine', summary: 'Engine-room officer pathway (GME)', duration: '1 year', imageUrl: u('photo-1660543228631-3f2341090afe'), tag: 'Trending', demand: 4, featured: true, sortOrder: 2 },
    { slug: 'bst', title: 'STCW Basic Safety Training', code: 'BST', category: 'STCW short course', summary: 'Mandatory pre-joining safety course (BST)', duration: '6 days', imageUrl: u('photo-1622222754849-f56e440a18ef'), tag: 'High demand', demand: 5, featured: true, sortOrder: 3 },
    { slug: 'aff', title: 'Advanced Fire Fighting', code: 'AFF', category: 'STCW short course', summary: 'STCW A-VI/3 course for officers and ratings', duration: '5 days', imageUrl: u('photo-1576707995936-a6cffe26ef7b'), demand: 3, featured: true, sortOrder: 4 },
  ]);
  // No institutes are added: add real institutes, their courses, fees and batches in the admin panel.

  await db.insert(schema.jobs).values([
    { slug: 'sample-chief-officer-ahts', title: 'Chief Officer · AHTS', sector: 'OFFSHORE', company: 'Arabian Sea Offshore Services (sample)', companyShort: 'AS', verified: true, location: 'Mumbai High field · crew change Mumbai', vessel: 'AHTS', flag: 'India', rotation: '28 days on / 28 off', contractType: 'Rotational', salary: 'USD 4,800 – 5,600 / month', certificates: ['COC Chief Mate', 'STCW', 'BOSIET'], urgent: true, featured: true },
    { slug: 'sample-marine-superintendent', title: 'Marine Superintendent (Tankers)', sector: 'ONSHORE', company: 'Pioneer Ship Management (sample)', companyShort: 'PS', companyColor: '#1D3F63', verified: true, location: 'Mumbai · Head office', vessel: 'Tanker', flag: 'Panama', rotation: 'Monday – Friday', contractType: 'Full-time', salary: '₹ 32 – 42 LPA', certificates: ['Master / Chief Engineer COC'] },
  ]);

  await db.insert(schema.testimonials).values([
    { name: 'Sample Student', role: 'DNS aspirant, Pune', text: 'Sample testimonial: replace with real, consented feedback from your students.', sortOrder: 1 },
  ]);
  console.log('Demo content added. Sample jobs and testimonial are invented; no institutes were added: edit or delete it in the admin panel.');
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
