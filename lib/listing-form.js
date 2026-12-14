import { useState } from 'react';
import { BUILD_TYPES, SHIPPING_OPTIONS, US_STATES } from './listing-fields.mjs';

async function sendForm(endpoint, payload) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const result = await response.json().catch(() => ({}));
  return { ok: response.ok, message: result.message || 'Something went wrong. Please try again.', id: result.id || '' };
}

export default function ListingForm({ id = '', mode, action, initial, typeOptions = BUILD_TYPES, submitLabel, donePath = '/account' }) {
  const [serviceMode, setServiceMode] = useState(initial.serviceMode || 'unspecified');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setMessage('');
    const form = new FormData(event.currentTarget);
    const payload = {
      id,
      name: form.get('name'),
      slug: form.get('slug'),
      city: form.get('city'),
      state: form.get('state'),
      address: form.get('address'),
      phone: form.get('phone'),
      email: form.get('email'),
      website: form.get('website'),
      hideWebsite: form.get('hideWebsite') === 'on',
      types: form.getAll('types'),
      description: form.get('description'),
      excerpt: form.get('excerpt'),
      serviceMode,
      serviceStates: form.getAll('serviceStates'),
      shipping: form.get('shipping'),
      source: form.get('source'),
      locationSource: form.get('locationSource'),
      checked: form.get('checked'),
      facebook: form.get('facebook'),
      instagram: form.get('instagram'),
      photoSrc: form.get('photoSrc'),
      photoAlt: form.get('photoAlt'),
      photoWidth: form.get('photoWidth'),
      photoHeight: form.get('photoHeight'),
    };
    try {
      const result = await sendForm(action, payload);
      if (result.ok && mode === 'create' && result.id) {
        window.location.href = '/account/edit/' + result.id;
        return;
      }
      if (result.ok && !/could not be sent/i.test(result.message)) {
        window.location.href = donePath;
        return;
      }
      setMessage(result.message);
    } catch {
      setMessage('We could not save the listing. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return <form onSubmit={submit} className="stack-form">
    <fieldset>
      <legend>Business</legend>
      <label>Business name<input name="name" defaultValue={initial.name} maxLength={200} required /></label>
      <label>Listing link
        <input name="slug" defaultValue={initial.slug} maxLength={80} placeholder="river-kitchen-co" />
      </label>
      <p className="help">This becomes the public address, like /builders/river-kitchen-co. Leave it blank on a new listing and we will make one from the name.</p>
      <label>City<input name="city" defaultValue={initial.city} maxLength={100} required /></label>
      <label>State
        <select name="state" defaultValue={initial.state} required>
          <option value="">Choose a state</option>
          {US_STATES.map(state => <option key={state}>{state}</option>)}
        </select>
      </label>
      <label>Street address<input name="address" defaultValue={initial.address} maxLength={200} /></label>
    </fieldset>

    <fieldset>
      <legend>Contact</legend>
      <label>Email<input type="email" name="email" defaultValue={initial.email} maxLength={254} required={mode === 'create'} /></label>
      <label>Phone<input name="phone" defaultValue={initial.phone} maxLength={120} /></label>
      <label>Website<input type="url" name="website" defaultValue={initial.website} placeholder="https://" required /></label>
      <label className="choice"><input type="checkbox" name="hideWebsite" defaultChecked={initial.hideWebsite} /> Hide the website button on the public page</label>
    </fieldset>

    <fieldset>
      <legend>What you build</legend>
      <div className="choice-list">
        {typeOptions.map(type => <label key={type}><input type="checkbox" name="types" value={type} defaultChecked={initial.types.includes(type)} />{type}</label>)}
      </div>
      <label>Nationwide shipping
        <select name="shipping" defaultValue={initial.shipping}>
          {SHIPPING_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      </label>
      <label>Where you work
        <select value={serviceMode} onChange={event => setServiceMode(event.target.value)}>
          <option value="unspecified">Not stated</option>
          <option value="us">Entire United States</option>
          <option value="states">Only selected states</option>
        </select>
      </label>
      {serviceMode === 'states' && <label>States you serve
        <select name="serviceStates" multiple defaultValue={initial.serviceStates} size={8}>
          {US_STATES.map(state => <option key={state}>{state}</option>)}
        </select>
      </label>}
      <p className="help">Hold Ctrl or Command to select more than one state.</p>
    </fieldset>

    <fieldset>
      <legend>Description</legend>
      <label>Short summary<input name="excerpt" defaultValue={initial.excerpt} maxLength={1000} /></label>
      <p className="help">Optional. The directory writes a short summary from the description when this is blank.</p>
      <label>Full description<textarea name="description" defaultValue={initial.description} maxLength={8000} rows={10} required /></label>
    </fieldset>

    <fieldset>
      <legend>Links</legend>
      <label>Research or about link<input type="url" name="source" defaultValue={initial.source} placeholder="https://" /></label>
      <label>Location link<input type="url" name="locationSource" defaultValue={initial.locationSource} placeholder="https://" /></label>
      <p className="help">Leave these blank on a new listing and we will use your website.</p>
      <label>Date these details were checked<input type="date" name="checked" defaultValue={initial.checked} required /></label>
      <label>Facebook<input type="url" name="facebook" defaultValue={initial.facebook} placeholder="https://www.facebook.com/your-page" /></label>
      <label>Instagram<input type="url" name="instagram" defaultValue={initial.instagram} placeholder="https://www.instagram.com/your-page" /></label>
    </fieldset>

    <fieldset>
      <legend>Existing photo</legend>
      <p className="help">Photo uploads are not available yet. You can point at a photo that is already on the site, or leave this blank.</p>
      <label>Photo link<input name="photoSrc" defaultValue={initial.photoSrc} /></label>
      <label>Photo description<input name="photoAlt" defaultValue={initial.photoAlt} maxLength={200} /></label>
      <label>Width in pixels<input name="photoWidth" inputMode="numeric" defaultValue={initial.photoWidth} /></label>
      <label>Height in pixels<input name="photoHeight" inputMode="numeric" defaultValue={initial.photoHeight} /></label>
    </fieldset>

    <button type="submit" disabled={busy}>{busy ? 'Saving…' : submitLabel}</button>
    <p role="status">{message}</p>
  </form>;
}
