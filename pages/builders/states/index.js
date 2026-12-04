import Head from 'next/head';
import Link from 'next/link';

export const statePages = {
  arizona: {
    name: 'Arizona',
    intro: 'Compare Arizona shops for your mobile kitchen. If you plan to tour a shop or pick up your build, confirm the fabrication location before making the trip.',
  },
  colorado: {
    name: 'Colorado',
    intro: 'Compare Colorado shops for your mobile kitchen. If you plan to take a trailer to events in the mountains, tell the builder where you’ll operate so you can discuss towing and equipment needs early.',
  },
};

export default function BrowseStates() {
  return <>
    <Head><title>Browse Builders by State | Food Truck Builder Directory</title></Head>
    <h1>Browse builders by state</h1>
    <p>See shops located in each state and builders that report serving it.</p>
    <ul>
      {Object.entries(statePages).map(([slug, { name }]) => (
        <li key={slug}><Link href={'/builders/states/' + slug}>{name}</Link></li>
      ))}
    </ul>
    <p><Link href="/">Browse the full directory</Link></p>
  </>;
}
