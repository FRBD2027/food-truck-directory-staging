export default function ClaimCallout({
  row, hosted = false, isOwner = false, isAdmin = false, hasOwner = false, claimStatus = null, signedIn = false,
}) {
  if (!hosted) return null;
  if (isOwner || isAdmin) {
    return <p className="claim-box"><a className="cta" href={'/account/edit/' + row.id}>Edit this listing</a></p>;
  }
  if (hasOwner) return <p className="claimed-note">Claimed</p>;

  const claimHref = signedIn ? '/claim/' + row.slug : '/login?next=' + encodeURIComponent('/claim/' + row.slug);
  return <section className="claim-box">
    <h2>Is this your company?</h2>
    {claimStatus === 'pending'
      ? <p>Your claim is waiting for review. The public page stays as it is until it is approved.</p>
      : <>
        <p>Claim this listing if you work for this company. Every claim is reviewed before you can edit the page.</p>
        <p><a className="cta" href={claimHref}>Claim this listing</a></p>
      </>}
  </section>;
}
