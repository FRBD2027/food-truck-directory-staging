import { createServerClient, parseCookieHeader, serializeCookieHeader } from '@supabase/ssr';
import { SUPABASE_URL, publishableKey } from './env.mjs';

function appendSetCookie(res, cookie) {
  if (typeof res.appendHeader === 'function') {
    res.appendHeader('Set-Cookie', cookie);
    return;
  }
  const current = res.getHeader('Set-Cookie');
  const cookies = current == null ? [] : Array.isArray(current) ? current : [current];
  res.setHeader('Set-Cookie', [...cookies, cookie]);
}

// One client per request. The cookie handlers keep the builder signed in.
export function createSupabaseServer(req, res) {
  const key = publishableKey();
  if (!key) return null;
  return createServerClient(SUPABASE_URL, key, {
    cookies: {
      getAll() {
        return parseCookieHeader(req.headers.cookie ?? '');
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value, options }) => {
          appendSetCookie(res, serializeCookieHeader(name, value, options));
        });
        Object.entries(headers || {}).forEach(([name, value]) => res.setHeader(name, value));
      },
    },
  });
}
