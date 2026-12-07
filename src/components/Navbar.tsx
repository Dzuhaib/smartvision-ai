import React, { useState } from 'react';
import {
  ArrowRight,
  Download,
  FolderLock,
  Languages,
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

  void savedReportsCount;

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
      {stage === 'landing' && (
        <div className="hidden border-b border-indigo-100 bg-indigo-50 sm:block">
          <div className="mx-auto flex max-w-7xl items-center justify-center gap-2 px-4 py-2 text-xs text-indigo-700 lg:px-8">
            <span className="rounded-full bg-indigo-600 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              New
            </span>
            <span className="font-medium">
              AI Career &amp; Idea Diagnostic Lab — lifetime access from PKR 99
            </span>
            <button
              type="button"
              onClick={() => onOpenAuth('signup')}
              className="inline-flex items-center gap-0.5 font-semibold text-indigo-700 hover:underline"
            >
              Get started
              <ArrowRight className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}

      <div className="no-print sticky top-0 z-40 px-3 pt-3 sm:px-4">
        <header className="mx-auto w-full max-w-7xl overflow-hidden rounded-2xl border border-white/10 bg-[#0C0B14]/80 shadow-lg shadow-black/40 backdrop-blur-xl">
          <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigateStage('landing')}
            className="flex min-h-[44px] min-w-0 items-center gap-2.5 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <img
              src="/smart-vision-logo.png"
              alt="Smart Vision AI"
              className="h-8 w-8 shrink-0 rounded-lg object-cover"
            />
            <span className="whitespace-nowrap font-display text-[15px] font-bold tracking-tight text-slate-900 lg:text-base">
              Smart Vision <span className="text-indigo-600">AI</span>
            </span>
          </button>

          {/* Center nav */}
          <nav className="hidden items-center gap-8 text-sm font-medium lg:flex">
            <button
              type="button"
              onClick={() => onNavigateStage('landing')}
              className={`min-h-[44px] transition-colors hover:text-slate-900 ${
                stage === 'landing'
                  ? 'text-slate-900 underline decoration-indigo-600 decoration-2 underline-offset-8'
                  : 'text-slate-600'
              }`}
            >
              {copy.home}
            </button>
            <button
              type="button"
              onClick={() => onNavigateStage('chat')}
              className={`min-h-[44px] transition-colors hover:text-slate-900 ${
                stage === 'chat'
                  ? 'text-slate-900 underline decoration-indigo-600 decoration-2 underline-offset-8'
                  : 'text-slate-600'
              }`}
            >
              {copy.counselor}
            </button>
            <button
              type="button"
              onClick={() => onNavigateStage('landing', true)}
              className="min-h-[44px] text-slate-600 transition-colors hover:text-slate-900"
            >
              {copy.courses}
            </button>
          </nav>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div
              role="group"
              aria-label="Language switcher"
              className="hidden items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.06] p-0.5 shadow-sm backdrop-blur sm:flex"
            >
              <span className="pl-2 pr-1 text-slate-400" aria-hidden="true">
                <Languages className="h-3.5 w-3.5" />
              </span>
              <button
                type="button"
                onClick={() => onToggleLanguage('roman')}
                className={`min-h-[30px] shrink-0 whitespace-nowrap rounded-full px-3 text-[11px] font-semibold transition-colors ${
                  language === 'roman'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                Roman Urdu
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`min-h-[30px] shrink-0 whitespace-nowrap rounded-full px-3 text-[11px] font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                English
              </button>
            </div>

            {currentUser ? (
              <div className="hidden items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
                >
                  <FolderLock className="h-3.5 w-3.5 text-indigo-600" />
                  <span>{userFirstName} · My Vault</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  title={language === 'roman' ? 'Logout Karein' : 'Logout'}
                  className="inline-flex min-h-[44px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 transition-colors hover:text-slate-900"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </div>
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  <span>{language === 'roman' ? 'Sign In' : 'Sign In'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="inline-flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                >
                  <span>{language === 'roman' ? 'Free Start Karein' : 'Get Started'}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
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
                className="hidden min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 lg:inline-flex"
              >
                <Download className="h-3.5 w-3.5 text-indigo-600" />
                <span>Install</span>
              </button>
            )}
          </div>
        </div>

        {/* Mobile nav strip */}
        <div className="flex items-center gap-2 border-t border-slate-200 px-4 py-1.5 text-xs lg:hidden">
          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            <button
              type="button"
              onClick={() => onNavigateStage('landing')}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 ${
                stage === 'landing' ? 'font-semibold text-slate-900' : 'text-slate-500'
              }`}
            >
              {copy.home}
            </button>
            <button
              type="button"
              onClick={() => onNavigateStage('chat')}
              className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 ${
                stage === 'chat' ? 'font-semibold text-slate-900' : 'text-slate-500'
              }`}
            >
              {copy.counselor}
            </button>
            <button
              type="button"
              onClick={() => onNavigateStage('landing', true)}
              className="min-h-[38px] shrink-0 whitespace-nowrap rounded-md px-2.5 py-1 text-slate-500"
            >
              {copy.courses}
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <div
              role="group"
              aria-label="Language switcher"
              className="flex items-center gap-0.5 rounded-full border border-white/10 bg-white/[0.06] p-0.5 shadow-sm sm:hidden"
            >
              <span className="pl-1.5 pr-0.5 text-slate-400" aria-hidden="true">
                <Languages className="h-3 w-3" />
              </span>
              <button
                type="button"
                onClick={() => onToggleLanguage('roman')}
                className={`min-h-[28px] rounded-full px-2 text-[10px] font-semibold transition-colors ${
                  language === 'roman'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                RU
              </button>
              <button
                type="button"
                onClick={() => onToggleLanguage('en')}
                className={`min-h-[28px] rounded-full px-2 text-[10px] font-semibold transition-colors ${
                  language === 'en'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                EN
              </button>
            </div>

            {currentUser ? (
              <>
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="inline-flex min-h-[36px] items-center gap-1 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 sm:hidden"
                >
                  <FolderLock className="h-3 w-3 text-indigo-600" />
                  <span>Vault</span>
                </button>
                <button
                  type="button"
                  onClick={onLogout}
                  aria-label="Logout"
                  className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 bg-white p-1 text-slate-500 sm:hidden"
                >
                  <LogOut className="h-3 w-3" />
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="min-h-[36px] whitespace-nowrap rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-semibold text-white sm:hidden"
              >
                <span>Get Started</span>
              </button>
            )}
          </div>
        </div>
        </header>
      </div>

      {showIOSGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-install-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="h-1 w-full bg-indigo-600" />
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[11px] font-semibold text-indigo-600">
                    iPhone &amp; iPad App Install
                  </p>
                  <h3
                    id="ios-install-title"
                    className="mt-1 font-display text-base font-bold text-slate-900"
                  >
                    Install Smart Vision on Home Screen
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close install instructions"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-slate-900"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <ol className="mt-4 space-y-2.5 text-xs text-slate-600">
                <li className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 font-mono text-[11px] font-bold text-indigo-600">
                    1
                  </span>
                  <span className="flex items-center gap-1.5">
                    Tap the <Share className="inline h-3.5 w-3.5 text-indigo-600" />{' '}
                    <strong className="text-slate-900">Share</strong> button in Safari.
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 font-mono text-[11px] font-bold text-indigo-600">
                    2
                  </span>
                  <span>
                    Scroll down and select{' '}
                    <strong className="text-slate-900">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-50 font-mono text-[11px] font-bold text-indigo-600">
                    3
                  </span>
                  <span>
                    Tap <strong className="text-slate-900">Add</strong> to launch Smart Vision like a native app.
                  </span>
                </li>
              </ol>

              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-4 min-h-[44px] w-full rounded-lg bg-indigo-600 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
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
