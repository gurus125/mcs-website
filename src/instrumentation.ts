// Runs once when the website server starts. On a live (production) server, refuses to start with unsafe settings
// such as the example AUTH_SECRET, so a mistake in .env is caught before anyone signs in.
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.NODE_ENV !== 'production') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  const { checkEnv } = await import('./lib/envCheck');
  const { problems, warnings } = checkEnv(process.env);
  for (const w of warnings) console.warn(`[setup] Warning: ${w}`);
  if (problems.length) {
    console.error(`\n[setup] The website did not start. Fix these settings in .env, then start it again:\n${problems.map((p) => `  - ${p}`).join('\n')}\n`);
    process.exit(1);
  }
}
