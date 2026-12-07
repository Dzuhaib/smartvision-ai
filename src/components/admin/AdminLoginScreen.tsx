import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { verifyAdminPasscode } from '../../services/adminActionsClient';

interface AdminLoginScreenProps {
  onLoginSuccess: () => void;
  onExitToPublic: () => void;
}

const MAX_ADMIN_ATTEMPTS = 3;
const LOCKOUT_DURATION_MS = 30 * 60 * 1000;
const FAILED_ATTEMPTS_KEY = 'sv_admin_failed_attempts_v1';
const LOCKOUT_UNTIL_KEY = 'sv_admin_lockout_until_v1';

function readPersistedFailedAttempts(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = Number(window.localStorage.getItem(FAILED_ATTEMPTS_KEY) || '0');
    return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
  } catch {
    return 0;
  }
}

function readPersistedLockoutUntil(): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = Number(window.localStorage.getItem(LOCKOUT_UNTIL_KEY) || '0');
    return Number.isFinite(raw) && raw > Date.now() ? raw : 0;
  } catch {
    return 0;
  }
}

function persistAttemptState(attempts: number, lockoutUntil: number): void {
  if (typeof window === 'undefined') return;
  try {
    if (attempts <= 0) {
      window.localStorage.removeItem(FAILED_ATTEMPTS_KEY);
    } else {
      window.localStorage.setItem(FAILED_ATTEMPTS_KEY, String(attempts));
    }
    if (lockoutUntil <= Date.now()) {
      window.localStorage.removeItem(LOCKOUT_UNTIL_KEY);
    } else {
      window.localStorage.setItem(LOCKOUT_UNTIL_KEY, String(lockoutUntil));
    }
  } catch {
    // ignore storage errors
  }
}

