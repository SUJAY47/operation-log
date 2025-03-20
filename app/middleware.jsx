// middleware.js
import { NextResponse } from 'next/server';

export function middleware(request) {
  const session = request.cookies.get('session');
  
  // If the user is not logged in, redirect to login page
  if (!session) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Add paths that should be protected
    '/dashboard/:path*',
    '/profile/:path*',
    // Exclude login page from middleware
    '/((?!login|api|_next/static|favicon.ico).*)',
  ],
};