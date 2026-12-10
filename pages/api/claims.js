import { rejectCrossSite, rejectMethod, sendMessage, setupHint } from '../../lib/api.mjs';
import { readSession } from '../../lib/directory-session.mjs';
import { sendDirectoryEmail, siteOrigin } from '../../lib/notify.mjs';

export const config = { api: { bodyParser: { sizeLimit: '16kb' } } };

const roles = ['Owner', 'Manager', 'Employee', 'Other'];

function text(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

function claimError(error) {
  const hint = setupHint(error);
  if (hint) return hint;
  if (error?.code === '23505') return 'You already have a claim waiting for this listing.';
  if (error?.code === '42501' || /row-level security/i.test(error?.message || '')) {
    return 'This listing cannot be claimed.';
  }
  return 'We could not save the claim. Check the form and try again.';
}

export default async function claims(req, res) {
  if (rejectMethod(req, res) || rejectCrossSite(req, res)) return;
  const session = await readSession(req, res);
  if (!session.configured) return sendMessage(res, 503, 'Builder sign-in is not configured on this site yet.');
  if (!session.userId) return sendMessage(res, 401, 'Sign in before claiming a listing.');

  const listingId = text(req.body?.listingId, 80);
  const claimantName = text(req.body?.claimantName, 120);
  let role = text(req.body?.role, 80);
  const otherRole = text(req.body?.otherRole, 60);
  const businessEmail = text(req.body?.businessEmail, 254);
  const phone = text(req.body?.phone, 80);
  const note = text(req.body?.note, 2000);
  if (!/^[A-Za-z0-9-]{1,80}$/.test(listingId)) return sendMessage(res, 400, 'Choose a listing from its page.');
  if (claimantName.length < 2) return sendMessage(res, 400, 'Enter your name.');
  if (!roles.includes(role)) return sendMessage(res, 400, 'Choose your role at the business.');
  if (role === 'Other') {
    if (otherRole.length < 2) return sendMessage(res, 400, 'Describe your role at the business.');
    role = 'Other: ' + otherRole;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(businessEmail)) return sendMessage(res, 400, 'Enter a valid business email.');
  if (phone.length < 7) return sendMessage(res, 400, 'Enter a phone number.');

  const listing = await session.supabase
    .from('listings')
    .select('id, slug, body, owner_id, status')
    .eq('id', listingId)
    .maybeSingle();
  if (listing.error) return sendMessage(res, 503, setupHint(listing.error) || 'We could not open that listing.');
  if (!listing.data || listing.data.status !== 'published' || listing.data.owner_id) {
    return sendMessage(res, 400, 'This listing cannot be claimed.');
  }

  const saved = await session.supabase.from('listing_claims').insert({
    listing_id: listing.data.id,
    user_id: session.userId,
    claimant_name: claimantName,
    role,
    business_email: businessEmail,
    phone,
    note: note || null,
    account_email: session.email,
    status: 'pending',
  }).select('id').single();
  if (saved.error) {
    console.error('Claim insert failed:', saved.error.code || saved.error.message);
    return sendMessage(res, 400, claimError(saved.error));
  }

  const origin = siteOrigin(req);
  const name = listing.data.body?.name || listing.data.slug;
  try {
    await sendDirectoryEmail({
      replyTo: businessEmail,
      subject: 'Directory claim waiting for review',
      text: [
        'A builder wants to claim a listing. It stays unchanged until you approve it.',
        '',
        'Listing: ' + name,
        'Listing id: ' + listing.data.id,
        'Public page: ' + (origin ? origin + '/builders/' + listing.data.slug : listing.data.slug),
        'Review queue: ' + (origin ? origin + '/admin/queue' : '/admin/queue'),
        '',
        'Name: ' + claimantName,
        'Role: ' + role,
        'Business email: ' + businessEmail,
        'Phone: ' + phone,
        'Account email: ' + (session.email || 'not on the sign-in token'),
        'Note: ' + (note || 'none'),
        'Claim id: ' + saved.data.id,
      ].join('\n'),
    });
  } catch (error) {
    console.error('Claim saved; notification failed:', saved.data.id, error.message);
    return sendMessage(res, 201, 'Your claim was saved and is waiting for review. The notification email could not be sent, but it is in the admin queue.');
  }
  return sendMessage(res, 201, 'Your claim was submitted. It is waiting for review.');
}
