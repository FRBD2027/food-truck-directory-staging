import { rejectCrossSite, rejectMethod, sendMessage, setupHint } from '../../../lib/api.mjs';
import { readSession } from '../../../lib/directory-session.mjs';

export const config = { api: { bodyParser: { sizeLimit: '8kb' } } };

const actions = {
  claim: {
    approve: 'approve_listing_claim',
    reject: 'reject_listing_claim',
    param: 'claim_id',
  },
  submission: {
    approve: 'approve_listing_submission',
    reject: 'reject_listing_submission',
    param: 'listing_id',
  },
};

export default async function review(req, res) {
  if (rejectMethod(req, res) || rejectCrossSite(req, res)) return;
  const session = await readSession(req, res);
  if (!session.configured) return sendMessage(res, 503, 'Builder sign-in is not configured on this site yet.');
  if (!session.userId) return sendMessage(res, 401, 'Sign in to review the queue.');
  if (!session.isAdmin) return sendMessage(res, 403, 'Only the directory administrator can review this queue.');

  const kind = actions[req.body?.kind];
  const action = req.body?.action === 'approve' || req.body?.action === 'reject' ? req.body.action : '';
  const id = typeof req.body?.id === 'string' ? req.body.id : '';
  if (!kind || !action) return sendMessage(res, 400, 'Choose approve or reject.');
  const validId = kind.param === 'claim_id'
    ? /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
    : /^[A-Za-z0-9-]{1,80}$/.test(id);
  if (!validId) return sendMessage(res, 400, 'That item is not in the queue.');

  const result = await session.supabase.rpc(kind[action], { [kind.param]: id });
  if (result.error) {
    console.error('Review failed:', result.error.code || result.error.message);
    return sendMessage(res, 400, setupHint(result.error) || result.error.message || 'The review could not be saved.');
  }
  return sendMessage(res, 200, action === 'approve' ? 'Approved.' : 'Rejected.');
}
