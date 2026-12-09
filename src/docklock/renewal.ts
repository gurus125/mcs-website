// Which course renews a wallet document. Pure rules, unit tested in tests/renewal.test.ts.
// Only certificates with a clear renewal course are matched. Everything else returns null: no suggestion is
// better than a wrong one.

export type CatalogCourse = { slug: string; title: string; code: string };

export type Renewal = {
  /** Stable key: AFF, FPFF, PSCRB, PST, MFA, MC, COC-DECK, COC-ENGINE or COC. */
  family: string;
  /** What the seafarer needs, in plain words. Shown when the catalogue lists no single matching course. */
  need: string;
  /** Catalogue courses that renew the document. Empty when none is listed yet. */
  courses: CatalogCourse[];
  /** More than one course can apply (COC revalidation), so staff confirm which one before payment. */
  confirm: boolean;
};

/** Document types renewed at an office, embassy or doctor, never by a course. */
const NOT_BY_COURSE = ["cdc / seaman's book", 'passport', 'indos certificate', 'medical certificate', 'visa and travel documents', 'educational documents'];

/**
 * STCW certificates that are kept valid by a refresher course. `doc` recognises the wallet document by its name,
 * `course` recognises the refresher in the catalogue (by code or title, so "PST Ref" and "R-PST" both work).
 * Order matters: "advanced fire fighting" is tried before FPFF.
 */
const REFRESHERS: { family: string; need: string; doc: RegExp; course: RegExp }[] = [
  { family: 'AFF', need: 'Refresher Training in Advanced Fire Fighting', doc: /\baff\b|\badv(?:anced?|\.)?\s*(?:training\s+in\s+)?fire[\s-]*fighting/i, course: /\baff\b|advanced.*fire[\s-]*fighting/i },
  { family: 'FPFF', need: 'Refresher Training in Fire Prevention and Fire Fighting (FPFF)', doc: /\bfpff\b|fire\s+prevention|basic\s+fire[\s-]*fighting/i, course: /\bfpff\b|fire\s+prevention/i },
  { family: 'PSCRB', need: 'Refresher Training in Survival Craft and Rescue Boats (PSCRB)', doc: /\bpscrb\b|survival\s+craft/i, course: /\bpscrb\b|survival\s+craft/i },
  { family: 'PST', need: 'Refresher Training in Personal Survival Techniques (PST)', doc: /\bpst\b|personal\s+survival/i, course: /\bpst\b|personal\s+survival/i },
  { family: 'MFA', need: 'Refresher Training in Medical First Aid', doc: /\bmfa\b|medical\s+first[\s-]*aid/i, course: /\bmfa\b|medical\s+first[\s-]*aid/i },
  { family: 'MC', need: 'Refresher Training in Medical Care', doc: /\bmedical\s+care\b/i, course: /\bmedical\s+care\b/i },
];

const COC_DOC = /\bcoc\b|certificate\s+of\s+competenc/i;
const REVALIDATION = /revalidation|refresher\s+and\s+updating/i;
const DECK = /\b(?:deck|nautical|navigat\w*|masters?|mates?|nwko)\b/i;
const ENGINE = /\b(?:engineers?|engine|meo)\b/i;
const ETO = /\beto\b|electro[\s-]*technical|electrical/i;

/**
 * The course that renews `doc`, or null when there is no clear one.
 * `department` is the seafarer's profile department (DECK / ENGINE), used only when a COC's name does not say.
 * `catalogue` is the list of courses institutes currently offer.
 */
export function renewalFor(doc: { name: string; category: string }, department: string | null | undefined, catalogue: CatalogCourse[]): Renewal | null {
  const category = doc.category.trim().toLowerCase();
  if (NOT_BY_COURSE.includes(category)) return null;
  const text = (c: CatalogCourse) => `${c.code} ${c.title}`;

  const r = REFRESHERS.find((x) => x.doc.test(doc.name));
  if (r) return { family: r.family, need: r.need, courses: catalogue.filter((c) => /refresh/i.test(text(c)) && r.course.test(text(c))), confirm: false };

  if (category === 'coc' || COC_DOC.test(doc.name)) {
    if (ETO.test(doc.name)) return null; // the revalidation courses listed are for deck officers and engineers
    const side = DECK.test(doc.name) ? 'DECK' : ENGINE.test(doc.name) ? 'ENGINE' : department === 'DECK' || department === 'ENGINE' ? department : null;
    const all = catalogue.filter((c) => REVALIDATION.test(c.title));
    return {
      family: side ? `COC-${side}` : 'COC',
      need: side === 'DECK' ? 'COC revalidation course for deck officers' : side === 'ENGINE' ? 'COC revalidation course for engineers' : 'COC revalidation course',
      courses: side === 'DECK' ? all.filter((c) => DECK.test(c.title)) : side === 'ENGINE' ? all.filter((c) => ENGINE.test(c.title)) : all,
      confirm: true,
    };
  }
  return null;
}

/** Wording shared by the wallet pages and the reminder email. `openDates` = upcoming batches with seats left. */
export function renewalWording(r: Renewal, openDates: number): { title: string; cta: string; note: string | null } {
  const title = r.courses.length === 1 && !r.confirm ? r.courses[0].title : r.need;
  if (openDates === 0) return { title, cta: 'Ask for dates', note: 'No dates are listed for this yet. Tell us and we will find you a seat.' };
  if (r.confirm) return { title, cta: 'See course dates', note: 'Which course you need depends on your certificate and sea service. We confirm it with you before you pay.' };
  return { title, cta: 'Book refresher', note: null };
}

/** A renewal suggestion ready to show: wording, where the button goes, and the next batch with seats. */
export type RenewalOffer = Renewal & {
  title: string; cta: string; note: string | null;
  /** Site-relative link: the batch calendar when dates are open, otherwise a course enquiry. */
  href: string;
  next: { date: Date; city: string } | null;
  /** Upcoming batches with seats left. */
  dates: number;
};

export const fmtBatchDay = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

/** "Next batch 9 Jan 2027 in Kolkata · 3 dates", or '' when nothing is open. */
export function nextBatchText(o: Pick<RenewalOffer, 'next' | 'dates'>) {
  if (!o.next) return '';
  return `Next batch ${fmtBatchDay(o.next.date)} in ${o.next.city}${o.dates > 1 ? ` · ${o.dates} dates` : ''}`;
}
