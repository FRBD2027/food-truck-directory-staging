import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked, Renderer } from 'marked';
import { SITE_ORIGIN } from './seo.mjs';
import { formatResourceDate } from './resource-format.mjs';

export { formatResourceDate };

export const RESOURCES_DIR = path.join(process.cwd(), 'content/resources');

const SITE_HOSTS = new Set([
  'foodtruckbuilderdirectory.com',
  'www.foodtruckbuilderdirectory.com',
]);

function asString(value) {
  if (value == null) return '';
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  return String(value).trim();
}

function asSlugList(value) {
  if (!Array.isArray(value)) return [];
  return value.map(item => asString(item)).filter(Boolean);
}

export function resourcePhotoPath(slug, photo) {
  const custom = asString(photo);
  const relative = custom
    ? (custom.startsWith('/') ? custom : '/' + custom)
    : '/resources/' + slug + '.webp';
  const file = path.join(process.cwd(), 'public', relative.replace(/^\//, ''));
  return fs.existsSync(file) ? relative : '';
}

function resourceFromFile(filename, raw) {
  const parsed = matter(raw);
  const data = parsed.data || {};
  const fileSlug = filename.replace(/\.md$/i, '');
  const slug = asString(data.slug) || fileSlug;
  return {
    slug,
    title: asString(data.title) || slug,
    seoTitle: asString(data.seo_title) || asString(data.title) || slug,
    seoDescription: asString(data.seo_description) || asString(data.excerpt),
    excerpt: asString(data.excerpt),
    date: asString(data.date),
    relatedSlugs: asSlugList(data.related_slugs),
    photo: resourcePhotoPath(slug, data.photo),
    photoAlt: asString(data.photo_alt) || asString(data.title) || slug,
    photoCredit: asString(data.photo_credit),
    photoCreditUrl: asString(data.photo_credit_url),
    body: String(parsed.content || '').trim(),
  };
}

export function listResourceFiles(dir = RESOURCES_DIR) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter(name => name.endsWith('.md')).sort();
}

export function listResources(dir = RESOURCES_DIR) {
  return listResourceFiles(dir)
    .map(filename => resourceFromFile(filename, fs.readFileSync(path.join(dir, filename), 'utf8')))
    .sort((a, b) => String(b.date).localeCompare(String(a.date)) || a.title.localeCompare(b.title));
}

export function getResource(slug, dir = RESOURCES_DIR) {
  const wanted = asString(slug);
  if (!wanted) return null;
  return listResources(dir).find(resource => resource.slug === wanted) || null;
}

export function publishedSlugSet(resources = listResources()) {
  return new Set(resources.map(resource => resource.slug));
}

export function knownResourceSlugSet(resources = listResources()) {
  const known = publishedSlugSet(resources);
  for (const resource of resources) {
    for (const slug of resource.relatedSlugs) known.add(slug);
  }
  return known;
}

function pathFromHref(href) {
  const raw = asString(href);
  if (!raw || raw.startsWith('#') || raw.startsWith('mailto:') || raw.startsWith('tel:')) return '';
  try {
    const url = raw.startsWith('http://') || raw.startsWith('https://')
      ? new URL(raw)
      : new URL(raw, SITE_ORIGIN);
    if ((raw.startsWith('http://') || raw.startsWith('https://')) && !SITE_HOSTS.has(url.hostname)) {
      return '';
    }
    return url.pathname.replace(/\/+$/, '') || '/';
  } catch {
    return '';
  }
}

export function unpublishedResourceSlugFromHref(href, published, known) {
  const pathname = pathFromHref(href);
  if (!pathname) return '';
  let slug = '';
  if (pathname.startsWith('/resources/')) slug = pathname.slice('/resources/'.length);
  else if (pathname.startsWith('/articles/')) slug = pathname.slice('/articles/'.length);
  else if (/^\/[a-z0-9-]+$/i.test(pathname)) slug = pathname.slice(1);
  if (!slug || slug.includes('/')) return '';
  if (published.has(slug)) return '';
  if (pathname.startsWith('/resources/') || pathname.startsWith('/articles/') || known.has(slug)) return slug;
  return '';
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export function publishedResourceHref(href, published) {
  const pathname = pathFromHref(href);
  if (!pathname.startsWith('/articles/')) return href;
  const slug = pathname.slice('/articles/'.length);
  if (!slug || slug.includes('/') || !published.has(slug)) return href;
  return '/resources/' + slug;
}

export function renderResourceHtml(markdown, { published, known } = {}) {
  const publishedSlugs = published || publishedSlugSet();
  const knownSlugs = known || knownResourceSlugSet();
  const renderer = new Renderer();
  renderer.link = function link({ href, title, tokens }) {
    const text = this.parser.parseInline(tokens);
    if (unpublishedResourceSlugFromHref(href, publishedSlugs, knownSlugs)) return text;
    const rewritten = publishedResourceHref(href, publishedSlugs);
    const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
    const safeHref = escapeHtml(rewritten || '');
    const external = /^https?:\/\//i.test(rewritten || '') && !pathFromHref(rewritten);
    const extra = external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return `<a href="${safeHref}"${titleAttr}${extra}>${text}</a>`;
  };
  return marked.parse(String(markdown || ''), { renderer, async: false });
}

export function relatedResources(resource, resources = listResources()) {
  const bySlug = new Map(resources.map(item => [item.slug, item]));
  return (resource.relatedSlugs || [])
    .map(slug => bySlug.get(slug))
    .filter(item => item && item.slug !== resource.slug);
}

export function resourceJsonLd(resource) {
  const url = SITE_ORIGIN + '/resources/' + resource.slug;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: resource.title,
    description: resource.seoDescription || resource.excerpt,
    datePublished: resource.date,
    dateModified: resource.date,
    author: {
      '@type': 'Person',
      name: 'Daniel Fletcher',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Food Truck Builder Directory',
      url: SITE_ORIGIN + '/',
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': url,
    },
  };
  if (resource.photo) jsonLd.image = [SITE_ORIGIN + resource.photo];
  return jsonLd;
}

export function resourceCardProps(resource) {
  return {
    slug: resource.slug,
    title: resource.title,
    excerpt: resource.excerpt,
    date: resource.date,
    photo: resource.photo,
    photoAlt: resource.photoAlt,
  };
}
