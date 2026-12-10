import { useState } from 'react';

async function post(body) {
  const response = await fetch('/api/admin/owners', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  return { ok: response.ok, ...result };
}

export default function OwnerManager() {
  const [query, setQuery] = useState('');
  const [listings, setListings] = useState([]);
  const [selected, setSelected] = useState(null);
  const [lookupEmail, setLookupEmail] = useState('');
  const [account, setAccount] = useState(null);
  const [removeNotify, setRemoveNotify] = useState(false);
  const [assignNotify, setAssignNotify] = useState(true);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function search(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setSelected(null);
    setAccount(null);
    const result = await post({ action: 'search', query });
    setBusy(false);
    if (!result.ok) {
      setListings([]);
      setMessage(result.message || 'The search failed.');
      return;
    }
    setListings(result.listings || []);
    if (!(result.listings || []).length) setMessage('No published listing matches that name.');
  }

  function choose(listing) {
    setSelected(listing);
    setAccount(null);
    setLookupEmail('');
    setRemoveNotify(false);
    setAssignNotify(true);
    setMessage('');
  }

  async function lookup(event) {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    const result = await post({ action: 'lookup', email: lookupEmail });
    setBusy(false);
    if (!result.ok) {
      setAccount(null);
      setMessage(result.message || 'No account was found.');
      return;
    }
    setAccount(result.account);
  }

  async function changeOwner(action) {
    if (!selected) return;
    setBusy(true);
    setMessage('');
    const result = await post({
      action,
      listingId: selected.id,
      userId: account?.userId,
      notify: action === 'remove' ? removeNotify : assignNotify,
    });
    setBusy(false);
    setMessage(result.message || (result.ok ? 'Saved.' : 'That could not be saved.'));
    if (!result.ok) return;
    setSelected(current => current && ({
      ...current,
      owner_email: action === 'remove' ? null : account?.email || null,
      owner_name: action === 'remove' ? '' : account?.displayName || '',
    }));
    setListings(current => current.map(item => item.id === selected.id ? {
      ...item,
      owner_email: action === 'remove' ? null : account?.email || null,
      owner_name: action === 'remove' ? '' : account?.displayName || '',
    } : item));
    if (action === 'assign') setAccount(null);
  }

  return <section>
    <h2>Manage owners</h2>
    <p>Search for a published listing. Removing the owner makes it claimable again. Changing the owner does not change the public text, and you do not become the owner.</p>
    <form onSubmit={search}>
      <label>Business name<input value={query} onChange={event => setQuery(event.target.value)} /></label>
      <button type="submit" disabled={busy}>Find listing</button>
    </form>
    {listings.length > 0 && <ul>
      {listings.map(listing => <li key={listing.id}>
        <button type="button" onClick={() => choose(listing)}>{listing.name}</button>
        {' '}{listing.city}, {listing.state}
        {' · '}{listing.owner_email ? 'Owner: ' + listing.owner_email : 'Unclaimed'}
      </li>)}
    </ul>}
    {selected && <article>
      <h3>{selected.name}</h3>
      <p>{selected.owner_email ? 'Current owner: ' + (selected.owner_name ? selected.owner_name + ' · ' : '') + selected.owner_email : 'This listing is unclaimed.'}</p>
      <p><a href={'/builders/' + selected.slug}>View public page</a> · <a href={'/account/edit/' + selected.id}>Edit this listing</a></p>
      <form onSubmit={event => { event.preventDefault(); changeOwner('remove'); }}>
        <label className="choice"><input type="checkbox" checked={removeNotify} onChange={event => setRemoveNotify(event.target.checked)} /> Notify the previous owner by email</label>
        <button type="submit" disabled={busy || !selected.owner_email}>Remove owner</button>
      </form>
      <form onSubmit={lookup}>
        <label>New owner email<input type="email" value={lookupEmail} onChange={event => { setLookupEmail(event.target.value); setAccount(null); }} /></label>
        <button type="submit" disabled={busy}>Look up account</button>
      </form>
      {account && <form onSubmit={event => { event.preventDefault(); changeOwner('assign'); }}>
        <p>Make this account the owner?</p>
        <p><b>{account.displayName || 'No name is saved on this account'}</b><br />{account.email}</p>
        <label className="choice"><input type="checkbox" checked={assignNotify} onChange={event => setAssignNotify(event.target.checked)} /> Notify the new owner by email</label>
        <button type="submit" disabled={busy}>Save new owner</button>
      </form>}
    </article>}
    <p role="status">{message}</p>
  </section>;
}
