import assert from 'node:assert/strict';
import test from 'node:test';
import { legacyPathRedirect } from './legacy-redirects.mjs';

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

test('other trailing-slash paths still drop the slash in one hop', () => {
  assert.equal(legacyPathRedirect('/about/'), '/about');
  assert.equal(legacyPathRedirect('/resources/how-to-compare-food-truck-builders-beyond-price/'), '/resources/how-to-compare-food-truck-builders-beyond-price');
  assert.equal(legacyPathRedirect('/about'), null);
  assert.equal(legacyPathRedirect('/'), null);
  assert.equal(legacyPathRedirect('/resources/how-to-compare-food-truck-builders-beyond-price.webp'), null);
});
