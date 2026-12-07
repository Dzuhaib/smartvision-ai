import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  Briefcase,
  Check,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  LifeBuoy,
  Lightbulb,
  Lock,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { CounselorMode, Language } from '../types/career';
import { UI_COPY } from '../data/careerData';
import { telemetryStore } from '../services/telemetryStore';
import { VerifiedReviewsSection } from './VerifiedReviewsSection';
import { SpeakingAvatar } from './counselor/SpeakingAvatar';

interface HeroLandingProps {
  language: Language;
  selectedMode: CounselorMode;
  consultationFeePkr: number;
  onSelectMode: (mode: CounselorMode) => void;
  onStartCheckup: (mode?: CounselorMode) => void;
  onOpenSupport?: () => void;
}

/* ------------------------------------------------------------------ */
/* Presentational visual helpers (UI only, no logic)                    */
/* ------------------------------------------------------------------ */

const Ring: React.FC<{ value: number; size?: number; stroke?: number }> = ({
  value,
  size = 72,
  stroke = 8,
}) => {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - value / 100);
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <svg
        width={size + 12}
        height={size + 12}
        className="sv-spin-slow absolute"
        style={{ left: -6, top: -6 }}
        aria-hidden="true"
      >
        <circle
          cx={(size + 12) / 2}
          cy={(size + 12) / 2}
          r={radius + stroke}
          fill="none"
          stroke="#6366F1"
          strokeOpacity={0.45}
          strokeWidth={1.4}
          strokeDasharray="2 6"
        />
      </svg>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#1E1B2E"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#818CF8"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-mono text-xs font-bold text-white">
        {value}%
      </span>
    </div>
  );
};

