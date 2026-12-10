# Food Truck Builder Directory · private directory pilot

Open Food_Truck_Directory_Preview.html in a browser for an offline, read-only walkthrough. Search by name or use the filters and select a builder to open its profile. The full application below includes the editorial desk, gallery and sponsorship controls.

## Run the full local application

Use Node 24 and npm. From the extracted pilot directory run:

    npm ci
    npm run build
    npm start

Open http://127.0.0.1:3040 on the same computer. The terminal displays a random admin key for that session. Open Private administration and paste the key. All database changes persist in pilot-db. This single-process Next.js pilot uses embedded PostgreSQL (PGlite) and binds to loopback. Hosted Supabase, external object storage, operator MFA, public deployment and DNS cutover are production steps requiring separate authorization.

## Data and editorial review

The workbook supplied 49 candidate businesses. The pilot now includes 41 real listings. Eight source records are held for identity, eligibility, contact or shop-location review. The three original sample records remain excluded. See data/migration-review.csv for all 38 decisions in the expansion, and data/field-evidence.csv for evidence attached to individual fields. Some location fields retain a legacy directory source. Unknown shipping means current delivery terms have not been established. The private pilot is for editorial review before publication.

## Try the editorial workflow

1. Open a builder's profile, expand Suggest a correction, and supply a proposed description with an HTTPS source. Open the desk to compare and approve or reject. Approved changes affect this pilot only.
2. Export directory CSV, edit a description, preview validation and select Queue changes. Repeating an identical import causes no duplicate. Earlier approved versions can be queued for restoration.
3. The local gallery accepts multiple PNG/JPEG images with a caption and rights reference per asset. The selected workbook references in data/rights-review.json are held privately. Only attach assets you may use. The site uses a fallback until permission exists.
4. The house sponsor links to Dan at Fyda. The outside position previews Premier as a prospective sponsor. Supplied brand assets appear on the cards and profiles. Manufacturer profiles carry no competitive sponsor ads. Admin may set the actual dealer, URL and end date. Expiry restores the availability message. Aggregate quarterly view and click counts are available in the desk, including test traffic if you exercise the placements.
5. The admin backup includes records, history and image bytes. Restore into a new, unused directory with node scripts/restore.mjs BACKUP_FILE NEW_DIRECTORY. Set PILOT_DB to that directory when starting the server.
6. For authorized local AI ingestion, set a distinct PILOT_RESEARCH_TOKEN. POST to /api/draft with Bearer authentication and JSON containing row (all CSV fields) and source. The research token is restricted to drafting. A human with the admin key approves. The pilot does not initiate scheduled external research or contact any companies.

## Acceptance and remaining gates

Tested ten profile routes, anonymous denial for protected data endpoints, correction/review, CSV dry run and repeat import, revision rollback, expiry and event counts, two synthetic gallery images and backup/restore including image bytes. Real manufacturer gallery acceptance awaits permission. Pricing, invoices and sponsor commitments are outside the pilot. Validate hosted security, storage, recovery and mobile UX again before production. This package contains source, seed data and a lockfile. No credentials or runtime database are included.

## Hosted staging on Vercel

Use the Next.js preset and its default build command. The standard Next.js
server reads the listings from the staging Supabase project. Set
SUPABASE_SECRET_KEY to a Supabase secret API key in the Vercel Preview environment.
Enable Vercel Deployment Protection and verify that a signed-out visitor cannot
open the preview before sharing it. Keep the live domain on its existing host.
The hosted preview is read-only for the old editorial desk. Builder sign-in,
listing claims, and new-listing review run on the hosted site. Setup steps are
in docs/builder-accounts.md. The custom local pilot server still supports
editorial operations. Quote submission and delivery are separate from this build.
