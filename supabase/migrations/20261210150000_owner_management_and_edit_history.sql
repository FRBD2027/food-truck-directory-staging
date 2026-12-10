-- Owner changes, edit history, and owner notices.
-- Safe to run more than once. It does not change or delete listing text.

create table if not exists public.listing_edits (
  id uuid primary key default gen_random_uuid(),
  listing_id text not null references public.listings (id) on delete cascade,
  editor_id uuid references auth.users (id) on delete set null,
  editor_email text not null default '',
  changes jsonb not null,
  created_at timestamptz not null default now(),
  constraint listing_edits_changes_array check (jsonb_typeof(changes) = 'array'),
  constraint listing_edits_email_len check (char_length(editor_email) <= 254)
);

comment on table public.listing_edits is
  'One row each time an owner or an admin saves a listing. changes lists the fields, with the old and new values.';

create table if not exists public.owner_notices (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  listing_id text references public.listings (id) on delete cascade,
  message text not null,
  created_at timestamptz not null default now(),
  dismissed_at timestamptz,
  constraint owner_notices_message_len check (char_length(message) between 1 and 500)
);

comment on table public.owner_notices is
  'A note on a builder account when an admin edits their listing. It stays until the owner dismisses it.';

create index if not exists listing_edits_listing_id_idx on public.listing_edits (listing_id);
create index if not exists listing_edits_editor_id_idx on public.listing_edits (editor_id);
create index if not exists owner_notices_user_id_idx on public.owner_notices (user_id);
create index if not exists owner_notices_open_idx on public.owner_notices (user_id, created_at desc)
  where dismissed_at is null;

create or replace function public.guard_owner_notice()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
     and (
       new.user_id is distinct from old.user_id
       or new.listing_id is distinct from old.listing_id
       or new.message is distinct from old.message
       or new.created_at is distinct from old.created_at
     ) then
    raise exception 'You can only dismiss a notice.';
  end if;
  return new;
end;
$$;

revoke all on function public.guard_owner_notice() from public;
grant execute on function public.guard_owner_notice() to authenticated, service_role;

drop trigger if exists guard_owner_notice on public.owner_notices;
create trigger guard_owner_notice
  before update on public.owner_notices
  for each row execute function public.guard_owner_notice();

