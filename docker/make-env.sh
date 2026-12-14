#!/bin/bash
# Writes the settings file (.env) for the live site, with fresh random secrets. Run from the mcs-website folder:
#   bash docker/make-env.sh yourdomain.in
# The site will live at https://www.yourdomain.in (the address without www forwards to it).
set -euo pipefail
domain=$(printf '%s' "${1:-}" | tr 'A-Z' 'a-z' | sed -E 's#^https?://##; s#^www\.##; s#/.*$##')
if ! printf '%s' "$domain" | grep -Eq '^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$'; then
  echo "Give your domain name, for example:  bash docker/make-env.sh mcsindia.in"; exit 1
fi
if [ -e .env ]; then echo ".env already exists, so nothing was changed. To start again: rm .env"; exit 1; fi
secret() { head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'; }
umask 077
cat > .env <<ENV
# Settings for the live site. Keep this file private. Created by docker/make-env.sh.
APP_URL="https://www.$domain"
SITE_HOST="www.$domain"
ALT_HOST="$domain"
AUTH_SECRET="$(secret)"
CRON_SECRET="$(secret)"
SHARE_LINK_SECRET=""
# Email: paste your Resend API key between the quotes once your domain is verified in Resend.
RESEND_API_KEY=""
EMAIL_FROM="Marine Consultancy Services <noreply@$domain>"
DOCKLOCK_TIMEZONE="Asia/Kolkata"
REMINDER_TIME="08:00"
BACKUP_TIME="02:30"
BACKUP_KEEP="14"
ENV
echo "✓ Created .env for https://www.$domain with new random secrets."
echo "Next:  sudo docker compose up -d --build"
