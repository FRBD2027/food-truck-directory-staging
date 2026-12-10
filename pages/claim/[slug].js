import { useState } from 'react';
import { publishedListingBySlug } from '../../lib/staging-listings.mjs';
import { loginRedirect, readSession } from '../../lib/directory-session.mjs';

export async function getServerSideProps({ req, res, params }) {
  const slug = params.slug;
  if (!/^[a-z0-9-]+$/.test(slug)) return { notFound: true };
  const session = await readSession(req, res);
  if (!session.configured) return { props: { configured: false } };
  if (!session.userId) return loginRedirect('/claim/' + slug);

  let record = null;
  try {
    record = await publishedListingBySlug(slug);
  } catch (error) {
    console.error('Claim page listing lookup failed:', error.message);
    return { props: { configured: true, unavailable: true } };
  }
  if (!record) return { notFound: true };

  let claimStatus = '';
  if (session.supabase && record.id) {
    const claim = await session.supabase
      .from('listing_claims')
      .select('status')
      .eq('listing_id', record.id)
      .eq('user_id', session.userId)
      .eq('status', 'pending')
      .maybeSingle();
    if (claim.data) claimStatus = 'pending';
  }

  return {
    props: {
      configured: true,
      listingId: record.id,
      name: record.body?.name || slug,
      slug,
      isOwner: record.owner_id === session.userId,
      hasOwner: Boolean(record.owner_id),
      claimStatus,
    },
  };
}

export default function ClaimListing({ configured = false, unavailable = false, listingId = '', name = '', slug = '', isOwner = false, hasOwner = false, claimStatus = '' }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    try {
      const response = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          listingId,
          claimantName: form.get('claimantName'),
          role: form.get('role'),
          otherRole: form.get('otherRole'),
          businessEmail: form.get('businessEmail'),
          phone: form.get('phone'),
          note: form.get('note'),
        }),
      });
      const result = await response.json();
      if (response.ok && !/could not be sent/i.test(result.message || '')) {
        window.location.href = '/account?saved=claim';
        return;
      }
      setMessage(result.message || 'We could not save the claim.');
    } catch {
      setMessage('We could not save the claim. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <section className="form-card">
    <p><a href={'/builders/' + slug}>Back to {name}</a></p>
    <h1>Claim this listing</h1>
    {!configured && <p className="notice error">Builder sign-in is not configured on this site yet.</p>}
    {unavailable && <p className="notice error">The directory could not be opened. Try again in a moment.</p>}
    {isOwner && <p>You already own {name}. <a href={'/account/edit/' + listingId}>Edit the listing</a>.</p>}
    {!isOwner && hasOwner && <p>{name} has already been claimed.</p>}
    {!isOwner && !hasOwner && claimStatus === 'pending' && <p>Your claim for {name} is waiting for review.</p>}
    {!isOwner && !hasOwner && !listingId && configured && !unavailable && <p className="notice">Claiming is not available until the database setup is finished.</p>}
    {!isOwner && !hasOwner && claimStatus !== 'pending' && listingId && configured && !unavailable && <>
      <p>Tell us how you are connected to {name}. Nothing on the public page changes until the claim is approved.</p>
      <form onSubmit={submit}>
        <label>Your name<input name="claimantName" autoComplete="name" maxLength={120} required /></label>
        <label>Your role
          <select name="role" defaultValue="Owner" required>
            <option>Owner</option>
            <option>Manager</option>
            <option>Employee</option>
            <option>Other</option>
          </select>
        </label>
        <label>If you chose Other, describe your role<input name="otherRole" maxLength={60} /></label>
        <label>Business email<input type="email" name="businessEmail" autoComplete="email" maxLength={254} required /></label>
        <label>Phone<input name="phone" autoComplete="tel" maxLength={80} required /></label>
        <label>Note for the reviewer<textarea name="note" maxLength={2000} rows={5} placeholder="For example, your title and how to confirm you work here." /></label>
        <button type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Submit claim'}</button>
        <p role="status">{message}</p>
      </form>
    </>}
  </section>;
}
