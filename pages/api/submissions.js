import { randomUUID } from 'node:crypto';
import { rejectCrossSite, rejectMethod, sendMessage, setupHint } from '../../lib/api.mjs';
import { readSession } from '../../lib/directory-session.mjs';
import { listingFromInput, resolveListingSlug } from '../../lib/listing-fields.mjs';
import { sendDirectoryEmail, siteOrigin } from '../../lib/notify.mjs';

export const config = { api: { bodyParser: { sizeLimit: '64kb' } } };

function failureMessage(error) {
  const hint = setupHint(error);
  if (hint) return hint;
  if (error?.code === '23505') return 'That listing link is already used. Enter a different one.';
  if (error?.code === '42501' || /row-level security/i.test(error?.message || '')) {
    return 'You do not have permission to submit this listing.';
  }
  const message = error?.message || '';
  if (message && message.length < 240 && !/password|syntax|stack/i.test(message)) return message;
  return 'We could not save the listing. Check the form and try again.';
}

export default async function submissions(req, res) {
  if (rejectMethod(req, res) || rejectCrossSite(req, res)) return;
  const session = await readSession(req, res);
  if (!session.configured) return sendMessage(res, 503, 'Builder sign-in is not configured on this site yet.');
  if (!session.userId) return sendMessage(res, 401, 'Sign in before submitting a listing.');

  const id = 'submission-' + randomUUID();
  const input = session.isAdmin ? req.body : { ...req.body, slug: '' };
  const parsed = listingFromInput(input, { id, mode: 'create' });
  if (!parsed.ok) return sendMessage(res, 400, parsed.message);
  const slug = resolveListingSlug({
    isAdmin: session.isAdmin,
    mode: 'create',
    submittedSlug: parsed.slug,
    name: parsed.body.name,
  });
  parsed.slug = slug;
  parsed.body.slug = slug;

  let savedSlug = '';
  let lastError = null;
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    const slug = attempt === 1 ? parsed.slug : parsed.slug + '-' + attempt;
    const body = { ...parsed.body, id, slug };
    const inserted = await session.supabase.from('listings').insert({
      id,
      slug,
      revision: 1,
      body,
      owner_id: session.userId,
      status: 'pending',
    }).select('id').maybeSingle();
    if (!inserted.error) {
      savedSlug = slug;
      lastError = null;
      break;
    }
    lastError = inserted.error;
    if (inserted.error.code !== '23505') break;
  }
  if (lastError) {
    console.error('Submission insert failed:', lastError.code || lastError.message);
    return sendMessage(res, 400, failureMessage(lastError));
  }

  const origin = siteOrigin(req);
  try {
    await sendDirectoryEmail({
      replyTo: parsed.body.email || session.email,
      subject: 'New directory listing waiting for review',
      text: [
        'A builder submitted a new listing. It stays hidden until you approve it.',
        '',
        'Name: ' + parsed.body.name,
        'City: ' + parsed.body.city + ', ' + parsed.body.state,
        'Website: ' + parsed.body.website,
        'Email: ' + (parsed.body.email || 'none'),
        'Phone: ' + (parsed.body.phone || 'none'),
        'Build types: ' + parsed.body.types,
        'Account email: ' + (session.email || 'not on the sign-in token'),
        'Listing id: ' + id,
        'Proposed link: ' + savedSlug,
        'Review queue: ' + (origin ? origin + '/review' : '/review'),
        '',
        parsed.body.description,
      ].join('\n'),
    });
  } catch (error) {
    console.error('Submission saved; notification failed:', id, error.message);
    return res.status(201).json({ message: 'Your listing was submitted and is waiting for review. The notification email could not be sent, but it is in the admin queue.', id });
  }
  return res.status(201).json({ message: 'Your listing was submitted and is waiting for review. You can add a logo and photos on the next page. They stay hidden until the listing is approved.', id });
}
