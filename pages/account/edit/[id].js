import ListingForm from '../../../lib/listing-form';
import { BUILD_TYPES, formValuesFromBody } from '../../../lib/listing-fields.mjs';
import { loginRedirect, readSession } from '../../../lib/directory-session.mjs';

export async function getServerSideProps({ req, res, params }) {
  const session = await readSession(req, res);
  const id = params.id;
  if (!/^[A-Za-z0-9-]{1,80}$/.test(id)) return { notFound: true };
  if (!session.configured) return { props: { configured: false } };
  if (!session.userId) return loginRedirect('/account/edit/' + id);

  const row = await session.supabase.from('listings').select('id, slug, body, owner_id, status').eq('id', id).maybeSingle();
  if (row.error || !row.data || row.data.owner_id !== session.userId) {
    return { props: { configured: true, missing: true } };
  }
  if (row.data.status !== 'published') {
    return { props: { configured: true, waiting: row.data.status, name: row.data.body?.name || 'This listing' } };
  }
  const initial = formValuesFromBody(row.data.body || {});
  return {
    props: {
      configured: true,
      id: row.data.id,
      name: initial.name,
      typeOptions: [...new Set([...BUILD_TYPES, ...initial.types])],
      initial,
    },
  };
}

export default function EditListing({ configured = false, missing = false, waiting = '', name = '', id = '', typeOptions = [], initial = null }) {
  return <section className="form-card">
    <p><a href="/account">Back to your account</a></p>
    <h1>Edit listing</h1>
    {!configured && <p className="notice error">Builder sign-in is not configured on this site yet.</p>}
    {missing && <p>That listing is not on your account.</p>}
    {waiting === 'pending' && <p>{name} is still waiting for review. You can edit it after it is approved.</p>}
    {waiting === 'rejected' && <p>{name} was not accepted. Submit a new listing if you want to try again.</p>}
    {initial && <>
      <p>You are editing {name}. Saved changes go live immediately. They are not sent for another review.</p>
      <ListingForm
        id={id}
        mode="edit"
        action="/api/listings/update"
        initial={initial}
        typeOptions={typeOptions}
        submitLabel="Save and publish"
        donePath="/account?saved=edit"
      />
    </>}
  </section>;
}
