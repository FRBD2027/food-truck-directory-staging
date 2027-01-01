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
  resourcePhotoPath,
  unpublishedResourceSlugFromHref,
} from './resources.mjs';

const FIRST_SLUG = 'what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out';
const SECOND_SLUG = 'how-to-compare-food-truck-builders-beyond-price';
const THIRD_SLUG = 'nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense';
const FOURTH_SLUG = 'a-practical-guide-to-choosing-a-food-truck-builder';
const FIFTH_SLUG = 'food-truck-cash-flow-basics-for-buyers';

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

test('lists the published compare-builders resource from markdown', () => {
  const resource = getResource(SECOND_SLUG);
  assert.equal(resource.slug, SECOND_SLUG);
  assert.equal(resource.date, '2026-12-31');
  assert.equal(resource.photo, '/resources/' + SECOND_SLUG + '.webp');
  assert.equal(resource.photoCredit, 'Pavel Danilyuk');
  assert.match(resource.photoCreditUrl, /^https:\/\/www\.pexels\.com\/photo\//);
  assert.equal(resource.body.includes('/articles/'), false);
  assert.match(resource.body, /\/resources\/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out/);
});

test('lists the published nationwide vs local resource from markdown', () => {
  const resource = getResource(THIRD_SLUG);
  assert.equal(resource.slug, THIRD_SLUG);
  assert.equal(resource.date, '2026-12-31');
  assert.equal(resource.title, 'Nationwide vs. Local Food Truck Builders: Pros, Cons, and How to Choose');
  assert.equal(resource.photo, '/resources/' + THIRD_SLUG + '.webp');
  assert.equal(resource.photoAlt, 'A smiling food truck owner in an apron standing with arms crossed in front of a food truck.');
  assert.equal(resource.photoCredit, 'Kampus Production');
  assert.equal(
    resource.photoCreditUrl,
    'https://www.pexels.com/photo/cheerful-ethnic-male-food-truck-waiter-standing-with-crossed-arms-5920774/',
  );
  assert.equal(resource.body.includes('By Daniel Fletcher'), false);
  assert.equal(resource.body.includes('/articles/'), false);
  assert.match(resource.body, /\/resources\/how-to-compare-food-truck-builders-beyond-price/);
  assert.match(resource.body, /\/resources\/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out/);
});

test('lists the published practical choosing-a-builder resource from markdown', () => {
  const resource = getResource(FOURTH_SLUG);
  assert.equal(resource.slug, FOURTH_SLUG);
  assert.equal(resource.date, '2026-12-31');
  assert.equal(resource.title, 'A Practical Guide to Choosing a Food Truck Builder: Step by Step');
  assert.equal(resource.seoTitle, 'How to Choose a Food Truck Builder: Step-by-Step Guide');
  assert.equal(resource.photo, '/resources/' + FOURTH_SLUG + '.webp');
  assert.equal(resource.photoAlt, 'Two people reviewing a floor plan together at a table.');
  assert.equal(resource.photoCredit, 'Alena Darmel');
  assert.equal(
    resource.photoCreditUrl,
    'https://www.pexels.com/photo/people-looking-at-blueprints-7642124/',
  );
  assert.equal(resource.body.includes('By Daniel Fletcher'), false);
  assert.equal(resource.body.includes('/articles/'), false);
  assert.match(resource.body, /\/resources\/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out/);
  assert.match(resource.body, /\/resources\/how-to-compare-food-truck-builders-beyond-price/);
  assert.match(resource.body, /\/resources\/nationwide-builder-vs-local-builder-pros-cons-and-when-each-makes-sense/);
});

test('lists the published cash-flow resource from markdown', () => {
  const resource = getResource(FIFTH_SLUG);
  assert.equal(resource.slug, FIFTH_SLUG);
  assert.equal(resource.date, '2027-01-01');
  assert.equal(resource.title, 'Food Truck Cash Flow Basics: What to Plan Before You Build');
  assert.equal(resource.seoTitle, 'Food Truck Cash Flow Basics for First-Time Buyers');
  assert.equal(
    resource.seoDescription,
    "Don't spend your last dollar on the build. Learn food truck cash flow basics—fixed costs, seasonality, launch reserves, and smarter budgeting.",
  );
  assert.equal(resource.photo, '/resources/' + FIFTH_SLUG + '.webp');
  assert.equal(
    resource.photoAlt,
    'Illustration of a food truck, a calculator, and stacks of coins connected by green arrows in a circle, showing cash flow.',
  );
  assert.equal(resource.photoCredit, 'Food Truck Builder Directory');
  assert.equal(resource.photoCreditUrl, '');
  assert.equal(resource.body.includes('By Daniel Fletcher'), false);
  assert.equal(resource.body.includes('/articles/'), false);
  assert.match(resource.body, /\/resources\/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out/);
  assert.match(resource.body, /\/resources\/how-to-compare-food-truck-builders-beyond-price/);
  assert.match(resource.body, /\/resources\/a-practical-guide-to-choosing-a-food-truck-builder/);
  assert.equal(
    resourceJsonLd(resource).image[0],
    'https://foodtruckbuilderdirectory.com/resources/' + FIFTH_SLUG + '.webp',
  );
});

test('published resources list each other as related and hide unpublished slugs', () => {
  const first = getResource(FIRST_SLUG);
  const second = getResource(SECOND_SLUG);
  const third = getResource(THIRD_SLUG);
  const fourth = getResource(FOURTH_SLUG);
  const fifth = getResource(FIFTH_SLUG);
  assert.deepEqual(relatedResources(first).map(item => item.slug), [FIFTH_SLUG, SECOND_SLUG, THIRD_SLUG, FOURTH_SLUG]);
  assert.deepEqual(relatedResources(second).map(item => item.slug), [FIRST_SLUG, THIRD_SLUG, FIFTH_SLUG, FOURTH_SLUG]);
  assert.deepEqual(relatedResources(third).map(item => item.slug), [SECOND_SLUG, FIRST_SLUG, FOURTH_SLUG]);
  assert.deepEqual(relatedResources(fourth).map(item => item.slug), [FIRST_SLUG, SECOND_SLUG, THIRD_SLUG]);
  assert.deepEqual(relatedResources(fifth).map(item => item.slug), [FIRST_SLUG, FOURTH_SLUG, SECOND_SLUG]);
});

test('unpublished resource links render as plain text', () => {
  const published = publishedSlugSet();
  const known = knownResourceSlugSet();
  assert.equal(
    unpublishedResourceSlugFromHref('/resources/food-truck-vs-trailer-first-time-buyers', published, known),
    'food-truck-vs-trailer-first-time-buyers',
  );
  assert.equal(unpublishedResourceSlugFromHref('/food-truck-cash-flow-basics-for-buyers', published, known), '');
  assert.equal(unpublishedResourceSlugFromHref('/resources/' + FIFTH_SLUG, published, known), '');
  assert.equal(unpublishedResourceSlugFromHref('/how-to-choose-a-builder', published, known), '');
  assert.equal(unpublishedResourceSlugFromHref('/resources/' + FIRST_SLUG, published, known), '');

  const html = renderResourceHtml(
    'Read [this later](/resources/food-truck-vs-trailer-first-time-buyers) and the [guide](/how-to-choose-a-builder). Also [the first guide](/articles/' + FIRST_SLUG + ').',
    { published, known },
  );
  assert.equal(html.includes('href="/resources/food-truck-vs-trailer-first-time-buyers"'), false);
  assert.match(html, /this later/);
  assert.match(html, /href="\/how-to-choose-a-builder"/);
  assert.match(html, /href="\/resources\/what-food-truck-builders-wish-first-time-buyers-understood-before-reaching-out"/);
  assert.equal(html.includes('href="/articles/'), false);
});

test('a missing photo file stays text-only and omits image metadata', () => {
  assert.equal(resourcePhotoPath('missing-resource-photo', ''), '');
  const resource = {
    ...getResource(THIRD_SLUG),
    photo: '',
  };
  assert.equal(resourceJsonLd(resource).image, undefined);
});

test('articles 3, 4, and 5 include featured photo metadata', () => {
  for (const slug of [THIRD_SLUG, FOURTH_SLUG, FIFTH_SLUG]) {
    const resource = getResource(slug);
    const jsonLd = resourceJsonLd(resource);
    assert.equal(resource.photo, '/resources/' + slug + '.webp');
    assert.equal(
      jsonLd.image[0],
      'https://foodtruckbuilderdirectory.com/resources/' + slug + '.webp',
    );
  }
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
