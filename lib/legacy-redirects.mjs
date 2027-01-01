const WORDPRESS_RESOURCE_PATHS = {
  '/how-to-compare-food-truck-builders-beyond-price':
    '/resources/how-to-compare-food-truck-builders-beyond-price',
  '/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out':
    '/resources/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out',
  '/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense':
    '/resources/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense',
  '/a-practical-guide-to-choosing-a-food-truck-builder':
    '/resources/a-practical-guide-to-choosing-a-food-truck-builder',
  '/food-truck-cash-flow-basics-for-buyers':
    '/resources/food-truck-cash-flow-basics-for-buyers',
};

function stripTrailingSlash(pathname) {
  if (!pathname || pathname === '/') return pathname || '/';
  return pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

function looksLikeFile(pathname) {
  const last = String(pathname || '').split('/').pop() || '';
  return last.includes('.');
}

export function legacyPathRedirect(pathname) {
  const path = String(pathname || '/');
  if (path === '/' || path.startsWith('/_next/') || looksLikeFile(path)) return null;

  const stripped = stripTrailingSlash(path);
  const wordpressDestination = WORDPRESS_RESOURCE_PATHS[stripped];
  if (wordpressDestination && path !== wordpressDestination) {
    return wordpressDestination;
  }

  if (path.length > 1 && path.endsWith('/')) return stripped;
  return null;
}
