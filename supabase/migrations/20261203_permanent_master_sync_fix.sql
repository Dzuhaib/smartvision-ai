create extension if not exists pgcrypto;

create table if not exists public.registered_users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  username text not null,
  mobile text not null,
  email text,
  password_hash text,
  session_id text,
  career_checks_count integer default 0,
  idea_checks_count integer default 0,
  total_paid_pkr integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.registered_users
  drop constraint if exists registered_users_id_fkey;
alter table public.registered_users
  alter column id set default gen_random_uuid();
alter table public.registered_users
  add column if not exists id uuid default gen_random_uuid(),
  add column if not exists full_name text,
  add column if not exists username text,
  add column if not exists mobile text,
  add column if not exists email text,
  add column if not exists password_hash text,
  add column if not exists session_id text,
  add column if not exists career_checks_count integer default 0,
  add column if not exists idea_checks_count integer default 0,
  add column if not exists total_paid_pkr integer default 0,
  add column if not exists created_at timestamptz default now(),
  add column if not exists updated_at timestamptz default now();
alter table public.registered_users
  alter column id set default gen_random_uuid(),
  alter column id set not null,
  alter column full_name set not null,
  alter column username set not null,
  alter column mobile set not null;
do $$
begin
  if not exists (
    select 1 from pg_constraint
     where conrelid = 'public.registered_users'::regclass
       and contype = 'p'
  ) then
    alter table public.registered_users
      add constraint registered_users_pkey primary key (id);
  end if;
end
$$;

create unique index if not exists registered_users_mobile_uidx
  on public.registered_users (mobile);
create unique index if not exists registered_users_username_uidx
  on public.registered_users (username);

create table if not exists public.user_vaults (
  session_id text primary key,
  user_id text,
  mobile text,
  student_name text,
  mode text,
  payment_status text default 'unpaid',
  tid text,
  wallet_provider text,
  sender_mobile text,
  report_status text default 'pending',
  report_json jsonb,
  category_route text,
  updated_at timestamptz default now()
);

alter table public.user_vaults
  add column if not exists user_id text,
  add column if not exists mobile text,
  add column if not exists student_name text,
  add column if not exists mode text,
  add column if not exists payment_status text default 'unpaid',
  add column if not exists tid text,
  add column if not exists wallet_provider text,
  add column if not exists sender_mobile text,
  add column if not exists report_status text default 'pending',
  add column if not exists report_json jsonb,
  add column if not exists category_route text,
  add column if not exists updated_at timestamptz default now();

create table if not exists public.sessions (
  session_id text primary key,
  user_id text,
  mobile text,
  student_name text,
  mode text,
  payment_status text default 'unpaid',
  tid text,
  wallet_provider text,
  sender_mobile text,
  report_status text default 'pending',
  report_json jsonb,
  category_route text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.sessions
  add column if not exists session_id text,
  add column if not exists user_id text,
  add column if not exists mobile text,
  add column if not exists student_name text,
  add column if not exists mode text,
  add column if not exists payment_status text default 'unpaid',
  add column if not exists tid text,
  add column if not exists wallet_provider text,
  add column if not exists sender_mobile text,
  add column if not exists report_status text default 'pending',
  add column if not exists report_json jsonb,
  add column if not exists category_route text,
  add column if not exists city text,
  add column if not exists education text,
  add column if not exists device text,
  add column if not exists age_group text,
  add column if not exists payload jsonb,
  add column if not exists answers jsonb,
  add column if not exists idea_answers jsonb,
  add column if not exists qa_transcript jsonb,
  add column if not exists status text,
  add column if not exists created_at timestamptz default now(),
  add column if not exists updated_at timestamptz default now();
create unique index if not exists sessions_session_id_uidx
  on public.sessions (session_id);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  user_id text,
  student_name text,
  category text,
  event_badge text,
  description text,
  device_info text,
  metadata jsonb,
  created_at timestamptz default now()
);

alter table public.activity_logs
  add column if not exists session_id text,
  add column if not exists user_id text,
  add column if not exists student_name text,
  add column if not exists category text,
  add column if not exists event_badge text,
  add column if not exists description text,
  add column if not exists device_info text,
  add column if not exists metadata jsonb,
  add column if not exists created_at timestamptz default now();
do $$
declare
  id_type text;
begin
  select data_type into id_type
    from information_schema.columns
   where table_schema = 'public'
     and table_name = 'activity_logs'
     and column_name = 'id';
  if id_type <> 'uuid' then
    alter table public.activity_logs
      alter column id type uuid
      using case
        when id::text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
          then id::text::uuid
        else gen_random_uuid()
      end;
  end if;
end
$$;
alter table public.activity_logs alter column id set default gen_random_uuid();

