-- Align schema with admin-actions Edge Function (fetch_admin_sync_bundle + approve_payment_and_unlock)
-- Safe & idempotent. Run once in the Supabase SQL Editor (project: xrnodgseqonewetqjqay).

alter table public.sessions add column if not exists approved_at timestamptz;
alter table public.sessions add column if not exists receipt_url text;
alter table public.sessions add column if not exists proof_url text;

alter table public.sv_sessions add column if not exists mobile text;
alter table public.sv_sessions add column if not exists student_name text;
alter table public.sv_sessions add column if not exists tid text;
alter table public.sv_sessions add column if not exists receipt_url text;
alter table public.sv_sessions add column if not exists proof_url text;
alter table public.sv_sessions add column if not exists created_at timestamptz default now();

alter table public.activity_logs add column if not exists event_type text;
alter table public.activity_logs add column if not exists device_platform text;
alter table public.activity_logs add column if not exists "timestamp" timestamptz;

alter table public.user_vaults add column if not exists approved_at timestamptz;

alter table public.registered_users add column if not exists is_paid boolean not null default false;
alter table public.registered_users add column if not exists payment_status text default 'unpaid';
alter table public.registered_users add column if not exists approved_at timestamptz;

notify pgrst, 'reload schema';