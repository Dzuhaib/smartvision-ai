import React, { useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Cloud,
  Copy,
  Cpu,
  Database,
  Loader2,
  Save,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { CounselorConfig, SupabaseSyncConfig } from '../../types/telemetry';
import {
  getSupabaseConfigSync,
  telemetryStore,
} from '../../services/telemetryStore';
import {
  GEMINI_MODEL,
  GeminiDiagnosticsState,
  getGeminiDiagnostics,
  testLiveGeminiConnection,
} from '../../services/geminiService';
import { LivePaymentAccountSettingsCard } from './LivePaymentAccountSettingsCard';

interface AdminSettingsModuleProps {
  config: CounselorConfig;
  onSaveConfig: (nextConfig: CounselorConfig) => void;
}

const SUPABASE_SCHEMA_SQL = `create table if not exists public.sv_sessions (
  session_id text primary key,
  vault_session_id text,
  vault_user_id text,
  counselor_mode text not null,
  name text not null,
  city text,
  phone_whatsapp text,
  status text,
  report_status text,
  is_paid boolean default false,
  tid text,
  payment_status text,
  blueprint_report jsonb,
  is_real_user boolean default true,
  payload jsonb not null,
  updated_at timestamptz default now()
);

alter table public.sv_sessions add column if not exists is_paid boolean default false;
alter table public.sv_sessions add column if not exists tid text;
alter table public.sv_sessions add column if not exists payment_status text;
alter table public.sv_sessions add column if not exists blueprint_report jsonb;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_name text not null,
  phone text not null,
  method text not null,
  tid text not null unique,
  screenshot_preview text,
  status text not null default 'pending',
  created_at timestamptz default now()
);

create table if not exists public.app_settings (
  id text primary key,
  payment_method text,
  account_title text,
  account_number text,
  payload jsonb not null,
  updated_at timestamptz default now()
);

create table if not exists public.payment_accounts (
  id text primary key,
  wallet_name text not null,
  account_title text not null,
  account_number text not null,
  qr_code_data_url text,
  is_active boolean not null default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.support_queries (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null,
  email text not null,
  message text not null,
  status text not null default 'new',
  created_at timestamptz default now()
);

-- Secure RLS: Zero client-side UPDATE permissions on payments, app_settings, payment_accounts, or support_queries.
-- Admin approvals, account CRUD, settings writes & support resolution run exclusively inside admin-actions Edge Function via SUPABASE_SERVICE_ROLE_KEY.
alter table public.sv_sessions enable row level security;
alter table public.payments enable row level security;
alter table public.app_settings enable row level security;
alter table public.payment_accounts enable row level security;
alter table public.support_queries enable row level security;

drop policy if exists "sv_sessions_public_read" on public.sv_sessions;
create policy "sv_sessions_public_read" on public.sv_sessions
  for select to anon, authenticated
  using (true);

drop policy if exists "sv_sessions_public_upsert" on public.sv_sessions;
create policy "sv_sessions_public_upsert" on public.sv_sessions
  for insert to anon, authenticated
  with check (true);

drop policy if exists "sv_sessions_public_update" on public.sv_sessions;
create policy "sv_sessions_public_update" on public.sv_sessions
  for update to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "payments_insert_pending_only" on public.payments;
create policy "payments_insert_pending_only" on public.payments
  for insert to anon, authenticated
  with check (status = 'pending');

drop policy if exists "payments_read_tid" on public.payments;
create policy "payments_read_tid" on public.payments
  for select to anon, authenticated
  using (true);

drop policy if exists "app_settings_public_read" on public.app_settings;
create policy "app_settings_public_read" on public.app_settings
  for select to anon, authenticated
  using (true);

drop policy if exists "payment_accounts_public_read" on public.payment_accounts;
create policy "payment_accounts_public_read" on public.payment_accounts
  for select to anon, authenticated
  using (true);

drop policy if exists "support_queries_insert_new_only" on public.support_queries;
create policy "support_queries_insert_new_only" on public.support_queries
  for insert to anon, authenticated
  with check (status = 'new');

drop policy if exists "support_queries_public_read" on public.support_queries;
create policy "support_queries_public_read" on public.support_queries
  for select to anon, authenticated
  using (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'sv_sessions'
  ) then
    alter publication supabase_realtime add table public.sv_sessions;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'payments'
  ) then
    alter publication supabase_realtime add table public.payments;
  end if;
end $$;`;

export const AdminSettingsModule: React.FC<AdminSettingsModuleProps> = ({
  config,
  onSaveConfig,
}) => {
  const [draft, setDraft] = useState<CounselorConfig>(config);
  const [savedBanner, setSavedBanner] = useState(false);

  const initialSupabase = getSupabaseConfigSync();
  const [supabaseUrl, setSupabaseUrl] = useState(initialSupabase.supabaseUrl);
  const [supabaseAnonKey, setSupabaseAnonKey] = useState(
    initialSupabase.supabaseAnonKey
  );
  const [supabaseEnabled, setSupabaseEnabled] = useState(
    initialSupabase.enabled
  );
  const [supabaseStatus, setSupabaseStatus] =
    useState<SupabaseSyncConfig>(initialSupabase);
  const [isTestingSupabase, setIsTestingSupabase] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  const [isTestingGemini, setIsTestingGemini] = useState(false);
  const [geminiTestResult, setGeminiTestResult] = useState<{
    ok: boolean;
    message: string;
    latencyMs?: number;
  } | null>(null);
  const [geminiDiagnostics, setGeminiDiagnostics] =
    useState<GeminiDiagnosticsState>(() => getGeminiDiagnostics());

  const handleTestLiveGemini = async () => {
    setIsTestingGemini(true);
    setGeminiTestResult(null);
    const result = await testLiveGeminiConnection();
    setGeminiTestResult({
      ok: result.ok,
      message: result.message,
      latencyMs: result.latencyMs,
    });
    setGeminiDiagnostics(getGeminiDiagnostics());
    setIsTestingGemini(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveConfig(draft);
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2500);
  };

  const handleUpdateQuestion = (
    index: number,
    field: 'romanPrompt' | 'enPrompt',
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      customQuestions: prev.customQuestions.map((q, idx) =>
        idx === index ? { ...q, [field]: value } : q
      ),
    }));
  };

  const handleSaveAndTestSupabase = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsTestingSupabase(true);
    const result = await telemetryStore.saveAndTestSupabaseSync(
      supabaseUrl,
      supabaseAnonKey,
      Boolean(supabaseUrl.trim() && supabaseAnonKey.trim() ? true : supabaseEnabled)
    );
    setSupabaseStatus(result);
    setSupabaseEnabled(result.enabled);
    setIsTestingSupabase(false);
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SCHEMA_SQL);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Live Payment Account Settings (Supabase app_settings + localStorage) */}
      <LivePaymentAccountSettingsCard />

      {/* Live Counselor Controls */}
      <form onSubmit={handleSave} className="sv-surface-card beam-gold-black beam-slow rounded-2xl p-6">
        <div className="relative z-10 space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                Live Counselor Controls
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Changes save to localStorage and apply immediately across the public frontend.
              </p>
            </div>
            <div className="flex items-center gap-3">
              {savedBanner && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#6EE7B7]">
                  <Check className="h-4 w-4" />
                  Saved & Live
                </span>
              )}
              <button
                type="submit"
                className="amber-cta no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
              >
                <Save className="h-4 w-4" />
                <span>Save Live Settings</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-[#94A3B8]">
                Consultation Fee (PKR)
              </label>
              <input
                type="number"
                min={50}
                max={9999}
                value={draft.consultationFeePkr}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    consultationFeePkr: Number(e.target.value) || 99,
                  }))
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 font-mono text-sm text-white focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8]">
                VIP Voucher Discount (PKR)
              </label>
              <input
                type="number"
                min={100}
                max={5000}
                value={draft.vipDiscountPkr}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    vipDiscountPkr: Number(e.target.value) || 1000,
                  }))
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 font-mono text-sm text-white focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8]">
                Official WhatsApp Advisor Number
              </label>
              <input
                type="text"
                value={draft.whatsappAdvisorNumber}
                onChange={(e) =>
                  setDraft((p) => ({ ...p, whatsappAdvisorNumber: e.target.value }))
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 font-mono text-sm text-white focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#94A3B8]">
                Paywall Trigger Question
              </label>
              <select
                value={draft.paywallTriggerAfterQuestion}
                onChange={(e) =>
                  setDraft((p) => ({
                    ...p,
                    paywallTriggerAfterQuestion: Number(e.target.value) as 0 | 3 | 4 | 5,
                  }))
                }
                className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
              >
                <option value={0}>Immediately after 4 intro voices</option>
                <option value={3}>After Q3</option>
                <option value={4}>After Q4 (Recommended)</option>
                <option value={5}>After Q5</option>
              </select>
            </div>
          </div>

          {/* Editable 10 AI Counselor Questions */}
          <div className="border-t border-white/[0.08] pt-5">
            <h3 className="font-display text-sm font-bold text-white">
              10 AI Counselor Interview Questions (Roman Urdu &amp; English)
            </h3>
            <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
              {draft.customQuestions.map((q, idx) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-4 space-y-2.5"
                >
                  <span className="font-mono text-xs font-bold text-[#FEF08A]">
                    Question {q.number} ({q.id})
                  </span>
                  <div>
                    <label className="block text-[11px] text-[#94A3B8]">
                      Roman Urdu Prompt
                    </label>
                    <input
                      type="text"
                      value={q.romanPrompt}
                      onChange={(e) =>
                        handleUpdateQuestion(idx, 'romanPrompt', e.target.value)
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-white/[0.1] bg-[#0C0B14] px-3 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#94A3B8]">
                      English Prompt
                    </label>
                    <input
                      type="text"
                      value={q.enPrompt}
                      onChange={(e) =>
                        handleUpdateQuestion(idx, 'enPrompt', e.target.value)
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-white/[0.1] bg-[#0C0B14] px-3 text-xs text-white focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </form>

      {/* Server-Side Gemini Decision Intelligence Connection Tester */}
      <div className="sv-surface-card beam-violet-gold beam-slow rounded-2xl p-6">
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 lg:flex-row lg:items-center">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold text-[#FEF08A]">
                <Sparkles className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>SERVER-SIDE AI ENGINE · {GEMINI_MODEL}</span>
              </div>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                Gemini Decision Intelligence Engine
              </h2>
              <p className="text-xs text-[#94A3B8]">
                8-Module Dual-Language Reports &amp; Admin Report Studio execute securely on the backend server via <span className="font-mono text-[#E2E8F0]">Settings &gt; Secrets</span>.
              </p>
            </div>

            <button
              type="button"
              disabled={isTestingGemini}
              onClick={() => void handleTestLiveGemini()}
              className="amber-cta no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-60 shrink-0"
            >
              {isTestingGemini ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Cpu className="h-4 w-4" />
              )}
              <span>
                {isTestingGemini ? 'Testing Server AI...' : 'Test Live AI Connection'}
              </span>
            </button>
          </div>

          {geminiTestResult && (
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold ${
                geminiTestResult.ok
                  ? 'border-[#10B981]/50 bg-[#10B981]/15 text-[#A7F3D0]'
                  : 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#FEF08A]'
              }`}
            >
              {geminiTestResult.ok ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#10B981]" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0 text-[#F59E0B]" />
              )}
              <span>{geminiTestResult.message}</span>
            </div>
          )}
        </div>
      </div>

      {/* Cloud Database Sync (Supabase) Card */}
      <form
        onSubmit={(e) => void handleSaveAndTestSupabase(e)}
        className="sv-surface-card beam-jade-gold beam-slow rounded-2xl p-6"
      >
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
            <div>
              <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold text-[#6EE7B7]">
                <Cloud className="h-3.5 w-3.5" />
                <span>MULTI-DEVICE PERSISTENCE</span>
              </div>
              <h2 className="mt-1 font-display text-lg font-bold text-white">
                Cloud Database Sync (Supabase)
              </h2>
              <p className="text-xs text-[#94A3B8]">
                When configured, sessions, Q&amp;A transcripts, payments, and published Vault reports auto-sync to Supabase via REST API with instant localStorage fallback when offline.
              </p>
            </div>

            <button
              type="submit"
              disabled={isTestingSupabase}
              className="btn-jade-dark no-border-anim inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap disabled:opacity-60"
            >
              {isTestingSupabase ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Database className="h-4 w-4" />
              )}
              <span>Save &amp; Test Cloud Sync</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Supabase Project URL
              </label>
              <input
                type="url"
                value={supabaseUrl}
                onChange={(e) => setSupabaseUrl(e.target.value)}
                placeholder="https://your-project-ref.supabase.co"
                className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#10B981] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#CBD5E1]">
                Supabase Anon Public Key
              </label>
              <input
                type="password"
                value={supabaseAnonKey}
                onChange={(e) => setSupabaseAnonKey(e.target.value)}
                placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#10B981] focus:outline-none"
              />
            </div>
          </div>

          {supabaseStatus.lastTestMessage && (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-medium ${
                supabaseStatus.lastTestStatus === 'connected'
                  ? 'border-[#10B981]/45 bg-[#10B981]/12 text-[#A7F3D0]'
                  : supabaseStatus.lastTestStatus === 'error'
                  ? 'border-[#F59E0B]/45 bg-[#F59E0B]/12 text-[#FEF08A]'
                  : 'border-white/[0.1] bg-[#050508] text-[#94A3B8]'
              }`}
            >
              {supabaseStatus.lastTestMessage}
            </div>
          )}

          <div className="rounded-xl border border-white/[0.08] bg-[#050508]/85 p-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-bold text-[#94A3B8]">
                Supabase Table SQL (`public.sv_sessions`)
              </span>
              <button
                type="button"
                onClick={() => void handleCopySql()}
                className="inline-flex items-center gap-1 rounded-lg border border-white/[0.12] bg-[#0C0B14] px-2.5 py-1 text-[11px] font-semibold text-[#E2E8F0] hover:border-[#F59E0B]/60"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-3 w-3 text-[#10B981]" />
                    <span>Copied SQL</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>
            <pre className="mt-2 overflow-x-auto font-mono text-[11px] leading-relaxed text-[#94A3B8]">
              {SUPABASE_SCHEMA_SQL}
            </pre>
          </div>
        </div>
      </form>

      {/* Integration Readiness Panel */}
      <div className="sv-surface-card rounded-2xl p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-lg font-bold text-white">
              Production Architecture &amp; AI Failover Status
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Server-side 3-provider AI waterfall (Groq → Google Gemini → OpenRouter) and cloud/local persistence status.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-5">
            <Cpu className="h-5 w-5 text-[#C4B5FD]" />
            <h3 className="mt-3 font-display text-sm font-bold text-white">
              3-Provider AI Report Studio
            </h3>
            <p
              className={`mt-1 font-mono text-xs ${
                geminiDiagnostics.lastStatus === 'fallback'
                  ? 'text-[#FEF08A]'
                  : 'text-[#6EE7B7]'
              }`}
            >
              {geminiDiagnostics.lastStatus === 'connected'
                ? 'Connected — Multi-Provider Waterfall Live ✓'
                : geminiDiagnostics.lastStatus === 'fallback'
                ? 'Fallback Mode (Check Settings > Secrets)'
                : `Auto-Failover Active (Groq → Gemini → OpenRouter · ${GEMINI_MODEL})`}
            </p>
            <p className="mt-2 text-xs text-[#94A3B8]">
              API keys are managed safely via environment secrets on the backend server / Edge Function. {geminiDiagnostics.lastMessage}
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-5">
            <ShieldCheck className="h-5 w-5 text-[#10B981]" />
            <h3 className="mt-3 font-display text-sm font-bold text-white">
              PKR {draft.consultationFeePkr} Ledger &amp; Admin Review
            </h3>
            <p className="mt-1 font-mono text-xs text-[#6EE7B7]">
              Manual Verify / Reject + Auto Vault Unlock
            </p>
            <p className="mt-2 text-xs text-[#94A3B8]">
              Supports Raast, JazzCash, Easypaisa, and direct Admin Vault verification.
            </p>
          </div>

          <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-5">
            <Database className="h-5 w-5 text-[#F59E0B]" />
            <h3 className="mt-3 font-display text-sm font-bold text-white">
              Hybrid Cloud + Local Persistence
            </h3>
            <p className="mt-1 font-mono text-xs text-[#FEF08A]">
              {supabaseStatus.enabled ? 'Supabase Sync Active' : 'LocalStorage Active'}
            </p>
            <p className="mt-2 text-xs text-[#94A3B8]">
              All 10 Career Submits &amp; 25 Idea Blueprint answers persist immediately.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
