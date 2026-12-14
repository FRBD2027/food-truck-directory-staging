# Builder accounts, claims, and new listings

This is the setup for builder sign-in on the hosted directory. Builders can claim an existing company page or submit a company that is not listed yet. Every claim and every new listing waits for Daniel to approve or reject it. After approval, that builder owns the listing and later edits go live immediately.

The old local editorial desk (`npm start` on port 3040, page `/admin`) is unchanged. Use the hosted Vercel site for builder accounts. The review page there is `/review`. The old address `/admin/queue` redirects there.

Nothing in this setup edits or deletes the 106 listings already in the directory. The migration only adds columns, tables, and access rules.

## 1. Environment variables

In the Vercel project, set these for Preview (and Production when you launch it). Then **redeploy**. Next.js bakes the `NEXT_PUBLIC_` values in at build time, so a deploy that started before they were set will not see them.

| Name | Where to find it | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → Data API → Project URL | `https://jrlcfcombxjowggplzqg.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → Project Settings → API Keys → publishable key | Safe for the browser. Do **not** paste the secret key here. An older anon key also works if that is what the dashboard shows. |
| `SUPABASE_SECRET_KEY` | Already set for Production | Server only. Quote requests use it. The public directory can also use the publishable key, which is what the preview uses. |
| `RESEND_API_KEY` | Already set for quote requests | Reused for claim and new-listing emails. |
| `QUOTE_FROM_EMAIL` | Already set for quote requests | The From address on those emails. |

Emails go to the same inbox as quote requests: `foodtruckbuilderdirectory@gmail.com`.

## 2. Run the database migration

Do this in the Supabase dashboard. Do not delete rows from `listings`.

1. Open the project **food-truck-directory-staging**.
2. Go to **SQL Editor → New query**.
3. Paste the entire file `supabase/migrations/20261210131500_builder_accounts.sql`.
4. Run it once. Running it again is safe. It does not rewrite listing descriptions.

What it adds:

- `listings.owner_id` — empty until a claim or a new listing is approved. Existing rows stay public and unowned.
- `listings.status` — existing rows become `published`. New submissions are `pending` and are hidden from the directory.
- `listing_claims` — one row per claim, with the person's name, role, business email, phone, and note.
- `admin_users` — the only accounts that can approve or reject.

Access rules (row level security):

- The public site only shows `published` listings. Pending and rejected rows stay hidden.
- A signed-in builder can edit a listing only when they are the owner and it is already published. They cannot publish a hidden listing themselves or assign it to someone else.
- Only an admin can approve or reject.
- The server secret key bypasses these rules, which is why the site code also filters to published listings.

## 3. Supabase Auth settings

In **Authentication → Sign In / Providers**, Email should stay on. Password sign-in is the only method this site uses.

In **Authentication → URL Configuration**:

- Set **Site URL** to the Vercel preview you are testing, for example `https://your-preview.vercel.app`.
- Add these **Redirect URLs** (use your real preview host, and add the live domain later):

```
https://your-preview.vercel.app/auth/confirm
http://localhost:3000/auth/confirm
```

Email confirmation can stay on. If a confirmation or reset link does not sign the person in, replace the templates below. In **Authentication → Emails**, edit **Confirm signup** and **Reset password**.

Confirm signup:

```html
<h2>Confirm your email</h2>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/account">Confirm your email</a></p>
```

Reset password:

```html
<h2>Reset your password</h2>
<p><a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Choose a new password</a></p>
```

The default Supabase templates also work when the redirect URL above is allowed. The site accepts both styles of link.

## 4. Make Daniel an admin

1. On the preview site, open **Builder sign in → Create an account** and sign up with the inbox that should review claims (the Gmail address is fine).
2. Open the confirmation email and finish sign-up.
3. In the Supabase **SQL Editor**, run this, changing the email if you used a different one:

```sql
insert into public.admin_users (user_id)
select id
from auth.users
where email = 'foodtruckbuilderdirectory@gmail.com'
on conflict (user_id) do nothing;
```

4. Sign out and sign back in, then open `/review`.

There is no automatic approval. An account that is not in `admin_users` cannot open the queue.

## 5. Owner management and edit history

After the first migration, run `supabase/migrations/20261210150000_owner_management_and_edit_history.sql` in the SQL Editor. It only adds tables and functions. It does not change listing text. Until it runs, owner search, edit history, and account notices are not available. Editing a listing you already own still works.

On a claimed listing, the owner and Daniel see **Edit this listing**. Everyone else sees **Claimed**. Unclaimed listings still show **Claim this listing**. Daniel also sees **Edit this listing** on listings that have no owner. Saving as admin does not make him the owner. The owner gets a notice on **Your account** until they dismiss it. No email is sent for those edits.

On `/review`, **Manage owners** searches by business name.

- **Remove owner** clears the owner. **Notify the previous owner by email** starts unchecked.
- **Change owner** looks up a signed-up email, shows the name and email, then saves. **Notify the new owner by email** starts checked. The message includes a sign-in link to the edit page.
- If that email has no account, nothing is saved. If it is already the owner, nothing is saved. Waiting claims on that listing are rejected when the owner changes.

Emails to builders use the same Resend settings as quote mail. Sending to someone other than the Resend account owner requires a verified sending domain in Resend, and `QUOTE_FROM_EMAIL` must be an address on that domain. Until then Resend refuses the message. The owner change itself still saves.

## 6. How to test on the Vercel preview

If Vercel Deployment Protection is on, open the preview while you are logged into Vercel before testing.

1. The home page and builder pages still list the existing companies. Nothing new appears until you approve it.
2. Create a second builder account with a different email.
3. Open a company page. Use **Claim this listing**. Enter your name, role, business email, phone, and a note.
4. The builder account shows the claim as waiting. The public page does not change.
5. Daniel's Gmail gets a message, and the claim appears at `/review`.
6. Approve it. That account is now the owner. Rejecting it leaves the listing unowned. Approving also rejects any other waiting claims for that same company.
7. As the owner, edit the description and save. The public page updates immediately, with no second review.
8. Sign in as a builder who is not in the directory. **Submit a company that is not listed**. It does not appear in search.
9. In the queue, approve it. It shows up in the directory and that builder can edit it. Rejecting it keeps it hidden.
10. Request a quote and confirm that quote email still arrives, separate from claim emails.
11. Use **Forgot your password** and set a new one from the email link.

A builder who is not an admin cannot edit someone else's listing, cannot approve their own claim, and cannot see another builder's pending submission.

12. On a claimed listing, sign out. The page should say **Claimed** and should not offer the claim form. Sign in as the owner or as Daniel and the same page should offer **Edit this listing**.
13. As Daniel, edit someone else's listing. The public page updates, Daniel is not the owner, and the owner's account shows a notice they can dismiss.
14. On `/review`, search that business. Remove the owner with the email box unchecked, then assign it back and leave the new-owner email box checked.

## 7. Logos and project photos

See [listing-images.md](listing-images.md). Paste that migration in the SQL Editor before testing uploads. Paid photo packs, Stripe, and a verified badge are not part of this change.
