import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, verifySession } from '@/lib/session';

// First gate for the admin area. Every page and action also re-checks the user in the database.
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // DockLock: quick cookie check only; every page and action validates the session in the database.
  if (pathname.startsWith('/docklock/')) {
    if (req.cookies.get('dl_session')?.value) return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = '/docklock/login';
    url.search = pathname.startsWith('/docklock/app') ? `?next=${encodeURIComponent(pathname)}` : '';
    return NextResponse.redirect(url);
  }
  if (pathname === '/admin/login') return NextResponse.next();
  const ok = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (ok) return NextResponse.next();
  if (pathname.startsWith('/api/')) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });
  const url = req.nextUrl.clone();
  url.pathname = '/admin/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*', '/docklock/app/:path*', '/docklock/onboarding'] };
