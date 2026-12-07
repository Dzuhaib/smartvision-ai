-- ============================================================
-- Smart Vision AI - one-shot setup for a FRESH Supabase project
-- Paste this whole file into: Supabase Dashboard > SQL Editor > New query
-- Safe to run more than once (all statements are idempotent).
-- NOTE: PostgreSQL allows only ONE ADD COLUMN / ALTER COLUMN per statement.
-- ============================================================

begin;

create extension if not exists pgcrypto;

create table if not exists public.registered_users (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  username text not null unique,
  mobile text not null unique,
  email text,
  password_hash text,
  session_id text,
  city text,
  career_checks_count integer default 0,
  idea_checks_count integer default 0,
  total_paid_pkr integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.user_vaults (
  session_id text primary key,
  vault_user_id text,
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
  updated_at timestamptz default now(),
  is_published boolean not null default false,
  is_paid boolean not null default false,
  city text,
  education text,
  device text,
  age_group text,
  payload jsonb,
  answers jsonb,
  idea_answers jsonb,
  answers_json jsonb,
  qa_transcript jsonb,
  status text,
  assessment_submitted_at timestamptz,
  report_audit_started_at timestamptz,
  report_unlock_at timestamptz,
  report_approved_early boolean not null default false
);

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
  updated_at timestamptz default now(),
  is_paid boolean not null default false,
  answers_json jsonb,
  assessment_submitted_at timestamptz,
  report_audit_started_at timestamptz,
  report_unlock_at timestamptz,
  report_approved_early boolean not null default false,
  city text,
  education text,
  device text,
  age_group text,
  payload jsonb,
  answers jsonb,
  idea_answers jsonb,
  qa_transcript jsonb,
  status text
);

create table if not exists public.sv_sessions (
  session_id text primary key,
  vault_session_id text,
  vault_user_id text,
  counselor_mode text not null default 'career',
  name text not null default 'Visitor',
  city text not null default 'Pending',
  phone_whatsapp text,
  status text not null default 'In Progress',
  report_status text,
  is_published boolean not null default false,
  approved_at timestamptz,
  payment_status text,
  is_paid boolean not null default false,
  is_real_user boolean not null default false,
  dual_intelligence_report jsonb,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  report_audit_started_at bigint,
  report_unlock_at bigint,
  report_approved_early boolean not null default false
);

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

create table if not exists public.ai_report_cache (
  cache_key text primary key,
  session_id text,
  report_json jsonb,
  source text,
  created_at timestamptz default now()
);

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
  approved_at timestamptz,
  is_paid boolean not null default false,
  is_verified boolean not null default false,
  receipt_url text,
  proof_url text,
  amount_pkr integer default 99
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_name text not null default '',
  city_and_role text not null default '',
  rating smallint not null default 5,
  headline text not null default '',
  review_text text not null default '',
  program_tag text not null default 'Career Checkup (PKR 99)',
  avatar_data_url text,
  device_hash text,
  user_id uuid,
  session_id text,
  is_pinned boolean not null default false,
  is_visible boolean not null default false,
  is_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.app_settings (
  id text primary key,
  payment_method text,
  account_title text,
  account_number text,
  payload jsonb default '{}'::jsonb,
  updated_at timestamptz default now()
);

