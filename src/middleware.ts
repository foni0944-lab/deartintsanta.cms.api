import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const SESSION_DURATION = 60 * 60 * 12; // 12시간

function refreshSession(response: NextResponse) {
  response.cookies.set('mock-auth', 'true', {
    path: '/',
    maxAge: SESSION_DURATION,
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
  });
}

function isPublicApiPath(pathname: string): boolean {
  return (
    pathname.startsWith('/api/v1/') ||
    pathname.startsWith('/api/public/') ||
    pathname === '/api/openapi.json'
  );
}

function isOriginAllowed(origin: string): boolean {
  const allowed = (process.env.ALLOWED_ORIGINS ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return allowed.includes(origin);
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublicEndpoint = pathname.startsWith('/api/public/');
  const requestOrigin = request.headers.get('origin') ?? '';

  // CORS Preflight — API 경로에 한해서만 처리
  if (request.method === 'OPTIONS') {
    if (!isPublicApiPath(pathname)) return new NextResponse(null, { status: 405 });

    // /api/public/ — Origin 검증 후 해당 Origin만 허용
    if (isPublicEndpoint) {
      if (!isOriginAllowed(requestOrigin)) {
        return new NextResponse(null, { status: 403 });
      }
      return new NextResponse(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': requestOrigin,
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Accept',
          'Access-Control-Max-Age': '86400',
          Vary: 'Origin',
        },
      });
    }

    // /api/v1/ — API 키로 인증하므로 와일드카드 허용
    return new NextResponse(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-API-Key, Accept',
        'Access-Control-Max-Age': '86400',
      },
    });
  }

  // 개발/목업 환경 전용 인증. 실서비스 전환 시 Supabase 세션 쿠키로 교체 필요.
  const isAuthenticated = request.cookies.get('mock-auth')?.value === 'true';

  // 루트 접속 → 인증 여부에 따라 분기
  if (pathname === '/') {
    const target = isAuthenticated ? '/users' : '/sign/in';
    const response = NextResponse.redirect(new URL(target, request.url));
    if (isAuthenticated) refreshSession(response);
    return response;
  }

  // 이미 로그인된 상태에서 /sign/in 접속 → /users로 이동
  // GET만 대상: 서버 액션(POST)을 리다이렉트하면 Next가 다른 라우트로 포워딩하다 실패한다.
  if (pathname === '/sign/in' && isAuthenticated && request.method === 'GET') {
    const response = NextResponse.redirect(new URL('/users', request.url));
    refreshSession(response);
    return response;
  }

  // 공개 경로가 아니면 인증 필요 (matcher에 등록된 경로 전체 보호)
  const isPublicPath = pathname === '/sign/in' || isPublicApiPath(pathname);
  if (!isPublicPath && !isAuthenticated) {
    return NextResponse.redirect(new URL('/sign/in', request.url));
  }

  // API 경로의 실제 요청에 CORS 헤더 주입
  if (isPublicApiPath(pathname)) {
    const response = NextResponse.next();
    if (isPublicEndpoint) {
      const allowOrigin = isOriginAllowed(requestOrigin) ? requestOrigin : 'null';
      response.headers.set('Access-Control-Allow-Origin', allowOrigin);
      response.headers.set('Vary', 'Origin');
    } else {
      response.headers.set('Access-Control-Allow-Origin', '*');
      response.headers.set('Access-Control-Allow-Headers', 'Content-Type, X-API-Key, Accept');
    }
    return response;
  }

  // 인증된 페이지 요청 → 세션 만료 슬라이딩 갱신
  const response = NextResponse.next();
  if (isAuthenticated) refreshSession(response);
  return response;
}

export const config = {
  matcher: [
    '/',
    '/sign/in',
    '/api/v1/:path*',
    '/api/public/:path*',
    '/api/openapi.json',
    '/api-docs/:path*',
    '/users/:path*',
    '/orders/:path*',
    '/quotes/:path*',
    '/blog/:path*',
    '/products/:path*',
    '/portfolio/:path*',
    '/profile/:path*',
    '/settings/:path*',
  ],
};
