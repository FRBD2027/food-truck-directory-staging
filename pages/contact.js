import { useState } from 'react';
import SeoHead from '../lib/seo-head';

export default function ContactPage() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');
  const [startedAt] = useState(() => Date.now());

  async function submit(event) {
    event.preventDefault();
    if (busy || sent) return;
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.get('name'),
          email: form.get('email'),
          role: form.get('role'),
          message: form.get('message'),
          company_website: form.get('company_website'),
          started_at: startedAt,
        }),
      });
      const result = await response.json().catch(() => ({}));
      setSent(response.ok);
      setMessage(result.message || (response.ok ? 'Thanks. Your message was sent.' : 'We could not send your message. Please try again.'));
    } catch {
      setMessage('We could not send your message. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    <SeoHead
      title="Contact Food Truck Builder Directory"
      description="Contact Food Truck Builder Directory with a question about the site, a listing, or a builder account."
      path="/contact"
    />
    <section className="form-card contact-page">
      <h1>Contact</h1>
      <p>Send a note about the directory, a listing, or a builder account. You can also email <a href="mailto:foodtruckbuilderdirectory@gmail.com">foodtruckbuilderdirectory@gmail.com</a>.</p>
      <p className="notice">Builders: you can claim your free listing from your listing page. Open the company page and use <strong>Claim this listing</strong>.</p>
      {!sent && <form onSubmit={submit} className="stack-form">
        <label>Name<input name="name" autoComplete="name" maxLength={100} required /></label>
        <label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
        <fieldset>
          <legend>I am a</legend>
          <div className="choice-list">
            <label><input type="radio" name="role" value="visitor" required /> Visitor</label>
            <label><input type="radio" name="role" value="builder" /> Builder</label>
            <label><input type="radio" name="role" value="other" /> Other</label>
          </div>
        </fieldset>
        <label>Message<textarea name="message" maxLength={4000} rows={7} required /></label>
        <div className="hp" aria-hidden="true">
          <label>Company website<input name="company_website" tabIndex={-1} autoComplete="off" /></label>
        </div>
        <button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send message'}</button>
      </form>}
      <p role="status">{message}</p>
    </section>
  </>;
}
