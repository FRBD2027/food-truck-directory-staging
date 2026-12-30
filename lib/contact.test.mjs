import assert from 'node:assert/strict';
import test from 'node:test';
import {
  allowContactAttempt,
  contactEmailText,
  isSpamSubmission,
  parseContact,
  resetContactRateLimit,
} from './contact.mjs';

test('contact form accepts a complete visitor message', () => {
  const parsed = parseContact({
    name: '  Alex Rivera ',
    email: 'Alex@Example.com',
    role: 'Visitor',
    message: 'I am comparing trailer builders in Texas.',
  });
  assert.equal(parsed.ok, true);
  assert.deepEqual(parsed.contact, {
    name: 'Alex Rivera',
    email: 'alex@example.com',
    role: 'visitor',
    message: 'I am comparing trailer builders in Texas.',
  });
  assert.match(contactEmailText(parsed.contact), /I am a: Visitor/);
});

test('contact form rejects missing fields and unknown roles', () => {
  assert.equal(parseContact({ name: 'A', email: 'alex@example.com', role: 'visitor', message: 'Hello there, I need help.' }).ok, false);
  assert.equal(parseContact({ name: 'Alex', email: 'not-an-email', role: 'visitor', message: 'Hello there, I need help.' }).ok, false);
  assert.equal(parseContact({ name: 'Alex', email: 'alex@example.com', role: 'sponsor', message: 'Hello there, I need help.' }).ok, false);
  assert.equal(parseContact({ name: 'Alex', email: 'alex@example.com', role: 'visitor', message: 'Hi' }).ok, false);
});

test('honeypot and instant submits are treated as spam', () => {
  const now = 1_000_000;
  assert.equal(isSpamSubmission({ company_website: 'https://spam.example' }, now), true);
  assert.equal(isSpamSubmission({ started_at: now - 200 }, now), true);
  assert.equal(isSpamSubmission({ started_at: now - 4000, company_website: '' }, now), false);
});

test('contact rate limit allows a few tries, then blocks', () => {
  resetContactRateLimit();
  const now = 5_000_000;
  for (let i = 0; i < 5; i += 1) {
    assert.equal(allowContactAttempt('203.0.113.10', now + i), true);
  }
  assert.equal(allowContactAttempt('203.0.113.10', now + 10), false);
  assert.equal(allowContactAttempt('203.0.113.11', now + 10), true);
  resetContactRateLimit();
});
