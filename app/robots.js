import { headers } from 'next/headers';
import { SITE_ORIGIN, hostnameFrom, isLiveHost } from '../lib/seo.mjs';

export const dynamic = 'force-dynamic';

export default async function robots() {
  const headerList = await headers();
  const host = hostnameFrom(headerList.get('x-forwarded-host') || headerList.get('host'));
  if (!isLiveHost(host)) {
    return {
      rules: { userAgent: '*', disallow: '/' },
    };
  }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/account',
        '/admin',
        '/review',
        '/login',
        '/signup',
        '/forgot-password',
        '/reset-password',
        '/auth',
        '/claim',
        '/api',
      ],
    },
    sitemap: SITE_ORIGIN + '/sitemap.xml',
  };
}
