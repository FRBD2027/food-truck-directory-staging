// Public directory reads still use the server secret key.
// Builder sign-in uses the publishable key, which is safe to put in the browser.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
  || 'https://jrlcfcombxjowggplzqg.supabase.co';

export function publishableKey() {
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    || '';
  // Never send the secret key to the browser, even if it was pasted into the wrong variable.
  if (/service_role|sb_secret_/i.test(key)) return '';
  return key;
}

export function authConfigured() {
  return Boolean(SUPABASE_URL && publishableKey());
}