create table if not exists public.ai_report_cache (
  cache_key text primary key,
  session_id text,
  report_json jsonb,
  source text,
  created_at timestamptz default now()
);

alter table public.ai_report_cache
  add column if not exists session_id text,
  add column if not exists report_json jsonb,
  add column if not exists source text,
  add column if not exists created_at timestamptz default now();

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_name text,
  user_id text,
  session_id text,
  phone text,
  mobile text,
  method text,
  tid text,
  screenshot_preview text,
  status text default 'pending',
  payment_status text,
  report_json jsonb,
  wallet_provider text,
  sender_mobile text,
  created_at timestamptz default now(),
  approved_at timestamptz
);

alter table public.payments
  add column if not exists user_id text,
  add column if not exists mobile text,
  add column if not exists payment_status text,
  add column if not exists report_json jsonb,
  add column if not exists wallet_provider text,
  add column if not exists sender_mobile text;

alter table public.registered_users enable row level security;
alter table public.user_vaults enable row level security;
alter table public.sessions enable row level security;
alter table public.activity_logs enable row level security;
alter table public.ai_report_cache enable row level security;

drop policy if exists registered_users_self_read on public.registered_users;
drop policy if exists "Users read own registered profile" on public.registered_users;
create policy registered_users_self_read
  on public.registered_users for select to authenticated
  using (id = auth.uid());
drop policy if exists registered_users_self_insert on public.registered_users;
drop policy if exists "Users insert own registered profile" on public.registered_users;
create policy registered_users_self_insert
  on public.registered_users for insert to authenticated
  with check (id = auth.uid());
drop policy if exists registered_users_self_update on public.registered_users;
drop policy if exists "Users update own registered profile" on public.registered_users;
create policy registered_users_self_update
  on public.registered_users for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists user_vaults_self_read on public.user_vaults;
drop policy if exists "Users read own vault reports" on public.user_vaults;
create policy user_vaults_self_read
  on public.user_vaults for select to authenticated
  using (user_id = auth.uid()::text);
drop policy if exists sessions_self_read on public.sessions;
create policy sessions_self_read
  on public.sessions for select to authenticated
  using (user_id = auth.uid()::text);
drop policy if exists activity_logs_self_insert on public.activity_logs;
drop policy if exists "Public insert activity logs" on public.activity_logs;
create policy activity_logs_self_insert
  on public.activity_logs for insert to anon, authenticated
  with check (
    session_id is not null
    and length(session_id) between 1 and 160
    and length(coalesce(description, '')) <= 2000
  );
drop policy if exists activity_logs_self_read on public.activity_logs;
create policy activity_logs_self_read
  on public.activity_logs for select to authenticated
  using (user_id = auth.uid()::text);

revoke all on public.registered_users, public.user_vaults, public.sessions,
  public.activity_logs, public.ai_report_cache from anon;
revoke all on public.registered_users, public.user_vaults, public.sessions,
  public.activity_logs, public.ai_report_cache from authenticated;
grant select, insert, update on public.registered_users to authenticated;
grant select on public.user_vaults, public.sessions, public.activity_logs to authenticated;
grant insert on public.activity_logs to anon, authenticated;
grant all on public.registered_users, public.user_vaults, public.sessions,
  public.activity_logs, public.ai_report_cache to service_role;

create or replace function public.approve_payment_and_unlock(
  p_session_id text,
  p_user_id text,
  p_mobile text,
  p_tid text,
  p_report_json jsonb default null
) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.sessions
     set payment_status = 'verified',
         report_status = case when p_report_json is not null then 'ready' else report_status end,
         report_json = coalesce(p_report_json, report_json),
         updated_at = now()
   where (p_session_id is not null and session_id = p_session_id)
      or (p_user_id is not null and user_id = p_user_id)
      or (p_mobile is not null and mobile = p_mobile)
      or (p_tid is not null and tid = p_tid);

  update public.user_vaults
     set payment_status = 'verified',
         report_status = case when p_report_json is not null then 'ready' else report_status end,
         report_json = coalesce(p_report_json, report_json),
         updated_at = now()
   where (p_session_id is not null and session_id = p_session_id)
      or (p_user_id is not null and user_id = p_user_id)
      or (p_mobile is not null and mobile = p_mobile)
      or (p_tid is not null and tid = p_tid);

  update public.payments
     set status = 'verified',
         payment_status = 'verified',
         report_json = coalesce(p_report_json, report_json)
   where (p_session_id is not null and session_id = p_session_id)
      or (p_user_id is not null and user_id = p_user_id)
      or (p_mobile is not null and mobile = p_mobile)
      or (p_tid is not null and tid = p_tid);
end;
$$;

revoke all on function public.approve_payment_and_unlock(text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.approve_payment_and_unlock(text, text, text, text, jsonb) to service_role;

notify pgrst, 'reload schema';
