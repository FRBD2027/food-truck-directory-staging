import { useEffect, useState } from 'react';
import { createBrowserSupabase } from './supabase/browser';

export default function AccountNav() {
  const [email, setEmail] = useState('');

  useEffect(() => {
    const supabase = createBrowserSupabase();
    if (!supabase) return undefined;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setEmail(data.session?.user?.email || '');
    });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.user?.email || '');
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function signOut() {
    const supabase = createBrowserSupabase();
    if (supabase) await supabase.auth.signOut();
    window.location.href = '/';
  }

  return <nav className="account-nav" aria-label="Account">
    {email
      ? <>
          <a href="/account">Your account</a>
          <button type="button" className="linkish" onClick={signOut}>Sign out</button>
        </>
      : <a href="/login">Builder sign in</a>}
  </nav>;
}
