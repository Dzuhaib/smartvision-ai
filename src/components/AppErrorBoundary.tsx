import React from 'react';
import { RefreshCw } from 'lucide-react';

interface AppErrorBoundaryState {
  hasError: boolean;
}

export class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  AppErrorBoundaryState
> {
  public state: AppErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error): void {
    console.error('[SmartVision Recovery]', error?.message || 'Unexpected UI error');
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleResetAndRecover = () => {
    try {
      window.localStorage.removeItem('smart_learning_ai_career_v2');
    } catch {
      // ignore storage errors
    }
    window.location.assign('/');
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090D16] text-[#F8FAFC] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#818CF8]/35 bg-[#0C0B14] p-6 sm:p-8 text-center shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
            <img
              src="/smart-vision-logo.png"
              alt="Smart Vision AI"
              className="mx-auto w-14 h-14 rounded-full object-cover border border-amber-indigo-400/50 shadow-[0_0_15px_rgba(129,140,248,0.35)]"
            />
            <h1 className="mt-4 font-display text-xl font-extrabold text-white">
              Smart Vision Recovery Mode
            </h1>
            <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
              A temporary network or browser glitch interrupted this screen. Your saved Vault reports remain protected — tap below to restore safely.
            </p>
            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={this.handleReload}
                className="amber-cta no-border-anim inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold text-[#050508]"
              >
                <RefreshCw className="h-4 w-4" />
                <span>Reload Page</span>
              </button>
              <button
                type="button"
                onClick={this.handleResetAndRecover}
                className="btn-prestige no-border-anim inline-flex items-center justify-center rounded-xl px-4 py-3 text-xs font-bold text-[#E2E8F0]"
              >
                <span>Return to Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
