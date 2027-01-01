const builderSlugs = [
  'premier-food-trucks',
  'concession-nation',
  'prestige-food-trucks',
  'cruising-kitchens',
  'delivery-concepts-inc',
  'firefly-fabrication',
  'mr-specialty-trailers-and-trucks',
  'miami-trailer-equipment-company',
  'trailer-king-builders',
  'prime-design-food-trucks',
  'chameleon-concessions',
  'biz-on-wheels',
  'custom-concessions-delaware',
  'oregon-food-trucks',
  'food-truck-brit',
  'california-food-trucks-inc',
  'gregs-food-trucks',
  'midwest-food-trucks',
  'pacific-northwest-food-trailers-and-trucks',
  'orozcos-designs-building',
  'quality-food-trucks',
  'louies-place-food-truck-builders',
  'rolling-kitchens-custom-food-trucks',
  'medieval-food-truck-fabrications',
  'american-glory-chicago',
  'factory-food-trucks',
  'curbside-upfitters',
  'jp-food-trucks',
  'the-food-truck-shop',
  'titan-truck-manufacturing',
  'jack-of-all-trades-by-george',
  'all-american-food-trucks',
  'mobile-kitchen-fabricators',
  'custom-food-trucks-llc',
  'l-a-custom-food-trucks',
  'aaa-commissary-kitchen',
  'mile-high-food-trucks',
  'retro-revival-trailers',
  'universal-food-trailer',
  'cart-king-international',
  'mobile-kitchen-solutions',
  'salpicon-food-trucks',
  'the-fud-trailer-company',
  'red-fern-dynamics',
  '800buycart-com',
  'aa-cater-truck-inc',
  'best-built-trailer',
];

const stateSlugs = [
  'arizona',
  'california',
  'colorado',
  'connecticut',
  'delaware',
  'florida',
  'georgia',
  'idaho',
  'illinois',
  'indiana',
  'kentucky',
  'maryland',
  'massachusetts',
  'michigan',
  'minnesota',
  'missouri',
  'nevada',
  'new-jersey',
  'new-york',
  'north-carolina',
  'ohio',
  'oregon',
  'pennsylvania',
  'south-carolina',
  'tennessee',
  'texas',
  'utah',
  'virginia',
  'washington',
  'wisconsin',
];

const homePaths = [
  '/search',
  '/location',
  '/browse-mobile-kitchen-builders',
  '/nationwide-mobile-kitchen-builders',
  '/browse-mobile-kitchen-builders-by-build-type',
  '/places',
  '/places/category/food-truck',
  '/places/category/food-trailer',
  '/places/category/food-cart',
  '/places/category/mobile-bar',
  '/places/category/container-kitchen',
  '/places/category/experiential-promo-vehicle',
];

const guidePaths = [
  '/download-the-how-to-choose-a-builder-guide',
  '/food-truck-vs-trailer-first-time-buyers',
  '/the-truck-decision-most-food-truck-operators-make-too-late',
];

function bothSlashes(source, destination) {
  if (source === destination) return [];
  return [
    { source, destination, permanent: true },
    { source: source + '/', destination, permanent: true },
  ];
}

function legacyRedirects() {
  const rules = [];
  for (const slug of builderSlugs) {
    rules.push(...bothSlashes('/places/' + slug, '/builders/' + slug));
  }
  rules.push(...bothSlashes('/browse-food-truck-mobile-kitchen-builders-by-state', '/builders/states'));
  // These five WordPress slugs named a different state than the published page.
  // List them before the generic state loop so they win.
  rules.push(...bothSlashes('/food-truck-mobile-kitchen-builders-in-texas', '/builders/states/tennessee'));
  rules.push(...bothSlashes('/food-truck-mobile-kitchen-builders-in-california-2', '/builders/states/georgia'));
  rules.push(...bothSlashes('/food-truck-mobile-kitchen-builders-in-arizona', '/builders/states/colorado'));
  rules.push(...bothSlashes('/food-truck-mobile-kitchen-builders-in-north-carolina', '/builders/states/new-york'));
  rules.push(...bothSlashes('/food-truck-mobile-kitchen-builders-in-kentucky', '/builders/states/michigan'));
  const mismatchedSources = new Set([
    '/food-truck-mobile-kitchen-builders-in-texas',
    '/food-truck-mobile-kitchen-builders-in-california-2',
    '/food-truck-mobile-kitchen-builders-in-arizona',
    '/food-truck-mobile-kitchen-builders-in-north-carolina',
    '/food-truck-mobile-kitchen-builders-in-kentucky',
  ]);
  for (const state of stateSlugs) {
    const destination = '/builders/states/' + state;
    const source = '/food-truck-mobile-kitchen-builders-in-' + state;
    if (!mismatchedSources.has(source)) rules.push(...bothSlashes(source, destination));
    if (!mismatchedSources.has(source + '-2')) rules.push(...bothSlashes(source + '-2', destination));
  }
  rules.push(...bothSlashes('/food-truck-mobile-kitchen-builders-in-ontario', '/builders/states'));
  rules.push(...bothSlashes('/food-truck-mobile-kitchen-builders-in-ontario-2', '/builders/states'));
  for (const source of homePaths) rules.push(...bothSlashes(source, '/'));
  rules.push(...bothSlashes('/list-your-mobile-kitchen-business', '/signup'));
  rules.push(...bothSlashes('/register', '/signup'));
  rules.push(...bothSlashes('/forgot', '/forgot-password'));
  for (const source of guidePaths) rules.push(...bothSlashes(source, '/how-to-choose-a-builder'));
  rules.push(...bothSlashes(
    '/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out',
    '/resources/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out',
  ));
  rules.push(...bothSlashes(
    '/how-to-compare-food-truck-builders-beyond-price',
    '/resources/how-to-compare-food-truck-builders-beyond-price',
  ));
  rules.push(...bothSlashes(
    '/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense',
    '/resources/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense',
  ));
  rules.push(...bothSlashes(
    '/a-practical-guide-to-choosing-a-food-truck-builder',
    '/resources/a-practical-guide-to-choosing-a-food-truck-builder',
  ));
  rules.push(...bothSlashes(
    '/food-truck-cash-flow-basics-for-buyers',
    '/resources/food-truck-cash-flow-basics-for-buyers',
  ));
  rules.push(...bothSlashes('/articles', '/resources'));
  rules.push({
    source: '/articles/:slug',
    destination: '/resources/:slug',
    permanent: true,
  });
  rules.push({
    source: '/articles/:slug/',
    destination: '/resources/:slug',
    permanent: true,
  });
  return rules;
}

export default {
  // Proxy handles trailing-slash redirects so old WordPress URLs can 308
  // straight to /resources/<slug> instead of first dropping the slash.
  skipTrailingSlashRedirect: true,
  outputFileTracingIncludes: {
    '/*': ['./content/resources/**/*'],
  },
  async redirects() {
    return [
      { source: '/admin/queue', destination: '/review', permanent: false },
      ...legacyRedirects(),
    ];
  },
};
