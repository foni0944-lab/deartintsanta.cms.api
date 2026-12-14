import { NextRequest, NextResponse } from 'next/server';

export function validateApiKey(request: NextRequest): NextResponse | null {
  const validKey = process.env.INTERNAL_API_KEY;

  if (!validKey) {
    console.error('[Auth] INTERNAL_API_KEY is not set');
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  const apiKey = request.headers.get('x-api-key');
  if (!apiKey || apiKey !== validKey) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  return null;
}

export function validateOrigin(request: NextRequest): NextResponse | null {
  const raw = process.env.ALLOWED_ORIGINS ?? '';
  const allowedOrigins = raw.split(',').map((o) => o.trim()).filter(Boolean);

  if (allowedOrigins.length === 0) {
    console.error('[Auth] ALLOWED_ORIGINS is not set');
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  const origin = request.headers.get('origin') ?? '';
  if (!allowedOrigins.includes(origin)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  return null;
}
