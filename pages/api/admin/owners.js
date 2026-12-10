import { rejectCrossSite, rejectMethod, sendMessage, setupHint } from '../../../lib/api.mjs';
import { readSession } from '../../../lib/directory-session.mjs';
import { sendDirectoryEmail, siteOrigin } from '../../../lib/notify.mjs';

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } };

function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

function failure(error) {
  const hint = setupHint(error);
  if (hint) return hint;
  const message = error?.message || '';
  if (message && message.length < 240 && !/password|syntax|stack/i.test(message)) return message;
  return 'That could not be saved.';
}

async function requireAdmin(req, res) {
  const session = await readSession(req, res);
  if (!session.configured) {
    sendMessage(res, 503, 'Builder sign-in is not configured on this site yet.');
    return null;
  }
  if (!session.userId) {
    sendMessage(res, 401, 'Sign in to manage listings.');
    return null;
  }
  if (!session.isAdmin) {
    sendMessage(res, 403, 'Only the directory administrator can do that.');
    return null;
  }
  return session;
}

export default async function owners(req, res) {
  if (rejectMethod(req, res) || rejectCrossSite(req, res)) return;
  const session = await requireAdmin(req, res);
  if (!session) return;
  const action = req.body?.action;

  if (action === 'search') {
    const result = await session.supabase.rpc('admin_search_listings', { p_query: clean(req.body?.query, 80) });
    if (result.error) return sendMessage(res, 400, failure(result.error));
    return res.status(200).json({ message: 'Matches loaded.', listings: result.data || [] });
  }

  if (action === 'lookup') {
    const email = clean(req.body?.email, 254);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return sendMessage(res, 400, 'Enter a valid email address.');
    const result = await session.supabase.rpc('directory_account_by_email', { p_email: email });
    if (result.error) return sendMessage(res, 400, failure(result.error));
    if (!result.data || !result.data.user_id) return sendMessage(res, 404, 'No signed-up account uses that email.');
    return res.status(200).json({
      message: 'Account found.',
      account: {
        userId: result.data.user_id,
        email: result.data.email,
        displayName: result.data.display_name || '',
      },
    });
  }

  if (action !== 'remove' && action !== 'assign') return sendMessage(res, 400, 'Choose remove or change owner.');
  const listingId = clean(req.body?.listingId, 80);
  if (!/^[A-Za-z0-9-]{1,80}$/.test(listingId)) return sendMessage(res, 400, 'Choose a listing from the search results.');
  const notify = req.body?.notify === true;
  const newOwner = action === 'assign' ? clean(req.body?.userId, 80) : null;
  if (action === 'assign' && !/^[0-9a-f-]{36}$/i.test(newOwner || '')) {
    return sendMessage(res, 400, 'Look up the account before saving.');
  }

  const result = await session.supabase.rpc('set_listing_owner', {
    p_listing_id: listingId,
    p_new_owner: newOwner,
  });
  if (result.error) return sendMessage(res, 400, failure(result.error));
  const outcome = result.data || {};
  const rejected = Number(outcome.rejected_claims) || 0;
  const claimNote = rejected === 0
    ? ''
    : ` ${rejected} waiting claim${rejected === 1 ? ' was' : 's were'} rejected.`;

  let emailNote = '';
  if (notify) {
    const origin = siteOrigin(req);
    try {
      if (action === 'remove' && outcome.previous_email) {
        await sendDirectoryEmail({
          to: outcome.previous_email,
          subject: 'A directory listing is no longer on your account',
          text: [
            (outcome.listing_name || 'A listing') + ' is no longer linked to your Food Truck Builder Directory account.',
            'The public page stays up. You can claim it again if this was a mistake.',
            origin && outcome.slug ? origin + '/builders/' + outcome.slug : '',
          ].filter(Boolean).join('\n'),
        });
      }
      if (action === 'assign' && outcome.new_email) {
        const editPath = '/login?next=' + encodeURIComponent('/account/edit/' + listingId);
        await sendDirectoryEmail({
          to: outcome.new_email,
          subject: 'You can now edit ' + (outcome.listing_name || 'a directory listing'),
          text: [
            (outcome.listing_name || 'A listing') + ' is now yours on the Food Truck Builder Directory.',
            'Sign in to edit it:',
            origin ? origin + editPath : editPath,
          ].join('\n'),
        });
      }
    } catch (error) {
      console.error('Owner changed; notification failed:', listingId, error.message);
      emailNote = ' The owner was updated, but the email could not be sent. Preview email only works after the Resend settings are enabled for Preview.';
    }
  }

  const history = await session.supabase.from('listing_edits').insert({
    listing_id: listingId,
    editor_id: session.userId,
    editor_email: session.email,
    changes: [{
      field: 'owner',
      label: 'owner',
      before: outcome.previous_email || '',
      after: outcome.new_email || '',
    }],
  });
  if (history.error) console.error('Owner changed; history failed:', listingId, history.error.message);

  const message = action === 'remove'
    ? 'The listing is unclaimed.' + claimNote + emailNote
    : (outcome.listing_name || 'The listing') + ' now belongs to ' + (outcome.new_email || 'that account') + '.' + claimNote + emailNote;
  return sendMessage(res, 200, message);
}
