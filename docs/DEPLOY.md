# Putting the website live

This is the recommended way to run the site: one small Linux server running Docker. It starts the website, a daily
scheduler (DockLock reminder emails and backups) and Caddy, which gets and renews the HTTPS certificate by itself.
Setup takes about an hour. After that, updates are two commands.

**What you need before starting**
- A domain name, e.g. `yourdomain.in`, where you can edit DNS records.
- A Linux server (VPS) with Ubuntu 24.04, **2 GB RAM**, 25 GB or more of disk. Pick a data centre in India (Mumbai or
  Bangalore) so the site is fast for your visitors. DigitalOcean, AWS Lightsail and Hostinger VPS all work. Expect roughly
  US$10–15 a month. (Shared "cPanel" hosting and Vercel/Netlify do **not** work: the site needs its own disk for the
  database, photos and CVs.)
- A free [Resend](https://resend.com) account for sending email.

---

## 1. Point the domain at the server
In your domain's DNS settings add two **A records** with your server's IP address:

| Name | Type | Value |
| --- | --- | --- |
| `@` | A | your server IP |
| `www` | A | your server IP |

DNS can take from a few minutes to a few hours. HTTPS only works once both names point at the server.

## 2. Prepare the server
**Open the web ports at your provider.** Most providers allow them already. On **Oracle Cloud**, open the server's
Subnet → *Default Security List* → *Add Ingress Rules*, and add two rules with Source CIDR `0.0.0.0/0`, protocol TCP,
destination ports `80` and `443`.

Sign in to the server: `ssh ubuntu@your-server-ip` on Oracle Cloud (add `-i path/to/your-private-key.key`), or
`ssh root@your-server-ip` on most other providers. Then download the code. Use the branch that holds the version you
want to run (`main` once the work is merged there); `git pull` later fetches updates from the same branch:

```bash
git clone --branch main https://github.com/gurus125/mcs-website.git && cd mcs-website
```

If the repository is private, GitHub asks for a username and password: use a read-only access token as the password
(GitHub → Settings → Developer settings → Fine-grained tokens, access to this repository only, *Contents: Read*).

Prepare the server (opens ports 80 and 443 in the server's own firewall where needed, adds swap space on small servers
and installs Docker). It takes a minute or two and is safe to run again:

```bash
sudo bash docker/setup-server.sh
```

## 3. Set up email (Resend)
1. In Resend, **Domains → Add domain**, enter your domain and add the DNS records it shows (they prove the emails are
   really from you, so they do not land in spam). Wait until Resend shows the domain as *Verified*.
2. **API Keys → Create API key** with *Sending access*. Copy it; you need it in the next step.

## 4. Fill in the settings
Create the settings file with your domain (without `www`). It sets the addresses and generates new random secrets:

```bash
bash docker/make-env.sh yourdomain.in
```

The site will live at `https://www.yourdomain.in`; the address without `www` forwards to it. Then add the Resend key
from step 3 (if you have it yet; the site works without it, but sends no emails):

```bash
nano .env
```

Paste the key between the quotes on the `RESEND_API_KEY=""` line, then save with Ctrl+O, Enter, and Ctrl+X.
Check the settings at any time with `sudo docker compose run --rm app npm run check`.

## 5. Start the website
```bash
sudo docker compose up -d --build
```

The first build takes 3 to 5 minutes. Then check all three parts are running:

```bash
sudo docker compose ps
```

`app` should say *healthy* after about a minute. If it keeps restarting, read why (a wrong or missing setting is
explained in plain words at the top):

```bash
sudo docker compose logs app --tail 40
```

Open `https://www.yourdomain.in`. The padlock should appear on the first visit.

## 6. Create your sign-in and load the institutes
Create the first admin account (use your own email and a strong password):

```bash
sudo docker compose exec app npm run create-admin -- you@yourdomain.in "Your Name" "a-strong-password"
```

Load the reviewed West Bengal institute list (15 institutes, their DG Shipping approved courses and published fees):

```bash
sudo docker compose exec app npm run import-institutes -- imports/west-bengal.json
```

## 7. Work through the launch checklist
Sign in at `https://www.yourdomain.in/admin`. The dashboard shows **Before you go live** with everything still missing:
contact details, staff alert emails, verified institutes, batch dates, the legal review and a test run. Each item links
to the page where you fix it. Do the test run last: send an enquiry, book a seat and sign up to DockLock on the live
site, check the emails arrive, then delete the test entries.

---

## Backups
The scheduler saves a backup every night at 02:30 India time (database, uploaded photos, CVs and DockLock documents) and
keeps the last 14. Those copies are on the same server, so also:

- Turn on your hosting provider's automatic backups or snapshots (a few dollars a month). This is the simplest
  protection against losing the server.
- Once a week, copy the latest backup to your own computer:

```bash
sudo docker compose exec scheduler npm run backup
```

```bash
sudo docker compose cp scheduler:/app/backups ./backups-copy && sudo chown -R "$USER" backups-copy
```

Then download the `backups-copy` folder (for example with WinSCP on Windows, or
`scp -r ubuntu@your-server-ip:mcs-website/backups-copy .` — use `root@` instead of `ubuntu@` on providers that sign you in as root).
It contains private CVs and documents: keep it somewhere safe.

### Restoring a backup
Pick the backup folder (named by date and time), then:

```bash
sudo docker compose stop app scheduler
```

```bash
sudo docker compose cp ./backups-copy/2026-12-14_02-30-00/mcs.db app:/app/data/mcs.db
```

```bash
sudo docker compose cp ./backups-copy/2026-12-14_02-30-00/uploads/. app:/app/uploads/
```

```bash
sudo docker compose cp ./backups-copy/2026-12-14_02-30-00/private-storage/. app:/app/private-storage/
```

```bash
sudo docker compose run --rm -u root --entrypoint chown app -R node:node /app/data /app/uploads /app/private-storage
```

```bash
sudo docker compose start app scheduler
```

## Updating the site
When new changes are pushed to GitHub:

```bash
git pull && sudo docker compose up -d --build
```

Database changes are applied automatically when the site starts. Visitors see a short pause (under a minute).

## Keeping an eye on it
- Add a free monitor at [UptimeRobot](https://uptimerobot.com) for `https://www.yourdomain.in/api/health`. It answers
  `{"ok":true}` while the site and database work, and the monitor emails you if it stops.
- Check the daily jobs ran: `sudo docker compose logs scheduler --tail 20`.
- Check the settings at any time: `sudo docker compose exec app npm run check`.

## If something goes wrong
| What you see | What to do |
| --- | --- |
| `app` keeps restarting | `sudo docker compose logs app --tail 40`. Lines starting `[setup]` say which setting in `.env` to fix. Fix it, then `sudo docker compose up -d`. |
| No padlock / certificate error | Both DNS records must point at this server and ports 80 and 443 must be open. Then `sudo docker compose restart caddy` and read `sudo docker compose logs caddy --tail 40`. |
| Emails do not arrive | The domain must be *Verified* in Resend and `EMAIL_FROM` must use that domain. The admin dashboard checklist shows whether email sending is on. |
| Build stops with "killed" | The server has too little memory. Use 2 GB, or add swap: `fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile`. |

## Without Docker
Any server with Node.js 20 or 22 works:

```bash
npm ci && npm run build && npm run setup
```

Then keep two processes running with a process manager such as `pm2` or systemd: `npm start` (the website, port 3000)
and `npm run scheduler` (reminders and backups). Put Caddy or Nginx with a Let's Encrypt certificate in front for HTTPS,
and make sure it passes the visitor's IP in `X-Forwarded-For`. Run `npm run check` after editing `.env`.
