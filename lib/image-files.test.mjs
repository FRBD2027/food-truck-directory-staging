import assert from 'node:assert/strict';
import test from 'node:test';
import { canAddPhoto, imageTypeFromBytes } from './image-files.mjs';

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
