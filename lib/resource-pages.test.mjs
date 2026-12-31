import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const root = process.cwd();

test('resource pages use request-time rendering so host-based robots tags can run', () => {
  const index = fs.readFileSync(path.join(root, 'pages/resources/index.js'), 'utf8');
  const slug = fs.readFileSync(path.join(root, 'pages/resources/[slug].js'), 'utf8');
  assert.match(index, /export async function getServerSideProps/);
  assert.equal(index.includes('getStaticProps'), false);
  assert.match(slug, /export async function getServerSideProps/);
  assert.equal(slug.includes('getStaticProps'), false);
  assert.equal(slug.includes('getStaticPaths'), false);
});
