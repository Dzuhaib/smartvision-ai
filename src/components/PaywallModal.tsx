import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Hash,
  ImagePlus,
  LifeBuoy,
  Loader2,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import {
  CounselorMode,
  IdeaAnswers,
  Language,
  PaymentMethod,
  StudentAnswers,
} from '../types/career';
import { PaymentAccountRecord } from '../types/telemetry';
import { UI_COPY, extractFirstName } from '../data/careerData';
import {
  LIVE_PAYMENT_SETTINGS_EVENT,
  PAYMENT_ACCOUNTS_UPDATED_EVENT,
  computeFileSha256,
  readImageFileAsDataUrl,
  telemetryStore,
} from '../services/telemetryStore';
import {
  sanitizePhoneInput,
  sanitizeTextInput,
  sanitizeTidInput,
} from '../utils/inputSanitizer';

export interface ManualPaymentSubmissionPayload {
  method: PaymentMethod;
  transactionId: string;
  accountId: string;
  walletName: string;
  accountTitle: string;
  recipientNumber: string;
  senderAccountNameOrNumber: string;
  screenshotDataUrl: string;
  screenshotHash: string;
  screenshotFile?: File;
}

interface PaywallModalProps {
  isOpen: boolean;
  language: Language;
  counselorMode: CounselorMode;
  answers: StudentAnswers;
  ideaAnswers?: IdeaAnswers;
  feePkr: number;
  vipDiscountPkr: number;
  onClose: () => void;
  onPaymentSuccess: (payload: ManualPaymentSubmissionPayload) => void;
  onOpenSupport?: () => void;
}

