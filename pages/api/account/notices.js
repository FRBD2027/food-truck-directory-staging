import { rejectCrossSite, rejectMethod, sendMessage } from '../../../lib/api.mjs';
import { readSession } from '../../../lib/directory-session.mjs';

export const config = { api: { bodyParser: { sizeLimit: '4kb' } } };

export default async function dismissNotice(req, res) {
  if (rejectMethod(req, res) || rejectCrossSite(req, res)) return;
  const session = await readSession(req, res);
  if (!session.userId) return sendMessage(res, 401, 'Sign in to dismiss a notice.');
  const id = typeof req.body?.id === 'string' ? req.body.id : '';
  if (!/^[0-9a-f-]{36}$/i.test(id)) return sendMessage(res, 400, 'That notice was not found.');

  const saved = await session.supabase
    .from('owner_notices')
    .update({ dismissed_at: new Date().toISOString() })
    .eq('id', id)
    .eq('user_id', session.userId)
    .is('dismissed_at', null)
    .select('id')
    .maybeSingle();
  if (saved.error || !saved.data) return sendMessage(res, 400, 'That notice was already dismissed.');
  return sendMessage(res, 200, 'Notice dismissed.');
}
