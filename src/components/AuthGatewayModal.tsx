import React, { useEffect, useMemo, useState } from 'react';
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
  language: _language,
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
      setPassword('');
    }
  }, [isOpen, initialTab]);

  const usernameCheck = useMemo(
    () => checkUsernameAvailability(username),
    [username]
  );

  const phoneLiveCheck = useMemo(() => {
    if (!phone.trim()) return null;
    return validatePakistaniPhone(phone);
  }, [phone]);

  const emailLiveCheck = useMemo(() => {
    if (!email.trim()) return null;
    return validateOptionalEmail(email);
  }, [email]);

  if (!isOpen) return null;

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-gateway-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050508]/85 p-3 sm:p-6 backdrop-blur-md overflow-y-auto"
    >
      <div className="sv-surface-elevated beam-violet-gold beam-thick beam-slow relative my-auto w-full max-w-md overflow-hidden rounded-2xl shadow-[0_0_70px_rgba(139,92,246,0.2)]">
        {/* Top Luminous Bar */}
        <div className="relative z-10 h-1 w-full bg-gradient-to-r from-[#8B5CF6] via-[#FDE047] to-[#10B981]" />

        <div className="relative z-10 max-h-[90vh] overflow-y-auto p-5 sm:p-7">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <img
                src="/smart-vision-logo.png"
                alt="Smart Vision AI"
                className="mt-0.5 w-10 h-10 shrink-0 rounded-full object-cover border border-amber-400/50 shadow-[0_0_15px_rgba(245,158,11,0.35)]"
              />
              <div>
                <p className="font-mono text-[11px] font-bold text-[#6EE7B7]">
                  Smart Vision Private Vault
                </p>
                <h2
                  id="auth-gateway-title"
                  className="mt-0.5 font-display text-lg sm:text-xl font-extrabold text-white"
                >
                {activeTab === 'signup'
                  ? 'Create Your Free Account'
                  : 'Sign In to Your Account'}
              </h2>
              {pendingContextLabel && (
                <p className="mt-1 text-xs font-medium text-[#FEF08A]">
                  {pendingContextLabel}
                </p>
              )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close authentication modal"
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/[0.1] p-2 text-[#94A3B8] hover:text-white transition-colors shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* 100% Free Account Reassurance Badge */}
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-3.5 py-2.5 text-xs text-[#D1FAE5]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#6EE7B7]" />
            <p className="leading-relaxed">
              100% Free Account — Your first 4 questions are completely free, and all your Career &amp; Idea reports stay securely saved in your private Vault.
            </p>
          </div>

          {/* Tabs: Login vs Create Free Account */}
          <div className="mt-5 grid grid-cols-2 gap-1.5 rounded-xl border border-[#F59E0B]/25 bg-[#050508] p-1">
            <button
              type="button"
              onClick={() => handleSwitchTab('login')}
              className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-extrabold transition-all ${
                activeTab === 'login'
                  ? 'bg-gradient-to-r from-[#FEF08A] via-[#F59E0B] to-[#D97706] text-[#050508] shadow-[0_0_20px_rgba(245,158,11,0.28)]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => handleSwitchTab('signup')}
              className={`min-h-[44px] rounded-lg px-3 py-2 text-xs font-extrabold transition-all ${
                activeTab === 'signup'
                  ? 'bg-gradient-to-r from-[#8B5CF6] to-[#10B981] text-[#050508] shadow-[0_0_20px_rgba(139,92,246,0.28)]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              Create Free Account
            </button>
          </div>

          {/* Form */}
          <form onSubmit={(e) => void handleSubmit(e)} className="mt-4 space-y-3.5">
            {activeTab === 'signup' ? (
              <>
                {/* 1. Full Name */}
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Full Name
                  </label>
                  <div className="relative mt-1.5">
                    <User className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Ayesha Khan / Hamza Ali"
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-9 pr-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 2. City */}
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    City
                  </label>
                  <div className="relative mt-1.5">
                    <MapPin className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type="text"
                      required
                      maxLength={80}
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Wah Cantt"
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-9 pr-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                </div>

                {/* 3. 11-Digit Mobile Number (Pakistan) */}
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    11-Digit Mobile Number (Pakistan)
                  </label>
                  <div className="relative mt-1.5">
                    <Phone className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type="tel"
                      required
                      maxLength={12}
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="03001234567"
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-9 pr-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                  {phoneLiveCheck && !phoneLiveCheck.valid && (
                    <p className="mt-1 text-[11px] font-medium text-[#FDA4AF]">
                      {phoneLiveCheck.error}
                    </p>
                  )}
                </div>

                {/* 3. Email Address (Optional) */}
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Email Address (Optional)
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@gmail.com (optional)"
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-9 pr-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                  {emailLiveCheck && !emailLiveCheck.valid && (
                    <p className="mt-1 text-[11px] font-medium text-[#FDA4AF]">
                      {emailLiveCheck.error}
                    </p>
                  )}
                </div>

                {/* 4. Unique Username (Letters + Numbers) */}
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Unique Username (Letters + Numbers)
                  </label>
                  <div className="relative mt-1.5">
                    <AtSign className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type="text"
                      required
                      maxLength={20}
                      value={username}
                      onChange={(e) =>
                        setUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))
                      }
                      placeholder="e.g. hamza99 or ayesha_01"
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-9 pr-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#8B5CF6] focus:outline-none"
                    />
                  </div>
                  {usernameCheck.status !== 'empty' && (
                    <p
                      className={`mt-1 text-[11px] font-medium ${
                        usernameCheck.status === 'available'
                          ? 'text-[#6EE7B7]'
                          : usernameCheck.status === 'taken'
                          ? 'text-[#FDA4AF]'
                          : 'text-[#FEF08A]'
                      }`}
                    >
                      {usernameCheck.message}
                    </p>
                  )}
                </div>

                {/* 5. Password */}
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Password (minimum 6 characters)
                  </label>
                  <div className="relative mt-1.5">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-9 pr-10 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#8B5CF6] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-3 text-[#94A3B8] hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Login: 3-Way Identifier */}
                <div>
                  <label className="block text-xs font-medium text-[#CBD5E1]">
                    Username, 11-Digit Mobile Number, or Email
                  </label>
                  <div className="relative mt-1.5">
                    <User className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type="text"
                      required
                      value={loginIdentifier}
                      onChange={(e) => setLoginIdentifier(e.target.value)}
                      placeholder="e.g. hamza99, 03001234567, or name@email.com"
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-9 pr-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#F59E0B] focus:outline-none"
                    />
                  </div>
                </div>

                {/* Login: Password + Forgot Password? */}
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotBox((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#FEF08A] hover:underline"
                    >
                      <HelpCircle className="h-3 w-3" />
                      <span>Forgot Password?</span>
                    </button>
                  </div>
                  <div className="relative mt-1.5">
                    <Lock className="absolute left-3 top-3 h-4 w-4 text-[#94A3B8]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 w-full rounded-xl border border-white/[0.12] bg-[#050508] pl-9 pr-10 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#F59E0B] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-3 text-[#94A3B8] hover:text-white"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {/* Inline Help & Support Password Recovery Box */}
                {showForgotBox && (
                  <div className="rounded-xl border border-[#2563EB]/40 bg-[#2563EB]/10 p-3.5 text-xs text-[#E2E8F0]">
                    <p className="font-semibold text-white">
                      Need help recovering your password?
                    </p>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#CBD5E1]">
                      Send your Username or 11-digit Mobile Number via our Help &amp; Support Center and our team will help restore your account access.
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenSupport?.()}
                      className="mt-2.5 min-h-[40px] inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#2563EB] to-[#F59E0B] px-3 py-2 text-[11px] font-bold text-white hover:opacity-95 transition-opacity"
                    >
                      <LifeBuoy className="h-3.5 w-3.5" />
                      <span>Open Help &amp; Support Center →</span>
                    </button>
                  </div>
                )}
              </>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-[#F43F5E]/45 bg-[#F43F5E]/12 px-3.5 py-2.5 text-xs text-[#FECDD3]">
                <p>{errorMsg}</p>
                {duplicateHint && (
                  <button
                    type="button"
                    onClick={() => handleSwitchTab('login')}
                    className="mt-1.5 font-bold text-[#FEF08A] underline hover:text-white"
                  >
                    Switch to Login Tab →
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="amber-cta flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl py-3 text-xs sm:text-sm font-extrabold disabled:opacity-60"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>
                    {activeTab === 'signup'
                      ? 'Create Free Account & Continue'
                      : 'Sign In & Open Vault'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
