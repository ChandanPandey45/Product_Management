import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from './lib/verifySession';

const imports = new Set(['/api/amazon/import', '/api/blinkit/import', '/api/gyan/import']);

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === '/login' || path === '/api/auth/session' || imports.has(path)) {
    return NextResponse.next();
  }

  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
    const origin = request.headers.get('origin');
    if (!origin || origin !== request.nextUrl.origin) {
      return NextResponse.json({ success: false, message: 'Invalid request origin.' }, { status: 403 });
    }
  }

  const token = request.cookies.get('tranzita_session')?.value;
  if (token) {
    try {
      if (await verifySession(token)) return NextResponse.next();
    } catch (error) {
      console.error('Session verification failed:', error);
      return new NextResponse('Authentication service unavailable.', { status: 503 });
    }
  }
  if (path.startsWith('/api/')) {
    return NextResponse.json({ success: false, message: 'Sign in required.' }, { status: 401 });
  }
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|logo-mark.svg|logo-white.svg|logo.svg).*)'],
};
