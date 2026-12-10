import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';
import { SUPABASE_URL, publishableKey } from './env.mjs';

// Refresh the sign-in cookie on each visit. Public pages stay public.
export async function updateSession(request) {
  const key = publishableKey();
  if (!key) return NextResponse.next({ request });

  let supabaseResponse = NextResponse.next({ request });
  try {
    const supabase = createServerClient(SUPABASE_URL, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            supabaseResponse.cookies.set(name, value, options);
          });
          Object.entries(headers || {}).forEach(([name, value]) => {
            supabaseResponse.headers.set(name, value);
          });
        },
      },
    });
    // Verifies the cookie. Do not replace this with getSession().
    await supabase.auth.getClaims();
    return supabaseResponse;
  } catch (error) {
    console.error('Auth session refresh failed:', error.message);
    return supabaseResponse;
  }
}
