import { useState } from 'react';
import { safeNextPath } from '../lib/listing-fields.mjs';
import { readSession } from '../lib/directory-session.mjs';
import { createBrowserSupabase } from '../lib/supabase/browser';

export async function getServerSideProps({ req, res, query }) {
  const session = await readSession(req, res);
  const nextPath = safeNextPath(typeof query.next === 'string' ? query.next : '', req.headers.host) || '/account';
  if (session.userId) return { redirect: { destination: nextPath, permanent: false } };
  return { props: { nextPath, configured: session.configured } };
}

export default function Signup({ nextPath, configured }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setMessage('Builder sign-in is not configured on this site yet.');
      return;
    }
    const form = new FormData(event.currentTarget);
    const email = String(form.get('email') || '').trim();
    const password = String(form.get('password') || '');
    const confirm = String(form.get('confirm') || '');
    if (password.length < 8) {
      setMessage('Use a password of at least 8 characters.');
      return;
    }
    if (password !== confirm) {
      setMessage('The two passwords do not match.');
      return;
    }
    setBusy(true);
    setMessage('');
    const origin = window.location.origin;
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: origin + '/auth/confirm?next=' + encodeURIComponent(nextPath) },
    });
    if (error) {
      const text = /already/i.test(error.message) ? 'An account with that email already exists. Sign in instead.' : 'We could not create the account. Try a different email or password.';
      setMessage(text);
      setBusy(false);
      return;
    }
    if (data.session) {
      window.location.href = nextPath;
      return;
    }
    setBusy(false);
    setMessage('Check your email and open the confirmation link to finish creating your account.');
  }

  return <section className="form-card">
    <h1>Create a builder account</h1>
    <p>Use the email where you want to receive password resets. This can be different from the public email on your listing.</p>
    {!configured && <p className="notice error">Builder sign-in is not configured on this site yet.</p>}
    <form onSubmit={submit}>
      <label>Email<input type="email" name="email" autoComplete="username" required /></label>
      <label>Password<input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
      <label>Confirm password<input type="password" name="confirm" autoComplete="new-password" minLength={8} required /></label>
      <button type="submit" disabled={busy || !configured}>{busy ? 'Creating account…' : 'Create account'}</button>
      <p role="status">{message}</p>
    </form>
    <p><a href={'/login?next=' + encodeURIComponent(nextPath)}>Already have an account? Sign in</a></p>
  </section>;
}
