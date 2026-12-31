// Fields stored in listings.body. Keep BUILD_TYPES and US_STATES in sync with
// the checks in supabase/migrations/20261210131500_builder_accounts.sql.

export const BUILD_TYPES = [
  'Food truck',
  'Food trailer',
  'Food cart',
  'Container kitchen',
  'Experiential / Promo Vehicle',
];

export const US_STATES = [
  'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
  'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois',
  'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts',
  'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
  'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota',
  'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
  'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
  'Wisconsin', 'Wyoming',
];

export const SHIPPING_OPTIONS = [
  { value: 'Yes', label: 'Yes, confirmed nationwide shipping' },
  { value: 'No', label: 'No nationwide shipping' },
  { value: 'Unknown', label: 'Not confirmed yet' },
];

const LIMITS = {
  name: 200,
  slug: 80,
  city: 100,
  state: 80,
  address: 200,
  phone: 120,
  email: 254,
  website: 400,
  description: 8000,
  excerpt: 1000,
  service: 500,
  types: 200,
  source: 400,
  photoAlt: 200,
};

function clean(value, max) {
  if (typeof value !== 'string') return '';
  return value.replace(/\u0000/g, '').trim().slice(0, max);
}

function httpsUrl(value) {
  if (!value || value.length > LIMITS.website) return false;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && !url.search.includes(' ');
  } catch {
    return false;
  }
}

function socialUrl(value, hosts) {
  if (!httpsUrl(value)) return false;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    return hosts.some(domain => host === domain || host.endsWith('.' + domain))
      && url.pathname.split('/').some(Boolean);
  } catch {
    return false;
  }
}

export function resolveListingSlug({ isAdmin = false, mode, submittedSlug = '', currentSlug = '', name = '' }) {
  if (!isAdmin && mode === 'edit') return currentSlug;
  if (!isAdmin) return slugify(name);
  const requested = typeof submittedSlug === 'string' ? submittedSlug.trim() : '';
  return requested || slugify(name);
}

export function slugify(name) {
  return name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
}

export function safeNextPath(value, host = '') {
  if (typeof value !== 'string' || !value) return '';
  if (value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') && !value.includes('://')) {
    return value.split('#')[0];
  }
  try {
    const url = new URL(value);
    if (host && url.host === host && ['http:', 'https:'].includes(url.protocol)) {
      return url.pathname + url.search;
    }
  } catch {
    return '';
  }
  return '';
}

export function emptyListingForm() {
  return {
    name: '',
    slug: '',
    city: '',
    state: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    hideWebsite: false,
    types: [],
    description: '',
    excerpt: '',
    serviceMode: 'unspecified',
    serviceStates: [],
    shipping: 'Unknown',
    source: '',
    locationSource: '',
    checked: new Date().toISOString().slice(0, 10),
    facebook: '',
    instagram: '',
    photoSrc: '',
    photoAlt: '',
    photoWidth: '',
    photoHeight: '',
  };
}

export function formValuesFromBody(body = {}) {
  const types = String(body.types || '').split('|').filter(Boolean);
  const service = String(body.service || '');
  let serviceMode = 'unspecified';
  let serviceStates = [];
  if (service === 'US') serviceMode = 'us';
  else if (service) {
    const parts = service.split('|').filter(Boolean);
    if (parts.length && parts.every(part => US_STATES.includes(part))) {
      serviceMode = 'states';
      serviceStates = parts;
    }
  }
  const photo = body.profilePhoto && typeof body.profilePhoto === 'object' ? body.profilePhoto : {};
  const socials = body.socials && typeof body.socials === 'object' ? body.socials : {};
  return {
    ...emptyListingForm(),
    name: body.name || '',
    slug: body.slug || '',
    city: body.city || '',
    state: body.state || '',
    address: body.address || '',
    phone: body.phone || '',
    email: body.email || '',
    website: body.website || '',
    hideWebsite: body.hideWebsite === true,
    types,
    description: body.description || '',
    excerpt: body.excerpt || '',
    serviceMode,
    serviceStates,
    shipping: body.shipping || 'Unknown',
    source: body.source || '',
    locationSource: body.locationSource || '',
    checked: body.checked || '',
    facebook: socials.facebook || '',
    instagram: socials.instagram || '',
    photoSrc: photo.src || '',
    photoAlt: photo.alt || '',
    photoWidth: photo.width ? String(photo.width) : '',
    photoHeight: photo.height ? String(photo.height) : '',
  };
}

function fail(message) {
  return { ok: false, message };
}

function asList(value) {
  if (Array.isArray(value)) return value.map(item => clean(String(item), 80)).filter(Boolean);
  if (typeof value === 'string') return value.split('|').map(item => item.trim()).filter(Boolean);
  return [];
}

