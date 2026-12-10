import { useState } from 'react';
import OwnerManager from '../lib/owner-manager';
import { loginRedirect, readSession } from '../lib/directory-session.mjs';

function when(value) {
  return typeof value === 'string' ? value.slice(0, 16).replace('T', ' ') + ' UTC' : '';
}

function summary(body) {
  return {
    name: body?.name || '',
    city: body?.city || '',
    state: body?.state || '',
    phone: body?.phone || '',
    email: body?.email || '',
    website: body?.website || '',
    types: body?.types || '',
    shipping: body?.shipping || '',
    service: body?.service || '',
    description: body?.description || '',
  };
}

export async function getServerSideProps({ req, res }) {
  const session = await readSession(req, res);
  if (!session.configured) return { props: { configured: false } };
  if (!session.userId) return loginRedirect('/review');
  if (session.needsSetup) return { props: { configured: true, needsSetup: true } };
  if (!session.isAdmin) return { props: { configured: true, forbidden: true, email: session.email } };

  const claims = await session.supabase
    .from('listing_claims')
    .select('id, claimant_name, role, business_email, phone, note, account_email, created_at, listing_id, listings(slug, body)')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  const submissions = await session.supabase
    .from('listings')
    .select('id, slug, body, created_at')
    .eq('status', 'pending')
    .order('created_at', { ascending: true });
  const warning = claims.error || submissions.error
    ? 'The review tables are not ready yet. Run the Supabase setup steps, then reload this page.'
    : '';

  return {
    props: {
      configured: true,
      isAdmin: true,
      warning,
      claims: (claims.data || []).map(row => ({
        id: row.id,
        claimantName: row.claimant_name,
        role: row.role,
        businessEmail: row.business_email,
        phone: row.phone,
        note: row.note || '',
        accountEmail: row.account_email || '',
        createdAt: when(row.created_at),
        listingName: row.listings?.body?.name || row.listing_id,
        listingSlug: row.listings?.slug || '',
      })),
      submissions: (submissions.data || []).map(row => ({
        id: row.id,
        slug: row.slug,
        createdAt: when(row.created_at),
        ...summary(row.body),
      })),
    },
  };
}

export default function ReviewQueue({ configured = false, needsSetup = false, forbidden = false, email = '', warning = '', claims = [], submissions = [] }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState('');

  async function review(kind, action, id) {
    setBusy(id + action);
    setMessage('');
    try {
      const response = await fetch('/api/admin/review', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind, action, id }),
      });
      const result = await response.json();
      if (!response.ok) {
        setMessage(result.message || 'The review could not be saved.');
        setBusy('');
        return;
      }
      window.location.reload();
    } catch {
      setMessage('The review could not be saved. Please try again.');
      setBusy('');
    }
  }

  if (!configured) return <section><h1>Review queue</h1><p className="notice error">Builder sign-in is not configured on this site yet.</p></section>;
  if (needsSetup) return <section><h1>Review queue</h1><p className="notice error">The review tables are not ready yet. Run the Supabase setup steps, then reload this page.</p></section>;
  if (forbidden) {
    return <section>
      <h1>Review queue</h1>
      <p>This page is for the directory administrator. You are signed in as {email || 'a builder account'}, which is not an admin yet.</p>
      <p><a href="/account">Back to your account</a></p>
    </section>;
  }

  return <section>
    <p><a href="/account">Your account</a></p>
    <h1>Review queue</h1>
    <p>Approve a claim to make that person the owner. Other waiting claims for the same listing are rejected. Approve a new listing to publish it and leave the submitter as the owner. After that, their edits go live without another review.</p>
    {warning && <p className="notice error">{warning}</p>}
    <p role="status">{message}</p>

    <h2>Claims waiting · {claims.length}</h2>
    {claims.length === 0 && <p>No claims are waiting.</p>}
    {claims.map(claim => <article key={claim.id}>
      <h3>{claim.listingName}</h3>
      {claim.listingSlug && <p><a href={'/builders/' + claim.listingSlug}>View public page</a></p>}
      <p>Submitted {claim.createdAt}</p>
      <p>Name: {claim.claimantName}</p>
      <p>Role: {claim.role}</p>
      <p>Business email: <a href={'mailto:' + claim.businessEmail}>{claim.businessEmail}</a></p>
      <p>Phone: {claim.phone}</p>
      <p>Account email: {claim.accountEmail || 'not recorded'}</p>
      {claim.note && <p>Note: {claim.note}</p>}
      <p>
        <button type="button" disabled={Boolean(busy)} onClick={() => review('claim', 'approve', claim.id)}>Approve and make them the owner</button>{' '}
        <button type="button" disabled={Boolean(busy)} onClick={() => review('claim', 'reject', claim.id)}>Reject this claim</button>
      </p>
    </article>)}

    <h2>New listings waiting · {submissions.length}</h2>
    {submissions.length === 0 && <p>No new listings are waiting.</p>}
    {submissions.map(listing => <article key={listing.id}>
      <h3>{listing.name}</h3>
      <p>{listing.city}, {listing.state}</p>
      <p>Submitted {listing.createdAt}</p>
      <p>Proposed link: /builders/{listing.slug}</p>
      <p>Website: {listing.website ? <a href={listing.website}>{listing.website}</a> : 'none'}</p>
      <p>Email: {listing.email || 'none'}</p>
      <p>Phone: {listing.phone || 'none'}</p>
      <p>Build types: {listing.types}</p>
      <p>Shipping: {listing.shipping}</p>
      <p>Service area: {listing.service === 'US' ? 'United States' : (listing.service || 'not stated')}</p>
      <p className="profile-copy">{listing.description}</p>
      <p>
        <button type="button" disabled={Boolean(busy)} onClick={() => review('submission', 'approve', listing.id)}>Approve and publish</button>{' '}
        <button type="button" disabled={Boolean(busy)} onClick={() => review('submission', 'reject', listing.id)}>Reject this submission</button>
      </p>
    </article>)}
    <OwnerManager />
  </section>;
}
