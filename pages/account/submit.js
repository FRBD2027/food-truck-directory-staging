import ListingForm from '../../lib/listing-form';
import { emptyListingForm } from '../../lib/listing-fields.mjs';
import { loginRedirect, readSession } from '../../lib/directory-session.mjs';

export async function getServerSideProps({ req, res }) {
  const session = await readSession(req, res);
  if (!session.configured) return { props: { configured: false, initial: emptyListingForm() } };
  if (!session.userId) return loginRedirect('/account/submit');
  return { props: { configured: true, initial: emptyListingForm(), isAdmin: session.isAdmin } };
}

export default function SubmitListing({ configured, initial, isAdmin = false }) {
  if (!configured) {
    return <section className="form-card"><h1>Submit a listing</h1><p className="notice error">Builder sign-in is not configured on this site yet.</p></section>;
  }
  return <section className="form-card">
    <p><a href="/account">Back to your account</a></p>
    <h1>Submit a listing</h1>
    <p>Use this if your company is not in the directory. The page stays hidden until it is reviewed. After it is approved, you own it and later edits go live immediately.</p>
    <ListingForm
      mode="create"
      action="/api/submissions"
      initial={initial}
      submitLabel="Submit for review"
      donePath="/account?saved=new"
      canEditSlug={isAdmin}
    />
  </section>;
}
