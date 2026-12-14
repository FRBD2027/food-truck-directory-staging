import { randomUUID } from 'node:crypto';
import { rejectCrossSite, rejectMethod, sendMessage, setupHint } from '../../../lib/api.mjs';
import { readSession } from '../../../lib/directory-session.mjs';
import { canAddPhoto, extensionForType, imageTypeFromBytes, MAX_STORED_BYTES } from '../../../lib/image-files.mjs';
import { adminEditNotice, formatNoticeDate } from '../../../lib/listing-changes.mjs';
import { SUPABASE_URL } from '../../../lib/supabase/env.mjs';

export const config = { api: { bodyParser: { sizeLimit: '3mb' } } };

function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

function imageUrl(path) {
  return SUPABASE_URL + '/storage/v1/object/public/listing-images/'
    + path.split('/').map(encodeURIComponent).join('/');
}

function failure(error, fallback) {
  const hint = setupHint(error);
  if (hint) return hint;
  const message = error?.message || '';
  if (/3 project photos/i.test(message)) return 'The free plan includes 3 project photos. The logo is separate. Remove a photo before adding another.';
  if (message && message.length < 240 && !/password|syntax|stack/i.test(message)) return message;
  return fallback;
}

async function listingForEditor(session, listingId) {
  const row = await session.supabase
    .from('listings')
    .select('id, slug, owner_id, status, photo_limit, body')
    .eq('id', listingId)
    .maybeSingle();
  if (row.error) return { error: failure(row.error, 'We could not open that listing.') };
  const listing = row.data;
  const allowed = listing && (listing.owner_id === session.userId || session.isAdmin)
    && (listing.status === 'published' || listing.status === 'pending');
  if (!allowed) return { error: 'You can add images after you own the listing, or when an admin opens it.' };
  return { listing };
}

async function rememberChange(session, listing, label) {
  const changes = [{ field: label, label, before: '', after: 'updated' }];
  const history = await session.supabase.from('listing_edits').insert({
    listing_id: listing.id,
    editor_id: session.userId,
    editor_email: session.email,
    changes,
  });
  if (history.error) console.error('Image saved; history failed:', listing.id, history.error.message);
  if (session.isAdmin && listing.owner_id && listing.owner_id !== session.userId) {
    const note = await session.supabase.from('owner_notices').insert({
      user_id: listing.owner_id,
      listing_id: listing.id,
      message: adminEditNotice({
        labels: [label],
        listingName: listing.body?.name || 'your listing',
        date: formatNoticeDate(new Date()),
      }),
    });
    if (note.error) console.error('Image saved; owner notice failed:', listing.id, note.error.message);
  }
}

function present(row) {
  return {
    id: row.id,
    kind: row.kind,
    alt: row.alt || '',
    sortOrder: row.sort_order,
    isCover: row.is_cover === true,
    width: row.width,
    height: row.height,
    url: imageUrl(row.storage_path),
  };
}

export default async function listingImages(req, res) {
  if (req.method === 'GET') return listImages(req, res);
  if (rejectMethod(req, res) || rejectCrossSite(req, res)) return;
  const session = await readSession(req, res);
  if (!session.userId) return sendMessage(res, 401, 'Sign in to manage images.');
  const listingId = clean(req.body?.listingId, 80);
  if (!/^[A-Za-z0-9-]{1,80}$/.test(listingId)) return sendMessage(res, 400, 'Open the listing from your account.');
  const found = await listingForEditor(session, listingId);
  if (found.error) return sendMessage(res, 400, found.error);
  const action = req.body?.action || 'upload';
  if (action === 'upload') return uploadImage(req, res, session, found.listing);
  if (action === 'remove') return removeImage(req, res, session, found.listing);
  if (action === 'caption') return captionImage(req, res, session, found.listing);
  if (action === 'cover') return coverImage(req, res, session, found.listing);
  if (action === 'reorder') return reorderImages(req, res, session, found.listing);
  return sendMessage(res, 400, 'That image action is not available.');
}

async function listImages(req, res) {
  const session = await readSession(req, res);
  if (!session.userId) return sendMessage(res, 401, 'Sign in to manage images.');
  const listingId = clean(req.query?.listingId, 80);
  if (!/^[A-Za-z0-9-]{1,80}$/.test(listingId)) return sendMessage(res, 400, 'Open the listing from your account.');
  const found = await listingForEditor(session, listingId);
  if (found.error) return sendMessage(res, 400, found.error);
  const images = await session.supabase
    .from('listing_images')
    .select('id, kind, storage_path, alt, sort_order, is_cover, width, height')
    .eq('listing_id', listingId)
    .order('sort_order', { ascending: true });
  if (images.error) return sendMessage(res, 400, failure(images.error, 'Images are not ready yet.'));
  return res.status(200).json({
    message: 'Images loaded.',
    photoLimit: found.listing.photo_limit ?? 3,
    isAdmin: session.isAdmin,
    images: (images.data || []).map(present),
  });
}

