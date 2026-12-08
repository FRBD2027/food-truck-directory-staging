import Head from 'next/head';
import Link from 'next/link';
import { stateDirectoryListings, statesWithBuilders, stateSlug } from '../../../lib/state-directory.mjs';
import { Cards } from '../../../lib/ui';

const stateIntros = {
  arizona: 'Compare Arizona shops for your mobile kitchen. If you plan to tour a shop or pick up your build, confirm the fabrication location before making the trip.',
  colorado: 'Compare Colorado shops for your mobile kitchen. If you plan to take a trailer to events in the mountains, tell the builder where you’ll operate so you can discuss towing and equipment needs early.',
};

export async function getServerSideProps({ req, params }) {
  const rows = await stateDirectoryListings(req);
  const state = statesWithBuilders(rows).find(({ slug }) => slug === params.state);
  if (!state) return { notFound: true };

  const { slug, name } = state;
  const intro = stateIntros[slug] || `Compare mobile kitchen builders based in ${name} and shops that report serving the state.`;
  const local = rows.filter(row => stateSlug(row.state) === slug);
  const other = rows.filter(row => stateSlug(row.state) !== slug &&
    (row.service || '').split('|').some(area => [slug, 'us'].includes(stateSlug(area))));
  return { props: { name, intro, local, other } };
}

export default function StateBuilders({ name, intro, local, other }) {
  return <>
    <Head>
      <title>{`Food Truck & Trailer Builders in ${name} | Food Truck Builder Directory`}</title>
      <meta name="description" content={`Compare food truck, trailer and mobile kitchen builders located in or serving ${name}.`} />
    </Head>
    <p><Link href="/builders/states">← Browse by state</Link></p>
    <h1>Food Truck and Mobile Kitchen Builders in {name}</h1>
    <p>{intro}</p>
    <section aria-labelledby="local-builders">
      <h2 id="local-builders">Builders located in {name}</h2>
      <Cards rows={local} />
    </section>
    <section aria-labelledby="serving-builders">
      <h2 id="serving-builders">Out-of-state builders serving {name}</h2>
      {other.length ? <Cards rows={other} /> : <p>No out-of-state shops have reported coverage for {name} yet.</p>}
    </section>
    <p><Link href="/how-to-choose-a-builder">Read the free buyer’s guide</Link></p>
  </>;
}