export function listingFromInput(input, { id, mode, current = {} }) {
  const name = clean(input?.name, LIMITS.name);
  if (!name) return fail('Enter the business name.');
  if (name.length > LIMITS.name) return fail('The business name is too long.');

  const requestedSlug = clean(input?.slug, LIMITS.slug);
  const slug = requestedSlug || slugify(name);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug.length > LIMITS.slug) {
    return fail('The listing link can use lowercase letters, numbers, and hyphens only.');
  }

  const city = clean(input?.city, LIMITS.city);
  const state = clean(input?.state, LIMITS.state);
  if (!city) return fail('Enter the city where the shop is.');
  if (!US_STATES.includes(state)) return fail('Choose the state where the shop is.');

  const description = clean(input?.description, LIMITS.description + 1);
  if (!description) return fail('Enter a description of the business.');
  if (description.length > LIMITS.description) return fail('The description is too long.');

  const allowedTypes = new Set([...BUILD_TYPES, ...String(current.types || '').split('|').filter(Boolean)]);
  const types = asList(input?.types);
  if (!types.length) return fail('Choose at least one build type.');
  if (types.some(type => !allowedTypes.has(type))) return fail('Choose a build type from the list.');
  const typesValue = types.join('|');
  if (typesValue.length > LIMITS.types) return fail('Choose fewer build types.');

  const website = clean(input?.website, LIMITS.website);
  if (!httpsUrl(website)) return fail('Enter the website as a full https:// link.');

  const email = clean(input?.email, LIMITS.email);
  if (mode === 'create' && !email) return fail('Enter an email customers can use.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Enter a valid email address.');

  const phone = clean(input?.phone, LIMITS.phone + 1);
  if (phone.length > LIMITS.phone) return fail('The phone number is too long.');

  const address = clean(input?.address, LIMITS.address + 1);
  if (address.length > LIMITS.address) return fail('The street address is too long.');

  const excerpt = clean(input?.excerpt, LIMITS.excerpt + 1);
  if (excerpt.length > LIMITS.excerpt) return fail('The short summary is too long.');

  const shipping = clean(input?.shipping, 20);
  if (!SHIPPING_OPTIONS.some(option => option.value === shipping)) {
    return fail('Choose whether you ship nationwide.');
  }

  let service = '';
  const serviceMode = input?.serviceMode || 'unspecified';
  if (serviceMode === 'us') service = 'US';
  else if (serviceMode === 'states') {
    const states = asList(input?.serviceStates);
    if (!states.length || states.some(item => !US_STATES.includes(item))) {
      return fail('Choose the states you serve, or pick entire United States.');
    }
    service = [...new Set(states)].join('|');
  } else if (serviceMode !== 'unspecified') {
    return fail('Choose a service area.');
  }
  if (service.length > LIMITS.service) return fail('Choose fewer states.');

  let source = clean(input?.source, LIMITS.source);
  let locationSource = clean(input?.locationSource, LIMITS.source);
  if (mode === 'create') {
    if (!source) source = website;
    if (!locationSource) locationSource = website;
  }
  if (source && !httpsUrl(source)) return fail('The research link has to be a full https:// link, or left blank.');
  if (locationSource && !httpsUrl(locationSource)) {
    return fail('The location link has to be a full https:// link, or left blank.');
  }

  const checked = clean(input?.checked, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(checked)) return fail('Enter the date you last checked these details.');

  const facebook = clean(input?.facebook, LIMITS.website);
  const instagram = clean(input?.instagram, LIMITS.website);
  if (facebook && !socialUrl(facebook, ['facebook.com', 'fb.com'])) {
    return fail('The Facebook link has to be an https:// facebook.com profile.');
  }
  if (instagram && !socialUrl(instagram, ['instagram.com'])) {
    return fail('The Instagram link has to be an https:// instagram.com profile.');
  }

  const photoSrc = clean(input?.photoSrc, LIMITS.website);
  const photoAlt = clean(input?.photoAlt, LIMITS.photoAlt + 1);
  const photoWidth = Number(input?.photoWidth);
  const photoHeight = Number(input?.photoHeight);
  const photoAllowed = photoSrc.startsWith('/builder-photos/') || photoSrc.startsWith('/brand/')
    ? !photoSrc.includes('..') && !photoSrc.includes('\\')
    : httpsUrl(photoSrc);
  if (photoSrc && !photoAllowed) {
    return fail('The photo link has to be an https:// link or an existing site photo path.');
  }
  if (photoSrc && (!photoAlt || photoAlt.length > LIMITS.photoAlt || !Number.isInteger(photoWidth) || photoWidth < 1
      || !Number.isInteger(photoHeight) || photoHeight < 1 || photoWidth > 8000 || photoHeight > 8000)) {
    return fail('A photo needs a short description plus its width and height in pixels.');
  }

  const body = { ...(current && typeof current === 'object' ? current : {}) };
  Object.assign(body, {
    id,
    slug,
    name,
    city,
    state,
    address,
    phone,
    email,
    website,
    types: typesValue,
    description,
    excerpt,
    service,
    shipping,
    source,
    locationSource,
    checked,
  });

  const socials = { ...(body.socials && typeof body.socials === 'object' ? body.socials : {}) };
  if (facebook) socials.facebook = facebook;
  else delete socials.facebook;
  if (instagram) socials.instagram = instagram;
  else delete socials.instagram;
  if (Object.keys(socials).length) body.socials = socials;
  else delete body.socials;

  if (input?.hideWebsite === true || input?.hideWebsite === 'on') body.hideWebsite = true;
  else delete body.hideWebsite;

  if (photoSrc) {
    body.profilePhoto = {
      ...(body.profilePhoto && typeof body.profilePhoto === 'object' ? body.profilePhoto : {}),
      src: photoSrc,
      alt: photoAlt,
      width: photoWidth,
      height: photoHeight,
    };
  }

  return { ok: true, slug, body };
}
