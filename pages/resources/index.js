import SeoHead from '../../lib/seo-head';
import { formatResourceDate } from '../../lib/resource-format.mjs';
import { listResources, resourceCardProps } from '../../lib/resources.mjs';

// Request-time rendering is required so _app can read the Host header.
// Static generation bakes liveSite=false and emits noindex on production.
export async function getServerSideProps() {
  return {
    props: {
      resources: listResources().map(resourceCardProps),
    },
  };
}

export default function ResourcesIndex({ resources }) {
  return <>
    <SeoHead
      title="Resources | Food Truck Builder Directory"
      description="Guides and advice for future food truck owners, from planning a first call with a builder to comparing shops and quotes."
      path="/resources"
    />
    <section className="resources-index">
      <h1>Resources</h1>
      <p className="intro">Guides and advice for future food truck owners</p>
      {resources.length ? <div className="resource-cards">
        {resources.map(resource => (
          <article className={'resource-card' + (resource.photo ? '' : ' resource-card-text')} key={resource.slug}>
            {resource.photo ? <a className="resource-card-photo" href={'/resources/' + resource.slug}>
              <img src={resource.photo} alt={resource.photoAlt} width="1600" height="1066" />
            </a> : null}
            <p className="resource-card-date"><time dateTime={resource.date}>{formatResourceDate(resource.date)}</time></p>
            <h2><a href={'/resources/' + resource.slug}>{resource.title}</a></h2>
            <p>{resource.excerpt}</p>
            <p><a href={'/resources/' + resource.slug}>Read more</a></p>
          </article>
        ))}
      </div> : <p>New resources will appear here as they are published.</p>}
    </section>
  </>;
}
