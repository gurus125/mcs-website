// Checklist evaluation (pure, unit tested). A checklist item is a document type; it is satisfied by the
// best document of that type in the wallet.
import type { DocStatus } from './status';

export type ItemState = 'UPLOADED' | 'EXPIRING' | 'EXPIRED' | 'MISSING';
const RANK: Record<DocStatus, number> = { VALID: 4, NO_EXPIRY: 3, EXPIRING: 2, EXPIRED: 1 };

export function evaluateItem<T extends { category: string; status: DocStatus; expiryDate: string | null }>(category: string, docs: T[]) {
  const matches = docs.filter((d) => d.category.toLowerCase() === category.toLowerCase());
  if (matches.length === 0) return { state: 'MISSING' as ItemState, best: null as T | null, count: 0 };
  // Best = highest status; among equals, the one that stays valid longest.
  const best = [...matches].sort((a, b) => RANK[b.status] - RANK[a.status] || (b.expiryDate ?? '9999').localeCompare(a.expiryDate ?? '9999'))[0];
  const state: ItemState = best.status === 'EXPIRED' ? 'EXPIRED' : best.status === 'EXPIRING' ? 'EXPIRING' : 'UPLOADED';
  return { state, best, count: matches.length };
}

/** Starting suggestions only. Real requirements differ by course, institute, company and country. */
export const CHECKLIST_TEMPLATES: { name: string; purpose: string; items: string[] }[] = [
  { name: 'Course application', purpose: 'Course Admission', items: ['Passport', "CDC / Seaman's Book", 'INDOS Certificate', 'Medical Certificate', 'Course Certificates', 'Educational Documents'] },
  { name: 'Company joining', purpose: 'Company Joining', items: ['Passport', "CDC / Seaman's Book", 'INDOS Certificate', 'COC', 'STCW Certificates', 'Medical Certificate', 'Visa and Travel Documents'] },
  { name: 'Recruitment', purpose: 'Recruitment', items: ["CDC / Seaman's Book", 'Passport', 'COC', 'STCW Certificates', 'Course Certificates'] },
  { name: 'Visa application', purpose: 'Visa Application', items: ['Passport', "CDC / Seaman's Book", 'Visa and Travel Documents'] },
];
