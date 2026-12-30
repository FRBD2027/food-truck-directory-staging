export const SITE_ORIGIN = 'https://foodtruckbuilderdirectory.com';

const LIVE_HOSTS = new Set([
  'foodtruckbuilderdirectory.com',
  'www.foodtruckbuilderdirectory.com',
]);

export function hostnameFrom(value) {
  const host = String(value || '').split(',')[0].trim().toLowerCase();
  return host.replace(/:\d+$/, '');
}

export function isLiveHost(value) {
  return LIVE_HOSTS.has(hostnameFrom(value));
}

export function canonicalUrl(path) {
  if (!path || path === '/') return SITE_ORIGIN + '/';
  return SITE_ORIGIN + (path.startsWith('/') ? path : '/' + path);
}

export function placeLabel(city, state) {
  return [city, state].map(part => String(part || '').trim()).filter(Boolean).join(', ');
}

export function builderTitle(row = {}) {
  const name = String(row.name || '').trim() || 'Builder';
  const place = placeLabel(row.city, row.state);
  return place
    ? `${name}, ${place} | Food Truck Builder Directory`
    : `${name} | Food Truck Builder Directory`;
}

export function trimAtWord(text, limit = 155) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;
  const slice = clean.slice(0, limit);
  const cut = slice.lastIndexOf(' ');
  const trimmed = (cut >= 40 ? slice.slice(0, cut) : slice).trim().replace(/[.,;:]+$/, '');
  return trimmed + '…';
}

export function builderDescription(row = {}) {
  const description = String(row.description || '').replace(/\s+/g, ' ').trim();
  if (description) return trimAtWord(description, 155);
  const name = String(row.name || '').trim() || 'this builder';
  const place = placeLabel(row.city, row.state);
  const who = place ? `${name}, ${place}` : name;
  return `Learn about ${who}, including what they build and how to contact them, on Food Truck Builder Directory.`;
}

export function isPrivatePath(pathname) {
  return /^\/(account|admin|review|login|signup|forgot-password|reset-password|auth|claim)(\/|$)/.test(pathname || '');
}
