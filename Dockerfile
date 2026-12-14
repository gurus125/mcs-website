# Marine Consultancy Services website. Built and started by docker-compose.yml; see docs/DEPLOY.md.
FROM node:22-bookworm-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
# The build opens an empty database to load the code; it is removed so the image carries no data.
RUN npm run build && rm -rf .next/cache data

FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    DATABASE_URL=file:/app/data/mcs.db \
    UPLOAD_DIR=/app/uploads \
    PRIVATE_STORAGE_DIR=/app/private-storage \
    BACKUP_DIR=/app/backups
# The scripts (migrate, create-admin, import-institutes, backup, scheduler) run with tsx, so the full install is kept.
COPY --from=build --chown=node:node /app /app
RUN mkdir -p data uploads private-storage backups && chown node:node data uploads private-storage backups && chmod +x docker/entrypoint.sh
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
ENTRYPOINT ["docker/entrypoint.sh"]
