# Marine Consultancy Services — website + admin panel

Next.js 14 + Tailwind, with a database (SQLite via libSQL + Drizzle ORM) and a staff admin panel.
Everything on the homepage (courses, institutes, jobs, testimonials, photos, contact details) is managed at `/admin`.

## First-time setup (Windows, macOS or Linux)

Needs Node.js 18.18 or newer. Run these inside the folder that contains `package.json`:

```
npm install
npm run setup
npm run create-admin -- you@yourcompany.com "Your Name" "a-strong-password"
npm run import-institutes -- imports/west-bengal.json
npm run dev
```

- Website: http://localhost:3000
- Admin panel: http://localhost:3000/admin

The import loads 15 reviewed West Bengal institutes with their DG Shipping approved courses (see *Importing institutes*). Nothing invented is added: jobs and testimonials stay empty until you add real ones, and the site shows a sensible message meanwhile.

**Going live?** Follow [`docs/DEPLOY.md`](docs/DEPLOY.md), then work through **Before you go live** on the admin dashboard.

## Public website pages
| Page | What it does |
| --- | --- |
| `/courses` | Search results with filters (course, category, city, budget, rating, verified, seats, batch month) and sorting. Compare up to 4 courses at `/courses/compare`. |
| `/courses/<course>/<institute>` | Course detail: fee, batches, eligibility, facilities, enquiry form tied to that exact course. |
| `/batches` | Batch calendar: every upcoming batch at every institute on one page, with date, fee and seats left. Filter by course, city and month. DockLock links open it already filtered to the course (or courses) that renew a certificate. |
| `/batches/<id>` | "Book this seat" form for one batch (name, mobile, rank). No payment is taken. The visitor gets a reference such as `MCS-7KQ2MX` and, if a WhatsApp number is saved under Site photos & contact, a button that opens WhatsApp with the booking details already typed. A seafarer signed in to DockLock finds the form already filled in from their profile. |
| `/institutes`, `/institutes/<slug>` | Institute list and profile with gallery, courses, batches and student reviews (anyone can write one; it appears only after staff approve it). |
| `/jobs`, `/jobs/<slug>` | Job list (offshore/onshore) and detail with an apply form: CV upload (PDF/Word, 5 MB) and/or a DockLock share link. |
| `/for-institutes` | "Partner with us" page for training institutes: how we fill their seats, how it works, what it costs, FAQs. Text editable under **Page content → For Institutes**. |
| `/partners/register`, `/partners/login` | Institute registration (free) and partner sign-in. Nothing a new institute sends goes live until staff approve it. |
| `/partners` … | The **institute partner portal** (see below). |
| `/ship-registration`, `/about`, `/contact`, `/privacy`, `/terms` | Text editable in the admin panel under **Page content**. |

`/sitemap.xml` and `/robots.txt` are generated automatically. Set `APP_URL` to your real domain so they (and social-media previews) use the right address.

> **Privacy Policy and Terms are starting drafts.** Have them checked by a lawyer before launch, then edit them under Admin → Page content → Legal.

## Importing institutes (e.g. West Bengal)
Reviewed institute lists live in `imports/` as JSON. To load one:

```
npm run import-institutes -- imports/west-bengal.json --dry-run   # shows what it would add
npm run import-institutes -- imports/west-bengal.json
```

- Institutes are matched by DG Shipping **MTI number**, courses by name or code. Running it again adds only what is missing, fills in a fee only where a course still shows "Fee on request", and never replaces a fee or detail staff have entered.
- A file can also list `fixes` (for example removing a website that now redirects elsewhere). Each is applied only while the field still holds the old value.
- Imported institutes are published, not "Verified" and not featured. Set those in the admin panel after your team has spoken to the institute.
- Fees are only filled where the institute publishes them (with the source). Everything else shows **Fee on request**; staff can add a fee and its source per course in the admin panel.
- Each profile shows where its details came from and when they were last checked, with a "Report a correction" link (arrives as a contact enquiry).

## DockLock (seafarer document wallet)
Seafarers sign up at `/docklock` (button in the main navbar). See `docs/DOCKLOCK.md` for architecture, configuration and security notes.

