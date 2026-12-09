// Run: npm test
// Uses the real course catalogue from imports/west-bengal.json, so a renamed course is caught here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renewalFor, renewalWording, type CatalogCourse } from '../src/docklock/renewal';
import { fromTag, sourceOf } from '../src/lib/booking';

const catalogue: CatalogCourse[] = JSON.parse(readFileSync('imports/west-bengal.json', 'utf8')).courses.map((c: CatalogCourse) => ({ slug: c.slug, title: c.title, code: c.code }));
const stcw = (name: string) => renewalFor({ name, category: 'STCW Certificates' }, null, catalogue);
const slugs = (name: string) => stcw(name)?.courses.map((c) => c.slug);

test('each STCW certificate maps to its own refresher course', () => {
  assert.deepEqual(slugs('AFF Certificate'), ['refresher-training-in-advanced-fire-fighting']);
  assert.deepEqual(slugs('Advanced Fire Fighting'), ['refresher-training-in-advanced-fire-fighting']);
  assert.deepEqual(slugs('Adv. Fire-Fighting 2022'), ['refresher-training-in-advanced-fire-fighting']);
  assert.deepEqual(slugs('FPFF'), ['refresher-training-in-fpff']);
  assert.deepEqual(slugs('Fire Prevention and Fire Fighting'), ['refresher-training-in-fpff']);
  assert.deepEqual(slugs('PST certificate'), ['refresher-training-in-pst']);
  assert.deepEqual(slugs('Personal Survival Techniques'), ['refresher-training-in-pst']);
  assert.deepEqual(slugs('PSCRB'), ['refresher-training-in-pscrb']);
  assert.deepEqual(slugs('Proficiency in Survival Craft and Rescue Boats'), ['refresher-training-in-pscrb']);
  assert.deepEqual(slugs('MFA'), ['refresher-training-in-medical-first-aid']);
  assert.deepEqual(slugs('Medical First Aid'), ['refresher-training-in-medical-first-aid']);
  assert.deepEqual(slugs('Medical Care'), ['refresher-training-in-medical-care']);
  assert.equal(stcw('aff refresher')?.family, 'AFF');
  assert.equal(stcw('PST')?.confirm, false);
});

test('no suggestion when there is no clear renewal course', () => {
  for (const name of ['Fire Fighting', 'EFA', 'PSSR', 'Basic Safety Training', 'ECDIS', 'Ship Security Officer', 'GMDSS GOC', 'STCW 2010', 'Fast Rescue Boat', 'Tanker endorsement']) {
    assert.equal(stcw(name), null, name);
  }
});

test('identity, travel, medical-fitness and education documents never get a course', () => {
  assert.equal(renewalFor({ name: 'Medical Certificate', category: 'Medical Certificate' }, 'DECK', catalogue), null);
  assert.equal(renewalFor({ name: 'Apollo Medical Care fitness', category: 'Medical Certificate' }, null, catalogue), null);
  assert.equal(renewalFor({ name: 'Indian Passport', category: 'Passport' }, null, catalogue), null);
  assert.equal(renewalFor({ name: 'CDC', category: "CDC / Seaman's Book" }, 'ENGINE', catalogue), null);
  assert.equal(renewalFor({ name: 'INDOS (PST batch)', category: 'INDOS Certificate' }, null, catalogue), null);
  assert.equal(renewalFor({ name: 'US C1/D visa', category: 'Visa and Travel Documents' }, null, catalogue), null);
  assert.equal(renewalFor({ name: 'Medical Certificate', category: 'Other' }, null, catalogue), null);
});

test('COC: revalidation courses for the right department, and a person confirms which', () => {
  const coc = (name: string, dept: string | null = null) => renewalFor({ name, category: 'COC' }, dept, catalogue)!;
  const deck = ['refresher-and-updating-training-for-masters-and-deck-officers-management-level', 'refresher-and-updating-training-for-nautical-officers', 'revalidation-training-for-masters-and-deck-officers'];
  const engine = ['refresher-and-updating-training-for-engineers', 'refresher-and-updating-training-for-engineers-management-level', 'refresher-and-updating-training-for-engineers-operational-level'];
  const got = (r: { courses: CatalogCourse[] }) => r.courses.map((c) => c.slug).sort();

  assert.deepEqual(got(coc('COC Second Mate (FG)')), deck);
  assert.deepEqual(got(coc('Master FG')), deck);
  assert.deepEqual(got(coc('MEO Class II')), engine);
  assert.deepEqual(got(coc('Chief Engineer COC')), engine);
  assert.equal(coc('COC', 'ENGINE').family, 'COC-ENGINE');
  assert.deepEqual(got(coc('COC', 'DECK')), deck);
  assert.equal(coc('COC Second Mate', 'ENGINE').family, 'COC-DECK'); // the name wins over the profile
  assert.deepEqual(got(coc('COC')), [...deck, ...engine].sort()); // department unknown: show both
  assert.equal(coc('COC').confirm, true);
  assert.equal(renewalFor({ name: 'Certificate of Competency', category: 'Other' }, 'DECK', catalogue)?.family, 'COC-DECK');
  assert.equal(renewalFor({ name: 'ETO COC', category: 'COC' }, 'ENGINE', catalogue), null);
  // A refresher certificate filed under COC is still a refresher.
  assert.equal(renewalFor({ name: 'AFF', category: 'COC' }, null, catalogue)?.family, 'AFF');
});

test('other course codes are recognised, and a missing course still says what is needed', () => {
  const other = [{ slug: 'r-pst', code: 'R-PST', title: 'Refresher Course for Proficiency in Personal Survival Techniques' }, { slug: 'pst', code: 'PST', title: 'Personal Survival Techniques' }, { slug: 'aug', code: 'Aug FPFF', title: 'Augmentation of FPFF' }];
  assert.deepEqual(renewalFor({ name: 'PST', category: 'Course Certificates' }, null, other)?.courses.map((c) => c.slug), ['r-pst']);
  const none = renewalFor({ name: 'FPFF', category: 'Course Certificates' }, null, other)!;
  assert.deepEqual(none.courses, []); // the full course and the augmentation are not refreshers
  assert.equal(none.need, 'Refresher Training in Fire Prevention and Fire Fighting (FPFF)');
  assert.deepEqual(renewalFor({ name: 'COC', category: 'COC' }, 'DECK', other)?.courses, []);
});

test('wording: book when dates are open, ask when they are not, confirm for a COC', () => {
  const pst = stcw('PST')!;
  assert.deepEqual(renewalWording(pst, 3), { title: 'Refresher Training in PST', cta: 'Book refresher', note: null });
  assert.equal(renewalWording(pst, 0).cta, 'Ask for dates');
  const coc = renewalFor({ name: 'COC', category: 'COC' }, 'DECK', catalogue)!;
  assert.equal(renewalWording(coc, 2).title, 'COC revalidation course for deck officers');
  assert.equal(renewalWording(coc, 2).cta, 'See course dates');
  assert.match(renewalWording(coc, 2).note!, /sea service/);
  assert.equal(renewalWording({ ...pst, courses: [] }, 0).title, 'Refresher Training in Personal Survival Techniques (PST)');
});

test('booking source: only the tags DockLock adds are accepted', () => {
  assert.equal(sourceOf('docklock'), 'DOCKLOCK');
  assert.equal(sourceOf('reminder'), 'REMINDER');
  for (const v of [undefined, null, '', 'REMINDER', 'admin', ['reminder']]) assert.equal(sourceOf(v), 'WEBSITE');
  assert.equal(fromTag('reminder'), 'reminder');
  assert.equal(fromTag('x'), undefined);
});
