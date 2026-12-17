-- ============================================================================
-- Career diagnostic agent sessions (Python FastAPI backend).
--
-- The backend in `backend/app/career/` writes here with the service_role key.
-- RLS is enabled with NO public policies, so anon clients cannot read or write.
-- ============================================================================

create extension if not exists pgcrypto;

create table if not exists public.career_agent_sessions (
  id uuid primary key default gen_random_uuid(),
  user_ref text,
  user_name text,
  city text,
  preferred_language text not null default 'roman_urdu',
  status text not null default 'in_progress',
  answers jsonb not null default '{}'::jsonb,
  dossier jsonb,
  report jsonb,
  category text,
  engine text,
  provider text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.career_agent_sessions enable row level security;

create index if not exists career_agent_sessions_user_ref_idx
  on public.career_agent_sessions (user_ref);

create index if not exists career_agent_sessions_status_idx
  on public.career_agent_sessions (status);

-- No policies on purpose: only the service_role key (used by the Python
-- backend) may access these rows. Never expose the service_role key to the
-- browser.
notify pgrst, 'reload schema';
