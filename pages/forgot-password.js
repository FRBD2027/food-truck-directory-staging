import { useState } from 'react';
import { createBrowserSupabase } from '../lib/supabase/browser';

export default function ForgotPassword() {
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
    setBusy(true);
    const email = String(new FormData(event.currentTarget).get('email') || '').trim();
    const origin = window.location.origin;
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: origin + '/auth/confirm?next=/reset-password',
    });
    setBusy(false);
    if (error && /redirect|url|rate|config/i.test(error.message || '')) {
      setMessage('The reset email could not be sent. The site address may still need to be allowed in Supabase.');
      return;
    }
    setMessage('If an account exists for that email, we sent a link to choose a new password.');
  }

  return <section className="form-card">
    <h1>Reset your password</h1>
    <p>We will email you a link. It expires, so open it on this same site.</p>
    <form onSubmit={submit}>
      <label>Email<input type="email" name="email" autoComplete="username" required /></label>
      <button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send reset link'}</button>
      <p role="status">{message}</p>
    </form>
    <p><a href="/login">Back to sign in</a></p>
  </section>;
}
