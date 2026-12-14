import { useState } from 'react';
import { loginRedirect, readSession } from '../../lib/directory-session.mjs';

function OwnerNotes({ notes }) {
  const [items, setItems] = useState(notes);
  const [message, setMessage] = useState('');

  async function dismiss(id) {
    const response = await fetch('/api/account/notices', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      setMessage(result.message || 'Could not dismiss that notice.');
      return;
    }
    setItems(current => current.filter(item => item.id !== id));
    setMessage('');
  }

  if (!items.length) return null;
  return <section>
    <h2>Updates from the directory</h2>
    {items.map(item => <article key={item.id}>
      <p>{item.message}</p>
      <button type="button" onClick={() => dismiss(item.id)}>Dismiss</button>
    </article>)}
    <p role="status">{message}</p>
  </section>;
}

const statusLabel = {
  published: 'Live on the site',
  pending: 'Waiting for review',
  rejected: 'Not accepted',
};

const savedMessage = {
  edit: 'Your changes are live on the public listing.',
  new: 'Your listing was submitted and is waiting for review.',
  claim: 'Your claim was submitted and is waiting for review.',
};

function when(value) {
  return typeof value === 'string' ? value.slice(0, 16).replace('T', ' ') + ' UTC' : '';
}

export async function getServerSideProps({ req, res, query }) {
  const session = await readSession(req, res);
  if (!session.configured) return { props: { configured: false } };
  if (!session.userId) return loginRedirect('/account' + (query.saved ? '?saved=' + query.saved : ''));

  const listings = await session.supabase
    .from('listings')
    .select('id, slug, status, body, updated_at')
    .eq('owner_id', session.userId)
    .order('updated_at', { ascending: false });
  const claims = await session.supabase
    .from('listing_claims')
    .select('id, status, role, created_at, listing_id, listings(slug, body)')
    .eq('user_id', session.userId)
    .order('created_at', { ascending: false });
  const notes = await session.supabase
    .from('owner_notices')
    .select('id, message')
    .eq('user_id', session.userId)
    .is('dismissed_at', null)
    .order('created_at', { ascending: false });

  const warning = listings.error || claims.error
    ? 'The account database is not ready yet. Run the Supabase setup steps, then reload this page.'
    : '';

  return {
    props: {
      configured: true,
      email: session.email,
      isAdmin: session.isAdmin,
      notice: savedMessage[query.saved] || '',
      warning,
      listings: (listings.data || []).map(row => ({
        id: row.id,
        slug: row.slug,
        status: row.status,
        name: row.body?.name || row.slug,
        updatedAt: when(row.updated_at),
      })),
      claims: (claims.data || []).map(row => ({
        id: row.id,
        status: row.status,
        role: row.role,
        createdAt: when(row.created_at),
        name: row.listings?.body?.name || 'Listing',
        slug: row.listings?.slug || '',
      })),
      notes: (notes.error ? [] : notes.data || []).map(row => ({ id: row.id, message: row.message })),
    },
  };
}

export default function Account({ configured = false, email = '', isAdmin = false, notice = '', warning = '', listings = [], claims = [], notes = [] }) {
  if (!configured) {
    return <section className="form-card">
      <h1>Your account</h1>
      <p className="notice error">Builder sign-in is not configured on this site yet.</p>
    </section>;
  }

  return <section>
    <h1>Your account</h1>
    <p>Signed in as {email || 'your account'}.</p>
    {notice && <p className="notice" role="status">{notice}</p>}
    {warning && <p className="notice error">{warning}</p>}
    <OwnerNotes notes={notes} />
    {isAdmin && <p><a className="cta" href="/review">Review claims and new listings</a></p>}
    <p><a className="cta" href="/account/submit">Submit a company that is not listed</a></p>

    <h2>Your listings</h2>
    {listings.length === 0 && <p>You do not own a listing yet. Find your company in the directory and choose Claim this listing, or submit a new one.</p>}
    {listings.map(listing => <article key={listing.id}>
      <h3>{listing.name}</h3>
      <p>{statusLabel[listing.status] || listing.status}</p>
      {listing.status === 'published' && <>
        <p><a href={'/builders/' + listing.slug}>View public page</a></p>
        <p><a href={'/account/edit/' + listing.id}>Edit listing</a></p>
      </>}
      {listing.status === 'pending' && <p><a href={'/account/edit/' + listing.id}>Add a logo and photos</a>. The written details can be edited after the listing is approved. It stays hidden until then.</p>}
      {listing.status === 'rejected' && <p>This submission was not accepted. You can submit a new listing if the details were wrong.</p>}
      {listing.updatedAt && <p>Updated {listing.updatedAt}</p>}
    </article>)}

    <h2>Your claims</h2>
    {claims.length === 0 && <p>No claims yet.</p>}
    {claims.map(claim => <article key={claim.id}>
      <h3>{claim.name}</h3>
      <p>{statusLabel[claim.status] || claim.status} · {claim.role}</p>
      {claim.slug && <p><a href={'/builders/' + claim.slug}>View listing</a></p>}
      <p>Submitted {claim.createdAt}</p>
    </article>)}
  </section>;
}
