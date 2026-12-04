import Head from 'next/head';
import Link from 'next/link';
import { stagingListings } from '../../../lib/staging-listings.mjs';
import { Cards } from '../../../lib/ui';
import { statePages } from './index';

export async function getServerSideProps({ params }) {
  if (!Object.hasOwn(statePages, params.state)) return { notFound: true };
  const { name, intro } = statePages[params.state];
  const rows = await stagingListings();
  const local = rows.filter(row => row.state === name);
  const other = rows.filter(row => row.state !== name &&
    (row.service || '').split('|').some(area => area.trim() === name || area.trim() === 'US'));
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
      {local.length ? <Cards rows={local} /> : <p>There are no local shops listed for {name} yet.</p>}
    </section>
    <section aria-labelledby="serving-builders">
      <h2 id="serving-builders">Out-of-state builders serving {name}</h2>
      {other.length ? <Cards rows={other} /> : <p>No out-of-state shops have reported coverage for {name} yet.</p>}
    </section>
    <p><Link href="/how-to-choose-a-builder">Read the free buyer’s guide</Link></p>
  </>;
}
