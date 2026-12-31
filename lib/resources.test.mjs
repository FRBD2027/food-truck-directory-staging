import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getResource,
  knownResourceSlugSet,
  listResources,
  publishedSlugSet,
  relatedResources,
  renderResourceHtml,
  resourceJsonLd,
  unpublishedResourceSlugFromHref,
} from './resources.mjs';

const FIRST_SLUG = 'what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out';

test('lists the published first-time buyers resource from markdown', () => {
  const resources = listResources();
  const resource = getResource(FIRST_SLUG);
  assert.ok(resources.length >= 1);
  assert.equal(resource.slug, FIRST_SLUG);
  assert.equal(resource.date, '2026-12-31');
  assert.equal(resource.photo, '/resources/' + FIRST_SLUG + '.webp');
  assert.equal(resource.photoCredit, 'Kampus Production');
  assert.match(resource.photoCreditUrl, /^https:\/\/www\.pexels\.com\/photo\//);
  assert.equal(resource.body.includes('By Daniel Fletcher'), false);
  assert.match(resource.body, /How to Choose a Builder guide/);
});

test('related resources only include published slugs', () => {
  const resource = getResource(FIRST_SLUG);
  assert.deepEqual(relatedResources(resource), []);
});

test('unpublished resource links render as plain text', () => {
  const published = publishedSlugSet();
  const known = knownResourceSlugSet();
  assert.equal(
    unpublishedResourceSlugFromHref('/resources/food-truck-vs-trailer-first-time-buyers', published, known),
    'food-truck-vs-trailer-first-time-buyers',
  );
  assert.equal(
    unpublishedResourceSlugFromHref('/food-truck-cash-flow-basics-for-buyers', published, known),
    'food-truck-cash-flow-basics-for-buyers',
  );
  assert.equal(unpublishedResourceSlugFromHref('/how-to-choose-a-builder', published, known), '');
  assert.equal(unpublishedResourceSlugFromHref('/resources/' + FIRST_SLUG, published, known), '');

  const html = renderResourceHtml(
    'Read [this later](/resources/food-truck-vs-trailer-first-time-buyers) and the [guide](/how-to-choose-a-builder).',
    { published, known },
  );
  assert.equal(html.includes('href="/resources/food-truck-vs-trailer-first-time-buyers"'), false);
  assert.match(html, /this later/);
  assert.match(html, /href="\/how-to-choose-a-builder"/);
});

test('resource JSON-LD uses the live canonical URL and featured photo', () => {
  const resource = getResource(FIRST_SLUG);
  const jsonLd = resourceJsonLd(resource);
  assert.equal(jsonLd['@type'], 'Article');
  assert.equal(jsonLd.author.name, 'Daniel Fletcher');
  assert.equal(
    jsonLd.mainEntityOfPage['@id'],
    'https://foodtruckbuilderdirectory.com/resources/' + FIRST_SLUG,
  );
  assert.equal(
    jsonLd.image[0],
    'https://foodtruckbuilderdirectory.com/resources/' + FIRST_SLUG + '.webp',
  );
});
