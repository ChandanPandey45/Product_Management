import { NextRequest, NextResponse } from 'next/server';
import { verifySession } from '@/lib/verifySession';

function sameOrigin(request: NextRequest) {
  return request.headers.get('origin') === request.nextUrl.origin;
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ message: 'Invalid request origin.' }, { status: 403 });
  let token: unknown;
  try {
    const body = await request.json();
    token = body?.token;
  } catch {
    return NextResponse.json({ message: 'Invalid request.' }, { status: 400 });
  }
  if (typeof token !== 'string' || token.length > 4096) {
    return NextResponse.json({ message: 'Invalid sign-in token.' }, { status: 400 });
  }
  try {
    if (!await verifySession(token)) {
      const response = NextResponse.json({ message: 'This Google account is not permitted.' }, { status: 403 });
      response.cookies.set('tranzita_session', '', {
        httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0,
      });
      return response;
    }
  } catch (error) {
    console.error('Session verification failed:', error);
    return NextResponse.json({ message: 'Authentication service unavailable.' }, { status: 503 });
  }
  const response = NextResponse.json({ success: true });
  response.cookies.set('tranzita_session', token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 3600,
  });
  return response;
}

export async function DELETE(request: NextRequest) {
  if (!sameOrigin(request)) return NextResponse.json({ message: 'Invalid request origin.' }, { status: 403 });
  const response = NextResponse.json({ success: true });
  response.cookies.set('tranzita_session', '', {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 0,
  });
  return response;
}
