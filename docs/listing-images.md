# Logos and project photos

Builders can add a company logo and up to 3 project photos on the free listing. The logo does not count toward those 3. Photos stay hidden until a new listing is approved. After that, new images show on the public page as soon as they are saved.

This does not change the text already stored on listings.

## 1. Run the database setup

1. Open the Supabase project **food-truck-directory-staging**.
2. Go to **SQL Editor → New query**.
3. Paste the entire file `supabase/migrations/20261214160000_listing_images.sql`.
4. Run it once. Running it again is safe.

That file adds a photo limit on each listing (3), a table for logos and photos, and a public storage folder named `listing-images`. Only the listing owner or Daniel can upload. Visitors only see images for listings that are already public.

Do this after the earlier builder-account migrations. If those are already done, you only need this new file.

## 2. How to test on the preview

Open the preview while you are signed into Vercel if Deployment Protection is on.

1. Sign in as a builder who owns a listing. Open **Your account → Edit listing**.
2. Read the notes next to **Logo and photos**. Upload a square PNG logo. The directory card and the listing page should show it. The old truck picture is the fallback when there is no logo.
3. Add up to 3 landscape photos. Use **Use as the main photo**, **Move earlier**, and **Delete**. Open a photo on the public page and confirm it enlarges.
4. Try a fourth photo. The page should refuse it and explain the free limit.
5. Submit a brand-new listing. On the next page, add a logo and a photo. Confirm they do **not** appear on the public site until Daniel approves the listing.
6. Sign in as Daniel. Open an unclaimed listing and use **Edit this listing** to add a logo. Daniel should not become the owner. If the listing already has an owner, that owner should see a notice on **Your account** and can dismiss it.

## Sizes the page is built for

- **Logo:** square, 512 by 512 pixels. A PNG with a clear background looks best. The site fits it in a box about 150 by 100 pixels on the profile and about 110 by 72 pixels on the directory cards.
- **Photos:** landscape, 1600 by 1200 pixels (4 wide by 3 tall). The gallery frame uses that shape.

The browser shrinks larger files before upload. JPG, PNG, and WebP are accepted. SVG files are not.

## Later, if a builder pays for more photos

The limit is the `photo_limit` number on that listing. It starts at 3. Changing it does not require a code change:

```sql
update public.listings
set photo_limit = 12
where id = 'the-listing-id';
```

Daniel can already add more than 3 photos himself. Builders cannot, until that number is raised.
