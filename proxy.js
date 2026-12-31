import { NextResponse } from 'next/server';
import { updateSession } from './lib/supabase/proxy.js';
import { hostnameFrom, isLiveHost } from './lib/seo.mjs';
import { legacyPathRedirect } from './lib/legacy-redirects.mjs';

function applyPreviewRobots(request, response) {
  const host = hostnameFrom(request.headers.get('x-forwarded-host') || request.headers.get('host'));
  if (!isLiveHost(host)) response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

export async function proxy(request) {
  const destination = legacyPathRedirect(request.nextUrl.pathname);
  if (destination) {
    // Build a fresh URL so skipTrailingSlashRedirect cannot keep the original slash.
    const url = new URL(destination + request.nextUrl.search, request.url);
    return applyPreviewRobots(request, NextResponse.redirect(url, 308));
  }

  const response = await updateSession(request);
  return applyPreviewRobots(request, response);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
