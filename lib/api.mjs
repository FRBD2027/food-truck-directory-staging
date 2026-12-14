export function sendMessage(res, status, message) {
  return res.status(status).json({ message });
}

export function rejectMethod(req, res, method = 'POST') {
  if (req.method === method) return false;
  res.setHeader('Allow', method);
  sendMessage(res, 405, 'Use the form on this site.');
  return true;
}

export function rejectCrossSite(req, res) {
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    if (new URL(origin).host === req.headers.host) return false;
  } catch {
    // Fall through to the rejection below.
  }
  sendMessage(res, 403, 'Open this site to submit the form.');
  return true;
}

export function setupHint(error) {
  const text = `${error?.code || ''} ${error?.message || ''}`;
  if (/listing_claims|admin_users|schema cache|does not exist|42P01|PGRST205|PGRST204|42703/i.test(text)) {
    return 'This part of the site is not ready yet. The Supabase setup steps still need to be run.';
  }
  return '';
}
