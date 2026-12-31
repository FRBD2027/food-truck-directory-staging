import { stagingListings } from '../lib/staging-listings.mjs';
import { statesWithBuilders } from '../lib/state-directory.mjs';
import { SITE_ORIGIN } from '../lib/seo.mjs';
import { listResources } from '../lib/resources.mjs';

export const dynamic = 'force-dynamic';

export default async function sitemap() {
  const rows = await stagingListings();
  const states = statesWithBuilders(rows);
  const resources = listResources();
  return [
    { url: SITE_ORIGIN + '/' },
    { url: SITE_ORIGIN + '/builders/states' },
    ...states.map(state => ({ url: SITE_ORIGIN + '/builders/states/' + state.slug })),
    { url: SITE_ORIGIN + '/how-to-choose-a-builder' },
    { url: SITE_ORIGIN + '/resources' },
    ...resources.map(resource => ({ url: SITE_ORIGIN + '/resources/' + resource.slug })),
    { url: SITE_ORIGIN + '/about' },
    { url: SITE_ORIGIN + '/contact' },
    { url: SITE_ORIGIN + '/privacy' },
    { url: SITE_ORIGIN + '/terms' },
    ...rows.filter(row => row.slug).map(row => ({ url: SITE_ORIGIN + '/builders/' + row.slug })),
  ];
}
