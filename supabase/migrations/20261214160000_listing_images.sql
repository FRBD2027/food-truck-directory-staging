-- Logos and project photos for builder listings.
-- Safe to run more than once. It does not change listing descriptions or contact details.
-- Daniel runs this in the Supabase SQL Editor. Do not expect the site to upload images until this has run.

alter table public.listings add column if not exists photo_limit integer not null default 3;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'listings_photo_limit_check'
      and conrelid = 'public.listings'::regclass
  ) then
    alter table public.listings
      add constraint listings_photo_limit_check check (photo_limit between 0 and 30);
  end if;
end $$;

comment on column public.listings.photo_limit is
  'How many project photos the builder may store. The logo does not count. Default 3 for the free listing. Raise this later for a paid tier.';

create table if not exists public.listing_images (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings (id) on delete cascade,
  kind text not null,
  storage_path text not null,
  alt text not null default '',
  sort_order integer not null default 0,
  is_cover boolean not null default false,
  width integer,
  height integer,
  created_at timestamptz not null default now(),
  constraint listing_images_kind_check check (kind in ('logo', 'photo')),
  constraint listing_images_alt_len check (char_length(alt) <= 200),
  constraint listing_images_path_len check (char_length(storage_path) between 1 and 300)
);

comment on table public.listing_images is
  'Company logo and project photos. Public pages only show rows whose listing is published.';

create unique index if not exists listing_images_path_key on public.listing_images (storage_path);
create unique index if not exists listing_images_one_logo
  on public.listing_images (listing_id) where kind = 'logo';
create unique index if not exists listing_images_one_cover
  on public.listing_images (listing_id) where kind = 'photo' and is_cover;
create index if not exists listing_images_listing_id_idx on public.listing_images (listing_id, sort_order);

create or replace function public.guard_listing_image()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_limit integer;
  v_count integer;
begin
  if tg_op = 'INSERT' and new.kind = 'photo' and not public.is_directory_admin() then
    select photo_limit into v_limit from public.listings where id = new.listing_id;
    select count(*) into v_count
    from public.listing_images
    where listing_id = new.listing_id and kind = 'photo';
    if coalesce(v_limit, 3) <= v_count then
      raise exception 'The free listing includes 3 project photos. Remove one before adding another.';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.guard_listing_image() from public;
grant execute on function public.guard_listing_image() to authenticated, service_role;

drop trigger if exists guard_listing_image on public.listing_images;
create trigger guard_listing_image
  before insert on public.listing_images
  for each row execute function public.guard_listing_image();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'listing-images',
  'listing-images',
  true,
  1572864,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

revoke all on table public.listing_images from anon, authenticated;
grant select on table public.listing_images to anon, authenticated;
grant insert, update, delete on table public.listing_images to authenticated;
grant select, insert, update, delete on table public.listing_images to service_role;

alter table public.listing_images enable row level security;

create or replace function public.can_manage_listing_images(p_listing_id text)
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.listings
    where id = p_listing_id
      and owner_id = (select auth.uid())
  )
  or public.is_directory_admin();
$$;

revoke all on function public.can_manage_listing_images(text) from public;
grant execute on function public.can_manage_listing_images(text) to authenticated;

drop policy if exists "published listing images are public" on public.listing_images;
create policy "published listing images are public"
  on public.listing_images
  for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.listings
      where id = listing_id and status = 'published'
    )
  );

drop policy if exists "owners and admins see their listing images" on public.listing_images;
create policy "owners and admins see their listing images"
  on public.listing_images
  for select
  to authenticated
  using ((select public.can_manage_listing_images(listing_id)));

drop policy if exists "owners and admins add listing images" on public.listing_images;
create policy "owners and admins add listing images"
  on public.listing_images
  for insert
  to authenticated
  with check ((select public.can_manage_listing_images(listing_id)));

drop policy if exists "owners and admins update listing images" on public.listing_images;
create policy "owners and admins update listing images"
  on public.listing_images
  for update
  to authenticated
  using ((select public.can_manage_listing_images(listing_id)))
  with check ((select public.can_manage_listing_images(listing_id)));

drop policy if exists "owners and admins delete listing images" on public.listing_images;
create policy "owners and admins delete listing images"
  on public.listing_images
  for delete
  to authenticated
  using ((select public.can_manage_listing_images(listing_id)));

drop policy if exists "owners and admins upload listing files" on storage.objects;
create policy "owners and admins upload listing files"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'listing-images'
    and (select public.can_manage_listing_images((storage.foldername(name))[1]))
  );

drop policy if exists "owners and admins replace listing files" on storage.objects;
create policy "owners and admins replace listing files"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (select public.can_manage_listing_images((storage.foldername(name))[1]))
  )
  with check (
    bucket_id = 'listing-images'
    and (select public.can_manage_listing_images((storage.foldername(name))[1]))
  );

drop policy if exists "owners and admins delete listing files" on storage.objects;
create policy "owners and admins delete listing files"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (select public.can_manage_listing_images((storage.foldername(name))[1]))
  );

drop policy if exists "members read listing files" on storage.objects;
create policy "members read listing files"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'listing-images'
    and (select public.can_manage_listing_images((storage.foldername(name))[1]))
  );

notify pgrst, 'reload schema';