function formatRemainingTime(ms: number): string {
  const totalSeconds = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const AdminLoginScreen: React.FC<AdminLoginScreenProps> = ({
  onLoginSuccess,
  onExitToPublic,
}) => {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState<number>(
    readPersistedFailedAttempts
  );
  const [lockoutUntil, setLockoutUntil] = useState<number>(
    readPersistedLockoutUntil
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  const isLockedOut = lockoutUntil > nowMs;
  const remainingLockMs = Math.max(0, lockoutUntil - nowMs);
  const attemptsLeft = Math.max(0, MAX_ADMIN_ATTEMPTS - failedAttempts);

  useEffect(() => {
    if (!lockoutUntil) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= lockoutUntil) {
        setLockoutUntil(0);
        setFailedAttempts(0);
        persistAttemptState(0, 0);
        setError(null);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutUntil]);

  const registerFailedAttempt = (serverLockedUntil?: number) => {
    if (serverLockedUntil && serverLockedUntil > Date.now()) {
      setFailedAttempts(MAX_ADMIN_ATTEMPTS);
      setLockoutUntil(serverLockedUntil);
      setNowMs(Date.now());
      persistAttemptState(MAX_ADMIN_ATTEMPTS, serverLockedUntil);
      setPasscode('');
      setError(
        'Too many failed passcode attempts. Admin login is locked for 30 minutes.'
      );
      return;
    }

    const nextAttempts = failedAttempts + 1;
    if (nextAttempts >= MAX_ADMIN_ATTEMPTS) {
      const nextLockUntil = Date.now() + LOCKOUT_DURATION_MS;
      setFailedAttempts(MAX_ADMIN_ATTEMPTS);
      setLockoutUntil(nextLockUntil);
      setNowMs(Date.now());
      persistAttemptState(MAX_ADMIN_ATTEMPTS, nextLockUntil);
      setPasscode('');
      setError(
        'Maximum 3 failed attempts reached. Admin login is locked for 30 minutes.'
      );
      return;
    }

    setFailedAttempts(nextAttempts);
    persistAttemptState(nextAttempts, 0);
    setPasscode('');
    const left = MAX_ADMIN_ATTEMPTS - nextAttempts;
    setError(
      `Invalid Admin Passcode. ${left} attempt${left === 1 ? '' : 's'} remaining before 30-minute lockout.`
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const currentNow = Date.now();
    setNowMs(currentNow);

    if (lockoutUntil > currentNow) {
      setError(
        `Admin login temporarily locked. Try again in ${formatRemainingTime(lockoutUntil - currentNow)}.`
      );
      return;
    }

    const cleaned = passcode.trim();
    if (!cleaned || isVerifying) return;

    setIsVerifying(true);
    setError(null);
    try {
      const result = await verifyAdminPasscode(cleaned);

      if (result.status === 429 || result.locked) {
        registerFailedAttempt(
          result.lockedUntil || Date.now() + LOCKOUT_DURATION_MS
        );
        return;
      }

      if (!result.ok) {
        if (result.status && result.status >= 500) {
          setPasscode('');
          setError(
            result.error ||
              'Server verification failed. Ensure ADMIN_PASSCODE is configured in Supabase Edge Function secrets.'
          );
          return;
        }
        registerFailedAttempt();
        return;
      }

      setFailedAttempts(0);
      setLockoutUntil(0);
      persistAttemptState(0, 0);
      setPasscode('');
      onLoginSuccess();
    } catch {
      registerFailedAttempt();
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="bg-obsidian-grid relative min-h-screen overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute -left-40 -top-40 h-[560px] w-[560px] rounded-full bg-[#6366F1]/12 blur-[160px]" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 right-[-10%] h-[520px] w-[520px] rounded-full bg-[#818CF8]/10 blur-[160px]" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(255,255,255,0.05) 1px, transparent 0)',
          backgroundSize: '26px 26px',
        }}
      />

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-6xl items-stretch gap-10 px-5 py-8 sm:px-8 lg:py-12">
        {/* Brand narrative */}
        <div className="hidden flex-1 flex-col justify-between lg:flex">
          <div className="flex items-center gap-3">
            <img
              src="/smart-vision-logo.png"
              alt="Smart Vision AI"
              className="h-11 w-11 rounded-full border border-[#818CF8]/40 object-cover"
            />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.24em] text-[#A5B4FC]">
                Smart Vision OS
              </p>
              <p className="font-display text-sm font-bold text-white">
                AI Counselor Command Center
              </p>
            </div>
          </div>

          <div className="max-w-lg">
            <span className="sv-badge-soft mb-5 border-[#818CF8]/30 bg-[#818CF8]/10 text-[#C7D2FE]">
              <ShieldCheck className="h-3 w-3" /> Restricted Operations
            </span>
            <h1 className="font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-white">
              The command center behind{' '}
              <span className="text-grad-gold">every breakthrough.</span>
            </h1>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#94A3B8]">
              Review live student telemetry, approve PKR 99 unlocks, curate
              reports, and steer the AI counselor — all from one decisive
              control surface.
            </p>

            <div className="mt-9 space-y-3">
              <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                <span className="sv-icon-tile sv-icon-tile-gold h-10 w-10 rounded-xl">
                  <Fingerprint className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">
                    Passcode-gated access
                  </p>
                  <p className="text-[11px] text-[#8b93a7]">
                    In-memory only · 3-strike lockout
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                <span className="sv-icon-tile sv-icon-tile-jade h-10 w-10 rounded-xl">
                  <Lock className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">
                    Privileged payment control
                  </p>
                  <p className="text-[11px] text-[#8b93a7]">
                    Approve &amp; unlock in one action
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3">
                <span className="sv-icon-tile sv-icon-tile-iris h-10 w-10 rounded-xl">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">
                    Live counselor intelligence
                  </p>
                  <p className="text-[11px] text-[#8b93a7]">
                    Career &amp; Idea reports in motion
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px] text-[#64748b]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#818CF8]" />
            All systems operational · Supabase Edge secured
          </div>
        </div>

        {/* Login panel */}
        <div className="flex w-full flex-col justify-center lg:w-[26rem]">
          <button
            type="button"
            onClick={onExitToPublic}
            className="mb-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] transition-colors hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to public website</span>
          </button>

          <div className="sv-panel beam-gold-black beam-thick beam-slow rounded-3xl p-7 shadow-2xl sm:p-8">
            <div className="flex items-center gap-3 lg:hidden">
              <img
                src="/smart-vision-logo.png"
                alt="Smart Vision AI"
                className={`h-10 w-10 rounded-full border object-cover ${
                  isLockedOut
                    ? 'border-rose-400/70'
                    : 'border-[#818CF8]/40'
                }`}
              />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#A5B4FC]">
                  Smart Vision OS
                </p>
                <p className="font-display text-sm font-bold text-white">
                  Admin Access
                </p>
              </div>
            </div>

            <div className="mt-6 lg:mt-0">
              <p className="sv-kicker">Restricted Access</p>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold text-white">
                Admin Authentication
              </h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Enter your secret passcode to enter the command center.
              </p>
            </div>

            {isLockedOut && (
              <div className="mt-5 rounded-2xl border border-rose-500/45 bg-rose-950/50 p-4 text-xs text-rose-100">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 font-bold text-rose-200">
                    <Lock className="h-3.5 w-3.5" />
                    Security lockout active
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-sm font-bold text-white">
                    <Clock className="h-3.5 w-3.5 text-rose-300" />
                    {formatRemainingTime(remainingLockMs)}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-rose-200/90">
                  Three incorrect passcodes detected. Access is blocked until the
                  timer completes.
                </p>
              </div>
            )}

            <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="admin-passcode-input"
                    className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]"
                  >
                    <KeyRound className="h-3.5 w-3.5 text-[#818CF8]" /> Secret
                    passcode
                  </label>
                  {!isLockedOut && failedAttempts > 0 && (
                    <span className="font-mono text-[10px] font-bold text-[#A5B4FC]">
                      {attemptsLeft} of {MAX_ADMIN_ATTEMPTS} left
                    </span>
                  )}
                </div>
                <div className="relative mt-2">
                  <input
                    id="admin-passcode-input"
                    type={showPasscode ? 'text' : 'password'}
                    required
                    disabled={isLockedOut || isVerifying}
                    autoComplete="off"
                    value={passcode}
                    onChange={(e) => {
                      setPasscode(e.target.value);
                      if (error && !isLockedOut) setError(null);
                    }}
                    placeholder={
                      isLockedOut ? 'Login temporarily locked' : 'Enter admin passcode'
                    }
                    className="sv-premium-input h-12 pl-4 pr-11 font-mono tracking-[0.2em] disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  <button
                    type="button"
                    disabled={isLockedOut}
                    onClick={() => setShowPasscode((prev) => !prev)}
                    aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] transition-colors hover:text-white disabled:opacity-40"
                  >
                    {showPasscode ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && !isLockedOut && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isVerifying || isLockedOut}
                className="amber-cta no-border-anim flex w-full items-center justify-center gap-2 rounded-xl py-3.5 text-sm font-extrabold disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isVerifying ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Fingerprint className="h-4 w-4" />
                )}
                <span>
                  {isLockedOut
                    ? `Locked (${formatRemainingTime(remainingLockMs)})`
                    : isVerifying
                    ? 'Verifying passcode...'
                    : 'Authenticate & Enter'}
                </span>
                {!isVerifying && !isLockedOut && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="sv-divider my-5" />
            <div className="flex items-center justify-between text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-[#64748b]">
                <ShieldCheck className="h-3.5 w-3.5" /> Authorized personnel only
              </span>
              <span className="font-mono text-[10px] font-bold text-[#A5B4FC]">
                3-strike · 30m lockout
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
