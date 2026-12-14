import { useState } from 'react';
import { safeNextPath } from '../lib/listing-fields.mjs';
import { readSession } from '../lib/directory-session.mjs';
import { createBrowserSupabase } from '../lib/supabase/browser';

function signInMessage(error) {
  const text = error?.message || '';
  if (/confirm/i.test(text)) return 'Confirm your email before signing in. Check your inbox for the link.';
  if (/invalid|credentials/i.test(text)) return 'Email or password is incorrect.';
  return 'We could not sign you in. Try again.';
}

export async function getServerSideProps({ req, res, query }) {
  const session = await readSession(req, res);
  const nextPath = safeNextPath(typeof query.next === 'string' ? query.next : '', req.headers.host) || '/account';
  if (session.userId) return { redirect: { destination: nextPath, permanent: false } };
  return {
    props: {
      nextPath,
      configured: session.configured,
      notice: query.error === 'confirm' ? 'That email link is invalid or has expired. Request a new one.' : '',
    },
  };
}

export default function Login({ nextPath, configured, notice }) {
  const [message, setMessage] = useState(notice);
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setMessage('Builder sign-in is not configured on this site yet.');
      return;
    }
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    const { error } = await supabase.auth.signInWithPassword({
      email: String(form.get('email') || ''),
      password: String(form.get('password') || ''),
    });
    if (error) {
      setMessage(signInMessage(error));
      setBusy(false);
      return;
    }
    window.location.href = nextPath;
  }

  return <section className="form-card">
    <h1>Builder sign in</h1>
    <p>Sign in to claim your listing or submit a company that is not in the directory yet.</p>
    {!configured && <p className="notice error">Builder sign-in is not configured on this site yet.</p>}
    <form onSubmit={submit}>
      <label>Email<input type="email" name="email" autoComplete="username" required /></label>
      <label>Password<input type="password" name="password" autoComplete="current-password" required /></label>
      <button type="submit" disabled={busy || !configured}>{busy ? 'Signing in…' : 'Sign in'}</button>
      <p role="status">{message}</p>
    </form>
    <p><a href="/forgot-password">Forgot your password?</a></p>
    <p><a href={'/signup?next=' + encodeURIComponent(nextPath)}>Create an account</a></p>
  </section>;
}