function walletNameToPaymentMethod(walletName: string): PaymentMethod {
  const lower = walletName.trim().toLowerCase();
  if (lower.includes('easypaisa')) return 'easypaisa';
  if (lower.includes('jazzcash')) return 'jazzcash';
  if (lower.includes('sadapay')) return 'sadapay';
  if (lower.includes('nayapay')) return 'nayapay';
  if (lower.includes('raast')) return 'raast';
  if (lower.includes('bank')) return 'bank';
  return (lower.replace(/[^a-z0-9]+/g, '_') || 'easypaisa') as PaymentMethod;
}

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  language,
  counselorMode,
  answers: _answers,
  ideaAnswers: _ideaAnswers,
  feePkr,
  vipDiscountPkr,
  onClose,
  onPaymentSuccess,
  onOpenSupport,
}) => {
  const copy = UI_COPY[language].paywall;

  const [activeAccounts, setActiveAccounts] = useState<PaymentAccountRecord[]>(() =>
    telemetryStore.getActivePaymentAccountsSync()
  );
  const [liveSettings, setLiveSettings] = useState(() =>
    telemetryStore.getLivePaymentAccountSettingsSync()
  );
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [copiedNumber, setCopiedNumber] = useState(false);

  const [senderInput, setSenderInput] = useState('');
  const [transactionIdInput, setTransactionIdInput] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string>('');
  const [screenshotHash, setScreenshotHash] = useState<string>('');
  const [screenshotFileName, setScreenshotFileName] = useState<string>('');
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotFileMeta, setScreenshotFileMeta] = useState<{
    name: string;
    size: number;
  } | null>(null);
  const [isHashingFile, setIsHashingFile] = useState(false);
  const [isDragActive, setIsDragActive] = useState(false);

  const [status, setStatus] = useState<'idle' | 'submitting' | 'submitted'>('idle');
  const [formError, setFormError] = useState<string | null>(null);
  const [isRefreshingAccounts, setIsRefreshingAccounts] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const paywallAudioRef = useRef<HTMLAudioElement | null>(null);
  const paywallTimerRef = useRef<number | null>(null);

  const stopPaywallAudio = () => {
    if (paywallTimerRef.current !== null) {
      window.clearTimeout(paywallTimerRef.current);
      paywallTimerRef.current = null;
    }
    const audio = paywallAudioRef.current;
    if (audio) {
      audio.onerror = null;
      audio.onended = null;
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // ignore audio reset error
      }
    }
  };

  const refreshPaymentAccounts = async () => {
    setIsRefreshingAccounts(true);
    try {
      const remoteSettings = await telemetryStore.fetchLivePaymentAccountSettings();
      if (remoteSettings) setLiveSettings(remoteSettings);
      const remoteAccounts = await telemetryStore.fetchActivePaymentAccounts();
      setActiveAccounts(remoteAccounts);
    } finally {
      setIsRefreshingAccounts(false);
    }
  };

  // Sync active payment accounts & Supabase app_settings when modal opens or admin updates
  useEffect(() => {
    let mounted = true;
    const syncAccounts = () => {
      const nextLive = telemetryStore.getLivePaymentAccountSettingsSync();
      const nextList = telemetryStore.getActivePaymentAccountsSync();
      if (!mounted) return;
      setLiveSettings(nextLive);
      setActiveAccounts(nextList);
    };
    syncAccounts();
    if (isOpen) {
      void telemetryStore.fetchLivePaymentAccountSettings().then((remote) => {
        if (remote && mounted) {
          setLiveSettings(remote);
        }
      });
      void telemetryStore.fetchActivePaymentAccounts().then((remoteList) => {
        if (mounted) {
          setActiveAccounts(remoteList);
        }
      });
    }
    window.addEventListener(PAYMENT_ACCOUNTS_UPDATED_EVENT, syncAccounts);
    window.addEventListener(LIVE_PAYMENT_SETTINGS_EVENT, syncAccounts);
    window.addEventListener('storage', syncAccounts);
    return () => {
      mounted = false;
      window.removeEventListener(PAYMENT_ACCOUNTS_UPDATED_EVENT, syncAccounts);
      window.removeEventListener(LIVE_PAYMENT_SETTINGS_EVENT, syncAccounts);
      window.removeEventListener('storage', syncAccounts);
    };
  }, [isOpen]);

  const displayAccounts = useMemo<PaymentAccountRecord[]>(() => {
    if (liveSettings) {
      const liveAsRecord: PaymentAccountRecord = {
        id: 'acc_live_primary',
        walletName: liveSettings.paymentMethod,
        accountTitle: liveSettings.accountTitle,
        accountNumber: liveSettings.accountNumber,
        isActive: true,
        createdAt: liveSettings.updatedAt,
        updatedAt: liveSettings.updatedAt,
      };
      const others = activeAccounts.filter((a) => a.id !== 'acc_live_primary');
      return [liveAsRecord, ...others];
    }
    return activeAccounts;
  }, [liveSettings, activeAccounts]);

  useEffect(() => {
    setSelectedAccountId((prev) =>
      prev && displayAccounts.some((a) => a.id === prev)
        ? prev
        : displayAccounts[0]?.id || ''
    );
  }, [displayAccounts]);

  // Preserve Career paywall voice intro behavior
  useEffect(() => {
    if (!isOpen || counselorMode !== 'career' || status !== 'idle') {
      stopPaywallAudio();
      return;
    }

    let cancelled = false;
    const sources = [
      '/audio/career/paywall-voice.mp3',
      '/audio/career/paywall-voice.mp3.mp3',
    ];

    paywallTimerRef.current = window.setTimeout(() => {
      paywallTimerRef.current = null;
      if (cancelled) return;

      if (!paywallAudioRef.current) {
        paywallAudioRef.current = new Audio();
      }
      const audio = paywallAudioRef.current;

      const tryPlay = (idx: number) => {
        if (cancelled) return;
        const src = sources[idx];
        if (!src) return;
        audio.onerror = () => {
          tryPlay(idx + 1);
        };
        audio.src = src;
        audio.currentTime = 0;
        audio.volume = 1;
        audio.muted = false;
        audio.play().catch(() => {
          // ignore autoplay block if user has not interacted yet
        });
      };

      tryPlay(0);
    }, 3000);

    return () => {
      cancelled = true;
      stopPaywallAudio();
    };
  }, [isOpen, counselorMode, status]);

  const selectedAccount = useMemo(
    () =>
      displayAccounts.find((a) => a.id === selectedAccountId) ||
      displayAccounts[0] ||
      null,
    [displayAccounts, selectedAccountId]
  );

  if (!isOpen) return null;

  const isIdeaMode = counselorMode === 'idea';
  const isRoman = language === 'roman';

  const rawUserName = isIdeaMode
    ? _ideaAnswers?.founderIdentity || _ideaAnswers?.nameAndAge
    : _answers?.nameAndAge || _answers?.career_answers_27?.Q01?.textResponse;
  const candidateName = rawUserName ? extractFirstName(rawUserName) : 'Candidate';

  const handleCopyAccountNumber = async () => {
    if (!selectedAccount) return;
    try {
      await navigator.clipboard.writeText(selectedAccount.accountNumber);
    } catch {
      // ignore clipboard restrictions
    }
    setCopiedNumber(true);
    window.setTimeout(() => setCopiedNumber(false), 2000);
  };

  const resetScreenshotSelection = () => {
    setScreenshotDataUrl('');
    setScreenshotHash('');
    setScreenshotFileName('');
    setScreenshotFileMeta(null);
    setScreenshotFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleScreenshotFile = async (file: File | undefined | null) => {
    if (!file) return;
    setFormError(null);

    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(file.type.toLowerCase())) {
      resetScreenshotSelection();
      setFormError(
        isRoman
          ? 'Barah-e-karam sirf payment screenshot ki valid image file (JPG, PNG, ya WebP) upload karein.'
          : 'Please upload a valid image file (JPG, PNG, or WebP) of your payment screenshot.'
      );
      return;
    }

    if (file.size < 15 * 1024) {
      resetScreenshotSelection();
      setFormError(
        isRoman
          ? 'Screenshot file bohot chhoti ya corrupt hai (kam az kam 15 KB asli receipt screenshot zaroori hai).'
          : 'Receipt screenshot file is too small or invalid (minimum 15 KB original receipt required).'
      );
      return;
    }

    if (telemetryStore.isReceiptSignatureUsed(file.name, file.size)) {
      resetScreenshotSelection();
      setFormError(
        'Yeh Payment Screenshot pehle use ho chuka hai. Nayi payment ka asli screenshot upload karein.'
      );
      return;
    }

    setIsHashingFile(true);
    try {
      setScreenshotFile(file);
      const hash = await computeFileSha256(file);
      if (telemetryStore.isScreenshotHashUsed(hash)) {
        resetScreenshotSelection();
        setFormError(
          'Yeh Payment Screenshot pehle use ho chuka hai. Nayi payment ka asli screenshot upload karein.'
        );
        return;
      }

      const dataUrl = await readImageFileAsDataUrl(file, 720, false, 80 * 1024);
      setScreenshotHash(hash);
      setScreenshotDataUrl(dataUrl);
      setScreenshotFileName(file.name);
      setScreenshotFileMeta({ name: file.name, size: file.size });
    } catch {
      resetScreenshotSelection();
      setFormError(
        isRoman
          ? 'Screenshot read karne mein masla aaya — barah-e-karam dobara upload karein.'
          : 'Could not read screenshot file — please try again.'
      );
    } finally {
      setIsHashingFile(false);
    }
  };

  const handleManualProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedAccount) {
      setFormError(
        isRoman
          ? 'Is waqt koi active wallet account mojood nahi hai. Barah-e-karam WhatsApp support se rabta karein.'
          : 'No active wallet account is currently available. Please contact WhatsApp Support.'
      );
      return;
    }

    const sanitizedSender = sanitizePhoneInput(senderInput);
    const cleanedPhone = sanitizedSender.replace(/[\s\-()]/g, '');
    const normalizedPakPhone = cleanedPhone.startsWith('+92')
      ? `0${cleanedPhone.slice(3)}`
      : cleanedPhone.startsWith('92') && cleanedPhone.length === 12
      ? `0${cleanedPhone.slice(2)}`
      : cleanedPhone;
    if (!/^03\d{9}$/.test(normalizedPakPhone)) {
      setFormError(
        isRoman
          ? 'Sahih 11-digit Pakistani mobile number darj karein (e.g. 03001234567).'
          : 'Please enter a valid 11-digit Pakistani sender mobile number (03XXXXXXXXX).'
      );
      return;
    }

    const normalizedTid = sanitizeTidInput(
      sanitizeTextInput(transactionIdInput, 32)
    );
    if (!/^[A-Z0-9]{10,14}$/.test(normalizedTid)) {
      setFormError(
        isRoman
          ? 'Sahih 10 se 14 digits/letters ka Transaction ID (TID) darj karein (bina spaces ya symbols ke).'
          : 'Please enter a valid 10–14 character alphanumeric Transaction ID (TID).'
      );
      return;
    }

    const isDupLocalTid = telemetryStore.isTidUsed(normalizedTid);
    const isDupRemoteTid = isDupLocalTid
      ? true
      : await telemetryStore.checkDuplicateTidInSupabase(normalizedTid);

    if (isDupLocalTid || isDupRemoteTid) {
      setFormError(
        'Yeh Transaction ID pehle hi istemal ho chuki hai — duplicate ya fake TID qabool nahi hai.'
      );
      return;
    }

    if (!screenshotDataUrl || !screenshotHash || !screenshotFileMeta) {
      setFormError(
        isRoman
          ? 'Barah-e-karam apni PKR 99 payment ka asli screenshot upload karein.'
          : 'Please upload a screenshot of your payment receipt before submitting.'
      );
      return;
    }

    if (
      telemetryStore.isScreenshotHashUsed(screenshotHash) ||
      telemetryStore.isReceiptSignatureUsed(screenshotFileMeta.name, screenshotFileMeta.size)
    ) {
      resetScreenshotSelection();
      setFormError(
        'Yeh Payment Screenshot pehle use ho chuka hai. Nayi payment ka asli screenshot upload karein.'
      );
      return;
    }

    telemetryStore.recordReceiptSignature(
      screenshotFileMeta.name,
      screenshotFileMeta.size
    );

    stopPaywallAudio();
    setStatus('submitting');

    const payload: ManualPaymentSubmissionPayload = {
      method: walletNameToPaymentMethod(selectedAccount.walletName),
      transactionId: normalizedTid,
      accountId: selectedAccount.id,
      walletName: selectedAccount.walletName,
      accountTitle: selectedAccount.accountTitle,
      recipientNumber: selectedAccount.accountNumber,
      senderAccountNameOrNumber: normalizedPakPhone,
      screenshotDataUrl,
      screenshotHash,
      screenshotFile: screenshotFile || undefined,
    };

    window.setTimeout(() => {
      setStatus('submitted');
      window.setTimeout(() => {
        setStatus('idle');
        setSenderInput('');
        setTransactionIdInput('');
        resetScreenshotSelection();
        onPaymentSuccess(payload);
      }, 950);
    }, 900);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-md overflow-y-auto"
    >
      <div className="beam-gold-black beam-thick sv-surface-card relative my-auto w-full max-w-4xl overflow-hidden rounded-2xl bg-[#050508] shadow-[0_24px_70px_rgba(0,0,0,0.9)]">
        <div className="max-h-[92vh] overflow-y-auto p-4 sm:p-7">
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
            <div className="flex min-w-0 items-center gap-3">
              <img
                src="/smart-vision-logo.png"
                alt="Smart Vision AI"
                className="w-10 h-10 shrink-0 rounded-full object-cover border border-amber-indigo-400/50 shadow-[0_0_15px_rgba(129,140,248,0.35)]"
              />
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C7D2FE]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#818CF8]" />
                  <span>Manual Wallet Verification · Anti-Fraud Protected</span>
                </div>
                <h2
                  id="paywall-modal-title"
                  className="mt-1 font-display text-base sm:text-lg font-extrabold text-[#F8FAFC]"
                >
                  {isIdeaMode ? (
                    <>
                      <span className="text-[#818CF8]">Smart Vision</span> — Idea Validation
                      Unlock <span className="text-[#C7D2FE]">• PKR {feePkr}</span>
                    </>
                  ) : (
                    <>
                      <span className="text-grad-gold">Smart Vision AI Counselor</span> — Deep
                      Assessment Unlock <span className="text-[#A5B4FC]">• PKR {feePkr}</span>
                    </>
                  )}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close modal"
              className="rounded-lg border border-white/[0.12] bg-[#0C0B14] p-2 text-[#CBD5E1] hover:text-white transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Main Grid */}
          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left Column: Value Breakdown + Active Wallet Details */}
            <div className="space-y-4 lg:col-span-5">
              {isIdeaMode ? (
                <div className="beam-jade-gold sv-surface-elevated rounded-xl bg-[#0C0B14] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-md border border-[#818CF8]/50 bg-[#818CF8]/15 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-[#C7D2FE]">
                      Idea Check
                    </span>
                    <span className="rounded-md border border-[#818CF8]/45 bg-[#818CF8]/15 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#C7D2FE]">
                      PKR {feePkr} One-Time Fee
                    </span>
                  </div>
                  <p className="mt-2.5 font-display text-sm font-bold text-[#F8FAFC]">
                    Idea Validation Unlock
                  </p>
                  <ul className="mt-3 space-y-2">
                    {[
                      '5-Submit Venture Audit',
                      'Market & Competitor Radar',
                      '8-Module Bilingual Decision Blueprint',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-[#F8FAFC]">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="beam-violet-gold sv-surface-elevated rounded-xl bg-[#0C0B14] p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-display text-sm font-bold text-[#F8FAFC]">
                      {copy.includesTitle.replace(/\b(499|99)\b/, String(feePkr))}
                    </p>
                    <span className="rounded-md border border-[#818CF8]/45 bg-[#818CF8]/15 px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-[#C7D2FE]">
                      PKR {feePkr} One-Time Fee
                    </span>
                  </div>
                  <ul className="mt-3 space-y-2">
                    {copy.includes.map((item) => (
                      <li key={item} className="flex items-start gap-2 text-xs text-[#F8FAFC]">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                        <span>{item.replace('1,000', vipDiscountPkr.toLocaleString())}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 border-t border-white/[0.08] pt-2.5 text-[11px] text-[#94A3B8]">
                    {copy.oneTimeNote.replace('1,000', vipDiscountPkr.toLocaleString())}
                  </p>
                </div>
              )}

              {/* How Manual Verification Works */}
              <div className="rounded-xl border border-[#818CF8]/25 bg-[#0C0B14]/90 p-4 space-y-2">
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C7D2FE]">
                  {isRoman ? '3 Aasan Marahal (Manual Verification)' : '3 Simple Steps'}
                </p>
                <ol className="space-y-1.5 text-xs text-[#CBD5E1]">
                  <li>
                    <span className="font-bold text-[#A5B4FC]">1.</span>{' '}
                    {isRoman
                      ? `Wallet select karein aur PKR ${feePkr} send karein (Number copy karein ya QR scan karein).`
                      : `Select a wallet tab and send PKR ${feePkr} (Copy number or scan QR).`}
                  </li>
                  <li>
                    <span className="font-bold text-[#A5B4FC]">2.</span>{' '}
                    {isRoman
                      ? 'Sender Name/Number, TID aur asli payment screenshot upload karein.'
                      : 'Enter Sender Name/Number, TID, and upload your payment screenshot.'}
                  </li>
                  <li>
                    <span className="font-bold text-[#818CF8]">3.</span>{' '}
                    {isRoman
                      ? 'Apna interview mukammal karein — Admin approval aur 10-min Audit ke baad report My Vault mein unlock ho jayegi.'
                      : 'Finish your interview — report unlocks in My Vault once Admin approves & 10-min audit finishes.'}
                  </li>
                </ol>
              </div>
            </div>

            {/* Right Column: Dynamic Wallet Tabs + Selected Account Card + Proof Form */}
            <div className="sv-surface-elevated rounded-xl bg-[#0C0B14] p-4 sm:p-5 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-display text-sm font-bold text-[#F8FAFC]">
                  {isRoman
                    ? `1. Wallet / Account Chunein (PKR ${feePkr})`
                    : `1. Select Active Payment Account (PKR ${feePkr})`}
                </p>
                <span className="rounded-md border border-[#818CF8]/40 bg-[#818CF8]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#A5B4FC]">
                  PKR {feePkr} One-Time Fee
                </span>
              </div>

              {/* Dynamic Active Account Tabs */}
              {displayAccounts.length === 0 ? (
                <div className="mt-4 rounded-xl border border-amber-indigo-500/45 bg-amber-indigo-500/10 p-4 space-y-3">
                  <p className="text-xs font-bold text-[#C7D2FE]">
                    {isRoman
                      ? 'Is waqt koi active payment account load nahi hua. Agar admin ne account add kiya hai to neeche Refresh dabayein, warna Help & Support se live wallet details lein.'
                      : 'No active payment account loaded right now. If an admin has configured one, tap Refresh below; otherwise get live wallet details from Help & Support.'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void refreshPaymentAccounts()}
                      disabled={isRefreshingAccounts}
                      className="btn-prestige no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-60"
                    >
                      {isRefreshingAccounts ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#C7D2FE]" />
                      ) : (
                        <RefreshCw className="h-4 w-4 text-[#C7D2FE]" />
                      )}
                      <span>
                        {isRefreshingAccounts ? 'Checking...' : 'Refresh Accounts'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSupport?.()}
                      className="btn-jade-dark no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold"
                    >
                      <LifeBuoy className="h-4 w-4 text-[#818CF8]" />
                      <span>Open Help &amp; Support Center</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {displayAccounts.map((acc) => {
                      const active = selectedAccount?.id === acc.id;
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          onClick={() => {
                            setSelectedAccountId(acc.id);
                            setCopiedNumber(false);
                            setFormError(null);
                            void telemetryStore.recordPaymentMethodSelected(
                              walletNameToPaymentMethod(acc.walletName),
                              language
                            );
                          }}
                          className={`no-border-anim flex-1 min-w-[105px] rounded-xl border px-3 py-2.5 text-center text-xs font-bold transition-all ${
                            active
                              ? 'border-[#818CF8] bg-gradient-to-r from-[#818CF8]/25 via-[#818CF8]/15 to-[#6366F1]/20 text-[#C7D2FE] shadow-[0_0_20px_rgba(129,140,248,0.22)]'
                              : 'border-white/[0.08] bg-[#050508] text-[#94A3B8] hover:border-[#818CF8]/35 hover:text-white'
                          }`}
                        >
                          <span className="truncate block">{acc.walletName}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Account Details + QR Code */}
                  {selectedAccount && (
                    <div className="mt-3.5 rounded-xl border border-[#818CF8]/35 bg-[#050508] p-3.5 sm:p-4">
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-center gap-2">
                            <span className="no-border-anim rounded bg-[#818CF8]/20 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#C7D2FE]">
                              {selectedAccount.walletName}
                            </span>
                            <span className="font-mono text-[10px] text-[#A5B4FC]">
                              PKR {feePkr}
                            </span>
                          </div>

                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                              Account Title
                            </p>
                            <p className="font-display text-sm font-bold text-white truncate">
                              {selectedAccount.accountTitle}
                            </p>
                          </div>

                          <div>
                            <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                              Account Number / IBAN
                            </p>
                            <div className="mt-1 flex flex-wrap items-center gap-2">
                              <span className="rounded-lg border border-white/[0.1] bg-[#0C0B14] px-2.5 py-1.5 font-mono text-sm font-extrabold tracking-wide text-[#C7D2FE]">
                                {selectedAccount.accountNumber}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyAccountNumber()}
                                className="amber-cta no-border-anim inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-extrabold text-[#050508]"
                              >
                                {copiedNumber ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" />
                                    <span>Number Copied ✓</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3.5 w-3.5" />
                                    <span>Copy Number</span>
                                  </>
                                )}
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Scannable QR Code Frame */}
                        <div className="shrink-0 flex flex-col items-center">
                          {selectedAccount.qrCodeDataUrl ? (
                            <div className="sv-keep-light overflow-hidden rounded-xl border border-[#818CF8]/45 bg-white p-1.5 shadow-[0_0_20px_rgba(129,140,248,0.18)]">
                              <img
                                src={selectedAccount.qrCodeDataUrl}
                                alt={`${selectedAccount.walletName} QR Code`}
                                className="h-24 w-24 object-contain"
                              />
                            </div>
                          ) : (
                            <div className="flex h-24 w-24 flex-col items-center justify-center rounded-xl border border-dashed border-[#818CF8]/40 bg-[#0C0B14] p-2 text-center">
                              <QrCode className="h-8 w-8 text-[#818CF8]/80" />
                              <span className="mt-1 font-mono text-[9px] font-semibold text-[#94A3B8]">
                                {selectedAccount.walletName} QR
                              </span>
                            </div>
                          )}
                          <span className="mt-1 font-mono text-[9px] text-[#94A3B8]">
                            Scan to Pay PKR {feePkr}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* Status States or Proof Form */}
              {status === 'submitting' ? (
                <div className="mt-6 flex flex-col items-center justify-center py-8 text-center">
                  <Loader2 className="h-9 w-9 animate-spin text-[#818CF8]" />
                  <p className="mt-3 font-display text-sm font-bold text-[#F8FAFC]">
                    {isRoman
                      ? `Aapka PKR ${feePkr} Payment Proof Verify Queue mein Save Ho Raha Hai...`
                      : `Submitting Your PKR ${feePkr} Payment Proof for Admin Verification...`}
                  </p>
                </div>
              ) : status === 'submitted' ? (
                <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-[#818CF8]/45 bg-[#818CF8]/15 px-4 py-8 text-center">
                  <CheckCircle2 className="h-10 w-10 text-[#818CF8]" />
                  <p className="mt-3 font-display text-sm font-bold text-[#F8FAFC]">
                    {isRoman
                      ? 'Payment Verification Pending'
                      : 'Payment Verification Pending'}
                  </p>
                  <p className="mt-1 text-xs text-[#A5B4FC]">
                    {isRoman
                      ? 'Admin verification ke baad aapka assessment unlock ho jayega.'
                      : 'Your assessment unlocks after an admin verifies the payment.'}
                  </p>
                </div>
              ) : (
                <form onSubmit={(e) => void handleManualProofSubmit(e)} className="mt-4 space-y-3.5">
                  <div className="flex items-start gap-2.5 rounded-xl border border-amber-indigo-500/45 bg-amber-indigo-500/10 px-3.5 py-2.5 text-[11px] font-semibold text-amber-indigo-100">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-indigo-400" />
                    <span>
                      Alert: Edited ya fake payment screenshot upload karne par aapki report permanently block aur number blacklist kar diya jayega.
                    </span>
                  </div>

                  <p className="font-display text-xs font-bold uppercase tracking-wider text-[#CBD5E1]">
                    {isRoman
                      ? '2. Payment Proof Submit Karein'
                      : '2. Submit Payment Proof'}
                  </p>

                  {/* Field 1: Sender Mobile Number */}
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      {isRoman
                        ? 'Sender Mobile Number (03XXXXXXXXX — jis se payment bheji)'
                        : 'Sender Mobile Number (03XXXXXXXXX)'}{' '}
                      <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative mt-1.5">
                      <Smartphone className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                      <input
                        type="tel"
                        required
                        value={senderInput}
                        onChange={(e) => {
                          setSenderInput(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder="03001234567"
                        className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#050508] pl-9 pr-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Field 2: Transaction ID (TID) */}
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      {isRoman
                        ? 'Transaction ID / Reference # (10–14 characters TID)'
                        : 'Transaction ID (10–14 characters TID)'}{' '}
                      <span className="text-rose-400">*</span>
                    </label>
                    <div className="relative mt-1.5">
                      <Hash className="absolute left-3 top-3 h-4 w-4 text-[#818CF8]" />
                      <input
                        type="text"
                        required
                        value={transactionIdInput}
                        onChange={(e) => {
                          setTransactionIdInput(e.target.value);
                          if (formError) setFormError(null);
                        }}
                        placeholder="e.g. 94820194812"
                        className="h-10 w-full rounded-lg border border-white/[0.12] bg-[#050508] pl-9 pr-3 font-mono text-xs uppercase text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Field 3: Payment Screenshot Photo Upload */}
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      {isRoman
                        ? 'Payment Screenshot Upload Karein (JPG / PNG / WebP · Min 15 KB)'
                        : 'Upload Payment Screenshot (JPG / PNG / WebP · Min 15 KB)'}{' '}
                      <span className="text-rose-400">*</span>
                    </label>

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleScreenshotFile(e.target.files?.[0])}
                      className="sr-only"
                      id="sv-payment-screenshot-input"
                    />

                    {screenshotDataUrl ? (
                      <div className="mt-1.5 flex items-center gap-3 rounded-xl border border-[#818CF8]/45 bg-[#050508] p-3">
                        <img
                          src={screenshotDataUrl}
                          alt="Payment Screenshot Preview"
                          className="h-16 w-16 shrink-0 rounded-lg border border-white/[0.12] object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-[#A5B4FC]">
                            Screenshot Ready ✓
                          </p>
                          <p className="truncate font-mono text-[10px] text-[#94A3B8]">
                            {screenshotFileName}
                          </p>
                          <p className="font-mono text-[9px] text-[#94A3B8]/80">
                            SHA-256: {screenshotHash.slice(0, 14)}...
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="btn-prestige shrink-0 rounded-lg px-3 py-2 text-[11px] font-bold"
                        >
                          <span>Change Photo</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setIsDragActive(true);
                        }}
                        onDragLeave={() => setIsDragActive(false)}
                        onDrop={(e) => {
                          e.preventDefault();
                          setIsDragActive(false);
                          void handleScreenshotFile(e.dataTransfer.files?.[0]);
                        }}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            fileInputRef.current?.click();
                          }
                        }}
                        className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition-colors ${
                          isDragActive
                            ? 'border-[#818CF8] bg-[#818CF8]/10'
                            : 'border-[#818CF8]/40 bg-[#050508] hover:border-[#818CF8]/80'
                        }`}
                      >
                        {isHashingFile ? (
                          <>
                            <Loader2 className="h-6 w-6 animate-spin text-[#818CF8]" />
                            <p className="mt-2 text-xs font-semibold text-[#C7D2FE]">
                              Checking Anti-Fraud Fingerprint...
                            </p>
                          </>
                        ) : (
                          <>
                            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#818CF8]/35 bg-[#818CF8]/12 text-[#C7D2FE]">
                              <ImagePlus className="h-5 w-5" />
                            </div>
                            <p className="mt-2 text-xs font-bold text-white">
                              {isRoman
                                ? 'Payment Screenshot yahan tap ya drag karke upload karein'
                                : 'Tap or drag & drop payment screenshot here'}
                            </p>
                            <p className="mt-0.5 flex items-center gap-1 text-[10px] text-[#94A3B8]">
                              <Upload className="h-3 w-3 text-[#818CF8]" />
                              <span>JPG, PNG, WebP supported · SHA-256 Protected</span>
                            </p>
                          </>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Prominent Red Anti-Fraud Warning Banner */}
                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border-2 border-rose-500/70 bg-rose-500/15 px-3.5 py-3 text-xs font-bold text-rose-200 shadow-[0_0_24px_rgba(244,63,94,0.22)]"
                    >
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      <span>{formError}</span>
                    </div>
                  )}

                  {!selectedAccount && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-indigo-500/40 bg-amber-indigo-500/10 px-3.5 py-2.5 text-[11px] font-semibold text-[#C7D2FE]">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#818CF8]" />
                      <span>
                        {isRoman
                          ? 'Submit button tab tak band hai jab tak active payment account load na ho. Upar Refresh dabayein ya Help & Support se rabta karein.'
                          : 'The submit button stays disabled until an active payment account loads. Tap Refresh above or contact Help & Support.'}
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isHashingFile || !selectedAccount}
                    title={
                      !selectedAccount
                        ? 'No active payment account loaded'
                        : undefined
                    }
                    className="amber-cta no-border-anim flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3.5 text-xs sm:text-sm font-extrabold text-[#050508] disabled:opacity-50"
                  >
                    <ShieldCheck className="h-4 w-4 shrink-0" />
                    <span>
                      {isRoman
                        ? `PKR ${feePkr} Payment Proof Submit Karein & Continue Karein`
                        : `Submit PKR ${feePkr} Payment Proof & Continue`}
                    </span>
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Bottom Help & Support Strip */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
            <p className="text-[11px] text-[#94A3B8]">
              {isRoman
                ? 'Har TID aur Screenshot sirf ek dafa use ho sakta hai (SHA-256 Anti-Fraud System).'
                : 'Every TID & Screenshot is single-use verified via SHA-256 Anti-Fraud Protection.'}
            </p>
            <button
              type="button"
              onClick={() => onOpenSupport?.()}
              className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              <LifeBuoy className="h-3.5 w-3.5 text-[#818CF8]" />
              <span>Payment Help / Receipt Issue? Help &amp; Support</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};