-- Admins look up a signed-up account by email. The name is only for the confirmation screen.
create or replace function public.directory_account_by_email(p_email text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_email text;
  v_name text;
begin
  if not public.is_directory_admin() then
    raise exception 'Only the directory administrator can look up an account.';
  end if;
  select id, email,
    coalesce(nullif(raw_user_meta_data ->> 'full_name', ''), nullif(raw_user_meta_data ->> 'name', ''), '')
  into v_id, v_email, v_name
  from auth.users
  where lower(email) = lower(btrim(coalesce(p_email, '')))
  limit 1;
  if v_id is null then
    return 'null'::jsonb;
  end if;
  return jsonb_build_object('user_id', v_id, 'email', v_email, 'display_name', v_name);
end;
$$;

-- Find published listings and the current owner's email, for the review page.
create or replace function public.admin_search_listings(p_query text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_query text := replace(replace(btrim(coalesce(p_query, '')), '%', ''), '_', '');
begin
  if not public.is_directory_admin() then
    raise exception 'Only the directory administrator can search listings this way.';
  end if;
  if char_length(v_query) < 2 then
    raise exception 'Type at least two letters of the business name.';
  end if;
  return coalesce((
    select jsonb_agg(found.item order by found.item ->> 'name')
    from (
      select jsonb_build_object(
        'id', l.id,
        'slug', l.slug,
        'name', coalesce(l.body ->> 'name', ''),
        'city', coalesce(l.body ->> 'city', ''),
        'state', coalesce(l.body ->> 'state', ''),
        'owner_email', u.email,
        'owner_name', coalesce(nullif(u.raw_user_meta_data ->> 'full_name', ''), nullif(u.raw_user_meta_data ->> 'name', ''), '')
      ) as item
      from public.listings l
      left join auth.users u on u.id = l.owner_id
      where l.status = 'published'
        and l.body ->> 'name' ilike '%' || v_query || '%'
      order by l.body ->> 'name'
      limit 20
    ) found
  ), '[]'::jsonb);
end;
$$;

-- Move or clear the owner. Does not change the public listing text.
-- Waiting claims are rejected so they cannot assign a different owner later.
create or replace function public.set_listing_owner(p_listing_id text, p_new_owner uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current uuid;
  v_status text;
  v_name text;
  v_slug text;
  v_rejected integer;
  v_prev_email text;
  v_new_email text;
  v_new_name text;
begin
  if not public.is_directory_admin() then
    raise exception 'Only the directory administrator can change a listing owner.';
  end if;

  select owner_id, status, body ->> 'name', slug
  into v_current, v_status, v_name, v_slug
  from public.listings
  where id = p_listing_id
  for update;

  if v_status is null then
    raise exception 'That listing was not found.';
  end if;
  if v_status <> 'published' then
    raise exception 'Only a published listing can have its owner changed.';
  end if;
  if p_new_owner is not distinct from v_current then
    if p_new_owner is null then
      raise exception 'This listing does not have an owner.';
    end if;
    raise exception 'That account already owns this listing.';
  end if;

  if p_new_owner is not null then
    select email,
      coalesce(nullif(raw_user_meta_data ->> 'full_name', ''), nullif(raw_user_meta_data ->> 'name', ''), '')
    into v_new_email, v_new_name
    from auth.users
    where id = p_new_owner;
    if v_new_email is null then
      raise exception 'No signed-up account uses that email.';
    end if;
  end if;

  if v_current is not null then
    select email into v_prev_email from auth.users where id = v_current;
  end if;

  update public.listings
  set owner_id = p_new_owner
  where id = p_listing_id;

  update public.listing_claims
  set status = 'rejected',
      reviewed_at = now(),
      reviewed_by = (select auth.uid())
  where listing_id = p_listing_id
    and status = 'pending';
  get diagnostics v_rejected = row_count;

  return jsonb_build_object(
    'listing_name', coalesce(v_name, ''),
    'slug', coalesce(v_slug, ''),
    'previous_email', v_prev_email,
    'new_email', v_new_email,
    'new_name', coalesce(v_new_name, ''),
    'rejected_claims', v_rejected
  );
end;
$$;

revoke all on function public.directory_account_by_email(text) from public;
revoke all on function public.admin_search_listings(text) from public;
revoke all on function public.set_listing_owner(text, uuid) from public;
grant execute on function public.directory_account_by_email(text) to authenticated;
grant execute on function public.admin_search_listings(text) to authenticated;
grant execute on function public.set_listing_owner(text, uuid) to authenticated;

revoke all on table public.listing_edits from anon, authenticated;
revoke all on table public.owner_notices from anon, authenticated;
grant select, insert on table public.listing_edits to authenticated;
grant select, insert, update on table public.owner_notices to authenticated;
grant select, insert, update, delete on table public.listing_edits to service_role;
grant select, insert, update, delete on table public.owner_notices to service_role;

alter table public.listing_edits enable row level security;
alter table public.owner_notices enable row level security;

drop policy if exists "editors record their edits" on public.listing_edits;
create policy "editors record their edits"
  on public.listing_edits
  for insert
  to authenticated
  with check (
    editor_id = (select auth.uid())
    and exists (
      select 1 from public.listings
      where id = listing_id
        and (
          owner_id = (select auth.uid())
          or (select public.is_directory_admin())
        )
    )
  );

drop policy if exists "admins read edit history" on public.listing_edits;
create policy "admins read edit history"
  on public.listing_edits
  for select
  to authenticated
  using ((select public.is_directory_admin()));

drop policy if exists "admins leave owner notices" on public.owner_notices;
create policy "admins leave owner notices"
  on public.owner_notices
  for insert
  to authenticated
  with check (
    (select public.is_directory_admin())
    and exists (
      select 1 from public.listings
      where id = listing_id
        and owner_id = user_id
    )
  );

drop policy if exists "owners read their notices" on public.owner_notices;
create policy "owners read their notices"
  on public.owner_notices
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "owners dismiss their notices" on public.owner_notices;
create policy "owners dismiss their notices"
  on public.owner_notices
  for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

notify pgrst, 'reload schema';
