-- Builder accounts, listing claims, and new-listing review.
-- Safe to run more than once. It only adds tables, columns, policies, and functions.
-- It does not change or delete the text already stored in listings.body.

alter table public.listings add column if not exists owner_id uuid;
alter table public.listings add column if not exists status text not null default 'published';
alter table public.listings add column if not exists created_at timestamptz not null default now();
alter table public.listings add column if not exists updated_at timestamptz not null default now();

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'listings_owner_id_fkey') then
    alter table public.listings
      add constraint listings_owner_id_fkey
      foreign key (owner_id) references auth.users (id) on delete set null;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'listings_status_check') then
    alter table public.listings
      add constraint listings_status_check
      check (status in ('published', 'pending', 'rejected'));
  end if;
end $$;

comment on column public.listings.owner_id is
  'Auth user who may edit this listing. Empty until a claim or a new listing is approved.';
comment on column public.listings.status is
  'published is on the public site. pending and rejected stay hidden.';

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

comment on table public.admin_users is
  'Accounts that can approve claims and new listings. Add rows from the SQL editor.';

create table if not exists public.listing_claims (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  claimant_name text not null,
  role text not null,
  business_email text not null,
  phone text not null,
  note text,
  account_email text not null default '',
  status text not null default 'pending',
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint listing_claims_name_len check (char_length(claimant_name) between 1 and 120),
  constraint listing_claims_role_len check (char_length(role) between 1 and 80),
  constraint listing_claims_email_len check (char_length(business_email) between 3 and 254),
  constraint listing_claims_email_shape check (business_email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  constraint listing_claims_phone_len check (char_length(phone) between 7 and 80),
  constraint listing_claims_note_len check (note is null or char_length(note) <= 2000),
  constraint listing_claims_status_check check (status in ('pending', 'approved', 'rejected')),
  constraint listing_claims_account_email_len check (char_length(account_email) <= 254)
);

comment on table public.listing_claims is
  'A builder asking to take ownership of a listing. Every row stays pending until an admin reviews it.';

create index if not exists listings_owner_id_idx on public.listings (owner_id);
create index if not exists listings_status_idx on public.listings (status);
create index if not exists listings_pending_idx on public.listings (created_at) where status = 'pending';
create index if not exists listing_claims_listing_id_idx on public.listing_claims (listing_id);
create index if not exists listing_claims_user_id_idx on public.listing_claims (user_id);
create index if not exists listing_claims_reviewed_by_idx on public.listing_claims (reviewed_by);
create index if not exists listing_claims_pending_idx on public.listing_claims (created_at) where status = 'pending';
create unique index if not exists listing_claims_one_open_claim
  on public.listing_claims (listing_id, user_id)
  where status = 'pending';

create or replace function public.is_directory_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_directory_admin() from public;
grant execute on function public.is_directory_admin() to authenticated, service_role;

create or replace function public.guard_listing_write()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  website text;
  source_url text;
  location_source text;
  social_entry record;
  states text[] := array[
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
    'Delaware', 'District of Columbia', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois',
    'Indiana', 'Iowa', 'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts',
    'Michigan', 'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada',
    'New Hampshire', 'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota',
    'Ohio', 'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
    'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
    'Wisconsin', 'Wyoming'
  ];
  build_types text[] := array[
    'Food truck', 'Food trailer', 'Food cart', 'Container kitchen', 'Experiential / Promo Vehicle'
  ];
begin
  if tg_op is null then
    raise exception 'This function is only used internally.';
  end if;

  if new.status not in ('published', 'pending', 'rejected') then
    raise exception 'Unknown listing status.';
  end if;

  -- Signed-in builders can edit their own details. They cannot publish a
  -- hidden listing or give it to someone else. Admins and the server key can.
  if current_user in ('anon', 'authenticated') and not public.is_directory_admin() then
    if tg_op = 'INSERT' then
      if new.owner_id is distinct from (select auth.uid())
         or new.status <> 'pending'
         or new.revision <> 1 then
        raise exception 'New listings stay hidden until they are reviewed.';
      end if;
    elsif new.id is distinct from old.id
       or new.owner_id is distinct from old.owner_id
       or new.status is distinct from old.status
       or new.revision is distinct from old.revision
       or new.created_at is distinct from old.created_at then
      raise exception 'You can edit the listing details, but not who owns it or whether it is public.';
    end if;
  end if;

  new.updated_at := now();

  if tg_op = 'UPDATE' then
    if new.body is not distinct from old.body
       and new.slug is not distinct from old.slug
       and new.id is not distinct from old.id then
      return new;
    end if;
  end if;

  if new.body is null or jsonb_typeof(new.body) <> 'object' then
    raise exception 'Listing details are incomplete.';
  end if;
  if new.id is distinct from (new.body ->> 'id') or new.slug is distinct from (new.body ->> 'slug') then
    raise exception 'The listing id and link have to match the saved profile.';
  end if;

  website := new.body ->> 'website';
  source_url := coalesce(new.body ->> 'source', '');
  location_source := coalesce(new.body ->> 'locationSource', '');

  if char_length(coalesce(new.body ->> 'name', '')) not between 1 and 200
     or coalesce(new.body ->> 'slug', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
     or char_length(coalesce(new.body ->> 'city', '')) not between 1 and 100
     or char_length(coalesce(new.body ->> 'description', '')) not between 1 and 8000
     or coalesce(new.body ->> 'shipping', '') not in ('Yes', 'No', 'Unknown')
     or char_length(coalesce(new.body ->> 'types', '')) not between 1 and 200
     or website is null
     or website !~ '^https://[^[:space:]]+$'
     or char_length(website) > 400
     or (source_url <> '' and (source_url !~ '^https://[^[:space:]]+$' or char_length(source_url) > 400))
     or (location_source <> '' and (location_source !~ '^https://[^[:space:]]+$' or char_length(location_source) > 400))
     or char_length(coalesce(new.body ->> 'phone', '')) > 120
     or char_length(coalesce(new.body ->> 'address', '')) > 200
     or char_length(coalesce(new.body ->> 'excerpt', '')) > 1000
     or char_length(coalesce(new.body ->> 'service', '')) > 500
     or (coalesce(new.body ->> 'checked', '') <> '' and (new.body ->> 'checked') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$')
     or char_length(coalesce(new.body ->> 'email', '')) > 254
     or (coalesce(new.body ->> 'email', '') <> '' and (new.body ->> 'email') !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
     or not (coalesce(new.body ->> 'state', '') = any (states))
  then
    raise exception 'The listing needs a name, city, state, description, build type, shipping answer, and an https website.';
  end if;

  if exists (
    select 1
    from unnest(string_to_array(new.body ->> 'types', '|')) as piece
    where piece <> all (build_types) or piece = ''
  ) then
    raise exception 'Choose a build type from the list.';
  end if;

  if coalesce(new.body ->> 'service', '') <> '' and (new.body ->> 'service') <> 'US' then
    if exists (
      select 1
      from unnest(string_to_array(new.body ->> 'service', '|')) as piece
      where piece <> all (states) or piece = ''
    ) then
      raise exception 'Service area has to be US or a list of states.';
    end if;
  end if;

  if new.body ? 'hideWebsite' and jsonb_typeof(new.body -> 'hideWebsite') <> 'boolean' then
    raise exception 'The hide-website setting is not valid.';
  end if;

  if new.body ? 'socials' then
    if jsonb_typeof(new.body -> 'socials') <> 'object' then
      raise exception 'Social links are not valid.';
    end if;
    for social_entry in
      select key, value from jsonb_each_text(new.body -> 'socials')
    loop
      if social_entry.value !~ '^https://[^[:space:]]+$' or char_length(social_entry.value) > 400 then
        raise exception 'Social links have to be https links.';
      end if;
    end loop;
  end if;

  if new.body ? 'profilePhoto' then
    if jsonb_typeof(new.body -> 'profilePhoto') <> 'object'
       or position('..' in coalesce(new.body -> 'profilePhoto' ->> 'src', '')) > 0
       or (
         coalesce(new.body -> 'profilePhoto' ->> 'src', '') !~ '^https://[^[:space:]]+$'
         and coalesce(new.body -> 'profilePhoto' ->> 'src', '') !~ '^/(builder-photos|brand)/[^[:space:]]+$'
       ) then
      raise exception 'The photo link is not valid.';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.guard_listing_write() from public;
grant execute on function public.guard_listing_write() to authenticated, service_role;

drop trigger if exists guard_listing_write on public.listings;
create trigger guard_listing_write
  before insert or update on public.listings
  for each row execute function public.guard_listing_write();

create or replace function public.guard_claim_approval()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op is null then
    raise exception 'This function is only used internally.';
  end if;
  if tg_op = 'UPDATE'
     and new.status = 'approved'
     and old.status is distinct from 'approved'
     and not exists (
       select 1 from public.listings
       where id = new.listing_id
         and owner_id = new.user_id
         and status = 'published'
     ) then
    raise exception 'Approve the claim from the review queue so the listing owner is set.';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_claim_approval() from public;
grant execute on function public.guard_claim_approval() to authenticated, service_role;

drop trigger if exists guard_claim_approval on public.listing_claims;
create trigger guard_claim_approval
  before update on public.listing_claims
  for each row execute function public.guard_claim_approval();

-- Approving a claim and assigning the owner happen together.
create or replace function public.approve_listing_claim(claim_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_listing text;
  v_user uuid;
  v_updated integer;
begin
  if not public.is_directory_admin() then
    raise exception 'Only the directory administrator can approve a claim.';
  end if;

  select listing_id, user_id into v_listing, v_user
  from public.listing_claims
  where id = claim_id and status = 'pending'
  for update;

  if v_listing is null then
    raise exception 'That claim is no longer waiting for review.';
  end if;

  update public.listings
  set owner_id = v_user
  where id = v_listing
    and owner_id is null
    and status = 'published';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'This listing already has an owner, so the claim cannot be approved.';
  end if;

  update public.listing_claims
  set status = 'approved',
      reviewed_at = now(),
      reviewed_by = (select auth.uid())
  where id = claim_id;

  update public.listing_claims
  set status = 'rejected',
      reviewed_at = now(),
      reviewed_by = (select auth.uid())
  where listing_id = v_listing
    and id <> claim_id
    and status = 'pending';
end;
$$;

create or replace function public.reject_listing_claim(claim_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_updated integer;
begin
  if not public.is_directory_admin() then
    raise exception 'Only the directory administrator can reject a claim.';
  end if;
  update public.listing_claims
  set status = 'rejected',
      reviewed_at = now(),
      reviewed_by = (select auth.uid())
  where id = claim_id and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'That claim is no longer waiting for review.';
  end if;
end;
$$;

create or replace function public.approve_listing_submission(listing_id text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_updated integer;
begin
  if not public.is_directory_admin() then
    raise exception 'Only the directory administrator can approve a listing.';
  end if;
  update public.listings
  set status = 'published'
  where id = listing_id
    and status = 'pending'
    and owner_id is not null;
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'That submission is no longer waiting for review.';
  end if;
end;
$$;

create or replace function public.reject_listing_submission(listing_id text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_updated integer;
begin
  if not public.is_directory_admin() then
    raise exception 'Only the directory administrator can reject a listing.';
  end if;
  update public.listings
  set status = 'rejected'
  where id = listing_id and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated <> 1 then
    raise exception 'That submission is no longer waiting for review.';
  end if;
end;
$$;

revoke all on function public.approve_listing_claim(uuid) from public;
revoke all on function public.reject_listing_claim(uuid) from public;
revoke all on function public.approve_listing_submission(text) from public;
revoke all on function public.reject_listing_submission(text) from public;
grant execute on function public.approve_listing_claim(uuid) to authenticated, service_role;
grant execute on function public.reject_listing_claim(uuid) to authenticated, service_role;
grant execute on function public.approve_listing_submission(text) to authenticated, service_role;
grant execute on function public.reject_listing_submission(text) to authenticated, service_role;

-- The secret key used by the public site bypasses these policies.
-- Public pages must still ask only for status = published.
revoke all on table public.listing_claims from anon, authenticated;
revoke all on table public.admin_users from anon, authenticated;
grant select on table public.listings to anon;
grant select, insert, update on table public.listings to authenticated;
grant select, insert, update on table public.listing_claims to authenticated;
grant select on table public.admin_users to authenticated;
grant select, insert, update, delete on table public.listing_claims to service_role;
grant select, insert, update, delete on table public.admin_users to service_role;

alter table public.listings enable row level security;
alter table public.listing_claims enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "public reads published listings" on public.listings;
create policy "public reads published listings"
  on public.listings
  for select
  to anon, authenticated
  using (status = 'published');

drop policy if exists "owners read their listings" on public.listings;
create policy "owners read their listings"
  on public.listings
  for select
  to authenticated
  using (owner_id = (select auth.uid()));

drop policy if exists "admins read listings" on public.listings;
create policy "admins read listings"
  on public.listings
  for select
  to authenticated
  using ((select public.is_directory_admin()));

drop policy if exists "builders submit hidden listings" on public.listings;
create policy "builders submit hidden listings"
  on public.listings
  for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and status = 'pending'
  );

drop policy if exists "owners edit published listings" on public.listings;
create policy "owners edit published listings"
  on public.listings
  for update
  to authenticated
  using (
    owner_id = (select auth.uid())
    and status = 'published'
  )
  with check (
    owner_id = (select auth.uid())
    and status = 'published'
  );

drop policy if exists "admins update listings" on public.listings;
create policy "admins update listings"
  on public.listings
  for update
  to authenticated
  using ((select public.is_directory_admin()))
  with check ((select public.is_directory_admin()));

drop policy if exists "builders file claims" on public.listing_claims;
create policy "builders file claims"
  on public.listing_claims
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and account_email = coalesce((select auth.jwt() ->> 'email'), '')
    and exists (
      select 1
      from public.listings
      where id = listing_id
        and status = 'published'
        and owner_id is null
    )
  );

drop policy if exists "read own or admin claims" on public.listing_claims;
create policy "read own or admin claims"
  on public.listing_claims
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_directory_admin())
  );

drop policy if exists "admins update claims" on public.listing_claims;
create policy "admins update claims"
  on public.listing_claims
  for update
  to authenticated
  using ((select public.is_directory_admin()))
  with check ((select public.is_directory_admin()));

drop policy if exists "read own admin flag" on public.admin_users;
create policy "read own admin flag"
  on public.admin_users
  for select
  to authenticated
  using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';
