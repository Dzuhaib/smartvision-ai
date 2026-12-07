-- Align database schema with the payment approval / sync code paths.
-- Additive only: no existing columns, tables, or data are removed.

-- 1) registered_users: columns written by approve_payment_and_unlock.
alter table public.registered_users
  add column if not exists is_paid boolean not null default false,
  add column if not exists payment_status text default 'unpaid',
  add column if not exists approved_at timestamptz;

-- 2) payments: columns read by the admin sync bundle, written by proof upload
--    and by the approval path.
alter table public.payments
  add column if not exists is_paid boolean not null default false,
  add column if not exists is_verified boolean not null default false,
  add column if not exists receipt_url text,
  add column if not exists proof_url text,
  add column if not exists amount_pkr integer default 99;

-- 3) sessions: approval patch writes approved_at, which was never created.
alter table public.sessions
  add column if not exists approved_at timestamptz;

-- 4) Tables referenced by admin-actions / frontend but not created by earlier
--    migrations. Create them so admin settings, wallet accounts, support
--    queries, and meetings can persist.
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

-- 5) Grants: the browser reads payment_accounts/app_settings directly and
--    inserts support queries with the anon key. Writes for accounts/settings
--    still go through the service-role Edge Function.
grant select on public.payment_accounts to anon, authenticated;
grant select on public.app_settings to anon, authenticated;
grant select, insert on public.support_queries to anon, authenticated;
grant all on public.app_settings, public.payment_accounts,
              public.support_queries, public.meetings to service_role;
