import { updateSession } from './lib/supabase/proxy.js';
import { hostnameFrom, isLiveHost } from './lib/seo.mjs';

export async function proxy(request) {
  const response = await updateSession(request);
  const host = hostnameFrom(request.headers.get('x-forwarded-host') || request.headers.get('host'));
  if (!isLiveHost(host)) response.headers.set('X-Robots-Tag', 'noindex, nofollow');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