const HeroDashboardMock: React.FC = () => (
  <div className="relative mx-auto w-full max-w-3xl">
    {/* soft round background blob */}
    <div
      aria-hidden="true"
      className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-indigo-50"
    />

    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl shadow-slate-200/70">
      {/* Browser bar */}
      <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <div className="ml-2 flex-1 rounded-md border border-slate-200 bg-white px-3 py-1 text-[10px] text-slate-400">
          app.smartvision.ai / dashboard
        </div>
      </div>

      <div className="grid grid-cols-[88px_1fr]">
        {/* Sidebar */}
        <div className="space-y-2 border-r border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5">
            <img
              src="/smart-vision-logo.png"
              alt=""
              className="h-5 w-5 rounded-md object-cover"
            />
            <span className="h-1.5 w-8 rounded-full bg-slate-300" />
          </div>
          {[0, 1, 2, 3].map((row) => (
            <div
              key={row}
              className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 ${
                row === 0 ? 'bg-indigo-50' : ''
              }`}
            >
              <span
                className={`h-2.5 w-2.5 rounded-sm ${
                  row === 0 ? 'bg-indigo-500' : 'bg-slate-300'
                }`}
              />
              <span
                className={`h-1.5 rounded-full ${
                  row === 0 ? 'w-9 bg-indigo-300' : 'w-7 bg-slate-200'
                }`}
              />
            </div>
          ))}
        </div>

        {/* Main */}
        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] font-medium uppercase tracking-wider text-slate-400">
                Career Blueprint
              </p>
              <p className="text-xs font-bold text-slate-900">Assalam-o-Alaikum, Ayesha</p>
            </div>
            <img
              src="/fatima-hologram.jpg"
              alt=""
              className="h-7 w-7 rounded-full border border-slate-200 object-cover"
            />
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
            <Ring value={84} size={68} />
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-semibold text-slate-900">Career Fit Score</p>
              <p className="text-[9px] text-slate-400">Top match · Digital Design</p>
              <div className="mt-2 space-y-1.5">
                {[
                  { label: 'Creativity', w: '86%' },
                  { label: 'Communication', w: '72%' },
                  { label: 'Consistency', w: '64%' },
                ].map((bar) => (
                  <div key={bar.label} className="flex items-center gap-1.5">
                    <span className="w-16 truncate text-[8px] text-slate-400">
                      {bar.label}
                    </span>
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <span
                        className="block h-full rounded-full bg-indigo-500"
                        style={{ width: bar.w }}
                      />
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { t: 'Month 1', s: 'Canva mastery' },
              { t: 'Month 2', s: 'Client pitch' },
            ].map((m) => (
              <div key={m.t} className="rounded-lg border border-slate-200 p-2">
                <p className="text-[8px] font-mono text-indigo-600">{m.t}</p>
                <p className="text-[10px] font-semibold text-slate-800">{m.s}</p>
                <div className="mt-1.5 flex items-center gap-1">
                  <CheckCircle2 className="h-2.5 w-2.5 text-indigo-500" />
                  <span className="text-[8px] text-slate-400">Unlocked</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>

    {/* Floating chips */}
    <div className="absolute -left-4 bottom-12 hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg sm:flex">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-50">
        <Zap className="h-3.5 w-3.5 text-indigo-600" />
      </span>
      <div>
        <p className="text-[10px] font-bold text-slate-900">2-minute checkup</p>
        <p className="text-[9px] text-slate-400">AI-assisted</p>
      </div>
    </div>
    <div className="absolute -right-3 top-20 hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-lg sm:flex">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-50">
        <Target className="h-3.5 w-3.5 text-indigo-600" />
      </span>
      <div>
        <p className="text-[10px] font-bold text-slate-900">Neutral &amp; private</p>
        <p className="text-[9px] text-slate-400">No bias, no spam</p>
      </div>
    </div>
  </div>
);

const MobileDashboardMock: React.FC = () => (
  <div className="relative flex items-center justify-center py-6">
    <div
      aria-hidden="true"
      className="absolute h-72 w-72 rounded-full bg-indigo-500/10 blur-2xl"
    />

    {/* Phone frame */}
    <div className="relative w-[262px] rounded-[2.25rem] border-[10px] border-slate-900 bg-slate-900 shadow-2xl shadow-slate-300">
      <div className="overflow-hidden rounded-[1.6rem] bg-white">
        {/* Status bar */}
        <div className="flex items-center justify-between px-4 pt-3 text-[8px] font-semibold text-slate-500">
          <span>9:41</span>
          <span className="h-1.5 w-10 rounded-full bg-slate-200" />
          <span>5G</span>
        </div>

        <div className="space-y-3 p-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[9px] uppercase tracking-wider text-slate-400">
                My Blueprint
              </p>
              <p className="text-[11px] font-bold text-slate-900">Career Track</p>
            </div>
            <img
              src="/fatima-hologram.jpg"
              alt=""
              className="h-7 w-7 rounded-full border border-slate-200 object-cover"
            />
          </div>

          {/* Score */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <Ring value={82} size={54} stroke={6} />
            <div>
              <p className="text-[10px] font-bold text-slate-900">Career Fit</p>
              <p className="text-[8px] text-slate-500">Digital Design</p>
              <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-indigo-100 px-1.5 py-0.5 text-[7px] font-bold text-indigo-600">
                <Smartphone className="h-2 w-2" /> Mobile-first
              </span>
            </div>
          </div>

          {/* Skill stack */}
          <div className="rounded-xl border border-slate-200 p-3">
            <p className="text-[9px] font-bold text-slate-900">
              Your Mobile Skill Stack
            </p>
            <div className="mt-2 space-y-1.5">
              {['Short-Form Video', 'Canva Brand Kit', 'Social Commerce'].map((s) => (
                <div key={s} className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-2.5 w-2.5 text-indigo-500" />
                  <span className="text-[8px] text-slate-600">{s}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Earning */}
          <div className="rounded-xl bg-indigo-600 p-3 text-white">
            <p className="text-[8px] uppercase tracking-wider text-indigo-100">
              Monthly potential
            </p>
            <p className="text-[13px] font-bold">PKR 35k–60k</p>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/25">
              <div className="h-full w-3/4 rounded-full bg-white" />
            </div>
          </div>
        </div>

        {/* Bottom nav */}
        <div className="flex items-center justify-around border-t border-slate-100 px-4 py-2">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className={`h-1.5 w-1.5 rounded-full ${
                i === 0 ? 'bg-indigo-500' : 'bg-slate-300'
              }`}
            />
          ))}
        </div>
      </div>
    </div>

    {/* Floating chips */}
    <div className="absolute -left-1 top-10 hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-lg sm:flex">
      <span className="grid h-6 w-6 place-items-center rounded-lg bg-indigo-50">
        <Smartphone className="h-3 w-3 text-indigo-600" />
      </span>
      <div>
        <p className="text-[9px] font-bold text-slate-900">No laptop needed</p>
        <p className="text-[8px] text-slate-400">100% mobile</p>
      </div>
    </div>
    <div className="absolute -right-1 bottom-12 hidden items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 shadow-lg sm:flex">
      <span className="grid h-6 w-6 place-items-center rounded-lg bg-indigo-50">
        <TrendingUp className="h-3 w-3 text-indigo-600" />
      </span>
      <div>
        <p className="text-[9px] font-bold text-slate-900">PKR 35k–60k</p>
        <p className="text-[8px] text-slate-400">/ month target</p>
      </div>
    </div>
  </div>
);

const MiniRingVisual: React.FC = () => (
  <div className="flex items-center gap-3">
    <Ring value={92} size={56} stroke={6} />
    <div className="space-y-1">
      <span className="block h-1.5 w-16 rounded-full bg-slate-200" />
      <span className="block h-1.5 w-11 rounded-full bg-slate-200" />
    </div>
  </div>
);

const MiniDeviceVisual: React.FC = () => (
  <div className="flex items-center gap-3">
    <div className="h-14 w-8 rounded-md border border-slate-300 bg-slate-50 p-1">
      <span className="mx-auto mb-1 block h-0.5 w-2.5 rounded-full bg-slate-300" />
      <span className="block h-1 w-full rounded-full bg-indigo-200" />
      <span className="mt-1 block h-1 w-3/4 rounded-full bg-slate-200" />
      <span className="mt-1 block h-1 w-full rounded-full bg-slate-200" />
    </div>
    <div className="space-y-1">
      <span className="block h-1.5 w-14 rounded-full bg-slate-200" />
      <span className="block h-1.5 w-9 rounded-full bg-slate-200" />
    </div>
  </div>
);

const MiniTrendVisual: React.FC = () => (
  <svg viewBox="0 0 120 44" className="h-11 w-full">
    <polyline
      points="0,36 20,30 40,32 60,20 80,22 100,8 120,10"
      fill="none"
      stroke="#4F46E5"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <polyline
      points="0,36 20,30 40,32 60,20 80,22 100,8 120,10 120,44 0,44"
      fill="#EEF2FF"
      stroke="none"
    />
  </svg>
);

const MiniCertificateVisual: React.FC = () => (
  <div className="flex items-center gap-3">
    <div className="grid h-12 w-12 place-items-center rounded-full bg-indigo-50">
      <GraduationCap className="h-5 w-5 text-indigo-600" />
    </div>
    <div className="space-y-1">
      <span className="block h-1.5 w-16 rounded-full bg-slate-200" />
      <span className="block h-1.5 w-10 rounded-full bg-slate-200" />
      <span className="block h-1.5 w-12 rounded-full bg-indigo-200" />
    </div>
  </div>
);

const StepChatVisual: React.FC = () => (
  <div className="space-y-2">
    <div className="flex items-start gap-2">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-indigo-50 text-[9px] font-bold text-indigo-600">
        AI
      </span>
      <p className="rounded-lg rounded-tl-none bg-slate-100 px-2.5 py-1.5 text-[10px] leading-snug text-slate-600">
        What does your typical day look like?
      </p>
    </div>
    <p className="ml-8 inline-block rounded-lg rounded-tr-none bg-indigo-600 px-2.5 py-1.5 text-[10px] leading-snug text-white">
      I study 4 hours and love design.
    </p>
  </div>
);

const StepAnalysisVisual: React.FC = () => (
  <div className="space-y-2">
    {[
      { l: 'Aptitude', w: '88%' },
      { l: 'Interest', w: '74%' },
      { l: 'Market demand', w: '81%' },
    ].map((b) => (
      <div key={b.l} className="flex items-center gap-2">
        <span className="w-20 text-[9px] text-slate-400">{b.l}</span>
        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
          <span className="block h-full rounded-full bg-indigo-500" style={{ width: b.w }} />
        </span>
      </div>
    ))}
  </div>
);

const StepReportVisual: React.FC = () => (
  <div className="flex items-center gap-3 rounded-lg border border-slate-200 p-2.5">
    <Ring value={86} size={52} stroke={6} />
    <div className="space-y-1">
      <span className="block h-1.5 w-16 rounded-full bg-slate-200" />
      <span className="block h-1.5 w-12 rounded-full bg-slate-200" />
      <span className="block h-1.5 w-14 rounded-full bg-indigo-200" />
    </div>
  </div>
);

/* ---------- Career-counseling visuals (dark, looping) ---------- */

const CareerSessionVisual: React.FC = () => (
  <div className="relative mx-auto w-full max-w-3xl">
    <div aria-hidden className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-indigo-500/10 blur-2xl" />
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0C0B14] shadow-2xl shadow-black/50">
      <div className="flex items-center gap-2 border-b border-white/10 bg-[#050508] px-4 py-3">
        <span className="h-2.5 w-2.5 rounded-full bg-rose-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-amber-indigo-400/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-indigo-400/70" />
        <div className="ml-2 flex-1 rounded-md border border-white/10 bg-[#0C0B14] px-3 py-1 text-[10px] text-slate-400">
          smartvision.ai / live-session
        </div>
        <span className="hidden items-center gap-1.5 rounded-full border border-emerald-indigo-400/30 bg-emerald-indigo-400/10 px-2 py-0.5 text-[9px] font-semibold text-emerald-indigo-300 sm:flex">
          <span className="sv-pulse h-1.5 w-1.5 rounded-full bg-emerald-indigo-400" /> Live
        </span>
      </div>

      <div className="grid grid-cols-[92px_1fr]">
        <div className="space-y-2 border-r border-white/10 bg-[#050508] p-3">
          <div className="flex items-center gap-1.5 px-1 pb-2">
            <img src="/smart-vision-logo.png" alt="" className="h-5 w-5 rounded-md object-cover" />
            <span className="h-1.5 w-8 rounded-full bg-white/20" />
          </div>
          {[
            { l: 'Session', a: true },
            { l: 'Matches' },
            { l: 'Roadmap' },
            { l: 'Report' },
          ].map((item) => (
            <div
              key={item.l}
              className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 ${item.a ? 'bg-indigo-500/15' : ''}`}
            >
              <span className={`h-2.5 w-2.5 rounded-sm ${item.a ? 'bg-indigo-400' : 'bg-white/20'}`} />
              <span className={`text-[8px] ${item.a ? 'font-semibold text-white' : 'text-slate-400'}`}>
                {item.l}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2 w-2">
                <span className="sv-ping absolute inline-flex h-full w-full rounded-full bg-emerald-indigo-400" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-indigo-400" />
              </span>
              <div>
                <p className="text-[10px] font-bold text-white">Career Counseling Session</p>
                <p className="text-[8px] text-slate-400">Personalized · Confidential</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#131120] px-2 py-1">
              <img
                src="/fatima-hologram.jpg"
                alt=""
                className="h-5 w-5 rounded-full object-cover ring-1 ring-indigo-400/40"
              />
              <div>
                <p className="text-[8px] font-bold text-white">Fatima Zara</p>
                <p className="text-[7px] text-emerald-indigo-400">Online</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-start gap-2">
              <img src="/fatima-hologram.jpg" alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
              <p className="max-w-[230px] rounded-xl rounded-tl-none border border-white/10 bg-[#131120] px-2.5 py-1.5 text-[9px] leading-snug text-slate-300">
                Based on your answers, your strongest match is{' '}
                <span className="font-semibold text-indigo-300">Digital Design</span>.
              </p>
            </div>
            <p className="ml-auto max-w-[200px] rounded-xl rounded-tr-none bg-indigo-600 px-2.5 py-1.5 text-[9px] leading-snug text-white">
              I can only practice from my mobile.
            </p>
            <div className="flex items-center gap-2">
              <img src="/fatima-hologram.jpg" alt="" className="h-6 w-6 shrink-0 rounded-full object-cover" />
              <span className="inline-flex items-center gap-1 rounded-xl rounded-tl-none border border-white/10 bg-[#131120] px-2.5 py-2">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="sv-typing-dot h-1.5 w-1.5 rounded-full bg-indigo-400"
                    style={{ animationDelay: `${i * 0.18}s` }}
                  />
                ))}
              </span>
              <span className="text-[8px] text-slate-400">Fatima is analyzing your profile...</span>
            </div>
          </div>

          <div className="relative overflow-hidden rounded-xl border border-indigo-500/25 bg-indigo-500/[0.06] p-3">
            <span aria-hidden="true" className="sv-scan-line" />
            <div className="flex items-center justify-between">
              <p className="text-[9px] font-bold text-white">Top career matches</p>
              <span className="font-mono text-[8px] text-indigo-300">AI analysis</span>
            </div>
            <div className="mt-2 space-y-1.5">
              {[
                { l: 'Data Analyst', v: '92%', d: '0s' },
                { l: 'UX Designer', v: '88%', d: '0.7s' },
                { l: 'Digital Marketer', v: '81%', d: '1.4s' },
              ].map((b) => (
                <div key={b.l} className="flex items-center gap-2">
                  <span className="w-20 text-[8px] text-slate-400">{b.l}</span>
                  <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#1E1B2E]">
                    <span
                      className="sv-bar-fill absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600"
                      style={{ animationDelay: b.d }}
                    />
                  </span>
                  <span className="font-mono text-[8px] text-indigo-300">{b.v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>

    <div className="sv-float absolute -left-4 bottom-10 hidden items-center gap-2 rounded-xl border border-white/10 bg-[#0C0B14] px-3 py-2 shadow-xl sm:flex">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-indigo-500/15">
        <Sparkles className="h-3.5 w-3.5 text-indigo-300" />
      </span>
      <div>
        <p className="text-[10px] font-bold text-white">Counselor online</p>
        <p className="text-[9px] text-slate-400">Fatima Zara</p>
      </div>
    </div>
    <div className="sv-float-slow absolute -right-3 top-16 hidden items-center gap-2 rounded-xl border border-white/10 bg-[#0C0B14] px-3 py-2 shadow-xl sm:flex">
      <span className="grid h-7 w-7 place-items-center rounded-lg bg-emerald-indigo-500/15">
        <Target className="h-3.5 w-3.5 text-emerald-indigo-300" />
      </span>
      <div>
        <p className="text-[10px] font-bold text-white">Personalized roadmap</p>
        <p className="text-[9px] text-slate-400">Built around you</p>
      </div>
    </div>
  </div>
);

const CareerMobileVisual: React.FC = () => (
  <div className="relative mx-auto w-full max-w-[248px]">
    <div className="sv-float-slow rounded-[2.4rem] border border-[#1E1B2E] bg-[#0C0B14] p-2.5 shadow-2xl shadow-black/50">
      <div className="overflow-hidden rounded-[2rem] border border-[#1E1B2E] bg-[#050508]">
        <div className="flex items-center justify-between px-3 pt-2 text-[7px] text-slate-400">
          <span>9:41</span>
          <span className="flex items-center gap-0.5">
            <span className="h-1 w-1 rounded-full bg-slate-500" />
            <span className="h-1 w-1 rounded-full bg-slate-500" />
            <span className="h-1 w-1 rounded-full bg-slate-500" />
          </span>
        </div>
        <div className="flex items-center justify-between border-b border-[#1E1B2E] px-3 py-2">
          <div className="flex items-center gap-1.5">
            <img
              src="/fatima-hologram.jpg"
              alt=""
              className="h-5 w-5 rounded-full object-cover ring-1 ring-indigo-400/40"
            />
            <div>
              <p className="text-[8px] font-bold text-white">Fatima Zara</p>
              <p className="flex items-center gap-1 text-[7px] text-emerald-indigo-400">
                <span className="sv-pulse h-1 w-1 rounded-full bg-emerald-indigo-400" /> Online
              </p>
            </div>
          </div>
          <Sparkles className="h-3 w-3 text-indigo-300" />
        </div>
        <div className="space-y-2 p-3">
          <div className="flex items-start gap-1.5">
            <img src="/fatima-hologram.jpg" alt="" className="h-4 w-4 shrink-0 rounded-full object-cover" />
            <p className="rounded-lg rounded-tl-none bg-[#131120] px-2 py-1.5 text-[7px] leading-snug text-slate-300">
              Let&apos;s find a career that fits you.
            </p>
          </div>
          <p className="ml-auto max-w-[120px] rounded-lg rounded-tr-none bg-indigo-600 px-2 py-1.5 text-[7px] text-white">
            I study from my phone.
          </p>
          <div className="flex items-center gap-1.5">
            <img src="/fatima-hologram.jpg" alt="" className="h-4 w-4 shrink-0 rounded-full object-cover" />
            <span className="flex items-center gap-0.5 rounded-lg rounded-tl-none bg-[#131120] px-2 py-1.5">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="sv-typing-dot h-1 w-1 rounded-full bg-indigo-400"
                  style={{ animationDelay: `${i * 0.18}s` }}
                />
              ))}
            </span>
          </div>
          <div className="rounded-lg border border-indigo-500/25 bg-indigo-500/10 p-2">
            <div className="flex items-center justify-between">
              <span className="text-[7px] font-bold text-white">Top match</span>
              <span className="font-mono text-[7px] text-indigo-300">92%</span>
            </div>
            <p className="mt-0.5 text-[7px] text-slate-400">Data Analyst</p>
            <div className="mt-1 h-1 overflow-hidden rounded-full bg-[#1E1B2E]">
              <div className="sv-bar-fill h-full rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600" />
            </div>
          </div>
          <div className="flex flex-wrap gap-1">
            {['Aptitude', 'Interest', 'Market'].map((t) => (
              <span
                key={t}
                className="rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[6px] font-semibold text-indigo-300"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
        <div className="flex items-center justify-around border-t border-[#1E1B2E] px-3 py-2">
          <Sparkles className="h-3 w-3 text-indigo-300" />
          <Target className="h-3 w-3 text-slate-500" />
          <Briefcase className="h-3 w-3 text-slate-500" />
          <GraduationCap className="h-3 w-3 text-slate-500" />
        </div>
      </div>
    </div>
    <div className="sv-float absolute -left-3 top-10 hidden items-center gap-1.5 rounded-lg border border-white/10 bg-[#0C0B14] px-2 py-1.5 shadow-xl sm:flex">
      <ShieldCheck className="h-3 w-3 text-emerald-indigo-300" />
      <span className="text-[8px] font-semibold text-white">2-min checkup</span>
    </div>
    <div className="sv-float-slow absolute -right-3 bottom-16 hidden items-center gap-1.5 rounded-lg border border-white/10 bg-[#0C0B14] px-2 py-1.5 shadow-xl sm:flex">
      <Target className="h-3 w-3 text-indigo-300" />
      <span className="text-[8px] font-semibold text-white">Personalized roadmap</span>
    </div>
  </div>
);

const MiniMatchVisual: React.FC = () => (
  <div className="flex items-center gap-3">
    <Ring value={92} size={56} stroke={6} />
    <div className="space-y-1">
      <p className="text-[10px] font-bold text-white">Career match</p>
      <p className="text-[9px] text-slate-400">Data Analyst</p>
      <div className="flex flex-wrap gap-1">
        {['Aptitude', 'Interest', 'Market'].map((t) => (
          <span
            key={t}
            className="rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[7px] font-semibold text-indigo-300"
          >
            {t}
          </span>
        ))}
      </div>
    </div>
  </div>
);

const MiniChatVisual: React.FC = () => (
  <div className="flex items-center gap-3">
    <div className="relative h-16 w-9 shrink-0 rounded-lg border border-[#1E1B2E] bg-[#050508] p-1">
      <span className="mx-auto mb-1 block h-0.5 w-2.5 rounded-full bg-white/20" />
      <span className="block h-1.5 w-full rounded bg-indigo-500/40" />
      <span className="mt-1 block h-1.5 w-3/4 rounded bg-white/10" />
      <span className="mt-1 flex items-center gap-0.5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="sv-typing-dot h-1 w-1 rounded-full bg-indigo-400"
            style={{ animationDelay: `${i * 0.18}s` }}
          />
        ))}
      </span>
    </div>
    <div className="space-y-1">
      <p className="text-[9px] font-bold text-white">Mobile counseling</p>
      <p className="text-[8px] text-slate-400">Chat with Fatima</p>
    </div>
  </div>
);

