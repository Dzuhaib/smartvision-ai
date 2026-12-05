import React, { useState } from 'react';
import {
  Download,
  FolderLock,
  LogIn,
  LogOut,
  Share,
  X,
} from 'lucide-react';
import { AppStage, Language } from '../types/career';
import { UI_COPY, extractFirstName } from '../data/careerData';
import { UserAccount } from '../services/userVaultStore';
import { AuthModalTab } from './AuthGatewayModal';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface NavbarProps {
  language: Language;
  onToggleLanguage: (lang: Language) => void;
  stage: AppStage;
  onNavigateStage: (stage: AppStage, scrollToReviews?: boolean) => void;
  currentUser: UserAccount | null;
  savedReportsCount: number;
  onOpenAuth: (tab?: AuthModalTab) => void;
  onOpenVault: () => void;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  language,
  onToggleLanguage,
  stage,
  onNavigateStage,
  currentUser,
  savedReportsCount,
  onOpenAuth,
  onOpenVault,
  onLogout,
}) => {
  const copy = UI_COPY[language].nav;
  const userFirstName = currentUser
    ? extractFirstName(currentUser.fullName)
    : '';
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const canShowInstall = !isInstalled && (isInstallable || isIOS);

  const handleInstallClick = () => {
    if (isInstallable) {
      void install();
      return;
    }
    if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <header className="no-print sticky top-0 z-40 w-full bg-[#050508]/95 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.8)]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigateStage('landing')}
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FDE047] rounded-lg"
          >
            <img
              src="/smart-vision-logo.png"
              alt="Smart Vision AI"
              className="w-9 h-9 sm:w-10 sm:h-10 shrink-0 rounded-full object-cover border border-amber-400/50 shadow-[0_0_15px_rgba(245,158,11,0.35)]"
            />
            <span className="whitespace-nowrap font-display text-sm sm:text-base lg:text-lg font-extrabold tracking-tight text-[#F8FAFC]">
              Smart Vision <span className="text-grad-gold">AI</span>
              <span className="hidden sm:inline text-grad-gold"> Counselor</span>
            </span>
          </button>

          {/* Zone 2: Clean Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[#CBD5E1]">
            <button
              type="button"
              onClick={() => onNavigateStage('landing')}
              className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors hover:text-[#F8FAFC] ${
                stage === 'landing'
                  ? 'text-[#FEF08A] underline decoration-[#F59E0B] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              {copy.home}
            </button>
            <button
              type="button"
              onClick={() => onNavigateStage('chat')}
              className={`min-h-[44px] whitespace-nowrap shrink-0 transition-colors hover:text-[#F8FAFC] ${
                stage === 'chat'
                  ? 'text-[#C4B5FD] underline decoration-[#8B5CF6] decoration-2 underline-offset-8'
                  : ''
              }`}
            >
              {copy.counselor}
            </button>
            <button
              type="button"
              onClick={() => onNavigateStage('landing', true)}
              className="min-h-[44px] whitespace-nowrap shrink-0 transition-colors hover:text-[#6EE7B7]"
            >
              {copy.courses}
            </button>
          </nav>

          {/* Zone 3: Language Switcher + Account / Vault + Primary Action */}
          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <div
              role="group"
              aria-label="Language switcher"
              className="beam-gold-black beam-med no-border-anim flex items-center rounded-xl bg-[#0C0B14] p-1"
            >
              <button
                type="button"
                onClick={() => onToggleLanguage('roman')}
                className={`relative z-10 min-h-[34px] rounded-lg px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  language === 'roman'
                    ? 'bg-gradient-to-r from-[#FEF08A] via-[#F59E0B] to-[#B45309] text-[#050508] shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                Roman Urdu
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`relative z-10 min-h-[34px] rounded-lg px-2 sm:px-2.5 py-1 text-[11px] sm:text-xs font-extrabold whitespace-nowrap shrink-0 transition-colors ${
                  language === 'en'
                    ? 'bg-gradient-to-r from-[#FEF08A] via-[#F59E0B] to-[#B45309] text-[#050508] shadow-[0_0_12px_rgba(245,158,11,0.35)]'
                    : 'text-[#CBD5E1] hover:text-white'
                }`}
              >
                English
              </button>
            </div>

            {currentUser ? (
              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="beam-jade-gold beam-fast no-border-anim min-h-[44px] inline-flex items-center gap-1.5 rounded-xl bg-[#050508] px-3 py-2 text-xs font-bold text-[#6EE7B7] hover:bg-[#0C0B14] transition-colors whitespace-nowrap shrink-0"
                >
                  <FolderLock className="h-3.5 w-3.5 text-[#10B981]" />
                  <span>{userFirstName} · My Vault</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title={language === 'roman' ? 'Logout Karein' : 'Logout'}
                  className="btn-prestige no-border-anim min-h-[44px] inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs font-semibold whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="btn-prestige no-border-anim hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold whitespace-nowrap shrink-0"
              >
                <LogIn className="h-3.5 w-3.5 text-[#FDE047]" />
                <span>Login / My Vault</span>
              </button>
            )}

            {canShowInstall && (
              <button
                type="button"
                onClick={handleInstallClick}
                title={
                  language === 'roman'
                    ? 'Desktop ya Mobile par App Install Karein'
                    : 'Install Smart Vision App'
                }
                className="btn-prestige no-border-anim hidden sm:inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#8B5CF6]/45 bg-[#0C0B14] px-3 py-2 text-xs font-bold text-[#C4B5FD] hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5 text-[#8B5CF6]" />
                <span>Install App</span>
              </button>
            )}

          </div>
        </div>

        {/* Compact Mobile Mode Strip */}
        <div className="flex lg:hidden items-center gap-2 border-t border-white/[0.08] bg-[#050508]/95 px-3 py-1.5 text-xs">
          <div className="flex min-w-0 flex-1 items-center gap-3 overflow-x-auto no-scrollbar">
            <button
              type="button"
              onClick={() => onNavigateStage('landing')}
              className={`min-h-[38px] whitespace-nowrap shrink-0 py-1 ${
                stage === 'landing' ? 'text-[#FDE047] font-bold' : 'text-[#CBD5E1]'
              }`}
            >
              {copy.home}
            </button>
            <button
              type="button"
              onClick={() => onNavigateStage('chat')}
              className={`min-h-[38px] whitespace-nowrap shrink-0 py-1 ${
                stage === 'chat' ? 'text-[#C4B5FD] font-bold' : 'text-[#CBD5E1]'
              }`}
            >
              {copy.counselor}
            </button>
            <button
              type="button"
              onClick={() => onNavigateStage('landing', true)}
              className="min-h-[38px] whitespace-nowrap shrink-0 py-1 text-[#CBD5E1]"
            >
              {copy.courses}
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="beam-jade-gold beam-fast no-border-anim sm:hidden min-h-[36px] inline-flex items-center gap-1 rounded-lg bg-[#050508] px-2.5 py-1 text-[11px] font-bold text-[#6EE7B7] whitespace-nowrap"
                >
                  <FolderLock className="h-3 w-3 text-[#10B981]" />
                  <span>My Vault</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Logout"
                  className="no-border-anim sm:hidden min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg border border-white/[0.12] bg-[#0C0B14] p-1 text-[#CBD5E1]"
                >
                  <LogOut className="h-3 w-3" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('login')}
                className="btn-prestige no-border-anim sm:hidden min-h-[36px] rounded-lg px-2.5 py-1 text-[11px] font-bold whitespace-nowrap"
              >
                <span>Login</span>
              </button>
            )}
            {canShowInstall && (
              <button
                type="button"
                onClick={handleInstallClick}
                aria-label="Install App"
                className="btn-prestige no-border-anim sm:hidden min-h-[36px] inline-flex items-center gap-1 rounded-lg border border-[#8B5CF6]/45 bg-[#0C0B14] px-2 py-1 text-[11px] font-bold text-[#C4B5FD] whitespace-nowrap shrink-0"
              >
                <Download className="h-3 w-3" />
                <span>Install App</span>
              </button>
            )}
          </div>
        </div>

        {/* Thick 2px Multi-Color Spectrum Bottom Accent Strip */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-[#F59E0B] via-[#8B5CF6] via-[#10B981] via-[#F43F5E] to-[#FEF08A] opacity-85"
        />
      </header>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050508]/90 p-4 backdrop-blur-md"
        >
          <div className="sv-surface-card beam-prism-8 beam-thick beam-med w-full max-w-sm overflow-hidden rounded-2xl shadow-[0_0_50px_rgba(139,92,246,0.24)]">
            <div className="h-1 w-full bg-gradient-to-r from-[#FDE047] via-[#8B5CF6] via-[#10B981] to-[#F43F5E]" />
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-bold text-grad-jade">
                    iPhone &amp; iPad App Install
                  </p>
                  <h3
                    id="ios-install-title"
                    className="mt-1 font-display text-base font-extrabold text-[#F8FAFC]"
                  >
                    Install Smart Vision on Home Screen
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="no-border-anim min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/[0.12] bg-[#050508] p-1.5 text-[#CBD5E1] hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-xs text-[#CBD5E1]">
                <li className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#050508] p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#10B981]/15 font-mono text-[11px] font-bold text-[#6EE7B7]">
                    1
                  </span>
                  <span className="flex items-center gap-1.5">
                    Tap the <Share className="inline h-3.5 w-3.5 text-[#10B981]" />{' '}
                    <strong className="text-white">Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#050508] p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F59E0B]/15 font-mono text-[11px] font-bold text-[#FEF08A]">
                    2
                  </span>
                  <span>
                    Scroll down and select{' '}
                    <strong className="text-white">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-[#050508] p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#8B5CF6]/15 font-mono text-[11px] font-bold text-[#C4B5FD]">
                    3
                  </span>
                  <span>
                    Tap <strong className="text-white">Add</strong> to launch Smart Vision like a native app.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="amber-cta no-border-anim mt-4 min-h-[44px] w-full rounded-xl py-2.5 text-xs font-extrabold text-[#050508]"
              >
                <span>Got It</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