- **Email confirmation**: once email sending is set up (`RESEND_API_KEY` + `EMAIL_FROM`), a new account must confirm its email address through a link before the wallet opens. Accounts created earlier are asked to confirm the next time they sign in. Without email set up, sign-up works without confirmation and no reminder emails are sent.
- **From expiring certificate to booked seat**: when a certificate is close to expiry or expired, the dashboard, the Expiry Tracker, the document page and the reminder email show the course that renews it, the next batch and a button to book it. Covered: AFF, FPFF, PSCRB, PST, Medical First Aid and Medical Care refreshers, and COC revalidation. If no batch is listed for that course the button becomes "Ask for dates" and sends you an enquiry, so add batches for refresher courses under Institutes.
- Reminder emails go only to confirmed addresses.
Run the unit tests with `npm test`.

## Institute partner portal
Training institutes register at `/partners/register` with their DG Shipping MTI number, the courses they run and a sign-in for the person who answers seat requests (usually admissions). Staff review each registration under **Admin → Institute partners**: check the MTI number, call the institute on its official number, then either create a new institute page from the application or link the account to the page that already exists (registering with an MTI number already on the site is flagged as a claim). Staff can reject with a reason the institute sees, switch an account off, or set a new password after a phone check. Partners can also reset their own password by email at `/partners/forgot-password` (single-use link, valid 1 hour; signs out every other device). On a live site without email set up, the sign-in page tells them to call instead.

Once approved, the institute signs in at `/partners/login` and can:
- **Seat requests**: see every seat request for its batches (name, rank, course, batch) and answer once: **Hold a seat** (the booking becomes Seat confirmed and one seat is taken off the batch) or **Batch is full** (the batch shows as full; staff offer another date). The seafarer's phone, email and note are shown only once the booking is Paid. Approved institutes get an email for each new request.
- **Courses & batches**: add courses from the catalogue, set fee and details, hide or show a course, add batches (today or later), change seats open, total seats and note, and remove a batch that has no live requests.
- **Institute profile**: logo, campus photo, about, facilities, phone, email, website, address. Name, city and MTI number stay fixed (staff change them). After the institute saves, its public page says the details came from the institute, with the date.
- **Overview**: requests waiting, seats held and filled, upcoming batches, a per-course demand table (course enquiries we received in the last 60 days and its own seat requests in the last 90) and a checklist of what is missing from its page.

Every portal page and action checks that the item belongs to the signed-in institute. Partner sign-in is separate from staff and DockLock sign-in.

## What the admin panel manages
- **Enquiries**: course enquiries, job applications, ship registration/flag requests and contact messages from the website. Search, page through, export to CSV (opens in Excel), set status, assign to staff, keep notes, call or WhatsApp. Job applications show a **Download CV** button (CVs are stored privately, staff-only) and the applicant's DockLock link if given.
- **Seat bookings**: seat requests from the batch calendar. Each one moves through Requested → Seat confirmed → Paid → Attended (or Cancelled). Record the fee agreed, the amount paid and your commission; the top of the page totals what has been collected and earned on Paid and Attended bookings. Seats left are **not** reduced automatically when staff confirm a seat: update the batch under Institutes. (When a partner institute presses Hold a seat in its portal, the seat is taken off automatically and the booking shows "Held by the institute".) The same person requesting the same batch twice gets their first reference back instead of a duplicate. Each booking shows where it **came from** (website, DockLock wallet, or a DockLock reminder email), and the top of the page counts how many bookings DockLock produced.
- **Institute partners**: registrations from training institutes, waiting for review, approved, not approved or switched off (see *Institute partner portal* above).
- **New-enquiry email alerts** (also sent for new seat bookings, institute registrations and institute answers to seat requests): list staff addresses under Site settings → "Email alerts for new enquiries". Needs email sending set up (`RESEND_API_KEY` + `EMAIL_FROM`, see `docs/DOCKLOCK.md`).
- **Course catalogue**: courses such as DNS, GME, BST, with photo, duration, tag and "show on homepage".
- **Institutes**: details, logo, cover photo, **photo gallery** (add, reorder, remove), verified badge, and for each institute the courses it offers with fee, eligibility and **batches** (date, seats left).
- **Reviews**: approve or reject student reviews. An institute's star rating is calculated only from approved reviews (ratings can no longer be typed in by hand; old typed ratings are no longer shown).
- **Page content**: homepage headline, About Us, Ship Registration services/steps/documents/FAQs, For Institutes (benefits, steps, what it costs, FAQs), Contact text, Privacy Policy and Terms. Leaving a field empty restores the default text.
- **Jobs**: offshore/onshore posts with company, salary, rotation, flag, certificates, closing date.
- **Testimonials**.
- **Before you go live** (dashboard): a checklist of what is still missing for launch (contact details, email sending, verified institutes, batch dates, legal review, a test run, plus recommended items such as a logo and real testimonials), each linked to where it is fixed.
- **Site photos & contact** (admins only): company logo (optional; otherwise a built-in mark is used), homepage photos, phone, WhatsApp, email, address, social links.
- **Staff accounts** (admins only): add staff, make admins, disable accounts, reset passwords.

