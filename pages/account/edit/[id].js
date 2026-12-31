import ListingForm from '../../../lib/listing-form';
import ListingImagesEditor from '../../../lib/listing-images-editor';
import { BUILD_TYPES, formValuesFromBody } from '../../../lib/listing-fields.mjs';
import { loginRedirect, readSession } from '../../../lib/directory-session.mjs';

export async function getServerSideProps({ req, res, params }) {
  const session = await readSession(req, res);
  const id = params.id;
  if (!/^[A-Za-z0-9-]{1,80}$/.test(id)) return { notFound: true };
  if (!session.configured) return { props: { configured: false } };
  if (!session.userId) return loginRedirect('/account/edit/' + id);

  const row = await session.supabase.from('listings').select('id, slug, body, owner_id, status').eq('id', id).maybeSingle();
  const canEdit = row.data && (row.data.owner_id === session.userId || session.isAdmin);
  if (row.error || !row.data || !canEdit) {
    return { props: { configured: true, missing: true } };
  }
  if (row.data.status === 'pending') {
    return {
      props: {
        configured: true,
        id: row.data.id,
        name: row.data.body?.name || 'This listing',
        pending: true,
      },
    };
  }
  if (row.data.status !== 'published') {
    return { props: { configured: true, waiting: row.data.status, name: row.data.body?.name || 'This listing' } };
  }
  const initial = formValuesFromBody(row.data.body || {});
  const asAdmin = session.isAdmin && row.data.owner_id !== session.userId;
  return {
    props: {
      configured: true,
      id: row.data.id,
      slug: row.data.slug,
      name: initial.name,
      asAdmin,
      hasOwner: Boolean(row.data.owner_id),
      typeOptions: [...new Set([...BUILD_TYPES, ...initial.types])],
      initial,
      isAdmin: session.isAdmin,
    },
  };
}

export default function EditListing({ configured = false, missing = false, waiting = '', pending = false, name = '', id = '', slug = '', asAdmin = false, hasOwner = false, typeOptions = [], initial = null, isAdmin = false }) {
  return <section className="form-card">
    <p><a href="/account">Back to your account</a></p>
    <h1>Edit listing</h1>
    {!configured && <p className="notice error">Builder sign-in is not configured on this site yet.</p>}
    {missing && <p>That listing is not on your account.</p>}
    {pending && <>
      <p>{name} is waiting for review. You can add a logo and photos now. They stay hidden until the listing is approved. The written details can be edited after approval.</p>
      <ListingImagesEditor listingId={id} pending />
    </>}
    {waiting === 'rejected' && <p>{name} was not accepted. Submit a new listing if you want to try again.</p>}
    {initial && <>
      <p>{asAdmin
        ? 'You are editing ' + name + ' as the directory administrator. Saving does not make you the owner.' + (hasOwner ? ' The owner sees a notice on their account.' : '') + ' Changes go live immediately.'
        : 'You are editing ' + name + '. Saved changes go live immediately. They are not sent for another review.'}</p>
      <ListingForm
        id={id}
        mode="edit"
        action="/api/listings/update"
        initial={initial}
        typeOptions={typeOptions}
        submitLabel="Save and publish"
        donePath={asAdmin ? '/builders/' + slug : '/account?saved=edit'}
        canEditSlug={isAdmin}
      />
      <ListingImagesEditor listingId={id} />
    </>}
  </section>;
}
