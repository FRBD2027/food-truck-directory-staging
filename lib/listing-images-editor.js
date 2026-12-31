import { useEffect, useState } from 'react';
import { prepareListingImage } from './prepare-image';

async function send(body) {
  const response = await fetch('/api/listings/images', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message || 'The image could not be saved.');
  return result;
}

export default function ListingImagesEditor({ listingId, pending = false }) {
  const [images, setImages] = useState([]);
  const [photoLimit, setPhotoLimit] = useState(3);
  const [isAdmin, setIsAdmin] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [logoAlt, setLogoAlt] = useState('');
  const [photoAlt, setPhotoAlt] = useState('');

  async function load() {
    const response = await fetch('/api/listings/images?listingId=' + encodeURIComponent(listingId));
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      setMessage(result.message || 'Images are not available until the image setup is run.');
      return;
    }
    setImages(result.images || []);
    setPhotoLimit(result.photoLimit || 3);
    setIsAdmin(result.isAdmin === true);
    const logo = (result.images || []).find(image => image.kind === 'logo');
    if (logo) setLogoAlt(logo.alt || '');
  }

  useEffect(() => { load(); }, [listingId]);

  const logo = images.find(image => image.kind === 'logo');
  const photos = images.filter(image => image.kind === 'photo');
  const atLimit = !isAdmin && photos.length >= photoLimit;

  async function run(work) {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await work();
      await load();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function upload(event, kind) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await run(async () => {
      const prepared = await prepareListingImage(file, kind);
      const result = await send({
        action: 'upload',
        listingId,
        kind,
        alt: kind === 'logo' ? logoAlt : photoAlt,
        mime: prepared.mime,
        width: prepared.width,
        height: prepared.height,
        base64: prepared.base64,
      });
      setMessage(result.message);
      if (kind === 'photo') setPhotoAlt('');
    });
  }

  return <section className="image-studio">
    <h2>Logo and photos</h2>
    {pending && <p className="notice">These stay hidden until the listing is approved. Then they show on the public page.</p>}
    <div className="image-help">
      <p><b>Logo.</b> Use a square image, 512 by 512 pixels. A PNG with a clear background looks best on the white cards. Wide wordmarks are fine; the site fits them inside the box without stretching. The logo does not count toward the photo limit.</p>
      <p><b>Project photos.</b> Use landscape photos, 1600 by 1200 pixels (4 wide by 3 tall). That matches the gallery frame. Well-lit exterior and interior shots of finished trucks look best. Skip heavy text, collages, and watermarks.</p>
      <p><b>Files.</b> JPG, PNG, or WebP. SVG files are not accepted. Start with a file under 12 MB; the page shrinks it before upload. The free plan includes {photoLimit} project photo{photoLimit === 1 ? '' : 's'}{isAdmin ? ' (admins can add more)' : ''}.</p>
    </div>

    <h3>Company logo</h3>
    {logo && <img key={logo.url} className="logo-preview" src={logo.url} alt={logo.alt || 'Current logo'} />}
    <label>Short description of the logo<input value={logoAlt} onChange={event => setLogoAlt(event.target.value)} maxLength={200} /></label>
    <label className="file-pick">{logo ? 'Replace logo' : 'Upload logo'}
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => upload(event, 'logo')} disabled={busy} />
    </label>
    {logo && <button type="button" disabled={busy} onClick={() => run(async () => {
      const result = await send({ action: 'remove', listingId, imageId: logo.id });
      setMessage(result.message);
    })}>Remove logo</button>}

    <h3>Project photos · {photos.length} of {isAdmin ? photoLimit + '+' : photoLimit}</h3>
    {photos.map((photo, index) => <article key={photo.id} className="photo-row">
      <img src={photo.url} alt="" />
      <div>
        <p>{photo.isCover ? 'Main photo' : 'Gallery photo'} · {index + 1}</p>
        <label>Caption<input defaultValue={photo.alt} maxLength={200} onBlur={event => {
          if (event.target.value === photo.alt) return;
          run(async () => {
            const result = await send({ action: 'caption', listingId, imageId: photo.id, alt: event.target.value });
            setMessage(result.message);
          });
        }} /></label>
        <p>
          <button type="button" disabled={busy || index === 0} onClick={() => run(async () => {
            const order = photos.map(item => item.id);
            const swap = order[index - 1];
            order[index - 1] = order[index];
            order[index] = swap;
            const result = await send({ action: 'reorder', listingId, order });
            setMessage(result.message);
          })}>Move earlier</button>{' '}
          <button type="button" disabled={busy || index === photos.length - 1} onClick={() => run(async () => {
            const order = photos.map(item => item.id);
            const swap = order[index + 1];
            order[index + 1] = order[index];
            order[index] = swap;
            const result = await send({ action: 'reorder', listingId, order });
            setMessage(result.message);
          })}>Move later</button>{' '}
          {!photo.isCover && <button type="button" disabled={busy} onClick={() => run(async () => {
            const result = await send({ action: 'cover', listingId, imageId: photo.id });
            setMessage(result.message);
          })}>Use as the main photo</button>}{' '}
          <button type="button" disabled={busy} onClick={() => run(async () => {
            const result = await send({ action: 'remove', listingId, imageId: photo.id });
            setMessage(result.message);
          })}>Delete</button>
        </p>
      </div>
    </article>)}
    <label>Caption for the next photo<input value={photoAlt} onChange={event => setPhotoAlt(event.target.value)} maxLength={200} /></label>
    <label className="file-pick">Add a project photo
      <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => upload(event, 'photo')} disabled={busy || atLimit} />
    </label>
    {atLimit && <p>You have used all {photoLimit} free project photos. Delete one to add a different photo.</p>}
    <p role="status">{message}</p>
  </section>;
}
