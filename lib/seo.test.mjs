import assert from 'node:assert/strict';
import test from 'node:test';
import { builderDescription, builderTitle, isLiveHost, trimAtWord } from './seo.mjs';

test('only the live directory hosts are indexable', () => {
  assert.equal(isLiveHost('foodtruckbuilderdirectory.com'), true);
  assert.equal(isLiveHost('www.foodtruckbuilderdirectory.com:443'), true);
  assert.equal(isLiveHost('food-truck-directory-staging-evxt.vercel.app'), false);
  assert.equal(isLiveHost('localhost:3000'), false);
});

test('builder titles drop a missing city or state', () => {
  assert.equal(
    builderTitle({ name: 'River Kitchen', city: 'Austin', state: 'Texas' }),
    'River Kitchen, Austin, Texas | Food Truck Builder Directory',
  );
  assert.equal(
    builderTitle({ name: 'River Kitchen', city: '', state: 'Texas' }),
    'River Kitchen, Texas | Food Truck Builder Directory',
  );
  assert.equal(
    builderTitle({ name: 'River Kitchen' }),
    'River Kitchen | Food Truck Builder Directory',
  );
});

test('builder descriptions trim at a word and fall back when empty', () => {
  const long = 'River Kitchen builds custom food trucks and trailers for operators who need a compact kitchen that can travel between weekend events without giving up prep space or storage.';
  const trimmed = trimAtWord(long, 155);
  assert.ok(trimmed.length <= 156);
  assert.equal(trimmed.endsWith('…'), true);
  assert.equal(trimmed.includes('  '), false);
  assert.equal(
    builderDescription({ name: 'River Kitchen', city: 'Austin', state: 'Texas', description: '' }),
    'Learn about River Kitchen, Austin, Texas, including what they build and how to contact them, on Food Truck Builder Directory.',
  );
});
