import assert from 'node:assert/strict';
import test from 'node:test';
import { canAddPhoto, imageTypeFromBytes, listingImageStoragePath } from './image-files.mjs';
import { listingImageUrl } from './staging-listings.mjs';

test('recognizes jpg, png, and webp and rejects svg', () => {
  assert.equal(imageTypeFromBytes(Buffer.from([0xff, 0xd8, 0xff, 0x00, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/jpeg');
  assert.equal(imageTypeFromBytes(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0])), 'image/png');
  const webp = Buffer.alloc(12);
  webp.write('RIFF', 0);
  webp.write('WEBP', 8);
  assert.equal(imageTypeFromBytes(webp), 'image/webp');
  assert.equal(imageTypeFromBytes(Buffer.from('<svg></svg>')), '');
});

test('the free photo limit blocks a fourth photo and admins are exempt', () => {
  assert.equal(canAddPhoto({ count: 3, limit: 3, isAdmin: false }), false);
  assert.equal(canAddPhoto({ count: 2, limit: 3, isAdmin: false }), true);
  assert.equal(canAddPhoto({ count: 9, limit: 3, isAdmin: true }), true);
});

test('each logo upload gets a unique storage path', () => {
  const first = listingImageStoragePath('578', 'logo', 'webp', 'aaa-111');
  const second = listingImageStoragePath('578', 'logo', 'webp', 'bbb-222');
  assert.equal(first, '578/logo-aaa-111.webp');
  assert.equal(second, '578/logo-bbb-222.webp');
  assert.notEqual(first, second);
  assert.equal(listingImageStoragePath('578', 'photo', 'jpg', 'ccc-333'), '578/ccc-333.jpg');
});

test('logo URLs follow the stored path, including older logo.webp files', () => {
  const current = listingImageUrl('578/logo-aaa-111.webp');
  const legacy = listingImageUrl('578/logo.webp');
  assert.match(current, /\/listing-images\/578\/logo-aaa-111\.webp$/);
  assert.match(legacy, /\/listing-images\/578\/logo\.webp$/);
  assert.notEqual(current, legacy);
});
