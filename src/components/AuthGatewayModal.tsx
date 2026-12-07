import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  AtSign,
  Eye,
  EyeOff,
  HelpCircle,
  LifeBuoy,
  Loader2,
  Lock,
  MapPin,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { Language } from '../types/career';
import {
  UserAccount,
  checkUsernameAvailability,
  userVaultStore,
  validateOptionalEmail,
  validatePakistaniPhone,
} from '../services/userVaultStore';
import {
  sanitizeEmailInput,
  sanitizeNameInput,
  sanitizePhoneInput,
  sanitizeTextInput,
  sanitizeUsernameInput,
} from '../utils/inputSanitizer';

export type AuthModalTab = 'login' | 'signup';

interface AuthGatewayModalProps {
  isOpen: boolean;
  initialTab?: AuthModalTab;
  language: Language;
  pendingContextLabel?: string;
  whatsappSupportNumber?: string;
  onClose: () => void;
  onAuthSuccess: (user: UserAccount, authAction: AuthModalTab) => void;
  onOpenSupport?: () => void;
}

export const AuthGatewayModal: React.FC<AuthGatewayModalProps> = ({
  isOpen,
  initialTab = 'signup',
  language,
  pendingContextLabel,
  whatsappSupportNumber: _whatsappSupportNumber,
  onClose,
  onAuthSuccess,
  onOpenSupport,
}) => {
  const [activeTab, setActiveTab] = useState<AuthModalTab>(initialTab);

  // Signup fields
  const [fullName, setFullName] = useState('');
  const [city, setCity] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');

  // Login identifier field (Username, 11-Digit Mobile, or Email)
  const [loginIdentifier, setLoginIdentifier] = useState('');

  // Shared password & UI state
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotBox, setShowForgotBox] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [duplicateHint, setDuplicateHint] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setErrorMsg(null);
      setDuplicateHint(false);
      setShowForgotBox(false);
      setShowPassword(false);
      setPassword('');
    }
  }, [isOpen, initialTab]);

  // Escape to close + lock background scroll while the modal is open.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCloseRef.current();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  const usernameCheck = useMemo(
    () => checkUsernameAvailability(username),
    [username]
  );

  const cardRef = useRef<HTMLDivElement | null>(null);

  // Move focus into the dialog, trap Tab, and restore focus on close.
  useEffect(() => {
    if (!isOpen) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    const focusTimer = window.setTimeout(() => cardRef.current?.focus(), 0);

    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const node = cardRef.current;
      if (!node) return;
      const focusables = Array.from(
        node.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement;
      if (event.shiftKey && (active === first || active === node)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleTab);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleTab);
      previouslyFocused?.focus?.();
    };
  }, [isOpen]);

  const phoneLiveCheck = useMemo(() => {
    if (!phone.trim()) return null;
    return validatePakistaniPhone(phone);
  }, [phone]);

  const emailLiveCheck = useMemo(() => {
    if (!email.trim()) return null;
    return validateOptionalEmail(email);
  }, [email]);

  if (!isOpen) return null;

  const isRoman = language === 'roman';

  const handleSwitchTab = (tab: AuthModalTab) => {
    setActiveTab(tab);
    setErrorMsg(null);
    setDuplicateHint(false);
    setShowForgotBox(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setDuplicateHint(false);
    setIsSubmitting(true);

    try {
      if (activeTab === 'signup') {
        const res = await userVaultStore.registerUser({
          fullName: sanitizeNameInput(fullName),
          city: sanitizeTextInput(city, 80),
          phoneRaw: sanitizePhoneInput(phone),
          emailRaw: sanitizeEmailInput(email),
          usernameRaw: sanitizeUsernameInput(username),
          password,
        });
        if (!res.success) {
          setErrorMsg(res.error);
          if (
            res.errorCode === 'DUPLICATE_ACCOUNT' &&
            (res.duplicateField === 'phone' || res.duplicateField === 'email')
          ) {
            setDuplicateHint(true);
          }
          setIsSubmitting(false);
          return;
        }
        setIsSubmitting(false);
        onAuthSuccess(res.user, 'signup');
        return;
      }

      const res = await userVaultStore.loginUser(
        sanitizeTextInput(loginIdentifier, 120),
        password
      );
      if (!res.success) {
        setErrorMsg(res.error);
        setIsSubmitting(false);
        return;
      }
      setIsSubmitting(false);
      onAuthSuccess(res.user, 'login');
    } catch {
      setErrorMsg('Something went wrong — please try again.');
      setIsSubmitting(false);
    }
  };

  const labelClass = 'block text-xs font-semibold text-[#CBD5E1]';
  const inputBase =
    'min-h-[48px] w-full rounded-xl border border-white/10 bg-[#050508] pl-10 text-base text-white placeholder-slate-500 transition-colors focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 sm:text-sm';
  const inputClass = `${inputBase} pr-3`;
  const inputClassPassword = `${inputBase} pr-11`;
  const iconClass = 'pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-gateway-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#050508]/85 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div
        ref={cardRef}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="sv-surface-elevated relative my-auto w-full max-w-lg overflow-hidden rounded-2xl border border-white/10 shadow-2xl shadow-black/50 focus:outline-none sm:max-w-xl"
      >
        {/* Top brand accent */}
        <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-[#6366F1] to-emerald-indigo-400" />

        <div className="max-h-[92vh] overflow-y-auto overscroll-contain p-5 sm:p-7">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <img
                src="/smart-vision-logo.png"
                alt="Smart Vision AI"
                className="mt-0.5 h-11 w-11 shrink-0 rounded-full border border-amber-indigo-400/40 object-cover"
              />
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-indigo-300">
                  Smart Vision Private Vault
                </p>
                <h2
                  id="auth-gateway-title"
                  className="mt-1 font-display text-xl font-extrabold text-white sm:text-2xl"
                >
                  {activeTab === 'signup'
                    ? isRoman
                      ? 'Apna Muft Account Banayein'
                      : 'Create Your Free Account'
                    : isRoman
                      ? 'Wapas Khush Aamdeed'
                      : 'Welcome Back'}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                  {activeTab === 'signup'
                    ? isRoman
                      ? 'Pehle 4 sawal bilkul muft — koi card nahi chahiye.'
                      : 'Your first 4 questions are free — no card required.'
                    : isRoman
                      ? 'Apna career blueprint continue karne ke liye sign in karein.'
                      : 'Sign in to continue your career blueprint.'}
                </p>
                {pendingContextLabel && (
                  <p className="mt-1 text-xs font-medium text-amber-indigo-300">
                    {pendingContextLabel}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication modal"
              className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg border border-white/10 text-slate-400 transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Free account reassurance */}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-indigo-400/25 bg-emerald-indigo-400/10 px-3.5 py-2.5 text-xs text-emerald-indigo-100">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-indigo-300" />
            <p className="leading-relaxed">
              {isRoman
                ? '100% muft account — pehle 4 sawal free, aur tamam reports aap ke private Vault mein mehfooz.'
                : '100% free account — your first 4 questions are on us, and every report stays saved in your private Vault.'}
            </p>
          </div>

          {/* Tabs */}
          <div
            role="group"
            aria-label="Authentication mode"
            className="mt-5 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-[#050508] p-1"
          >
            <button
              type="button"
              aria-pressed={activeTab === 'login'}
              onClick={() => handleSwitchTab('login')}
              className={`min-h-[44px] rounded-lg px-3 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
                activeTab === 'login'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              aria-pressed={activeTab === 'signup'}
              onClick={() => handleSwitchTab('signup')}
              className={`min-h-[44px] rounded-lg px-3 text-xs font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
                activeTab === 'signup'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {isRoman ? 'Muft Account' : 'Create Free Account'}
            </button>
          </div>

          {/* Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-4">
            {activeTab === 'signup' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* 1. Full Name */}
                <div>
                  <label htmlFor="auth-fullname" className={labelClass}>
                    Full Name
                  </label>
                  <div className="relative mt-1.5">
                    <User className={iconClass} />
                    <input
                      id="auth-fullname"
                      type="text"
                      required
                      minLength={2}
                      autoComplete="name"
                      autoCapitalize="words"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ayesha Khan"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* 2. City */}
                <div>
                  <label htmlFor="auth-city" className={labelClass}>
                    City
                  </label>
                  <div className="relative mt-1.5">
                    <MapPin className={iconClass} />
                    <input
                      id="auth-city"
                      type="text"
                      required
                      maxLength={80}
                      autoComplete="address-level2"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Wah Cantt"
                      className={inputClass}
                    />
                  </div>
                </div>

                {/* 3. Mobile Number */}
                <div>
                  <label htmlFor="auth-phone" className={labelClass}>
                    11-Digit Mobile Number
                  </label>
                  <div className="relative mt-1.5">
                    <Phone className={iconClass} />
                    <input
                      id="auth-phone"
                      type="tel"
                      inputMode="tel"
                      required
                      maxLength={12}
                      autoComplete="tel"
                      aria-invalid={phoneLiveCheck && !phoneLiveCheck.valid ? true : undefined}
                      aria-describedby={
                        phoneLiveCheck && !phoneLiveCheck.valid ? 'auth-phone-error' : undefined
                      }
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="03001234567"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  {phoneLiveCheck && !phoneLiveCheck.valid && (
                    <p id="auth-phone-error" className="mt-1 text-[11px] font-medium text-rose-300">
                      {phoneLiveCheck.error}
                    </p>
                  )}
                </div>

                {/* 4. Email (optional) */}
                <div>
                  <label htmlFor="auth-email" className={labelClass}>
                    Email <span className="font-normal text-slate-500">(optional)</span>
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className={iconClass} />
                    <input
                      id="auth-email"
                      type="email"
                      inputMode="email"
                      autoComplete="email"
                      aria-invalid={emailLiveCheck && !emailLiveCheck.valid ? true : undefined}
                      aria-describedby={
                        emailLiveCheck && !emailLiveCheck.valid ? 'auth-email-error' : undefined
                      }
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  {emailLiveCheck && !emailLiveCheck.valid && (
                    <p id="auth-email-error" className="mt-1 text-[11px] font-medium text-rose-300">
                      {emailLiveCheck.error}
                    </p>
                  )}
                </div>

                {/* 5. Username */}
                <div>
                  <label htmlFor="auth-username" className={labelClass}>
                    Unique Username
                  </label>
                  <div className="relative mt-1.5">
                    <AtSign className={iconClass} />
                    <input
                      id="auth-username"
                      type="text"
                      required
                      maxLength={20}
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      aria-describedby={
                        usernameCheck.status !== 'empty' ? 'auth-username-status' : undefined
                      }
                      value={username}
                      onChange={(e) =>
                        setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))
                      }
                      placeholder="e.g. hamza99"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  {usernameCheck.status !== 'empty' && (
                    <p
                      id="auth-username-status"
                      aria-live="polite"
                      className={`mt-1 text-[11px] font-medium ${
                        usernameCheck.status === 'available'
                          ? 'text-emerald-indigo-300'
                          : usernameCheck.status === 'taken'
                            ? 'text-rose-300'
                            : 'text-amber-indigo-300'
                      }`}
                    >
                      {usernameCheck.message}
                    </p>
                  )}
                </div>

                {/* 6. Password */}
                <div>
                  <label htmlFor="auth-password" className={labelClass}>
                    Password
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className={iconClass} />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className={inputClassPassword}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  <p className="mt-1 text-[11px] text-slate-500">Use at least 6 characters.</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Login: 3-way identifier */}
                <div>
                  <label htmlFor="auth-login-id" className={labelClass}>
                    Username, Mobile Number, or Email
                  </label>
                  <div className="relative mt-1.5">
                    <User className={iconClass} />
                    <input
                      id="auth-login-id"
                      type="text"
                      required
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="e.g. hamza99, 03001234567, or name@email.com"
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                </div>

                {/* Login: password + forgot */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="auth-login-password" className={labelClass}>
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotBox((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-300 transition-colors hover:text-indigo-200"
                    >
                      <HelpCircle className="h-3 w-3" />
                      <span>Forgot password?</span>
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <Lock className={iconClass} />
                    <input
                      id="auth-login-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Your password"
                      className={inputClassPassword}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      aria-pressed={showPassword}
                      className="absolute right-2 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {showForgotBox && (
                  <div className="rounded-xl border border-indigo-400/25 bg-indigo-500/10 p-3.5 text-xs text-slate-200">
                    <p className="font-semibold text-white">
                      Need help recovering your password?
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">
                      Send your username or 11-digit mobile number via our Help &amp;
                      Support Center and our team will help restore access.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenSupport?.();
                      }}
                      className="mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-[11px] font-bold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
                    >
                      <LifeBuoy className="h-3.5 w-3.5" />
                      <span>Open Help &amp; Support Center →</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-100"
              >
                <p>{errorMsg}</p>
                {duplicateHint && (
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('login')}
                    className="mt-1.5 font-bold text-amber-indigo-300 underline underline-offset-2 hover:text-white"
                  >
                    Switch to Login →
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex min-h-[50px] w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white transition-colors hover:bg-indigo-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0C0B14] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>
                    {activeTab === 'signup'
                      ? isRoman
                        ? 'Muft Account Banayein aur Continue Karein'
                        : 'Create Free Account & Continue'
                      : isRoman
                        ? 'Sign In Karein aur Vault Kholein'
                        : 'Sign In & Open Vault'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
              <Lock className="h-3 w-3 text-emerald-indigo-300" />
              {isRoman
                ? 'Secure login · Aap ka data private rehta hai'
                : 'Secure sign-in · Your data stays private'}
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};
