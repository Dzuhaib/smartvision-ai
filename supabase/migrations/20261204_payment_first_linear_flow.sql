alter table public.registered_users
  add column if not exists city text;

alter table public.sessions
  add column if not exists is_paid boolean not null default false,
  add column if not exists answers_json jsonb,
  add column if not exists assessment_submitted_at timestamptz,
  add column if not exists report_audit_started_at timestamptz,
  add column if not exists report_unlock_at timestamptz,
  add column if not exists report_approved_early boolean not null default false;

alter table public.user_vaults
  add column if not exists is_paid boolean not null default false,
  add column if not exists city text,
  add column if not exists education text,
  add column if not exists device text,
  add column if not exists age_group text,
  add column if not exists payload jsonb,
  add column if not exists answers jsonb,
  add column if not exists idea_answers jsonb,
  add column if not exists answers_json jsonb,
  add column if not exists qa_transcript jsonb,
  add column if not exists status text,
  add column if not exists assessment_submitted_at timestamptz,
  add column if not exists report_audit_started_at timestamptz,
  add column if not exists report_unlock_at timestamptz,
  add column if not exists report_approved_early boolean not null default false;
