create table if not exists public.registered_users (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  username text not null unique,
  mobile text not null unique,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists public.user_vaults (
  session_id text primary key,
  vault_user_id text,
  mode text not null default 'career',
  report_english jsonb,
  report_roman_urdu jsonb,
  report_status text not null default 'pending',
  is_published boolean not null default false,
  approved_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id text primary key,
  session_id text not null,
  student_name text not null,
  event_type text not null,
  description text not null,
  device_platform text not null,
  timestamp timestamptz not null default now()
);

create table if not exists public.ai_report_cache (
  cache_key text primary key,
  response jsonb not null,
  provider_used text not null,
  updated_at timestamptz not null default now()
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
  updated_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_name text,
  user_id text,
  session_id text,
  phone text,
  method text,
  tid text,
  screenshot_preview text,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

alter table public.sv_sessions
  add column if not exists report_status text,
  add column if not exists is_published boolean not null default false,
  add column if not exists approved_at timestamptz,
  add column if not exists dual_intelligence_report jsonb,
  add column if not exists payment_status text,
  add column if not exists is_paid boolean not null default false,
  add column if not exists report_audit_started_at bigint,
  add column if not exists report_unlock_at bigint,
  add column if not exists report_approved_early boolean not null default false;

alter table public.payments
  add column if not exists session_id text,
  add column if not exists approved_at timestamptz;

alter table public.registered_users enable row level security;
alter table public.user_vaults enable row level security;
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
  using (vault_user_id = auth.uid()::text and is_published = true);

drop policy if exists "Public insert activity logs" on public.activity_logs;
create policy "Public insert activity logs"
  on public.activity_logs for insert to anon, authenticated
  with check (true);

grant select, insert, update on public.registered_users to authenticated;
grant select on public.user_vaults to authenticated;
grant insert on public.activity_logs to anon, authenticated;
grant all on public.registered_users to service_role;
grant all on public.user_vaults to service_role;
grant all on public.activity_logs to service_role;
grant all on public.ai_report_cache to service_role;
grant all on public.sv_sessions to service_role;
grant all on public.payments to service_role;
