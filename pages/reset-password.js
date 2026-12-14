import { useState } from 'react';
import { readSession } from '../lib/directory-session.mjs';
import { createBrowserSupabase } from '../lib/supabase/browser';

export async function getServerSideProps({ req, res }) {
  const session = await readSession(req, res);
  return { props: { ready: Boolean(session.userId), configured: session.configured } };
}

export default function ResetPassword({ ready, configured }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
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
    const supabase = createBrowserSupabase();
    if (!supabase) {
      setMessage('Builder sign-in is not configured on this site yet.');
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    if (error) {
      setMessage('We could not save the new password. Request a fresh reset link and try again.');
      setBusy(false);
      return;
    }
    window.location.href = '/account';
  }

  return <section className="form-card">
    <h1>Choose a new password</h1>
    {!configured && <p className="notice error">Builder sign-in is not configured on this site yet.</p>}
    {!ready && <p>Open the reset link from your email first. <a href="/forgot-password">Send a new link</a>.</p>}
    {ready && <form onSubmit={submit}>
      <label>New password<input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
      <label>Confirm password<input type="password" name="confirm" autoComplete="new-password" minLength={8} required /></label>
      <button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Save password'}</button>
      <p role="status">{message}</p>
    </form>}
  </section>;
}
