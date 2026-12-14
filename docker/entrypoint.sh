#!/bin/sh
# With no command: bring the database up to date, then start the website.
# With a command (the scheduler, or a one-off script): run that instead.
set -e
cd /app
# New files (uploads, CVs, documents, backups) are not readable by other users on the server.
umask 027
if [ "$#" -eq 0 ]; then
  node_modules/.bin/tsx scripts/migrate.ts
  exec node_modules/.bin/next start -H 0.0.0.0 -p "${PORT:-3000}"
fi
exec "$@"
