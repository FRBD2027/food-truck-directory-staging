import Head from 'next/head';
import SeoHead from '../../lib/seo-head';
import { formatResourceDate } from '../../lib/resource-format.mjs';
import {
  getResource,
  relatedResources,
  renderResourceHtml,
  resourceCardProps,
  resourceJsonLd,
} from '../../lib/resources.mjs';
import { canonicalUrl } from '../../lib/seo.mjs';

// Request-time rendering is required so _app can read the Host header.
// Static generation bakes liveSite=false and emits noindex on production.
export async function getServerSideProps({ params }) {
  const resource = getResource(params.slug);
  if (!resource) return { notFound: true };
  return {
    props: {
      resource: {
        ...resourceCardProps(resource),
        seoTitle: resource.seoTitle,
        seoDescription: resource.seoDescription,
        photoCredit: resource.photoCredit,
        photoCreditUrl: resource.photoCreditUrl,
        html: renderResourceHtml(resource.body),
      },
      related: relatedResources(resource).map(resourceCardProps),
      jsonLd: resourceJsonLd(resource),
    },
  };
}

export default function ResourcePage({ resource, related, jsonLd }) {
  const path = '/resources/' + resource.slug;
  const image = resource.photo ? canonicalUrl(resource.photo) : '';
  return <>
    <SeoHead
      title={resource.seoTitle + ' | Food Truck Builder Directory'}
      description={resource.seoDescription}
      path={path}
      image={image}
      type="article"
    />
    <Head>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
    </Head>
    <article className="resource-page">
      <p><a href="/resources">← All resources</a></p>
      <h1>{resource.title}</h1>
      <p className="resource-byline">By Daniel Fletcher, Founder</p>
      <p className="resource-date"><time dateTime={resource.date}>{formatResourceDate(resource.date)}</time></p>
      {resource.photo ? <figure className="resource-figure">
        <img className="resource-photo" src={resource.photo} alt={resource.photoAlt} width="1600" height="1066" />
        {resource.photoCredit ? <figcaption className="resource-credit">
          {resource.photoCreditUrl ? <>
            Photo by <a href={resource.photoCreditUrl} target="_blank" rel="noopener noreferrer">{resource.photoCredit}</a>
            {' '}on Pexels
          </> : <>Illustration by {resource.photoCredit}</>}
        </figcaption> : null}
      </figure> : null}
      <div className="resource-body" dangerouslySetInnerHTML={{ __html: resource.html }} />
    </article>
    {related.length ? <section className="related-resources" aria-labelledby="related-resources-title">
      <h2 id="related-resources-title">Related resources</h2>
      <div className="resource-cards">
        {related.map(item => (
          <article className={'resource-card' + (item.photo ? '' : ' resource-card-text')} key={item.slug}>
            {item.photo ? <a className="resource-card-photo" href={'/resources/' + item.slug}>
              <img src={item.photo} alt={item.photoAlt} width="1600" height="1066" />
            </a> : null}
            <p className="resource-card-date"><time dateTime={item.date}>{formatResourceDate(item.date)}</time></p>
            <h3><a href={'/resources/' + item.slug}>{item.title}</a></h3>
            <p>{item.excerpt}</p>
          </article>
        ))}
      </div>
    </section> : null}
  </>;
}
