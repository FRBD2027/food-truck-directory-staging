import Head from 'next/head';
import { createContext, useContext } from 'react';
import { canonicalUrl } from './seo.mjs';

export const SiteContext = createContext({ liveSite: false });

export default function SeoHead({ title, description, path, image, type = 'website' }) {
  const { liveSite } = useContext(SiteContext);
  const shownTitle = liveSite ? title : title + ' · Private pilot';
  const canonical = canonicalUrl(path);
  return <Head>
    <title>{shownTitle}</title>
    {description ? <meta name="description" content={description} /> : null}
    <link rel="canonical" href={canonical} />
    <meta property="og:title" content={shownTitle} />
    {description ? <meta property="og:description" content={description} /> : null}
    <meta property="og:url" content={canonical} />
    <meta property="og:type" content={type} />
    {image ? <meta property="og:image" content={image} /> : null}
    {image ? <meta name="twitter:card" content="summary_large_image" /> : null}
    {image ? <meta name="twitter:image" content={image} /> : null}
  </Head>;
}
