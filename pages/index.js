import {stagingListings, publishedListingImages, attachLogos} from '../lib/staging-listings.mjs';
import SeoHead from '../lib/seo-head';
import {Search,dealerFor} from '../lib/ui';
export async function getServerSideProps({req}){if(!req.pilot){const rows=await stagingListings();return {props:{rows:attachLogos(rows, await publishedListingImages()),dealer:null}}}const rows=(await req.pilot.query("select body from listings order by lower(body->>'name')")).rows.map(r=>r.body);return {props:{rows,dealer:await dealerFor(req.pilot)}}}
export default function Directory(props) {
  return <><SeoHead title="Food Truck Builder Directory - Find and Compare Food Truck Builders" description="Find and compare builders of food trucks, trailers, and mobile kitchens." path="/" /><p><a className="cta" href="/request-a-custom-quote">Request a Custom Quote</a></p><Search {...props} /></>;
}
