// Creates the database (if needed) and applies any pending migrations.  npm run db:migrate
import './env';
import { mkdirSync } from 'node:fs';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';

async function main() {
  const url = process.env.DATABASE_URL || 'file:./data/mcs.db';
  if (url.startsWith('file:')) mkdirSync('data', { recursive: true });
  const client = createClient({ url, authToken: process.env.DATABASE_AUTH_TOKEN || undefined });
  await migrate(drizzle(client), { migrationsFolder: './drizzle' });
  console.log('Database is up to date:', url);
  client.close();
}
main().catch((e) => { console.error(e); process.exit(1); });
