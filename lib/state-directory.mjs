import { attachLogos, publishedListingImages, stagingListings } from './staging-listings.mjs';

export async function stateDirectoryListings(req) {
  if (!req.pilot) return attachLogos(await stagingListings(), await publishedListingImages());

  const { rows } = await req.pilot.query("select body from listings order by lower(body->>'name')");
  return rows.map(row => row.body);
}

export function stateSlug(name) {
  return typeof name === 'string'
    ? name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    : '';
}

export function statesWithBuilders(listings) {
  const states = new Map();
  for (const { state } of listings) {
    const slug = stateSlug(state);
    if (slug && !states.has(slug)) states.set(slug, { slug, name: state.trim() });
  }

  return [...states.values()].sort((a, b) => a.name.localeCompare(b.name));
}
