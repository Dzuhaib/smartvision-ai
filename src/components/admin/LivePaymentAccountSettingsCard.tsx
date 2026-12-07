import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Landmark,
  Loader2,
  Save,
  ShieldCheck,
} from 'lucide-react';
import {
  LIVE_PAYMENT_SETTINGS_EVENT,
  telemetryStore,
} from '../../services/telemetryStore';
import { verifyAdminPasscode } from '../../services/adminActionsClient';

interface LivePaymentAccountSettingsCardProps {
  onSaved?: () => void;
}

export const LivePaymentAccountSettingsCard: React.FC<
  LivePaymentAccountSettingsCardProps
> = ({ onSaved }) => {
  const initial = telemetryStore.getLivePaymentAccountSettingsSync();

  const [paymentMethod, setPaymentMethod] = useState<string>(
    initial?.paymentMethod || ''
  );
  const [accountTitle, setAccountTitle] = useState<string>(
    initial?.accountTitle || ''
  );
  const [accountNumber, setAccountNumber] = useState<string>(
    initial?.accountNumber || ''
  );
  const [isSaving, setIsSaving] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [reauthPasscode, setReauthPasscode] = useState('');
  const [isReauthing, setIsReauthing] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    const syncLocal = () => {
      const latest = telemetryStore.getLivePaymentAccountSettingsSync();
      if (latest && active) {
        setPaymentMethod((prev) => prev || latest.paymentMethod);
        setAccountTitle((prev) => prev || latest.accountTitle);
        setAccountNumber((prev) => prev || latest.accountNumber);
      }
    };

    void telemetryStore.fetchLivePaymentAccountSettings().then((remote) => {
      if (remote && active) {
        setPaymentMethod(remote.paymentMethod);
        setAccountTitle(remote.accountTitle);
        setAccountNumber(remote.accountNumber);
      }
    });

    window.addEventListener(LIVE_PAYMENT_SETTINGS_EVENT, syncLocal);
    return () => {
      active = false;
      window.removeEventListener(LIVE_PAYMENT_SETTINGS_EVENT, syncLocal);
    };
  }, []);

  const performSave = async () => {
    setStatusBanner(null);

    if (
      !paymentMethod.trim() ||
      !accountTitle.trim() ||
      !accountNumber.trim()
    ) {
      setStatusBanner({
        ok: false,
        message:
          'Please enter Payment Method / Bank Name, Account Title, and Account Number.',
      });
      return;
    }

    setIsSaving(true);
    const res = await telemetryStore.saveLivePaymentAccountSettings({
      paymentMethod: paymentMethod.trim(),
      accountTitle: accountTitle.trim(),
      accountNumber: accountNumber.trim(),
    });
    setIsSaving(false);
    setNeedsReauth(Boolean(res.requiresReauth));
    setStatusBanner({
      ok: res.ok,
      message: res.message,
    });
    if (res.ok) {
      onSaved?.();
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await performSave();
  };

  const handleQuickReauthAndSave = async () => {
    const cleaned = reauthPasscode.trim();
    if (!cleaned || isReauthing) return;
    setIsReauthing(true);
    const authRes = await verifyAdminPasscode(cleaned);
    setIsReauthing(false);
    if (!authRes.ok) {
      setStatusBanner({
        ok: false,
        message: authRes.error || 'Invalid admin passcode.',
      });
      return;
    }
    setReauthPasscode('');
    setNeedsReauth(false);
    await performSave();
  };

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      className="sv-surface-card beam-jade-gold beam-slow rounded-2xl p-5 sm:p-6"
    >
      <div className="relative z-10 space-y-5">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#818CF8]/45 bg-[#818CF8]/15 text-[#A5B4FC]">
              <Landmark className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-lg font-extrabold text-white">
                  Live Payment Account Settings
                </h2>
                <span className="no-border-anim inline-flex items-center gap-1 rounded-md border border-[#818CF8]/40 bg-[#818CF8]/12 px-2 py-0.5 font-mono text-[10px] font-bold text-[#A5B4FC]">
                  <Cloud className="h-3 w-3" />
                  <span>Supabase app_settings + Live Sync</span>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Set the active Payment Method, Account Title, and Account Number
                displayed inside the PKR 99 Payment Modal. Updates go live
                immediately without editing code.
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="amber-cta no-border-anim inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold whitespace-nowrap disabled:opacity-60"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>{isSaving ? 'Saving...' : 'Save Live Payment Account'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Payment Method / Bank Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              placeholder="e.g. Easypaisa / JazzCash / Meezan Bank"
              className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Account Title <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={accountTitle}
              onChange={(e) => setAccountTitle(e.target.value)}
              placeholder="e.g. Smart Learning Institute"
              className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#CBD5E1]">
              Account Number <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="e.g. 03XXXXXXXXX or IBAN"
              className="mt-1.5 h-10 w-full rounded-xl border border-white/[0.12] bg-[#050508] px-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
            />
          </div>
        </div>

        {statusBanner && (
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold ${
              statusBanner.ok
                ? 'border-[#818CF8]/50 bg-[#818CF8]/15 text-[#A7F3D0]'
                : 'border-rose-500/50 bg-rose-500/15 text-rose-200'
            }`}
          >
            {statusBanner.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#818CF8]" />
            ) : (
              <ShieldCheck className="h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>{statusBanner.message}</span>
          </div>
        )}

        {needsReauth && (
          <div className="flex flex-col gap-2 rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/10 p-3.5 sm:flex-row sm:items-center">
            <input
              type="password"
              value={reauthPasscode}
              onChange={(e) => setReauthPasscode(e.target.value)}
              placeholder="Re-enter Admin Passcode to sync Supabase"
              autoComplete="off"
              className="h-9 flex-1 rounded-lg border border-white/[0.15] bg-[#050508] px-3 font-mono text-xs text-white placeholder-[#94A3B8]/60 focus:border-[#818CF8] focus:outline-none"
            />
            <button
              type="button"
              disabled={isReauthing || !reauthPasscode.trim()}
              onClick={() => void handleQuickReauthAndSave()}
              className="amber-cta no-border-anim inline-flex h-9 items-center justify-center rounded-lg px-4 text-xs font-extrabold whitespace-nowrap disabled:opacity-50"
            >
              {isReauthing ? 'Verifying...' : 'Verify & Save'}
            </button>
          </div>
        )}
      </div>
    </form>
  );
};