const MiniGrowthVisual: React.FC = () => (
  <div className="space-y-1.5">
    {[
      { l: 'M1', w: '38%', d: '0s' },
      { l: 'M3', w: '62%', d: '0.6s' },
      { l: 'M6', w: '88%', d: '1.2s' },
    ].map((b) => (
      <div key={b.l} className="flex items-center gap-2">
        <span className="w-5 text-[7px] text-slate-400">{b.l}</span>
        <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#1E1B2E]">
          <span
            className="sv-grow absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600"
            style={{ width: b.w, animationDelay: b.d }}
          />
        </span>
      </div>
    ))}
  </div>
);

const MiniReportVisual: React.FC = () => (
  <div className="flex items-center gap-3">
    <span className="sv-glow grid h-12 w-12 place-items-center rounded-xl bg-indigo-500/15">
      <GraduationCap className="h-5 w-5 text-indigo-300" />
    </span>
    <div className="space-y-1">
      <p className="text-[9px] font-bold text-white">Career report ready</p>
      <p className="text-[8px] text-slate-400">Roadmap + action kit</p>
      <span className="inline-flex items-center gap-1 text-[8px] text-emerald-indigo-300">
        <CheckCircle2 className="h-2.5 w-2.5" /> Verified
      </span>
    </div>
  </div>
);

