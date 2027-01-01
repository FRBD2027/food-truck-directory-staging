import assert from 'node:assert/strict';
import test from 'node:test';
import nextConfig from '../next.config.mjs';
import { legacyPathRedirect } from './legacy-redirects.mjs';

function redirectDestination(rules, source) {
  return rules.find(rule => rule.source === source);
}

test('WordPress resource paths redirect in one hop, with or without a trailing slash', () => {
  assert.equal(
    legacyPathRedirect('/how-to-compare-food-truck-builders-beyond-price/'),
    '/resources/how-to-compare-food-truck-builders-beyond-price',
  );
  assert.equal(
    legacyPathRedirect('/how-to-compare-food-truck-builders-beyond-price'),
    '/resources/how-to-compare-food-truck-builders-beyond-price',
  );
  assert.equal(
    legacyPathRedirect('/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out/'),
    '/resources/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out',
  );
  assert.equal(
    legacyPathRedirect('/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense/'),
    '/resources/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense',
  );
  assert.equal(
    legacyPathRedirect('/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense'),
    '/resources/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense',
  );
  assert.equal(
    legacyPathRedirect('/a-practical-guide-to-choosing-a-food-truck-builder/'),
    '/resources/a-practical-guide-to-choosing-a-food-truck-builder',
  );
  assert.equal(
    legacyPathRedirect('/a-practical-guide-to-choosing-a-food-truck-builder'),
    '/resources/a-practical-guide-to-choosing-a-food-truck-builder',
  );
  assert.equal(
    legacyPathRedirect('/food-truck-cash-flow-basics-for-buyers/'),
    '/resources/food-truck-cash-flow-basics-for-buyers',
  );
  assert.equal(
    legacyPathRedirect('/food-truck-cash-flow-basics-for-buyers'),
    '/resources/food-truck-cash-flow-basics-for-buyers',
  );
});

test('mismatched WordPress state slugs redirect to the published state in one hop', () => {
  const overrides = [
    ['/food-truck-mobile-kitchen-builders-in-texas', '/builders/states/tennessee'],
    ['/food-truck-mobile-kitchen-builders-in-california-2', '/builders/states/georgia'],
    ['/food-truck-mobile-kitchen-builders-in-arizona', '/builders/states/colorado'],
    ['/food-truck-mobile-kitchen-builders-in-north-carolina', '/builders/states/new-york'],
    ['/food-truck-mobile-kitchen-builders-in-kentucky', '/builders/states/michigan'],
  ];
  for (const [source, destination] of overrides) {
    assert.equal(legacyPathRedirect(source), destination);
    assert.equal(legacyPathRedirect(source + '/'), destination);
  }
});

test('other WordPress state slugs keep the matching state destination', async () => {
  const rules = await nextConfig.redirects();
  const unchanged = [
    ['/food-truck-mobile-kitchen-builders-in-texas-2', '/builders/states/texas'],
    ['/food-truck-mobile-kitchen-builders-in-kentucky-2', '/builders/states/kentucky'],
    ['/food-truck-mobile-kitchen-builders-in-north-carolina-2', '/builders/states/north-carolina'],
    ['/food-truck-mobile-kitchen-builders-in-arizona-2', '/builders/states/arizona'],
    ['/food-truck-mobile-kitchen-builders-in-california', '/builders/states/california'],
    ['/food-truck-mobile-kitchen-builders-in-georgia', '/builders/states/georgia'],
  ];
  for (const [source, destination] of unchanged) {
    const rule = redirectDestination(rules, source);
    assert.equal(rule?.destination, destination);
    assert.equal(rule?.permanent, true);
    assert.equal(redirectDestination(rules, source + '/')?.destination, destination);
    assert.equal(legacyPathRedirect(source), null);
  }
  const texas = rules.filter(rule => rule.source === '/food-truck-mobile-kitchen-builders-in-texas');
  assert.equal(texas[0]?.destination, '/builders/states/tennessee');
});

test('other trailing-slash paths still drop the slash in one hop', () => {
  assert.equal(legacyPathRedirect('/about/'), '/about');
  assert.equal(legacyPathRedirect('/resources/how-to-compare-food-truck-builders-beyond-price/'), '/resources/how-to-compare-food-truck-builders-beyond-price');
  assert.equal(legacyPathRedirect('/about'), null);
  assert.equal(legacyPathRedirect('/'), null);
  assert.equal(legacyPathRedirect('/resources/how-to-compare-food-truck-builders-beyond-price.webp'), null);
});
