# DockLock: seafarer document wallet

DockLock lives inside the Marine Consultancy Services website at `/docklock`. It reuses the site's stack
(Next.js 14 App Router, TypeScript, Tailwind, Drizzle ORM on SQLite/libSQL) instead of Supabase.

## Architecture

| Layer | Where | Notes |
| --- | --- | --- |
| Pages & UI | `src/app/docklock/**`, `src/docklock/ui/**` | Own colour palette (`dl-*` in `tailwind.config.ts`), separate from the main site. |
| Business logic | `src/docklock/server/**` | All database and file access. Every function takes the seafarer id from the server session, never from the browser. |
| Pure rules | `src/docklock/status.ts`, `src/docklock/config.ts` | Expiry status, categories, navigation. Unit tested in `tests/`. |
| Database | `src/db/schema.ts` (tables `dl_*`), migration `drizzle/0001_docklock.sql` | Separate from staff `users`. Foreign keys with ON DELETE CASCADE. |
| Files | `PRIVATE_STORAGE_DIR` (default `./private-storage`) | Outside the public folder. Served only by route handlers after an ownership or share-token check. |

### Why no Row Level Security
RLS is a PostgreSQL feature; this stack uses SQLite. Isolation is enforced in one place instead:
- The browser never sends a user id. `requireSeafarer()` resolves it from a server-side session.
- Every query in `src/docklock/server` filters by that user id (documents are looked up by `id AND user_id`).
- Files are addressed by document id; storage paths never leave the server.
- If the project later moves to PostgreSQL/Supabase, the same rules can additionally be expressed as RLS policies.

### Sessions and passwords
- Sessions are random 256-bit tokens in an httpOnly, SameSite=Lax, Secure (production) cookie. Only the SHA-256 hash is stored (`dl_sessions`), so logout, password change and reset revoke sessions immediately.
- Passwords: bcrypt (cost 12), minimum 8 characters. Login responses don't reveal whether an email exists (constant bcrypt work).
- Password reset: single-use, 1-hour token, hash stored; all sessions are revoked when it is used. Links are built from `APP_URL`, never from the request's Host header.
- Rate limits (in memory, per server process): sign-up, login, reset and account-deletion.

### Schema decisions (beyond the brief)
- `dl_sessions`, `dl_password_resets`: needed because auth is self-hosted.
- `dl_documents.original_filename`: so downloads keep a sensible name; `storage_path` is never exposed.
- `dl_custom_categories`: user-defined document types (categories are free text; the 12 defaults are suggestions).
- `dl_share_links.token_hint`: last 4 characters of the token so owners can tell links apart, since the full token is not stored.
- `dl_share_access_logs.document_id` + event types (`VIEW`, `PREVIEW`, `DOWNLOAD`, `DOWNLOAD_ALL`, `DENIED`); metadata holds non-sensitive data only.
- `dl_notifications` has a unique index on (document, reminder type, expiry date) so the same reminder can never be sent twice, while a renewed document (new expiry date) gets fresh reminders.
- Dates without time (issue/expiry) are stored as `YYYY-MM-DD` text and compared using `DOCKLOCK_TIMEZONE` (default Asia/Kolkata), so a certificate doesn't "expire" early because of UTC.

## Configuration (`.env`)
| Variable | Needed | Purpose |
| --- | --- | --- |
| `APP_URL` | Production | Public site address used in reset and share links. |
| `PRIVATE_STORAGE_DIR` | Optional | Folder for private documents (default `./private-storage`). Back it up with `data/`. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional | Enables password-reset and reminder emails via Resend. Without them: in development the reset link prints in the terminal; in production the site says reset by email isn't set up. |
| `DOCKLOCK_TIMEZONE` | Optional | Defines "today" for expiry (default Asia/Kolkata). |
| `CRON_SECRET` | For reminders | Protects the daily reminder trigger. |
| `SHARE_LINK_SECRET` | Optional | Key for re-copyable share links (defaults to `AUTH_SECRET`). Changing it keeps old links working but they can no longer be copied again. |
| `INSECURE_COOKIES=1` | Testing only | Allows sign-in over plain http in production mode. Never use on a live site. |

