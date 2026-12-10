import { rejectCrossSite, rejectMethod, sendMessage, setupHint } from '../../../lib/api.mjs';
import { readSession } from '../../../lib/directory-session.mjs';
import { listingFromInput } from '../../../lib/listing-fields.mjs';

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
  if (!current.data || current.data.owner_id !== session.userId || current.data.status !== 'published') {
    return sendMessage(res, 403, 'You can edit a listing after your claim or submission is approved.');
  }

  const parsed = listingFromInput(req.body, { id, mode: 'edit', current: current.data.body || {} });
  if (!parsed.ok) return sendMessage(res, 400, parsed.message);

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
  return sendMessage(res, 200, 'Your changes are live.');
}
