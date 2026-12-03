const projectUrl = 'https://jrlcfcombxjowggplzqg.supabase.co';

export async function stagingListings(slug) {
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error('Set SUPABASE_SECRET_KEY in the server environment.');
  const url = new URL('/rest/v1/listings', projectUrl);
  url.searchParams.set('select', 'body');
  if (slug !== undefined) {
    if (!/^[a-z0-9-]+$/.test(slug)) return [];
    url.searchParams.set('slug', 'eq.' + slug);
    url.searchParams.set('limit', '1');
  }
  const response = await fetch(url, {
    headers: { apikey: key },
    cache: 'no-store',
    signal: AbortSignal.timeout(10000)
  });
  if (!response.ok) throw new Error('Supabase listings request failed (' + response.status + ').');
  const records = await response.json();
  return records.map(record => record.body)
    .sort((a, b) => a.name.localeCompare(b.name));
}
