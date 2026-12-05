import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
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
    <div className="bg-obsidian-grid relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/4 h-[460px] w-[460px] -translate-x-1/2 rounded-full bg-[#F59E0B]/12 blur-[150px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1/4 right-1/4 h-[340px] w-[340px] rounded-full bg-[#8B5CF6]/10 blur-[130px]"
      />

      <div className="sv-surface-elevated beam-gold-black beam-thick beam-slow relative w-full max-w-md overflow-hidden rounded-2xl p-7 sm:p-9 shadow-2xl">
        <div className="relative z-10">
          <button
            type="button"
            onClick={onExitToPublic}
            className="no-border-anim inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Public Website</span>
          </button>

          <div className="mt-6 flex items-center gap-3">
            <img
              src="/smart-vision-logo.png"
              alt="Smart Vision AI"
              className={`w-11 h-11 shrink-0 rounded-full object-cover border ${
                isLockedOut
                  ? 'border-rose-400/70 shadow-[0_0_16px_rgba(244,63,94,0.45)]'
                  : 'border-amber-400/50 shadow-[0_0_15px_rgba(245,158,11,0.35)]'
              }`}
            />
            <div>
              <p className="font-mono text-[11px] font-semibold text-[#6EE7B7]">
                Smart Vision AI Counselor · Restricted Portal
              </p>
              <h1 className="font-display text-xl font-extrabold text-white">
                Smart Vision Admin Access
              </h1>
            </div>
          </div>

          {isLockedOut && (
            <div className="mt-5 rounded-xl border border-rose-500/50 bg-rose-950/60 p-4 text-xs text-rose-100">
              <div className="flex items-center justify-between gap-2 font-bold text-rose-200">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="h-3.5 w-3.5" />
                  <span>Brute-Force Protection Active (30m Lockout)</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-sm text-white">
                  <Clock className="h-3.5 w-3.5 text-rose-300" />
                  {formatRemainingTime(remainingLockMs)}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-rose-200/90">
                3 incorrect passcode attempts detected. Further login attempts are blocked until the security timer completes.
              </p>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="admin-passcode-input"
                  className="block text-xs font-medium text-[#94A3B8]"
                >
                  Admin Secret Passcode
                </label>
                {!isLockedOut && failedAttempts > 0 && (
                  <span className="font-mono text-[10px] font-bold text-amber-300">
                    {attemptsLeft} of {MAX_ADMIN_ATTEMPTS} attempts left
                  </span>
                )}
              </div>
              <div className="relative mt-1.5">
                <KeyRound className="absolute left-3.5 top-3.5 h-4 w-4 text-[#94A3B8]" />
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
                  placeholder={isLockedOut ? 'Login temporarily locked' : 'Enter admin passcode'}
                  className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-10 pr-10 font-mono text-sm text-white placeholder-[#94A3B8]/50 focus:border-[#F59E0B] focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={isLockedOut}
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute right-3 top-3 text-[#94A3B8] hover:text-white disabled:opacity-40"
                >
                  {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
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
                <Lock className="h-4 w-4" />
              )}
              <span>
                {isLockedOut
                  ? `Locked (${formatRemainingTime(remainingLockMs)})`
                  : isVerifying
                  ? 'Verifying Passcode...'
                  : 'Authenticate & Enter Command Center'}
              </span>
            </button>
          </form>

          <div className="mt-6 flex items-center justify-between border-t border-white/[0.08] pt-4 text-xs">
            <span className="text-[#94A3B8]">Authorized Personnel Only</span>
            <span className="font-mono text-[11px] text-[#6EE7B7]">
              3-Strike · 30m Lockout Active
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
