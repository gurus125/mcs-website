// Marine Consultancy Services — database schema (Drizzle ORM, SQLite / libSQL).
import { sql, relations } from 'drizzle-orm';
import { sqliteTable, text, integer, real, uniqueIndex, index } from 'drizzle-orm/sqlite-core';
import { BOOKING_SOURCE, BOOKING_STATUS } from '../lib/booking';
import { INSTITUTE_REPLY, PARTNER_STATUS, type PartnerApplication } from '../lib/partnerRules';

const id = () => text('id').primaryKey().$defaultFn(() => crypto.randomUUID());
const created = () => integer('created_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`);
const updated = () => integer('updated_at', { mode: 'timestamp' }).notNull().default(sql`(unixepoch())`).$onUpdate(() => new Date());
const bool = (name: string, def = false) => integer(name, { mode: 'boolean' }).notNull().default(def);

export const users = sqliteTable('users', {
  id: id(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text('role', { enum: ['ADMIN', 'STAFF'] }).notNull().default('STAFF'),
  active: bool('active', true),
  lastLoginAt: integer('last_login_at', { mode: 'timestamp' }),
  createdAt: created(),
  updatedAt: updated(),
});

/** A course in the catalogue (DNS, GME, BST…). Institutes offer it through `offerings`. */
export const courseTypes = sqliteTable('course_types', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  code: text('code').notNull(),
  category: text('category').notNull(),
  summary: text('summary').notNull(),
  duration: text('duration').notNull(),
  imageUrl: text('image_url'),
  tag: text('tag'),
  demand: integer('demand').notNull().default(3),
  featured: bool('featured'),
  published: bool('published', true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdBy: text('created_by'),
  updatedBy: text('updated_by'),
  createdAt: created(),
  updatedAt: updated(),
});

export const institutes = sqliteTable('institutes', {
  id: id(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  color: text('color').notNull().default('#066A90'),
  logoUrl: text('logo_url'),
  coverUrl: text('cover_url'),
  city: text('city').notNull(),
  state: text('state').notNull(),
  address: text('address'),
  about: text('about'),
  established: integer('established'),
  phone: text('phone'),
  email: text('email'),
  website: text('website'),
  /** DG Shipping (DGMA) Maritime Training Institute number, e.g. 303008. */
  mtiNumber: text('mti_number'),
  /** Where the public details came from, shown on the profile. */
  sourceNote: text('source_note'),
  checkedAt: integer('checked_at', { mode: 'timestamp' }),
  facilities: text('facilities', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  verified: bool('verified'),
  rating: real('rating'),
  reviewCount: integer('review_count').notNull().default(0),
  featured: bool('featured'),
  published: bool('published', true),
  createdBy: text('created_by'),
  updatedBy: text('updated_by'),
  createdAt: created(),
  updatedAt: updated(),
});

/** One institute's version of a catalogue course: fee, eligibility and batches. */
export const offerings = sqliteTable('offerings', {
  id: id(),
  courseTypeId: text('course_type_id').notNull().references(() => courseTypes.id, { onDelete: 'cascade' }),
  instituteId: text('institute_id').notNull().references(() => institutes.id, { onDelete: 'cascade' }),
  /** null = fee on request (never guessed). */
  fee: integer('fee'),
  feeNote: text('fee_note'),
  /** Where a published fee came from, e.g. "senseamarine.com, 19 Nov 2026". */
  feeSource: text('fee_source'),
  mode: text('mode'),
  eligibility: text('eligibility'),
  accreditation: text('accreditation'),
  description: text('description'),
  published: bool('published', true),
  createdBy: text('created_by'),
  updatedBy: text('updated_by'),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => ({ u: uniqueIndex('offering_type_institute').on(t.courseTypeId, t.instituteId) }));

export const batches = sqliteTable('batches', {
  id: id(),
  offeringId: text('offering_id').notNull().references(() => offerings.id, { onDelete: 'cascade' }),
  startDate: integer('start_date', { mode: 'timestamp' }).notNull(),
  seatsTotal: integer('seats_total').notNull(),
  seatsLeft: integer('seats_left').notNull(),
  note: text('note'),
  createdAt: created(),
}, (t) => ({ i: index('batch_offering').on(t.offeringId) }));

export const jobs = sqliteTable('jobs', {
  id: id(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  sector: text('sector', { enum: ['OFFSHORE', 'ONSHORE'] }).notNull(),
  company: text('company').notNull(),
  companyShort: text('company_short').notNull(),
  companyColor: text('company_color').notNull().default('#066A90'),
  companyLogoUrl: text('company_logo_url'),
  verified: bool('verified'),
  location: text('location').notNull(),
  vessel: text('vessel'),
  flag: text('flag'),
  rotation: text('rotation'),
  contractType: text('contract_type'),
  salary: text('salary'),
  certificates: text('certificates', { mode: 'json' }).$type<string[]>().notNull().default(sql`'[]'`),
  description: text('description'),
  urgent: bool('urgent'),
  featured: bool('featured'),
  published: bool('published', true),
  closesAt: integer('closes_at', { mode: 'timestamp' }),
  createdBy: text('created_by'),
  updatedBy: text('updated_by'),
  createdAt: created(),
  updatedAt: updated(),
});

export const testimonials = sqliteTable('testimonials', {
  id: id(),
  name: text('name').notNull(),
  role: text('role').notNull(),
  text: text('text').notNull(),
  rating: integer('rating').notNull().default(5),
  photoUrl: text('photo_url'),
  published: bool('published', true),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: created(),
  updatedAt: updated(),
});

/** Course enquiries, job applications, ship registration requests and general contact. */
export const enquiries = sqliteTable('enquiries', {
  id: id(),
  type: text('type', { enum: ['COURSE', 'JOB', 'REGISTRATION', 'GENERAL'] }).notNull(),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  message: text('message'),
  details: text('details', { mode: 'json' }).$type<Record<string, string>>().notNull().default(sql`'{}'`),
  offeringId: text('offering_id').references(() => offerings.id, { onDelete: 'set null' }),
  courseTypeId: text('course_type_id').references(() => courseTypes.id, { onDelete: 'set null' }),
  jobId: text('job_id').references(() => jobs.id, { onDelete: 'set null' }),
  status: text('status', { enum: ['NEW', 'CONTACTED', 'CLOSED'] }).notNull().default('NEW'),
  notes: text('notes'),
  assignedToId: text('assigned_to_id').references(() => users.id, { onDelete: 'set null' }),
  /** Private CV/attachment (job applications). Stored outside the public folder; staff-only download. */
  attachmentPath: text('attachment_path'),
  attachmentName: text('attachment_name'),
  attachmentMime: text('attachment_mime'),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => ({ i: index('enquiry_status').on(t.status) }));

/** A seat request for one batch. Course, institute, date and fee are copied in so the record survives later edits. */
export const bookings = sqliteTable('bookings', {
  id: id(),
  /** Short code the seafarer can quote on the phone or WhatsApp, e.g. MCS-7KQ2MX. */
  ref: text('ref').notNull().unique(),
  batchId: text('batch_id').references(() => batches.id, { onDelete: 'set null' }),
  offeringId: text('offering_id').references(() => offerings.id, { onDelete: 'set null' }),
  courseTitle: text('course_title').notNull(),
  courseCode: text('course_code').notNull(),
  instituteName: text('institute_name').notNull(),
  instituteCity: text('institute_city').notNull(),
  batchDate: integer('batch_date', { mode: 'timestamp' }).notNull(),
  /** Fee shown when the seat was requested; staff can correct it. null = fee on request. */
  fee: integer('fee'),
  name: text('name').notNull(),
  phone: text('phone').notNull(),
  email: text('email'),
  rank: text('rank'),
  message: text('message'),
  status: text('status', { enum: BOOKING_STATUS }).notNull().default('REQUESTED'),
  /** WEBSITE, or DOCKLOCK / REMINDER when the seafarer came from the wallet or an expiry reminder email. */
  source: text('source', { enum: BOOKING_SOURCE }).notNull().default('WEBSITE'),
  /** The institute's answer from its partner portal: it holds a seat, or the batch is full. null = not answered there. */
  instituteReply: text('institute_reply', { enum: INSTITUTE_REPLY }),
  instituteReplyAt: integer('institute_reply_at', { mode: 'timestamp' }),
  amountPaid: integer('amount_paid'),
  commission: integer('commission'),
  notes: text('notes'),
  assignedToId: text('assigned_to_id').references(() => users.id, { onDelete: 'set null' }),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => ({ s: index('booking_status').on(t.status), b: index('booking_batch').on(t.batchId) }));

export const institutePhotos = sqliteTable('institute_photos', {
  id: id(),
  instituteId: text('institute_id').notNull().references(() => institutes.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  caption: text('caption'),
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: created(),
}, (t) => ({ i: index('institute_photos_inst').on(t.instituteId) }));

/** Student reviews. Only APPROVED reviews are shown and counted in an institute's rating. */
export const reviews = sqliteTable('reviews', {
  id: id(),
  instituteId: text('institute_id').notNull().references(() => institutes.id, { onDelete: 'cascade' }),
  courseTypeId: text('course_type_id').references(() => courseTypes.id, { onDelete: 'set null' }),
  name: text('name').notNull(),
  email: text('email'), // private, for staff follow-up only
  rating: integer('rating').notNull(),
  title: text('title'),
  body: text('body').notNull(),
  status: text('status', { enum: ['PENDING', 'APPROVED', 'REJECTED'] }).notNull().default('PENDING'),
  moderatedBy: text('moderated_by'),
  moderatedAt: integer('moderated_at', { mode: 'timestamp' }),
  createdAt: created(),
}, (t) => ({ i: index('reviews_inst_status').on(t.instituteId, t.status) }));

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  updatedBy: text('updated_by'),
  updatedAt: updated(),
});

/* ───────── Institute partner portal ─────────
   Institutes register at /partners/register. Staff approve each one before it can change anything public.
   Separate from staff `users` and DockLock accounts; every portal query is scoped to the account's institute. */
export const partnerAccounts = sqliteTable('partner_accounts', {
  id: id(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  /** The person who registered, e.g. the admissions officer. */
  name: text('name').notNull(),
  designation: text('designation'),
  phone: text('phone').notNull(),
  status: text('status', { enum: PARTNER_STATUS }).notNull().default('PENDING'),
  /** The institute this account manages. Set by staff on approval. */
  instituteId: text('institute_id').references(() => institutes.id, { onDelete: 'set null' }),
  /** A listing that already had the MTI number given at registration. Staff confirm it before linking. */
  claimInstituteId: text('claim_institute_id').references(() => institutes.id, { onDelete: 'set null' }),
  /** Exactly what was submitted on the registration form. */
  application: text('application', { mode: 'json' }).$type<PartnerApplication>().notNull(),
  /** Shown to the institute when an application is not approved. */
  staffNote: text('staff_note'),
  reviewedBy: text('reviewed_by'),
  reviewedAt: integer('reviewed_at', { mode: 'timestamp' }),
  lastLoginAt: integer('last_login_at', { mode: 'timestamp' }),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => ({ i: index('partner_institute').on(t.instituteId), s: index('partner_status').on(t.status) }));

/** Portal sign-ins: random token in an httpOnly cookie, only its SHA-256 hash stored. */
export const partnerSessions = sqliteTable('partner_sessions', {
  id: id(),
  accountId: text('account_id').notNull().references(() => partnerAccounts.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: created(),
}, (t) => ({ a: index('partner_sessions_account').on(t.accountId) }));

/** "Forgot password" links for partner accounts: single use, 1 hour, only the SHA-256 hash is stored. */
export const partnerPasswordResets = sqliteTable('partner_password_resets', {
  id: id(),
  accountId: text('account_id').notNull().references(() => partnerAccounts.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  usedAt: integer('used_at', { mode: 'timestamp' }),
  createdAt: created(),
}, (t) => ({ a: index('partner_resets_account').on(t.accountId) }));

export const courseTypesRelations = relations(courseTypes, ({ many }) => ({ offerings: many(offerings) }));
export const institutesRelations = relations(institutes, ({ many }) => ({ offerings: many(offerings), partners: many(partnerAccounts) }));
export const partnerAccountsRelations = relations(partnerAccounts, ({ one }) => ({ institute: one(institutes, { fields: [partnerAccounts.instituteId], references: [institutes.id] }) }));
export const offeringsRelations = relations(offerings, ({ one, many }) => ({
  courseType: one(courseTypes, { fields: [offerings.courseTypeId], references: [courseTypes.id] }),
  institute: one(institutes, { fields: [offerings.instituteId], references: [institutes.id] }),
  batches: many(batches),
}));
export const batchesRelations = relations(batches, ({ one }) => ({ offering: one(offerings, { fields: [batches.offeringId], references: [offerings.id] }) }));
export const enquiriesRelations = relations(enquiries, ({ one }) => ({
  offering: one(offerings, { fields: [enquiries.offeringId], references: [offerings.id] }),
  courseType: one(courseTypes, { fields: [enquiries.courseTypeId], references: [courseTypes.id] }),
  job: one(jobs, { fields: [enquiries.jobId], references: [jobs.id] }),
  assignedTo: one(users, { fields: [enquiries.assignedToId], references: [users.id] }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  batch: one(batches, { fields: [bookings.batchId], references: [batches.id] }),
  offering: one(offerings, { fields: [bookings.offeringId], references: [offerings.id] }),
  assignedTo: one(users, { fields: [bookings.assignedToId], references: [users.id] }),
}));

export type User = typeof users.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type CourseType = typeof courseTypes.$inferSelect;
export type Institute = typeof institutes.$inferSelect;
export type Offering = typeof offerings.$inferSelect;
export type Batch = typeof batches.$inferSelect;
export type Job = typeof jobs.$inferSelect;
export type Testimonial = typeof testimonials.$inferSelect;
export type Enquiry = typeof enquiries.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type PartnerAccount = typeof partnerAccounts.$inferSelect;

/* ───────────────────────── DockLock: seafarer document wallet ─────────────────────────
   Separate from staff `users`. Every DockLock table carries user_id (directly or via its parent)
   and every query in src/docklock/server is scoped to the signed-in seafarer's id.            */

export const dlUsers = sqliteTable('dl_users', {
  id: id(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  emailVerifiedAt: integer('email_verified_at', { mode: 'timestamp' }),
  createdAt: created(),
  updatedAt: updated(),
});

export const dlProfiles = sqliteTable('dl_profiles', {
  userId: text('user_id').primaryKey().references(() => dlUsers.id, { onDelete: 'cascade' }),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  rank: text('rank'),
  department: text('department', { enum: ['DECK', 'ENGINE', 'OTHER'] }),
  avatarPath: text('avatar_path'), // private storage key, never sent to the browser
  expiryWarningDays: integer('expiry_warning_days').notNull().default(90),
  reminderEmails: bool('reminder_emails', true),
  onboardedAt: integer('onboarded_at', { mode: 'timestamp' }),
  createdAt: created(),
  updatedAt: updated(),
});

/** Server-side sessions: only a SHA-256 hash of the cookie token is stored, so sessions can be revoked instantly. */
export const dlSessions = sqliteTable('dl_sessions', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  createdAt: created(),
}, (t) => ({ u: index('dl_sessions_user').on(t.userId) }));

export const dlPasswordResets = sqliteTable('dl_password_resets', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  usedAt: integer('used_at', { mode: 'timestamp' }),
  createdAt: created(),
}, (t) => ({ u: index('dl_resets_user').on(t.userId) }));

/** Email confirmation links: single use, 24 hours, only the SHA-256 hash is stored. Each link is tied to the address it was sent to. */
export const dlEmailVerifications = sqliteTable('dl_email_verifications', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  email: text('email').notNull(),
  expiresAt: integer('expires_at', { mode: 'timestamp' }).notNull(),
  usedAt: integer('used_at', { mode: 'timestamp' }),
  createdAt: created(),
}, (t) => ({ u: index('dl_email_verifications_user').on(t.userId) }));

export const dlDocuments = sqliteTable('dl_documents', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  category: text('category').notNull(),
  documentNumber: text('document_number'),
  issuingAuthority: text('issuing_authority'),
  issueDate: text('issue_date'),   // YYYY-MM-DD (calendar date, no timezone)
  expiryDate: text('expiry_date'), // YYYY-MM-DD or null = no expiry provided
  notes: text('notes'),
  storagePath: text('storage_path').notNull(), // private storage key, never sent to the browser
  originalFilename: text('original_filename').notNull(),
  mimeType: text('mime_type').notNull(),
  fileSize: integer('file_size').notNull(),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => ({ u: index('dl_documents_user').on(t.userId), e: index('dl_documents_user_expiry').on(t.userId, t.expiryDate) }));

export const dlCustomCategories = sqliteTable('dl_custom_categories', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  createdAt: created(),
}, (t) => ({ u: uniqueIndex('dl_custom_categories_user_name').on(t.userId, t.name) }));

/** Share links: the raw token appears only in the URL given to the seafarer; the database keeps its SHA-256 hash. */
export const dlShareLinks = sqliteTable('dl_share_links', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  tokenHash: text('token_hash').notNull().unique(),
  tokenHint: text('token_hint').notNull(), // last 4 characters, to help the owner tell links apart
  /** The token encrypted with the server key (AES-256-GCM) so the owner can copy the link again. Useless without the key. */
  tokenEnc: text('token_enc'),
  purpose: text('purpose'),
  expiresAt: integer('expires_at', { mode: 'timestamp' }), // null = until revoked
  revokedAt: integer('revoked_at', { mode: 'timestamp' }),
  lastAccessedAt: integer('last_accessed_at', { mode: 'timestamp' }),
  createdAt: created(),
}, (t) => ({ u: index('dl_share_links_user').on(t.userId) }));

export const dlSharedDocuments = sqliteTable('dl_shared_documents', {
  id: id(),
  shareLinkId: text('share_link_id').notNull().references(() => dlShareLinks.id, { onDelete: 'cascade' }),
  documentId: text('document_id').notNull().references(() => dlDocuments.id, { onDelete: 'cascade' }),
  createdAt: created(),
}, (t) => ({ u: uniqueIndex('dl_shared_documents_pair').on(t.shareLinkId, t.documentId) }));

export const dlShareAccessLogs = sqliteTable('dl_share_access_logs', {
  id: id(),
  shareLinkId: text('share_link_id').notNull().references(() => dlShareLinks.id, { onDelete: 'cascade' }),
  eventType: text('event_type', { enum: ['VIEW', 'PREVIEW', 'DOWNLOAD', 'DOWNLOAD_ALL', 'DENIED'] }).notNull(),
  documentId: text('document_id'),
  metadata: text('metadata', { mode: 'json' }).$type<Record<string, string>>().notNull().default(sql`'{}'`), // non-sensitive only (e.g. device type)
  accessedAt: created(),
}, (t) => ({ s: index('dl_share_logs_link').on(t.shareLinkId) }));

export const dlCollections = sqliteTable('dl_collections', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  description: text('description'),
  createdAt: created(),
  updatedAt: updated(),
}, (t) => ({ u: index('dl_collections_user').on(t.userId) }));

export const dlCollectionDocuments = sqliteTable('dl_collection_documents', {
  id: id(),
  collectionId: text('collection_id').notNull().references(() => dlCollections.id, { onDelete: 'cascade' }),
  documentId: text('document_id').notNull().references(() => dlDocuments.id, { onDelete: 'cascade' }),
  createdAt: created(),
}, (t) => ({ u: uniqueIndex('dl_collection_documents_pair').on(t.collectionId, t.documentId) }));

export const dlChecklists = sqliteTable('dl_checklists', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  purpose: text('purpose'),
  createdAt: created(),
}, (t) => ({ u: index('dl_checklists_user').on(t.userId) }));

export const dlChecklistItems = sqliteTable('dl_checklist_items', {
  id: id(),
  checklistId: text('checklist_id').notNull().references(() => dlChecklists.id, { onDelete: 'cascade' }),
  documentCategory: text('document_category').notNull(),
  required: bool('required', true),
  createdAt: created(),
}, (t) => ({ u: uniqueIndex('dl_checklist_items_pair').on(t.checklistId, t.documentCategory) }));

/** One row per (document, reminder type, expiry date): the unique index stops duplicate reminder emails. */
export const dlNotifications = sqliteTable('dl_notifications', {
  id: id(),
  userId: text('user_id').notNull().references(() => dlUsers.id, { onDelete: 'cascade' }),
  documentId: text('document_id').notNull().references(() => dlDocuments.id, { onDelete: 'cascade' }),
  notificationType: text('notification_type').notNull(), // e.g. EXPIRY_90D, EXPIRY_30D, EXPIRY_7D, EXPIRED
  expiryDate: text('expiry_date').notNull(),
  scheduledFor: text('scheduled_for').notNull(),
  sentAt: integer('sent_at', { mode: 'timestamp' }),
  attempts: integer('attempts').notNull().default(0),
  status: text('status', { enum: ['PENDING', 'SENT', 'SKIPPED', 'FAILED'] }).notNull().default('PENDING'),
  createdAt: created(),
}, (t) => ({ u: uniqueIndex('dl_notifications_once').on(t.documentId, t.notificationType, t.expiryDate), s: index('dl_notifications_user').on(t.userId) }));

export type DlProfile = typeof dlProfiles.$inferSelect;
export type DlDocument = typeof dlDocuments.$inferSelect;
export type DlShareLink = typeof dlShareLinks.$inferSelect;
