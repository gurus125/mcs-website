// Default course photos by category, used when staff have not uploaded one for a course. Pure.
const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=72`;

const SHIP = u('photo-1605745341112-85968b19335b'); // container ship under way
const BULKER = u('photo-1568347877321-f8935c7dc5a3'); // cargo ship at sea
const FIRE = u('photo-1576707995936-a6cffe26ef7b'); // fire-fighting training
const LIFEBOAT = u('photo-1622222754849-f56e440a18ef'); // lifeboat
const TANKER = u('photo-1518527989017-5baca7a58d3c'); // tanker from above
const ENGINE = u('photo-1660543228631-3f2341090afe'); // engine room
const BRIDGE = u('photo-1614260609501-2d7cf4cab907'); // container ship off the coast
const PORT = u('photo-1602475827026-f2dbb24abcd7'); // port cranes at dusk
const CRANE = u('photo-1779300007649-47455e3a7746'); // shipyard crane
const RIG = u('photo-1633829131104-e2134f75c6e5'); // offshore rig

const BY_WORD: [RegExp, string][] = [
  [/refresher|revalidation|advanced safety|fire/i, FIRE],
  [/basic safety|stcw basic|survival|passenger/i, LIFEBOAT],
  [/tanker|gas|chemical|oil/i, TANKER],
  [/engineering|engine/i, ENGINE],
  [/simulator|navigation|radar|ecdis/i, BRIDGE],
  [/gmdss|radio|offshore/i, RIG],
  [/security/i, PORT],
  [/trainer|assessor/i, CRANE],
  [/ratings|catering/i, PORT],
  [/competency|coc/i, BULKER],
  [/pre-sea|degree|diploma/i, SHIP],
];

/** The course's own photo, or a fitting default for its category. */
export function courseImage(imageUrl: string | null | undefined, category: string | null | undefined): string {
  if (imageUrl) return imageUrl;
  const hit = BY_WORD.find(([re]) => re.test(category ?? ''));
  return hit ? hit[1] : SHIP;
}
