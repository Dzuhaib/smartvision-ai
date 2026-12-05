create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_name text not null,
  city_and_role text not null,
  rating smallint not null,
  headline text not null,
  review_text text not null,
  program_tag text not null,
  avatar_data_url text,
  device_hash text,
  user_id uuid,
  session_id text,
  is_pinned boolean not null default false,
  is_visible boolean not null default false,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.reviews
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists user_name text not null default '',
  add column if not exists city_and_role text not null default '',
  add column if not exists rating smallint not null default 5,
  add column if not exists headline text not null default '',
  add column if not exists review_text text not null default '',
  add column if not exists program_tag text not null default 'Career Checkup (PKR 99)',
  add column if not exists avatar_data_url text,
  add column if not exists device_hash text,
  add column if not exists user_id uuid,
  add column if not exists session_id text,
  add column if not exists is_pinned boolean not null default false,
  add column if not exists is_visible boolean not null default false,
  add column if not exists is_verified boolean not null default false,
  add column if not exists created_at timestamptz not null default now();

create unique index if not exists reviews_device_hash_unique
  on public.reviews (device_hash)
  where device_hash is not null;

create unique index if not exists reviews_user_id_unique
  on public.reviews (user_id)
  where user_id is not null;

create unique index if not exists reviews_session_id_unique
  on public.reviews (session_id)
  where session_id is not null;

create index if not exists reviews_public_order_idx
  on public.reviews (is_pinned desc, created_at desc)
  where is_visible = true;

alter table public.reviews enable row level security;

drop policy if exists "Public can read visible reviews" on public.reviews;
create policy "Public can read visible reviews"
  on public.reviews for select to anon, authenticated
  using (is_visible = true);

drop policy if exists "Reviews manager can read all reviews" on public.reviews;
create policy "Reviews manager can read all reviews"
  on public.reviews for select to anon, authenticated
  using (true);

drop policy if exists "Public can submit one review" on public.reviews;
create policy "Public can submit one review"
  on public.reviews for insert to anon, authenticated
  with check (true);

drop policy if exists "Reviews manager can update reviews" on public.reviews;
create policy "Reviews manager can update reviews"
  on public.reviews for update to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "Reviews manager can delete reviews" on public.reviews;
create policy "Reviews manager can delete reviews"
  on public.reviews for delete to anon, authenticated
  using (true);

revoke all on public.reviews from anon, authenticated;
grant select (
  id, user_name, city_and_role, rating, headline, review_text, program_tag,
  avatar_data_url, is_pinned, is_visible, is_verified, created_at
) on public.reviews to anon, authenticated;
grant insert (
  user_name, city_and_role, rating, headline, review_text, program_tag,
  avatar_data_url, device_hash, user_id, session_id, is_pinned, is_visible,
  is_verified
) on public.reviews to anon, authenticated;
grant update (
  user_name, city_and_role, rating, headline, review_text, program_tag,
  avatar_data_url, is_pinned, is_visible, is_verified
) on public.reviews to anon, authenticated;
grant delete on public.reviews to anon, authenticated;
grant all on public.reviews to service_role;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'reviews'
     ) then
    execute 'alter publication supabase_realtime add table public.reviews';
  end if;
end;
$$;
