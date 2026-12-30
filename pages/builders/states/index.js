import Link from 'next/link';
import SeoHead from '../../../lib/seo-head';
import { stateDirectoryListings, statesWithBuilders } from '../../../lib/state-directory.mjs';

export async function getServerSideProps({ req }) {
  const listings = await stateDirectoryListings(req);
  return { props: { states: statesWithBuilders(listings) } };
}

export default function BrowseStates({ states }) {
  return <>
    <SeoHead title="Browse Builders by State | Food Truck Builder Directory" description="Browse food truck, trailer, and mobile kitchen builders by state on Food Truck Builder Directory." path="/builders/states" />
    <h1>Browse builders by state</h1>
    <p>See shops located in each state and builders that report serving it.</p>
    {states.length > 0 ? <ul>
      {states.map(({ slug, name }) => (
        <li key={slug}><Link href={'/builders/states/' + slug}>{name}</Link></li>
      ))}
    </ul> : <p>No builder locations are listed yet.</p>}
    <p><Link href="/">Browse the full directory</Link></p>
  </>;
}
