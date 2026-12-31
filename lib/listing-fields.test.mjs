import assert from 'node:assert/strict';
import test from 'node:test';
import { formValuesFromBody, listingFromInput, resolveListingSlug, safeNextPath, slugify } from './listing-fields.mjs';

const base = {
  name: 'River Kitchen Co',
  city: 'Austin',
  state: 'Texas',
  description: 'Builds custom food trucks.',
  types: ['Food truck'],
  website: 'https://river.example',
  email: 'hello@river.example',
  shipping: 'Unknown',
  serviceMode: 'us',
  checked: '2026-12-10',
};

test('slugify makes a listing link', () => {
  assert.equal(slugify('AAA Commissary Kitchen'), 'aaa-commissary-kitchen');
  assert.equal(slugify('  Café 86!! '), 'cafe-86');
});

test('non-admin edits keep the current slug and ignore a submitted slug', () => {
  assert.equal(resolveListingSlug({
    isAdmin: false,
    mode: 'edit',
    submittedSlug: 'stolen-link',
    currentSlug: 'river-kitchen-co',
    name: 'River Kitchen Co',
  }), 'river-kitchen-co');
});

test('non-admin submissions always slugify the business name', () => {
  assert.equal(resolveListingSlug({
    isAdmin: false,
    mode: 'create',
    submittedSlug: 'custom-link',
    name: 'River Kitchen Co',
  }), 'river-kitchen-co');
});

test('admins can keep a submitted slug on edit and create', () => {
  assert.equal(resolveListingSlug({
    isAdmin: true,
    mode: 'edit',
    submittedSlug: 'new-river-link',
    currentSlug: 'river-kitchen-co',
    name: 'River Kitchen Co',
  }), 'new-river-link');
  assert.equal(resolveListingSlug({
    isAdmin: true,
    mode: 'create',
    submittedSlug: '',
    name: 'River Kitchen Co',
  }), 'river-kitchen-co');
});

test('safeNextPath keeps this site and drops outside links', () => {
  assert.equal(safeNextPath('/claim/river-kitchen'), '/claim/river-kitchen');
  assert.equal(safeNextPath('//evil.example'), '');
  assert.equal(safeNextPath('https://evil.example/steal'), '');
  assert.equal(safeNextPath('https://preview.example/account', 'preview.example'), '/account');
});

test('a new listing keeps the submitter fields and fills source links', () => {
  const result = listingFromInput(base, { id: 'submission-1', mode: 'create' });
  assert.equal(result.ok, true);
  assert.equal(result.slug, 'river-kitchen-co');
  assert.equal(result.body.id, 'submission-1');
  assert.equal(result.body.source, 'https://river.example');
  assert.equal(result.body.locationSource, 'https://river.example');
  assert.equal(result.body.service, 'US');
  assert.equal(result.body.types, 'Food truck');
});

test('editing keeps extra profile fields and can clear a social link', () => {
  const current = {
    id: '591',
    slug: 'river-kitchen-co',
    name: 'River Kitchen Co',
    city: 'Austin',
    state: 'Texas',
    description: 'Old copy',
    types: 'Food truck',
    website: 'https://river.example',
    shipping: 'Unknown',
    service: '',
    checked: '2026-12-01',
    source: 'https://river.example/about',
    locationSource: '',
    email: '',
    phone: '',
    address: '',
    excerpt: '',
    socials: { facebook: 'https://facebook.com/river', youtube: 'https://youtube.com/@river' },
    editorNote: 'keep me',
  };
  const input = {
    ...formValuesFromBody(current),
    description: 'New copy',
    facebook: '',
    phone: '(512) 555-0100',
  };
  const result = listingFromInput(input, { id: '591', mode: 'edit', current });
  assert.equal(result.ok, true);
  assert.equal(result.body.description, 'New copy');
  assert.equal(result.body.editorNote, 'keep me');
  assert.equal(result.body.socials.youtube, 'https://youtube.com/@river');
  assert.equal(result.body.socials.facebook, undefined);
  assert.equal(result.body.phone, '(512) 555-0100');
  assert.equal(result.body.source, 'https://river.example/about');
});

test('saving without the old photo fields keeps an existing profile photo', () => {
  const current = {
    id: '591',
    name: 'River Kitchen Co',
    city: 'Austin',
    state: 'Texas',
    description: 'Builds custom food trucks.',
    types: 'Food truck',
    website: 'https://river.example',
    shipping: 'Unknown',
    service: 'US',
    checked: '2026-12-10',
    source: 'https://river.example',
    locationSource: 'https://river.example',
    profilePhoto: { src: '/builder-photos/river.jpg', alt: 'Finished truck', width: 1600, height: 1200 },
  };
  const input = { ...formValuesFromBody(current), description: 'Updated copy' };
  delete input.photoSrc;
  delete input.photoAlt;
  delete input.photoWidth;
  delete input.photoHeight;
  const result = listingFromInput(input, { id: '591', mode: 'edit', current });
  assert.equal(result.ok, true);
  assert.deepEqual(result.body.profilePhoto, current.profilePhoto);
  const blank = listingFromInput({ ...input, photoSrc: '', photoAlt: '', photoWidth: '', photoHeight: '' }, { id: '591', mode: 'edit', current });
  assert.equal(blank.ok, true);
  assert.deepEqual(blank.body.profilePhoto, current.profilePhoto);
});

test('rejects a website that is not https and a new listing without email', () => {
  const badSite = listingFromInput({ ...base, website: 'javascript:alert(1)' }, { id: 'submission-1', mode: 'create' });
  assert.equal(badSite.ok, false);
  const noEmail = listingFromInput({ ...base, email: '' }, { id: 'submission-1', mode: 'create' });
  assert.equal(noEmail.ok, false);
  const edit = listingFromInput({ ...base, email: '' }, { id: '591', mode: 'edit', current: { types: 'Food truck' } });
  assert.equal(edit.ok, true);
});
