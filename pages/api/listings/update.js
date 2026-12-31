import { rejectCrossSite, rejectMethod, sendMessage, setupHint } from '../../../lib/api.mjs';
import { adminEditNotice, formatNoticeDate, listingChanges } from '../../../lib/listing-changes.mjs';
import { readSession } from '../../../lib/directory-session.mjs';
import { listingFromInput, resolveListingSlug } from '../../../lib/listing-fields.mjs';

export const config = { api: { bodyParser: { sizeLimit: '64kb' } } };

export default async function updateListing(req, res) {
  if (rejectMethod(req, res) || rejectCrossSite(req, res)) return;
  const session = await readSession(req, res);
  if (!session.configured) return sendMessage(res, 503, 'Builder sign-in is not configured on this site yet.');
  if (!session.userId) return sendMessage(res, 401, 'Sign in before editing a listing.');

  const id = typeof req.body?.id === 'string' ? req.body.id : '';
  if (!/^[A-Za-z0-9-]{1,80}$/.test(id)) return sendMessage(res, 400, 'Open the listing from your account page.');

  const current = await session.supabase
    .from('listings')
    .select('id, slug, body, owner_id, status')
    .eq('id', id)
    .maybeSingle();
  if (current.error) return sendMessage(res, 503, setupHint(current.error) || 'We could not open that listing.');
  const isOwner = current.data?.owner_id === session.userId;
  if (!current.data || current.data.status !== 'published' || (!isOwner && !session.isAdmin)) {
    return sendMessage(res, 403, 'You can edit a listing after your claim or submission is approved.');
  }

  const input = session.isAdmin ? req.body : { ...req.body, slug: current.data.slug };
  const parsed = listingFromInput(input, { id, mode: 'edit', current: current.data.body || {} });
  if (!parsed.ok) return sendMessage(res, 400, parsed.message);
  const slug = resolveListingSlug({
    isAdmin: session.isAdmin,
    mode: 'edit',
    submittedSlug: parsed.slug,
    currentSlug: current.data.slug,
    name: parsed.body.name,
  });
  parsed.slug = slug;
  parsed.body.slug = slug;
  const changes = listingChanges(current.data.body || {}, current.data.slug, parsed.body, parsed.slug);
  if (changes.length === 0) return sendMessage(res, 200, 'No changes to save.');

  const saved = await session.supabase
    .from('listings')
    .update({ slug: parsed.slug, body: parsed.body })
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (saved.error || !saved.data) {
    console.error('Listing update failed:', saved.error?.code || saved.error?.message || 'no row');
    if (saved.error?.code === '23505') return sendMessage(res, 400, 'That listing link is already used. Enter a different one.');
    const hint = saved.error ? setupHint(saved.error) : '';
    return sendMessage(res, 400, hint || saved.error?.message || 'We could not save the listing.');
  }

  const history = await session.supabase.from('listing_edits').insert({
    listing_id: id,
    editor_id: session.userId,
    editor_email: session.email,
    changes,
  });
  if (history.error) console.error('Listing saved; history failed:', id, history.error.message);

  const ownerId = current.data.owner_id;
  if (session.isAdmin && ownerId && ownerId !== session.userId) {
    const note = await session.supabase.from('owner_notices').insert({
      user_id: ownerId,
      listing_id: id,
      message: adminEditNotice({
        labels: changes.map(change => change.label),
        listingName: parsed.body.name || current.data.body?.name || 'your listing',
        date: formatNoticeDate(new Date()),
      }),
    });
    if (note.error) console.error('Listing saved; owner notice failed:', id, note.error.message);
  }
  return sendMessage(res, 200, 'Your changes are live.');
}
