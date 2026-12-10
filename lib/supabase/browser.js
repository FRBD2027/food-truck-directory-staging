import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_URL, publishableKey } from './env.mjs';

export function createBrowserSupabase() {
  const key = publishableKey();
  if (!key) return null;
  return createBrowserClient(SUPABASE_URL, key);
}