const StepCounselVisual: React.FC = () => (
  <div className="flex items-center gap-3">
    <span className="grid h-12 w-12 place-items-center rounded-xl bg-indigo-500/15">
      <Sparkles className="h-5 w-5 text-indigo-300" />
    </span>
    <div className="flex-1 space-y-2">
      <div className="flex items-start gap-1.5">
        <p className="rounded-lg rounded-tl-none bg-[#131120] px-2 py-1 text-[8px] text-slate-300">
          What do you enjoy doing?
        </p>
      </div>
      <p className="ml-auto max-w-[120px] rounded-lg rounded-tr-none bg-indigo-600 px-2 py-1 text-[8px] text-white">
        I like solving problems.
      </p>
    </div>
  </div>
);

const StepMatchVisual: React.FC = () => (
  <div className="space-y-2">
    {[
      { l: 'Data Analyst', w: '92%', d: '0s' },
      { l: 'UX Designer', w: '86%', d: '0.6s' },
      { l: 'Researcher', w: '78%', d: '1.2s' },
    ].map((b) => (
      <div key={b.l} className="flex items-center gap-2">
        <span className="w-20 text-[8px] text-slate-400">{b.l}</span>
        <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-[#1E1B2E]">
          <span
            className="sv-grow absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-indigo-400 to-indigo-600"
            style={{ width: b.w, animationDelay: b.d }}
          />
        </span>
      </div>
    ))}
  </div>
);

const StepRoadmapVisual: React.FC = () => (
  <div className="flex items-center gap-3">
    <Ring value={86} size={52} stroke={6} />
    <div className="flex-1 space-y-1.5">
      <span className="block h-1.5 w-16 rounded-full bg-[#1E1B2E]" />
      <span className="block h-1.5 w-12 rounded-full bg-[#1E1B2E]" />
      <span className="block h-1.5 w-14 rounded-full bg-indigo-500/40" />
    </div>
  </div>
);

/* ------------------------------------------------------------------ */

const CARD =
  'rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:border-indigo-200 hover:shadow-md';

export const HeroLanding: React.FC<HeroLandingProps> = ({
  language,
  selectedMode,
  consultationFeePkr,
  onSelectMode,
  onStartCheckup,
  onOpenSupport,
}) => {
  const copy = UI_COPY[language];
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const handleModePick = (mode: CounselorMode) => {
    onSelectMode(mode);
    void telemetryStore.recordModeSelected(mode, language);
  };

  return (
    <div className="relative overflow-x-hidden bg-white text-slate-900">
      {/* Soft round background blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-40 top-0 h-96 w-96 rounded-full bg-indigo-500/[0.06] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-72 h-80 w-80 rounded-full bg-indigo-500/[0.05] blur-3xl"
      />

      {/* HERO */}
      <section className="relative px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-24 lg:pt-20">
        <div className="mx-auto max-w-3xl text-center">
          {/* Copy */}
          <div>
            <div className="mx-auto mb-7 flex w-fit flex-col items-center">
              <SpeakingAvatar size={116} />
              <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0C0B14]/80 px-3 py-1 shadow-lg shadow-black/30 backdrop-blur">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="sv-ping absolute inline-flex h-full w-full rounded-full bg-emerald-indigo-400" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-emerald-indigo-400" />
                </span>
                <span className="text-[11px] font-semibold text-white">Fatima Zara</span>
                <span className="text-[11px] text-slate-400">AI Career Counselor</span>
              </div>
              <div className="mt-2 flex flex-col items-center">
                <div className="flex items-end gap-1" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                    <span
                      key={i}
                      className="sv-wave-bar h-3 w-0.5 rounded-full bg-indigo-400/80"
                      style={{ animationDelay: `${i * 0.12}s` }}
                    />
                  ))}
                </div>
                <span className="mt-1 text-[10px] font-medium tracking-wide text-indigo-300">
                  Speaking…
                </span>
              </div>
            </div>

            <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 shadow-sm sm:text-xs">
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-indigo-600">
                <Sparkles className="h-2.5 w-2.5 text-white" />
              </span>
              {copy.hero.kicker}
            </p>

            <h1 className="mx-auto mt-6 max-w-3xl text-balance text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-slate-900 sm:text-5xl lg:text-6xl">
              Discover yourself. Choose the right career.
              <span className="text-indigo-600"> Save your time.</span>
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Take a 2-minute diagnostic with Fatima Zara AI to uncover your
              true strengths, avoid costly career mistakes, and get a personalized
              skill &amp; earning roadmap built for your Mobile or Laptop.
            </p>

            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => onStartCheckup(selectedMode)}
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                <span>
                  {selectedMode === 'idea'
                    ? language === 'roman'
                      ? 'Idea Check Karwayein'
                      : 'Validate My Idea Free'
                    : copy.hero.primaryCta}
                </span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href="#how-it-works"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                {language === 'roman' ? 'Kaise Kaam Karta Hai' : 'See How It Works'}
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-slate-500 sm:text-sm">
              {copy.hero.trustItems.map((item) => (
                <span key={item} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
                  <span>{item.replace(/\b(499|99)\b/, String(consultationFeePkr))}</span>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Product visual */}
        <div className="relative mx-auto mt-14 max-w-5xl">
          <CareerSessionVisual />
        </div>

        {/* Mode selection */}
        <div className="mx-auto mt-16 max-w-4xl">
          <p className="text-center font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">
            Choose Your Path
          </p>
          <h2 className="mt-2 text-center font-display text-2xl font-bold text-slate-900">
            {language === 'roman' ? 'Career ya Idea — Apni Jagah Chunein' : 'Career or Idea — pick where you are'}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => handleModePick('career')}
            className={`${CARD} flex flex-col justify-between p-5 text-left ${
              selectedMode === 'career'
                ? 'border-indigo-500 ring-1 ring-indigo-500'
                : ''
            }`}
          >
            <div className="flex w-full items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-indigo-600">
                <Briefcase className="h-3.5 w-3.5" />
                MODE A · CAREER
              </span>
              {selectedMode === 'career' ? (
                <span className="grid h-5 w-5 place-items-center rounded-full bg-indigo-600">
                  <Check className="h-3 w-3 text-white" />
                </span>
              ) : (
                <span className="h-5 w-5 rounded-full border border-slate-300" />
              )}
            </div>
            <p className="mt-3 font-display text-base font-bold text-slate-900">
              {language === 'roman'
                ? 'Mujhe Career / Skill Chahiye'
                : 'Find My Best Skill & Roadmap'}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              {language === 'roman'
                ? 'Education & Device ke mutabiq 6-month salary & skill roadmap.'
                : 'Tailored 6-month earning & skill diagnostic roadmap.'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleModePick('idea')}
            className={`${CARD} flex flex-col justify-between p-5 text-left ${
              selectedMode === 'idea'
                ? 'border-indigo-500 ring-1 ring-indigo-500'
                : ''
            }`}
          >
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-indigo-600">
                <Lightbulb className="h-3.5 w-3.5" />
                MODE B · IDEA
              </span>
              <span className="inline-flex items-center gap-1 font-mono text-[10px] font-medium text-slate-500">
                <Lock className="h-3 w-3" />
                100% Private
              </span>
            </div>
            <p className="mt-3 font-display text-base font-bold text-slate-900">
              {language === 'roman'
                ? 'Mere Paas Ek Idea Hai — Check Karein'
                : 'Validate My Business / App Idea'}
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
              {language === 'roman'
                ? 'Viability Score, Lean Pivot, 7-Day Test & Day-1 Action Kit.'
                : 'Viability Score, Lean MVP Pivot, 7-Day Test & Action Kit.'}
            </p>
          </button>
          </div>
        </div>
      </section>

      {/* STATS STRIP */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          {[
            { k: `PKR ${consultationFeePkr}`, v: 'One-time lifetime access' },
            { k: '2 min', v: 'AI-assisted diagnostic' },
            { k: '100%', v: 'Neutral & private' },
            { k: 'Mobile', v: 'Laptop optional' },
          ].map((s) => (
            <div key={s.k}>
              <p className="font-display text-2xl font-bold text-slate-900">{s.k}</p>
              <p className="mt-0.5 text-xs text-slate-500">{s.v}</p>
            </div>
          ))}
        </div>
      </section>

      {/* VALUE GRID */}
      <section className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">
            Diagnostic Architecture
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {copy.bento.sectionTitle}
          </h2>
          <p className="mt-3 text-slate-500 sm:text-lg">
            {copy.bento.sectionSubtitle}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {copy.bento.cards.map((card, idx) => {
            const icons = [Award, Smartphone, TrendingUp, GraduationCap];
            const Icon = icons[idx % icons.length];
            const visuals = [
              <MiniMatchVisual key="match" />,
              <MiniChatVisual key="chat" />,
              <MiniGrowthVisual key="growth" />,
              <MiniReportVisual key="report" />,
            ];
            return (
              <div key={card.metric} className={`${CARD} flex flex-col p-5`}>
                <div className="flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-indigo-50">
                    <Icon className="h-5 w-5 text-indigo-600" />
                  </span>
                  <span className="font-mono text-xs font-bold text-indigo-600">
                    {card.metric}
                  </span>
                </div>
                <div className="mt-5 rounded-lg border border-slate-100 bg-slate-50 p-3">
                  {visuals[idx % visuals.length]}
                </div>
                <h3 className="mt-4 font-display text-base font-bold leading-snug text-slate-900">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">
                  {card.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">
                3-Phase Execution Protocol
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {copy.howItWorks.sectionTitle}
              </h2>
              <p className="mt-3 text-slate-500 sm:text-lg">
                {copy.howItWorks.sectionSubtitle}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onStartCheckup(selectedMode)}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              <span>{copy.nav.startCta}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {copy.howItWorks.steps.map((step, idx) => {
              const visuals = [
                <StepCounselVisual key="counsel" />,
                <StepMatchVisual key="match" />,
                <StepRoadmapVisual key="roadmap" />,
              ];
              return (
                <div key={step.step} className={`${CARD} flex flex-col p-5`}>
                  <div className="flex items-center gap-2">
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-indigo-600 font-mono text-xs font-bold text-white">
                      {step.step}
                    </span>
                    <span className="font-mono text-xs font-bold text-indigo-600">
                      Step {step.step}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-slate-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-500">
                    {step.description}
                  </p>
                  <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-3">
                    {visuals[idx % visuals.length]}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">
            Simple Pricing
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            {language === 'roman' ? 'Ek Plan. Lifetime Clarity.' : 'One plan. Lifetime clarity.'}
          </h2>
          <p className="mt-3 text-slate-500 sm:text-lg">
            {language === 'roman'
              ? 'Koi subscription nahi, koi hidden fee nahi. Ek dafa pay karein aur apna blueprint hamesha rakhein.'
              : 'No subscriptions. No hidden fees. Pay once and keep your blueprint forever.'}
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          {/* Plan card */}
          <div className="relative overflow-hidden rounded-3xl border border-indigo-200 bg-white p-6 sm:p-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-indigo-600">
                  <Zap className="h-3.5 w-3.5" />
                  {language === 'roman' ? 'Most Popular' : 'Most Popular'}
                </div>
                <h3 className="mt-3 font-display text-xl font-bold text-slate-900">
                  {language === 'roman' ? 'Lifetime Career Blueprint' : 'Lifetime Career Blueprint'}
                </h3>
                <p className="mt-1 text-sm text-slate-500">
                  {language === 'roman'
                    ? 'Confusion se clear earning plan tak — sab kuch ek plan mein.'
                    : 'Everything you need to go from confusion to a clear earning plan.'}
                </p>
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="font-display text-3xl font-bold text-slate-900">
                  PKR {consultationFeePkr}
                </p>
                <p className="text-xs text-slate-500">
                  {language === 'roman' ? 'one-time' : 'one-time'}
                </p>
              </div>
            </div>

            <ul className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {(language === 'roman'
                ? [
                    'Personalized career/idea blueprint',
                    '6-month skill & earning roadmap',
                    'Mobile-first execution plan',
                    'Day-1 action kit & scripts',
                    'Lifetime access in My Vault',
                    'Neutral, private & ad-free',
                  ]
                : [
                    'Personalized career/idea blueprint',
                    '6-month skill & earning roadmap',
                    'Mobile-first execution plan',
                    'Day-1 action kit & scripts',
                    'Lifetime access in My Vault',
                    'Neutral, private & ad-free',
                  ]
              ).map((feature) => (
                <li key={feature} className="flex items-start gap-2 text-sm text-slate-600">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={() => onStartCheckup(selectedMode)}
              className="mt-7 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              <span>{language === 'roman' ? 'Apna Blueprint Unlock Karein' : 'Unlock My Blueprint'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
              {language === 'roman' ? 'Secure checkout · Instant access' : 'Secure checkout · Instant access'}
            </p>
          </div>

          {/* Report preview visual */}
          <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-slate-50 p-6 sm:p-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-indigo-500/10"
            />
            <p className="relative text-[11px] font-bold uppercase tracking-wider text-indigo-600">
              {language === 'roman' ? 'Report Ke Andar' : 'Inside your report'}
            </p>
            <div className="relative mt-4 space-y-3">
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="flex items-center gap-4">
                  <Ring value={88} size={64} stroke={7} />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900">Career Fit Score</p>
                    <p className="text-[11px] text-slate-500">Top match · Digital Design</p>
                  </div>
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-bold text-slate-900">6-Month Roadmap</p>
                <div className="mt-3 space-y-2">
                  {[
                    'Foundation skills',
                    'Portfolio build',
                    'Client acquisition',
                  ].map((s, i) => (
                    <div key={s} className="flex items-center gap-2">
                      <span className="grid h-5 w-5 place-items-center rounded-full bg-indigo-50 text-[9px] font-bold text-indigo-600">
                        {i + 1}
                      </span>
                      <span className="text-[11px] text-slate-600">{s}</span>
                      <CheckCircle2 className="ml-auto h-3.5 w-3.5 text-indigo-500" />
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-bold text-slate-900">Day-1 Action Kit</p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Copy-paste scripts, tools list and first-week checklist.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* VERIFIED REVIEWS */}
      <VerifiedReviewsSection language={language} />

      {/* MOBILE HIGHLIGHT */}
      <section className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
            <CareerMobileVisual />
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                <Smartphone className="h-3.5 w-3.5" />
                Mobile-First Routing Engine
              </p>
              <h3 className="mt-4 font-display text-2xl font-bold text-slate-900 sm:text-3xl">
                {language === 'roman'
                  ? 'Laptop Nahi Hai? Sirf Mobile Se PKR 35k–60k/Month Start Karein'
                  : 'No Laptop Yet? Start Earning PKR 35k–60k/Month From Your Smartphone'}
              </h3>
              <p className="mt-3 text-slate-500 sm:text-lg">
                {language === 'roman'
                  ? 'Interview ke Question 4 mein agar aap "Sirf Mobile Hai" batate hain toh Fatima Zara aapke liye mobile-compatible skills (Short-Form Video, Canva Brand Design, Social Commerce) select karti hai — taake aap apni pehli kamai se laptop khareed sakein.'
                  : 'When you select "Sirf Mobile Hai" in Question 4, Fatima Zara automatically isolates smartphone-executable skills like Short-Form Content, Canva Brand Kits, and Social Commerce so your first earnings fund your laptop.'}
              </p>
              <button
                type="button"
                onClick={() => onStartCheckup('career')}
                className="mt-6 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                <span>{copy.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ + SUPPORT */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-indigo-600">
              Direct Answers
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {copy.faq.sectionTitle}
            </h2>
            <p className="mt-3 text-slate-500">
              {language === 'roman'
                ? 'Koi aur sawal hai? Hamari team aapki madad ke liye maujood hai.'
                : 'Still have questions? Our team is here to help.'}
            </p>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-indigo-50">
                <LifeBuoy className="h-5 w-5 text-indigo-600" />
              </span>
              <p className="mt-3 font-display text-sm font-bold text-slate-900">
                Help &amp; Support
              </p>
              <p className="mt-1 text-sm text-slate-500">
                {language === 'roman'
                  ? 'WhatsApp ya support form se rabta karein.'
                  : 'Reach us on WhatsApp or the support form.'}
              </p>
              <button
                type="button"
                onClick={() => onOpenSupport?.()}
                className="mt-4 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <LifeBuoy className="h-4 w-4 text-indigo-600" />
                <span>Contact Support</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {copy.faq.items.map((item, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={item.question}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="font-display text-sm font-semibold text-slate-900 sm:text-base">
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-indigo-600 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-500">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-indigo-600 px-6 py-12 text-center sm:px-12 sm:py-16">
          <div
            aria-hidden="true"
            className="sv-blob-left pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/10"
          />
          <div
            aria-hidden="true"
            className="sv-blob-right pointer-events-none absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-white/10"
          />
          <div className="relative mx-auto max-w-2xl">
            <div className="mx-auto flex w-fit items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white">
              <ShieldCheck className="h-3.5 w-3.5" />
              {language === 'roman' ? 'Neutral • Private • Mobile-First' : 'Neutral • Private • Mobile-First'}
            </div>
            <h2 className="mt-4 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {language === 'roman'
                ? 'Aaj Hi Apna Career Blueprint Unlock Karein'
                : 'Unlock Your Career Blueprint Today'}
            </h2>
            <p className="mt-3 text-indigo-100">
              {language === 'roman'
                ? 'Sirf PKR ' +
                  consultationFeePkr +
                  ' mein lifetime access, personalized roadmap aur Day-1 action kit.'
                : 'Get lifetime access, a personalized roadmap, and a Day-1 action kit for just PKR ' +
                  consultationFeePkr +
                  '.'}
            </p>
            <button
              type="button"
              onClick={() => onStartCheckup(selectedMode)}
              className="sv-keep-light mt-6 inline-flex min-h-[48px] items-center justify-center gap-2 rounded-lg bg-white px-7 py-3 text-sm font-semibold text-[#4338CA] transition-colors hover:bg-[#EEF2FF]"
            >
              <span>{copy.hero.primaryCta}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
