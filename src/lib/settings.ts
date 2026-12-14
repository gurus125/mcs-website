import 'server-only';
import { db, schema } from '@/db';

const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=2000&q=72`;

/** Every editable site setting, with its label and default. Photos default to free Unsplash images. */
export const SETTING_FIELDS = [
  { key: 'logo_image', label: 'Company logo (optional)', hint: 'Shown on the dark navy header and footer, so upload a white or light version: a wide PNG with a transparent background. Leave empty to use the built-in ship’s-wheel mark.', kind: 'image', def: '' },
  { key: 'hero_image', label: 'Homepage hero photo', kind: 'image', def: u('photo-1605745341112-85968b19335b') },
  { key: 'cat_courses_image', label: 'Category card: Marine Courses', kind: 'image', def: u('photo-1614260609501-2d7cf4cab907') },
  { key: 'cat_jobs_image', label: 'Category card: Maritime Jobs', kind: 'image', def: u('photo-1633829131104-e2134f75c6e5') },
  { key: 'cat_registration_image', label: 'Category card: Ship Registration', kind: 'image', def: u('photo-1518527989017-5baca7a58d3c') },
  { key: 'registration_image', label: 'Ship registration band photo', kind: 'image', def: u('photo-1602475827026-f2dbb24abcd7') },
  { key: 'cta_image', label: 'Bottom call-to-action photo', kind: 'image', def: u('photo-1779300007649-47455e3a7746') },
  { key: 'alert_emails', label: 'Email new enquiries to (comma separated; needs email set up)', kind: 'text', def: '' },
  { key: 'contact_phone', label: 'Phone number', kind: 'text', def: '' },
  { key: 'contact_whatsapp', label: 'WhatsApp number (with country code, digits only)', kind: 'text', def: '' },
  { key: 'contact_email', label: 'Contact email', kind: 'text', def: '' },
  { key: 'contact_address', label: 'Office address', kind: 'textarea', def: '' },
  { key: 'social_instagram', label: 'Instagram URL', kind: 'text', def: '' },
  { key: 'social_linkedin', label: 'LinkedIn URL', kind: 'text', def: '' },
  { key: 'social_youtube', label: 'YouTube URL', kind: 'text', def: '' },
  { key: 'social_twitter', label: 'X (Twitter) URL', kind: 'text', def: '' },
  { key: 'photo_credits', label: 'Photo credits line (footer)', kind: 'text', def: 'Default photos: Unsplash (Ian Taylor, Yunsik Noh, Arvind Vallabh, Shaah Shahidh, Matthew Cassidy, Polina Kuzovkova).' },
] as const;

export type SettingKey = (typeof SETTING_FIELDS)[number]['key'];
export type Settings = Record<SettingKey, string>;

export async function getSettings(): Promise<Settings> {
  const rows = await db.select().from(schema.settings);
  const saved = new Map(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(SETTING_FIELDS.map((f) => [f.key, f.kind === 'image' ? saved.get(f.key) || f.def : saved.get(f.key) ?? f.def])) as Settings;
}
