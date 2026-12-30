export const CONTACT_ROLES = ['visitor', 'builder', 'other'];

export const CONTACT_LIMITS = {
  name: 100,
  email: 254,
  message: 4000,
};

const ROLE_LABELS = {
  visitor: 'Visitor',
  builder: 'Builder',
  other: 'Other',
};

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MIN_FILL_MS = 1500;
const hits = new Map();

export function roleLabel(role) {
  return ROLE_LABELS[role] || role;
}

export function clientIp(req) {
  const forwarded = String(req?.headers?.['x-forwarded-for'] || '').split(',')[0].trim();
  if (forwarded) return forwarded;
  return req?.socket?.remoteAddress || 'unknown';
}

export function resetContactRateLimit() {
  hits.clear();
}

export function allowContactAttempt(ip, now = Date.now()) {
  const key = ip || 'unknown';
  const recent = (hits.get(key) || []).filter(time => now - time < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5000) {
    for (const [entry, times] of hits) {
      if (!times.some(time => now - time < WINDOW_MS)) hits.delete(entry);
    }
  }
  return true;
}

function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

export function isSpamSubmission(body, now = Date.now()) {
  const honeypot = typeof body?.company_website === 'string' ? body.company_website.trim() : '';
  if (honeypot) return true;
  const started = Number(body?.started_at);
  if (Number.isFinite(started) && started > 0 && now - started < MIN_FILL_MS) return true;
  return false;
}

export function parseContact(body) {
  const name = clean(body?.name, CONTACT_LIMITS.name);
  const email = clean(body?.email, CONTACT_LIMITS.email).toLowerCase();
  const role = clean(body?.role, 20).toLowerCase();
  const message = clean(body?.message, CONTACT_LIMITS.message);

  if (name.length < 2) return { ok: false, message: 'Enter your name.' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, message: 'Enter a valid email.' };
  if (!CONTACT_ROLES.includes(role)) return { ok: false, message: 'Tell us whether you are a visitor, a builder, or someone else.' };
  if (message.length < 10) return { ok: false, message: 'Write a short message so we know how to help.' };

  return { ok: true, contact: { name, email, role, message } };
}

export function contactEmailText(contact) {
  return [
    'A message was sent from the Food Truck Builder Directory contact form.',
    '',
    'Name: ' + contact.name,
    'Email: ' + contact.email,
    'I am a: ' + roleLabel(contact.role),
    '',
    contact.message,
  ].join('\n');
}