create table if not exists public.payment_accounts (
  id text primary key,
  wallet_name text not null default '',
  account_title text not null default '',
  account_number text not null default '',
  qr_code_data_url text,
  is_active boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.support_queries (
  id uuid primary key default gen_random_uuid(),
  full_name text,
  phone text,
  email text,
  message text,
  status text not null default 'new',
  created_at timestamptz default now()
);

create table if not exists public.meetings (
  id uuid primary key default gen_random_uuid(),
  session_id text,
  payload jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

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

alter table public.registered_users enable row level security;
alter table public.user_vaults enable row level security;
alter table public.sessions enable row level security;
alter table public.activity_logs enable row level security;
alter table public.ai_report_cache enable row level security;

drop policy if exists "Users read own registered profile" on public.registered_users;
create policy "Users read own registered profile"
  on public.registered_users for select to authenticated
  using (id = auth.uid());

drop policy if exists "Users insert own registered profile" on public.registered_users;
create policy "Users insert own registered profile"
  on public.registered_users for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "Users update own registered profile" on public.registered_users;
create policy "Users update own registered profile"
  on public.registered_users for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

drop policy if exists "Users read own vault reports" on public.user_vaults;
create policy "Users read own vault reports"
  on public.user_vaults for select to authenticated
  using (user_id = auth.uid()::text and is_published = true);

drop policy if exists "Public insert activity logs" on public.activity_logs;
create policy "Public insert activity logs"
  on public.activity_logs for insert to anon, authenticated
  with check (true);

drop policy if exists "Users read own sessions" on public.sessions;
create policy "Users read own sessions"
  on public.sessions for select to authenticated
  using (user_id = auth.uid()::text);

drop policy if exists "Users read own activity logs" on public.activity_logs;
create policy "Users read own activity logs"
  on public.activity_logs for select to authenticated
  using (user_id = auth.uid()::text);

alter table public.reviews enable row level security;
drop policy if exists "Public can read visible reviews" on public.reviews;
create policy "Public can read visible reviews"
  on public.reviews for select to anon, authenticated
  using (is_visible = true);
drop policy if exists "Reviews manager can read all reviews" on public.reviews;
create policy "Reviews manager can read all reviews"
  on public.reviews for select to anon, authenticated
  using (true);

revoke all on public.registered_users, public.user_vaults, public.sessions,
  public.activity_logs, public.ai_report_cache from anon;
revoke all on public.registered_users, public.user_vaults, public.sessions,
  public.activity_logs, public.ai_report_cache from authenticated;
grant select, insert, update on public.registered_users to authenticated;
grant select on public.user_vaults, public.sessions, public.activity_logs to authenticated;
grant insert on public.activity_logs to anon, authenticated;
grant all on public.registered_users, public.user_vaults, public.sessions,
  public.activity_logs, public.ai_report_cache to service_role;

grant select, insert, update on public.payments to anon, authenticated;
grant select, insert, update on public.sv_sessions to anon, authenticated;
grant select, insert, update on public.user_vaults to anon, authenticated;
grant select, insert, update on public.sessions to anon, authenticated;
grant select, insert, update on public.registered_users to anon, authenticated;

grant select on public.payment_accounts to anon, authenticated;
grant select on public.app_settings to anon, authenticated;
grant select, insert on public.support_queries to anon, authenticated;
grant all on public.app_settings, public.payment_accounts,
  public.support_queries, public.meetings to service_role;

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
end
$$;

notify pgrst, 'reload schema';

commit;

-- ============================================================
-- STEP 2 (REQUIRED): add YOUR real live payment account.
-- Replace the placeholders with real wallet details, then
-- uncomment and run the block below.
-- NOTE: do not ship placeholder numbers to production.
-- ============================================================

-- insert into public.payment_accounts
--   (id, wallet_name, account_title, account_number, is_active)
-- values
--   ('acc_live_primary', 'Easypaisa', 'YOUR ACCOUNT TITLE', '03XXXXXXXXX', true)
-- on conflict (id) do update set
--   wallet_name = excluded.wallet_name,
--   account_title = excluded.account_title,
--   account_number = excluded.account_number,
--   is_active = true,
--   updated_at = now();

-- insert into public.app_settings
--   (id, payment_method, account_title, account_number, payload, updated_at)
-- values
--   ('live_payment_account', 'Easypaisa', 'YOUR ACCOUNT TITLE', '03XXXXXXXXX', '{}'::jsonb, now())
-- on conflict (id) do update set
--   payment_method = excluded.payment_method,
--   account_title = excluded.account_title,
--   account_number = excluded.account_number,
--   updated_at = now();

-- ============================================================
-- STEP 2.5 (REQUIRED): anon-role grants used by the student app.
-- The student browser writes payment proofs / sessions directly via
-- PostgREST using the anon key, while admin writes stay service_role.
-- ============================================================

grant insert on public.payments to anon, authenticated;
grant select on public.payments to anon, authenticated;
grant insert, update on public.sv_sessions to anon, authenticated;
grant insert, update on public.sessions to anon, authenticated;
grant insert on public.user_vaults to anon, authenticated;
grant insert, update on public.registered_users to anon, authenticated;

-- Dummy live payment accounts for local testing (JazzCash + Easypaisa)
insert into public.payment_accounts (id, wallet_name, account_title, account_number, is_active)
values ('acc_jazzcash_test', 'JazzCash', 'JazzCash Test Account', '03021112233', true)
on conflict (id) do update set
  wallet_name = excluded.wallet_name,
  account_title = excluded.account_title,
  account_number = excluded.account_number,
  is_active = true,
  updated_at = now();

insert into public.payment_accounts (id, wallet_name, account_title, account_number, is_active)
values ('acc_easypaisa_test', 'Easypaisa', 'Easypaisa Test Account', '03034445566', true)
on conflict (id) do update set
  wallet_name = excluded.wallet_name,
  account_title = excluded.account_title,
  account_number = excluded.account_number,
  is_active = true,
  updated_at = now();