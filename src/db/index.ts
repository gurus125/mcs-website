import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

// One client per server process (survives Next.js hot reloads in dev).
const g = globalThis as unknown as { __mcsDb?: Client };
const url = process.env.DATABASE_URL || 'file:./data/mcs.db';
// On a brand-new server or build machine the folder may not exist yet; the database file itself is created on first use.
if (url.startsWith('file:')) mkdirSync(path.dirname(url.slice(5)), { recursive: true });
const client = g.__mcsDb ?? createClient({
  url,
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});
if (process.env.NODE_ENV !== 'production') g.__mcsDb = client;

export const db = drizzle(client, { schema });
export { schema };
