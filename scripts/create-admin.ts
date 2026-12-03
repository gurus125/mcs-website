// Creates (or resets) an ADMIN account.
//   npm run create-admin -- you@company.com "Your Name" "a-strong-password"
import './env';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db, schema } from '../src/db';

async function main() {
  const [email, name, password] = process.argv.slice(2);
  if (!email || !name || !password) throw new Error('Usage: npm run create-admin -- email "Full Name" "password"');
  if (password.length < 8) throw new Error('Password must be at least 8 characters.');
  const passwordHash = await bcrypt.hash(password, 12);
  const lower = email.trim().toLowerCase();
  const existing = await db.query.users.findFirst({ where: eq(schema.users.email, lower) });
  if (existing) {
    await db.update(schema.users).set({ name, passwordHash, role: 'ADMIN', active: true }).where(eq(schema.users.id, existing.id));
    console.log(`Updated ${lower}: now an active ADMIN with the new password.`);
  } else {
    await db.insert(schema.users).values({ email: lower, name, passwordHash, role: 'ADMIN' });
    console.log(`Created ADMIN ${lower}. Sign in at /admin/login`);
  }
}
main().then(() => process.exit(0)).catch((e) => { console.error(e.message || e); process.exit(1); });
