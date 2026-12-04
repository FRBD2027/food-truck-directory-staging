import {useState} from 'react';

export default function QuotePage() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState('');

  async function submit(event) {
    event.preventDefault();
    if (busy || sent) return;
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/quote', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(Object.fromEntries(new FormData(event.currentTarget)))
      });
      const result = await response.json();
      setSent(response.ok);
      setMessage(result.message);
    } catch {
      setMessage('We could not confirm receipt. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <section style={{maxWidth: '38rem', margin: '2rem auto'}}>
    <a href="/">Back to the directory</a>
    <h1>Request a Custom Quote</h1>
    <p>Tell us what you want to build so we can help you find suitable builders.</p>
    {!sent && <form onSubmit={submit} style={{display: 'grid', gap: '1rem'}}>
      <label>Full name<input name="name" autoComplete="name" maxLength={100} required /></label>
      <label>Email<input type="email" name="email" autoComplete="email" maxLength={254} required /></label>
      <label>City and state<input name="location" maxLength={150} required /></label>
      <label>Build type<select name="build_type" required defaultValue="">
        <option value="" disabled>Select a build type</option>
        <option>Food truck</option><option>Concession trailer</option><option>Other / unsure</option>
      </select></label>
      <label>Project details<textarea name="details" maxLength={3000} rows={6} required
        placeholder="Tell us about your menu, equipment, budget, and target date." /></label>
      <button type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit quote request'}</button>
    </form>}
    <p role="status">{message}</p>
  </section>;
}
