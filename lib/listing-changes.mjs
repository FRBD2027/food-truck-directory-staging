const LABELS = {
  name: 'name',
  slug: 'link',
  city: 'city',
  state: 'state',
  address: 'address',
  phone: 'phone',
  email: 'email',
  website: 'website',
  hideWebsite: 'website button',
  types: 'build types',
  description: 'description',
  excerpt: 'short summary',
  service: 'service area',
  shipping: 'shipping',
  source: 'research link',
  locationSource: 'location link',
  checked: 'checked date',
  facebook: 'Facebook link',
  instagram: 'Instagram link',
  photoSrc: 'photo link',
  photoAlt: 'photo description',
  photoWidth: 'photo width',
  photoHeight: 'photo height',
};

function text(value) {
  if (value == null) return '';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export function snapshotListing(body = {}, slug = '') {
  const socials = body.socials && typeof body.socials === 'object' ? body.socials : {};
  const photo = body.profilePhoto && typeof body.profilePhoto === 'object' ? body.profilePhoto : {};
  const snapshot = {
    name: text(body.name),
    slug: text(slug || body.slug),
    city: text(body.city),
    state: text(body.state),
    address: text(body.address),
    phone: text(body.phone),
    email: text(body.email),
    website: text(body.website),
    hideWebsite: body.hideWebsite === true ? 'hidden' : 'shown',
    types: text(body.types),
    description: text(body.description),
    excerpt: text(body.excerpt),
    service: text(body.service),
    shipping: text(body.shipping),
    source: text(body.source),
    locationSource: text(body.locationSource),
    checked: text(body.checked),
    facebook: text(socials.facebook),
    instagram: text(socials.instagram),
    photoSrc: text(photo.src),
    photoAlt: text(photo.alt),
    photoWidth: text(photo.width),
    photoHeight: text(photo.height),
  };
  for (const key of Object.keys(body)) {
    if (key in snapshot || key === 'id' || key === 'slug' || key === 'socials' || key === 'profilePhoto') continue;
    snapshot[key] = text(body[key]);
  }
  return snapshot;
}

export function listingChanges(beforeBody, beforeSlug, afterBody, afterSlug) {
  const before = snapshotListing(beforeBody, beforeSlug);
  const after = snapshotListing(afterBody, afterSlug);
  const fields = [...new Set([...Object.keys(before), ...Object.keys(after)])];
  return fields.filter(field => before[field] !== after[field]).map(field => ({
    field,
    label: LABELS[field] || field,
    before: before[field] ?? '',
    after: after[field] ?? '',
  }));
}

export function joinFields(labels) {
  const names = labels.filter(Boolean);
  if (names.length === 0) return 'details';
  if (names.length === 1) return names[0];
  if (names.length === 2) return names[0] + ' and ' + names[1];
  return names.slice(0, -1).join(', ') + ', and ' + names[names.length - 1];
}

export function formatNoticeDate(date) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC',
  }).format(date);
}

export function adminEditNotice({ labels, listingName, date }) {
  return `FTBD updated your ${joinFields(labels)} on ${listingName} on ${date}.`;
}
