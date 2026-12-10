import { SUPABASE_URL, publishableKey } from './supabase/env.mjs';

// Production has the secret key. Preview does not, so public pages fall back
// to the publishable key. Anonymous reads are limited to published rows.
function directoryKey() {
  const key = process.env.SUPABASE_SECRET_KEY || publishableKey();
  if (!key) throw new Error('Set SUPABASE_SECRET_KEY or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in the server environment.');
  return key;
}

async function restGet(search) {
  const url = new URL('/rest/v1/listings', SUPABASE_URL);
  for (const [key, value] of Object.entries(search)) url.searchParams.set(key, value);
  return fetch(url, {
    headers: { apikey: directoryKey(), Authorization: 'Bearer ' + directoryKey() },
    cache: 'no-store',
    signal: AbortSignal.timeout(10000),
  });
}

async function readJson(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

function missingColumn(payload) {
  const text = typeof payload === 'string' ? payload : JSON.stringify(payload || {});
  return /status|owner_id/.test(text);
}

// The secret key bypasses row security, so public reads must ask for published
// rows themselves. Pending submissions stay off the site.
async function publishedQuery(search, legacySearch = null) {
  const filtered = await restGet({ ...search, status: 'eq.published' });
  if (filtered.ok) return readJson(filtered);
  const detail = await readJson(filtered);
  if (filtered.status === 400 && missingColumn(detail)) {
    const legacy = await restGet(legacySearch || search);
    if (!legacy.ok) throw new Error('Supabase listings request failed (' + legacy.status + ').');
    return readJson(legacy);
  }
  throw new Error('Supabase listings request failed (' + filtered.status + ').');
}

export async function stagingListings(slug) {
  const search = { select: 'body' };
  if (slug !== undefined) {
    if (!/^[a-z0-9-]+$/.test(slug)) return [];
    search.slug = 'eq.' + slug;
    search.limit = '1';
  }
  const records = await publishedQuery(search);
  return records.map(record => record.body)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function publishedListingBySlug(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const rows = await publishedQuery({
    select: 'id,slug,owner_id,status,body',
    slug: 'eq.' + slug,
    limit: '1',
  }, {
    select: 'body',
    slug: 'eq.' + slug,
    limit: '1',
  });
  const row = rows[0];
  if (!row) return null;
  if (!row.body) {
    return { id: null, slug, owner_id: null, status: 'published', body: row };
  }
  return {
    id: row.id || row.body.id,
    slug: row.slug || row.body.slug,
    owner_id: row.owner_id || null,
    status: row.status || 'published',
    body: row.body,
  };
}