async function uploadImage(req, res, session, listing) {
  const kind = req.body?.kind === 'logo' ? 'logo' : req.body?.kind === 'photo' ? 'photo' : '';
  if (!kind) return sendMessage(res, 400, 'Choose a logo or a project photo.');
  const alt = clean(req.body?.alt, 200);
  const mimeHint = clean(req.body?.mime, 40);
  const width = Number(req.body?.width);
  const height = Number(req.body?.height);
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 4000 || height > 4000) {
    return sendMessage(res, 400, 'That image size is not valid. Try the file again.');
  }
  let bytes;
  try {
    bytes = Buffer.from(String(req.body?.base64 || ''), 'base64');
  } catch {
    return sendMessage(res, 400, 'That image could not be read.');
  }
  if (!bytes.length || bytes.length > MAX_STORED_BYTES) {
    return sendMessage(res, 400, 'That image is too large. The site shrinks photos before upload; try a simpler JPG.');
  }
  const mime = imageTypeFromBytes(bytes);
  if (!mime || (mimeHint && mimeHint !== mime)) {
    return sendMessage(res, 400, 'Use a JPG, PNG, or WebP image. SVG files are not accepted.');
  }
  if (kind === 'photo') {
    const existing = await session.supabase
      .from('listing_images')
      .select('id', { count: 'exact', head: true })
      .eq('listing_id', listing.id)
      .eq('kind', 'photo');
    if (existing.error) return sendMessage(res, 400, failure(existing.error, 'Images are not ready yet.'));
    if (!canAddPhoto({ count: existing.count || 0, limit: listing.photo_limit, isAdmin: session.isAdmin })) {
      return sendMessage(res, 400, 'The free plan includes 3 project photos. The logo is separate. Remove a photo before adding another.');
    }
  }

  const ext = extensionForType(mime);
  const path = kind === 'logo'
    ? listing.id + '/logo.' + ext
    : listing.id + '/' + randomUUID() + '.' + ext;

  if (kind === 'logo') {
    const old = await session.supabase.from('listing_images').select('id, storage_path').eq('listing_id', listing.id).eq('kind', 'logo').maybeSingle();
    if (old.data) {
      await session.supabase.storage.from('listing-images').remove([old.data.storage_path]);
      await session.supabase.from('listing_images').delete().eq('id', old.data.id);
    }
  }

  const uploaded = await session.supabase.storage.from('listing-images').upload(path, new Blob([bytes], { type: mime }), {
    contentType: mime,
    upsert: false,
  });
  if (uploaded.error) return sendMessage(res, 400, failure(uploaded.error, 'The image could not be stored.'));

  const count = await session.supabase.from('listing_images').select('id').eq('listing_id', listing.id).eq('kind', 'photo');
  const inserted = await session.supabase.from('listing_images').insert({
    listing_id: listing.id,
    kind,
    storage_path: path,
    alt,
    sort_order: kind === 'photo' ? (count.data || []).length : 0,
    is_cover: kind === 'photo' && (count.data || []).length === 0,
    width,
    height,
  }).select('id, kind, storage_path, alt, sort_order, is_cover, width, height').single();
  if (inserted.error) {
    await session.supabase.storage.from('listing-images').remove([path]);
    return sendMessage(res, 400, failure(inserted.error, 'The image could not be saved.'));
  }
  await rememberChange(session, listing, kind === 'logo' ? 'logo' : 'photo');
  return res.status(201).json({ message: kind === 'logo' ? 'Logo saved.' : 'Photo added.', image: present(inserted.data) });
}

async function removeImage(req, res, session, listing) {
  const imageId = clean(req.body?.imageId, 80);
  const row = await session.supabase.from('listing_images').select('id, kind, storage_path').eq('id', imageId).eq('listing_id', listing.id).maybeSingle();
  if (!row.data) return sendMessage(res, 404, 'That image is already gone.');
  const removed = await session.supabase.from('listing_images').delete().eq('id', row.data.id);
  if (removed.error) return sendMessage(res, 400, failure(removed.error, 'The image could not be removed.'));
  await session.supabase.storage.from('listing-images').remove([row.data.storage_path]);
  await rememberChange(session, listing, row.data.kind === 'logo' ? 'logo' : 'photo');
  return sendMessage(res, 200, row.data.kind === 'logo' ? 'Logo removed.' : 'Photo removed.');
}

async function captionImage(req, res, session, listing) {
  const imageId = clean(req.body?.imageId, 80);
  const alt = clean(req.body?.alt, 200);
  const saved = await session.supabase.from('listing_images').update({ alt }).eq('id', imageId).eq('listing_id', listing.id).select('id').maybeSingle();
  if (!saved.data) return sendMessage(res, 400, 'That caption could not be saved.');
  await rememberChange(session, listing, 'photo caption');
  return sendMessage(res, 200, 'Caption saved.');
}

async function coverImage(req, res, session, listing) {
  const imageId = clean(req.body?.imageId, 80);
  const cleared = await session.supabase.from('listing_images').update({ is_cover: false }).eq('listing_id', listing.id).eq('kind', 'photo');
  if (cleared.error) return sendMessage(res, 400, failure(cleared.error, 'The main photo could not be changed.'));
  const saved = await session.supabase.from('listing_images').update({ is_cover: true }).eq('id', imageId).eq('listing_id', listing.id).eq('kind', 'photo').select('id').maybeSingle();
  if (!saved.data) return sendMessage(res, 400, 'Choose one of the project photos.');
  await rememberChange(session, listing, 'cover photo');
  return sendMessage(res, 200, 'Main photo updated.');
}

async function reorderImages(req, res, session, listing) {
  const order = Array.isArray(req.body?.order) ? req.body.order.filter(id => typeof id === 'string') : [];
  if (!order.length) return sendMessage(res, 400, 'Nothing to reorder.');
  for (let index = 0; index < order.length; index += 1) {
    const saved = await session.supabase.from('listing_images').update({ sort_order: index }).eq('id', order[index]).eq('listing_id', listing.id).eq('kind', 'photo');
    if (saved.error) return sendMessage(res, 400, failure(saved.error, 'The photo order could not be saved.'));
  }
  await rememberChange(session, listing, 'photo order');
  return sendMessage(res, 200, 'Photo order saved.');
}
