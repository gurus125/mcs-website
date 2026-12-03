// DockLock — shared constants (safe to import from client and server).

export const DL_BASE = '/docklock';
export const DL_APP = '/docklock/app';

export const DEPARTMENTS = [['DECK', 'Deck'], ['ENGINE', 'Engine'], ['OTHER', 'Other']] as const;
export type Department = (typeof DEPARTMENTS)[number][0];

/** Starting categories. Users can also type their own; these are not a fixed list. */
export const DEFAULT_CATEGORIES = [
  'CDC / Seaman\'s Book', 'Passport', 'INDOS Certificate', 'COC', 'COP', 'STCW Certificates', 'Medical Certificate',
  'GMDSS Certificate', 'Course Certificates', 'Visa and Travel Documents', 'Educational Documents', 'Other',
] as const;

export const DEFAULT_EXPIRY_WARNING_DAYS = 90;
export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_AVATAR_BYTES = 3 * 1024 * 1024; // 3 MB
export const PASSWORD_MIN = 8;

/** App navigation. Sections appear only once they are actually built (`ready: true`). */
export const NAV = [
  { href: '/docklock/app', label: 'Dashboard', icon: 'dashboard', ready: true },
  { href: '/docklock/app/documents', label: 'My Documents', icon: 'documents', ready: true },
  { href: '/docklock/app/share', label: 'Share Documents', icon: 'share', ready: true },
  { href: '/docklock/app/collections', label: 'Collections', icon: 'collections', ready: true },
  { href: '/docklock/app/expiry', label: 'Expiry Tracker', icon: 'expiry', ready: true },
  { href: '/docklock/app/profile', label: 'My Profile', icon: 'profile', ready: true },
  { href: '/docklock/app/settings', label: 'Settings', icon: 'settings', ready: true },
] as const;

export const RANKS = [
  'Master', 'Chief Officer', 'Second Officer', 'Third Officer', 'Deck Cadet', 'Chief Engineer', 'Second Engineer', 'Third Engineer',
  'Fourth Engineer', 'Junior Engineer', 'Engine Cadet', 'Electro-Technical Officer', 'Bosun', 'AB', 'OS', 'Fitter', 'Oiler', 'Wiper', 'Chief Cook', 'GP Rating',
];
