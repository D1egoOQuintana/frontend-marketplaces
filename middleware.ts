import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// Protect /admin and redirect to /login when role cookie not admin
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public assets and API routes and static files
  if (pathname.startsWith('/_next') || pathname.startsWith('/api') || pathname.startsWith('/static') || pathname.includes('.')) {
    return NextResponse.next();
  }

  // Public routes for CUSTOMER
  const publicRoutes = ['/', '/login', '/register', '/products'];

  // Allow root and product detail pages for everyone
  if (pathname === '/' || pathname.startsWith('/products') || publicRoutes.includes(pathname)) {
    return NextResponse.next();
  }

  // Admin route protection
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    const role = req.cookies.get('role')?.value || '';
    if (role !== 'admin') {
      const url = req.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('redirect', pathname);
      return NextResponse.redirect(url);
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/', '/admin/:path*', '/products/:path*', '/login', '/register'],
};