### Document files (Phase 2)
- Upload limit 10 MB; type decided from the file's first bytes (PDF, JPEG, PNG only), never from its name.
- Files are served by `/docklock-files/doc/<id>` only to their owner; anyone else (including signed-out visitors) gets the same 404 as a missing file.
- Responses are `private, no-store`, `nosniff`, may only be framed by this site (for the PDF preview), and keep the original filename for downloads.
- Replacing a file deletes the old one; deleting a document deletes its file and removes it from share links and collections.

### Expiry reminders (Phase 3)
- Thresholds: 90, 30 and 7 days before expiry (within the user's warning period) and once after expiry (if it expired within the last 30 days).
- `dl_notifications` has a unique (document, type, expiry date) index, so a reminder can never be sent twice; renewing a document (new expiry date) starts fresh. Only the most urgent threshold reached is recorded.
- All of a seafarer's due reminders go in one email per run. Users who turned emails off get a SKIPPED history row. Failures retry up to 3 times.
- Nothing is recorded while email is not configured, so no reminders are "used up" before you set up Resend.
- Trigger once a day: `npm run reminders` (needs `CRON_SECRET` and the site running), or `POST /docklock/api/cron/reminders` with `Authorization: Bearer <CRON_SECRET>` from any scheduler. Safe to run more often.

### Share links (Phase 4)
- Token: 256 random bits (43 URL-safe characters). The database stores its SHA-256 hash for lookup and an AES-256-GCM encrypted copy (key from `SHARE_LINK_SECRET` or `AUTH_SECRET`) so the owner can copy the link again. A database leak alone does not give working links.
- Every public request re-validates the token, expiry and revocation, then serves only documents attached to that link AND still owned by its creator. Revocation and expiry take effect on the next request.
- Public URLs: `/share/<token>` (page), `/share/<token>/file/<docId>` (view/download), `POST /share/<token>/all` (ZIP). Download-all is POST-only so link previewers and crawlers cannot trigger it.
- Rate limits per IP: 120 requests/10 min; 20 unknown tokens/10 min.
- Access log: opened / viewed / downloaded / downloaded all / blocked, with device type only (no IP, no content). The owner is told the log cannot identify who opened the link.
- `Referrer-Policy: no-referrer`, `noindex`, `no-store` on share pages.

### Collections and checklists (Phase 5)
- Collections store references only; no file is copied. Deleting a collection never deletes documents; deleting a document removes it from collections and links.
- Checklists match document types against the wallet. Built-in lists are labelled as starting suggestions, not official requirements.

## Testing
- `npm test`: unit tests for expiry status, reminder thresholds, checklist matching and link states.
- Browser tests (run during development): 164 checks covering sign-up/login/reset, upload and validation, statuses, search/filter/sort, sharing without an account, only-selected-documents, revoked/expired/invalid links, guessing limits, two-user isolation for every resource, collections, checklists, reminders without duplicates, and mobile layouts.

## Known risks and limits
- **Email ownership is not verified at sign-up.** Someone could register with another person's email; they still cannot see that person's documents. Add email verification before launch (needs the email provider).
- **Rate limits are per server process** and reset on restart. Behind several servers or serverless, move them to a shared store (Redis/DB).
- **Disk storage is not encrypted by the app.** Protect the server disk (encrypted volume) and its backups; restrict file permissions.
- **Serverless hosting (Vercel) has no persistent disk.** Files and SQLite would need object storage and a hosted database first.
- **Share links are bearer links:** anyone holding an unexpired link can open it. The UI says so and never claims the recipient is verified.
- **Rate limits and reminder runs are per server process.** Run reminders from one scheduler only.

## Phase status
- [x] Phase 1: foundation, accounts, sessions, onboarding, profile (photo), settings, delete account, app layout, main-site entry button, full schema.
- [x] Phase 2: document wallet (upload, preview, download, edit, replace, delete, search, filters, sort, custom document types, dashboard attention list).
- [x] Phase 3: Expiry Tracker (7/30/60/90 days, expired), reminder engine with no-duplicate guarantee, daily trigger endpoint, reminder history.
- [x] Phase 4: share links (select documents, purpose, duration), public recipient page, view/download/download-all, revoke, expiry, access log, rate limiting.
- [x] Phase 5: collections (share in two taps) and checklists (suggested starting lists, uploaded/missing/expiring/expired).
- [x] Phase 6: end-to-end tests for every acceptance criterion (see Testing).
