import { setupHint } from './api.mjs';
import { createSupabaseServer } from './supabase/server.mjs';
import { authConfigured } from './supabase/env.mjs';

// Reads the signed-in builder from the verified token, not from a cookie alone.
export async function readSession(req, res) {
  const empty = { supabase: null, userId: null, email: '', isAdmin: false, configured: authConfigured(), needsSetup: false };
  const supabase = createSupabaseServer(req, res);
  if (!supabase) return empty;

  try {
    const { data, error } = await supabase.auth.getClaims();
    const userId = data?.claims?.sub;
    if (error || typeof userId !== 'string' || !userId) {
      return { ...empty, supabase, configured: true };
    }

    const email = typeof data.claims.email === 'string' ? data.claims.email : '';
    let isAdmin = false;
    let needsSetup = false;
    const admin = await supabase.from('admin_users').select('user_id').eq('user_id', userId).maybeSingle();
    if (admin.error) needsSetup = Boolean(setupHint(admin.error));
    else if (admin.data?.user_id === userId) isAdmin = true;
    return { supabase, userId, email, isAdmin, configured: true, needsSetup };
  } catch (error) {
    console.error('Sign-in check failed:', error.message);
    return { ...empty, supabase, configured: true };
  }
}

export function loginRedirect(path) {
  return {
    redirect: {
      destination: '/login?next=' + encodeURIComponent(path),
      permanent: false,
    },
  };
}
