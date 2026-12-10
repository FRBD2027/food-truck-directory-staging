import assert from 'node:assert/strict';
import test from 'node:test';
import { adminEditNotice, formatNoticeDate, listingChanges } from './listing-changes.mjs';

test('listing changes keep only fields that differ', () => {
  const before = { name: 'River', description: 'Old', phone: '111', socials: { facebook: 'https://facebook.com/old' } };
  const after = { name: 'River', description: 'New', phone: '222', socials: { facebook: 'https://facebook.com/old' } };
  const changes = listingChanges(before, 'river', after, 'river');
  assert.deepEqual(changes.map(change => change.field), ['phone', 'description']);
  assert.equal(changes.find(change => change.field === 'phone').before, '111');
  assert.equal(changes.find(change => change.field === 'description').after, 'New');
});

test('admin notice names the changed fields and the date', () => {
  const date = formatNoticeDate(new Date('2026-12-10T18:00:00Z'));
  assert.equal(date, 'Dec 10, 2026');
  assert.equal(
    adminEditNotice({ labels: ['description', 'phone'], listingName: 'River Kitchen', date }),
    'FTBD updated your description and phone on River Kitchen on Dec 10, 2026.'
  );
});
