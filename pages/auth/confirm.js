import { safeNextPath } from '../../lib/listing-fields.mjs';
import { createSupabaseServer } from '../../lib/supabase/server.mjs';

const otpTypes = new Set(['signup', 'invite', 'magiclink', 'recovery', 'email_change', 'email']);

export async function getServerSideProps({ req, res, query }) {
  const nextPath = safeNextPath(typeof query.next === 'string' ? query.next : '', req.headers.host) || '/account';
  const supabase = createSupabaseServer(req, res);
  if (!supabase) return { redirect: { destination: '/login?error=confirm', permanent: false } };

  const tokenHash = typeof query.token_hash === 'string' ? query.token_hash : '';
  const type = typeof query.type === 'string' ? query.type : '';
  if (tokenHash && otpTypes.has(type)) {
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return { redirect: { destination: nextPath, permanent: false } };
  }

  const code = typeof query.code === 'string' ? query.code : '';
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return { redirect: { destination: nextPath, permanent: false } };
  }

  return { redirect: { destination: '/login?error=confirm', permanent: false } };
}

export default function Confirm() {
  return <p>Finishing sign-in…</p>;
}
