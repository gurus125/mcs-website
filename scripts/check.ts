// Checks .env for a live launch and prints what is wrong or missing.  npm run check
import './env';
import { checkEnv } from '../src/lib/envCheck';

const { problems, warnings } = checkEnv(process.env);
for (const p of problems) console.log(`✗ ${p}`);
for (const w of warnings) console.log(`! ${w}`);
if (!problems.length && !warnings.length) console.log('✓ Settings look ready for a live site.');
else if (!problems.length) console.log('\nNo blocking problems. The warnings above switch features off; fix them when you can.');
process.exit(problems.length ? 1 : 0);