Roles: **Admin** can do everything. **Staff** manage content and enquiries, but not staff accounts or site settings.

## Configuration (`.env`)
| Setting | Meaning |
| --- | --- |
| `DATABASE_URL` | `file:./data/mcs.db` = local database file. |
| `DATABASE_AUTH_TOKEN` | Only for a hosted Turso/libSQL database. |
| `AUTH_SECRET` | Signs login sessions. **Must be changed for production** to a long random string: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `UPLOAD_DIR` | Folder where uploaded photos are saved (default `./uploads`). |
| `APP_URL` | Your website address, e.g. `https://www.yourdomain.in`. Used in the sitemap, social previews and alert emails. |
| `PRIVATE_STORAGE_DIR` | Private files: DockLock documents and job-application CVs (default `./private-storage`). Never serve this folder publicly. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email sending through Resend: DockLock sign-up confirmation, password reset, expiry reminders with booking links, and staff alerts. Set these before launch; details in `docs/DOCKLOCK.md`. |
| `CRON_SECRET` | Protects the daily reminder run (`npm run reminders`). Random, 16 or more characters. |
| `SITE_HOST`, `ALT_HOST` | docker-compose only: the host name Caddy serves with HTTPS, and the other spelling that forwards to it. |
| `BACKUP_DIR`, `BACKUP_KEEP` | Where `npm run backup` writes and how many copies it keeps (default `./backups`, 14). |
| `REMINDER_TIME`, `BACKUP_TIME` | When the scheduler sends DockLock reminders and takes the backup, India time (default 08:00 and 02:30). |

`npm run check` tells you what is wrong or missing in `.env` for a live site. A production server refuses to start while `AUTH_SECRET`, `APP_URL` or `CRON_SECRET` still hold example values, and prints which one to fix.

## Production
Step-by-step instructions are in [`docs/DEPLOY.md`](docs/DEPLOY.md). In short: `docker compose up -d --build` on a 2 GB Linux server runs the website, a daily scheduler and Caddy for automatic HTTPS.

| Command | What it does |
| --- | --- |
| `npm run check` | Checks `.env` for a live launch. |
| `npm run backup` | Saves the database, uploaded photos and private files to `backups/<date_time>/`, keeping the newest 14. Safe while the site runs. |
| `npm run scheduler` | Keeps running: DockLock reminder emails every morning and a backup every night (docker-compose starts it for you). |
| `npm run reminders` | Sends today's DockLock reminders once (if you schedule jobs yourself instead of running the scheduler). |

- `/api/health` answers `{"ok":true}` while the site can read its database: point an uptime monitor at it.
- Serve it over **HTTPS**. Login cookies are secure-only in production; for a quick test over plain http you can set `INSECURE_COOKIES=1`.
- `data/`, `uploads/` and `private-storage/` hold all your content, CVs and DockLock documents. Keep a copy off the server too.
- On Vercel/serverless there is no permanent disk: use a hosted libSQL database (Turso) for `DATABASE_URL` and move photo uploads to cloud storage first.

## Changing the database structure
Edit `src/db/schema.ts`, then run `npm run db:generate` and `npm run setup`.
