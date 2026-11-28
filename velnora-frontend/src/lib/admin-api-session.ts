import 'server-only';

import { NextResponse } from 'next/server';

export async function requireAdminSession(request: Request): Promise<NextResponse | undefined> {
  const authorization = request.headers.get('authorization');
  if (!authorization || !/^Bearer [^\s,]+$/i.test(authorization)) {
    return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
  }

  try {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';
    const session = await fetch(`${apiBase.replace(/\/+$/, '')}/me`, {
      headers: { Authorization: authorization },
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(5_000),
    });
    if (session.status === 401 || session.status === 404) {
      return NextResponse.json({ error: 'Sign in required.' }, { status: 401 });
    }
    if (session.status === 403) {
      return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
    }
    if (!session.ok) throw new Error('Session verification failed');
    const user = await session.json();
    if (user?.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required.' }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: 'Session verification unavailable.' }, { status: 503 });
  }
}
