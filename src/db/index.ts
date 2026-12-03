import { createClient, type Client } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import * as schema from './schema';

// One client per server process (survives Next.js hot reloads in dev).
const g = globalThis as unknown as { __mcsDb?: Client };
const client = g.__mcsDb ?? createClient({
  url: process.env.DATABASE_URL || 'file:./data/mcs.db',
  authToken: process.env.DATABASE_AUTH_TOKEN || undefined,
});
if (process.env.NODE_ENV !== 'production') g.__mcsDb = client;

export const db = drizzle(client, { schema });
export { schema };
