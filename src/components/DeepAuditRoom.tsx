import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  FolderLock,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react';
import {
  CounselorMode,
  IdeaAnswers,
  Language,
  StudentAnswers,
} from '../types/career';
import { ManualPaymentVerificationStatus } from '../types/telemetry';
import { TEN_MINUTES_MS } from '../services/userVaultStore';
import { PhysicalMeetingCalendar } from './PhysicalMeetingCalendar';

interface DeepAuditRoomProps {
  language: Language;
  counselorMode: CounselorMode;
  firstName: string;
  city?: string;
  recommendedSkillOrIdea: string;
  reportAuditStartedAt: number;
  reportUnlockAt: number;
  reportApprovedEarly?: boolean;
  reportDataReady?: boolean;
  paymentVerificationStatus?: ManualPaymentVerificationStatus;
  answers: StudentAnswers;
  ideaAnswers: IdeaAnswers;
  onOpenVault?: () => void;
  onAuditComplete: () => void;
}

interface AuditPhaseDef {
  id: number;
  startSec: number;
  endSec: number;
  labelEn: string;
  labelRoman: string;
  detailEn: string;
  detailRoman: string;
}

const IDEA_AUDIT_PHASES: AuditPhaseDef[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 100,
    labelEn: '00:00–01:40 · Behavioral & Temporal Decay Telemetry Scan',
    labelRoman: '00:00–01:40 · Behavioral & Temporal Decay Telemetry Scan',
    detailEn: 'Measuring commitment grit, capital constraints & execution latency across 25 signals.',
    detailRoman: '25 signals par aapki commitment, capital limits aur decision raftaar ka jaiza.',
  },
  {
    id: 2,
    startSec: 100,
    endSec: 220,
    labelEn: '01:40–03:40 · Identity vs. Execution Contradiction Cross-Check',
    labelRoman: '01:40–03:40 · Identity vs. Execution Contradiction Cross-Check',
    detailEn: 'Cross-checking self-reported claims vs. response-time hesitation under risk scenarios.',
    detailRoman: 'Dawa ki gayi baaton aur risk sawalat par asal rawaiye ka mawazna.',
  },
  {
    id: 3,
    startSec: 220,
    endSec: 340,
    labelEn: '03:40–05:40 · Market Reality & Stress-Test Simulation',
    labelRoman: '03:40–05:40 · Market Reality & Stress-Test Simulation',
    detailEn: 'Simulating 45-day burn rate, CAC pressure & competitive moat vulnerabilities.',
    detailRoman: '45 din ka burn rate, CAC dabao aur competition ke khatrat ki calculation.',
  },
  {
    id: 4,
    startSec: 340,
    endSec: 460,
    labelEn: '05:40–07:40 · Mistake Audit & Model / Pathway Re-Engineering',
    labelRoman: '05:40–07:40 · Mistake Audit & Model / Pathway Re-Engineering',
    detailEn: 'Designing pre-order zero-inventory structure & realistic Pakistani PKR unit margins.',
    detailRoman: 'Bina stock risk ke pre-order model aur asli Pakistani PKR unit margins ki tayari.',
  },
  {
    id: 5,
    startSec: 460,
    endSec: 555,
    labelEn: '07:40–09:15 · Dual-Language (English + Roman Urdu) Synthesis & Zero-Fluff Audit',
    labelRoman: '07:40–09:15 · Dual-Language (English + Roman Urdu) Synthesis & Zero-Fluff Audit',
    detailEn: 'Synthesizing <=10% 14-day test & stop-loss rules in crisp English and Roman Urdu.',
    detailRoman: '<=10% test budget aur stop-loss rules ko English aur Roman Urdu mein verify karna.',
  },
  {
    id: 6,
    startSec: 555,
    endSec: 600,
    labelEn: '09:15–10:00 · Final Quality Verification & My Vault Encryption Seal',
    labelRoman: '09:15–10:00 · Final Quality Verification & My Vault Encryption Seal',
    detailEn: 'Sealing your verified 8-Module Venture Blueprint securely into My Vault.',
    detailRoman: 'Aapki 8-Module Venture Blueprint ko My Vault mein mehfooz karna.',
  },
];

const CAREER_AUDIT_PHASES: AuditPhaseDef[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 100,
    labelEn: '00:00–01:40 · Deep Profile & Cognitive Calibration',
    labelRoman: '00:00–01:40 · Deep Profile & Cognitive Calibration',
    detailEn: 'Indexing visual traits, logic puzzles, device readiness & response speed signals.',
    detailRoman: 'Visual pasand, logic puzzles, device aur response speed signals ki mapping.',
  },
  {
    id: 2,
    startSec: 100,
    endSec: 220,
    labelEn: '01:40–03:40 · Identity vs. Execution Contradiction Cross-Check',
    labelRoman: '01:40–03:40 · Identity vs. Execution Contradiction Cross-Check',
    detailEn: 'Calibrating self-reported goals vs. high-pressure career dilemma tradeoffs.',
    detailRoman: 'Aam aur mushkil faislon ke waqt response speed aur rawaiye ka mawazna.',
  },
  {
    id: 3,
    startSec: 220,
    endSec: 340,
    labelEn: '03:40–05:40 · Market Reality & Stress-Test Simulation',
    labelRoman: '03:40–05:40 · Market Reality & Stress-Test Simulation',
    detailEn: 'Comparing Traditional, Corporate, Digital/AI & Freelance trajectories for 2026–2031.',
    detailRoman: '2026–2031 ke liye Traditional, Corporate, Digital/AI aur Freelance raaston ka mawazna.',
  },
  {
    id: 4,
    startSec: 340,
    endSec: 460,
    labelEn: '05:40–07:40 · Mistake Audit & Model / Pathway Re-Engineering',
    labelRoman: '05:40–07:40 · Mistake Audit & Model / Pathway Re-Engineering',
    detailEn: 'Filtering out 2-year career traps and re-engineering your 30-60-90 day daily roadmap.',
    detailRoman: 'Waqt zaya karne wali fields nikal kar 30-60-90 day daily roadmap design karna.',
  },
  {
    id: 5,
    startSec: 460,
    endSec: 555,
    labelEn: '07:40–09:15 · Dual-Language (English + Roman Urdu) Synthesis & Zero-Fluff Audit',
    labelRoman: '07:40–09:15 · Dual-Language (English + Roman Urdu) Synthesis & Zero-Fluff Audit',
    detailEn: 'Drafting bilingual Parents Alignment Brief and verifying best-fit Smart Learning tracks.',
    detailRoman: 'English + Roman Urdu Parents Brief aur best-fit Smart Learning tracks ki tayari.',
  },
  {
    id: 6,
    startSec: 555,
    endSec: 600,
    labelEn: '09:15–10:00 · Final Quality Verification & My Vault Encryption Seal',
    labelRoman: '09:15–10:00 · Final Quality Verification & My Vault Encryption Seal',
    detailEn: 'Locking English & Roman Urdu 5-Part Career Diagnostic Blueprint to My Vault.',
    detailRoman: 'English aur Roman Urdu Career Diagnostic Blueprint ko My Vault mein save karna.',
  },
];

const IDEA_FLASHCARDS = [
  {
    tag: 'FOUNDER TELEMETRY · 01',
    titleEn: 'Pre-Orders Beat Logos & Websites',
    titleRoman: 'Logo Aur Website Se Pehle Pre-Orders Zaroori Hain',
    bodyEn:
      '82% of first-time Pakistani businesses lose capital buying stock or branding before 5 strangers pay. Your 14-day validation test fixes this first.',
    bodyRoman:
      '82% naye karobar stock aur branding par paisa zaya kar dete hain bina 5 asli buyers confirm kiye. Aapka 14-day test sab se pehle isay rokte hain.',
  },
  {
    tag: 'CAPITAL SHIELD · 02',
    titleEn: 'Respect Your Capital Half-Life',
    titleRoman: 'Apne Sarmaye Ki Half-Life Ko Samjhein',
    bodyEn:
      'Never spend more than 10% of starting capital on your first market validation test. Keep 90% safe until unit economics prove positive.',
    bodyRoman:
      'Pehle market test par apne kul sarmaye ka 10% se zyada kabhi na lagayein. Baqi 90% us waqt tak mehfooz rakhein jab tak munafa sabit na ho.',
  },
  {
    tag: 'GROWTH MATH · 03',
    titleEn: 'CAC vs. Gross Margin Rule',
    titleRoman: 'Customer Cost (CAC) Aur Margin Ka Usool',
    bodyEn:
      'If acquiring 1 customer costs more than 30% of gross profit per order, scaling ads only accelerates losses.',
    bodyRoman:
      'Agar ek customer lane ka kharch aapke gross margin ke 30% se zyada ho to ads barhane se sirf nuqsan tezi se barhta hai.',
  },
];

const CAREER_FLASHCARDS = [
  {
    tag: 'CAREER INSIGHT · 01',
    titleEn: 'Output Portfolio Beats Passive Certificates',
    titleRoman: 'Sirf Certificates Nahi, Asli Kaam Ka Proof Chalta Hai',
    bodyEn:
      'Employers and international clients hire demonstrable proof of work. Your 30-60-90 day plan builds tangible output every week.',
    bodyRoman:
      'Companies aur clients sirf certificate nahi balke aapke kaam ka saboot dekhte hain. Aapka 90-day plan har haftay asli output banwata hai.',
  },
  {
    tag: 'DECISION DISCIPLINE · 02',
    titleEn: 'Avoid the 2-Year Tutorial Trap',
    titleRoman: '2-Saal Tutorial Trap Se Bachein',
    bodyEn:
      'Switching fields every 3 months resets momentum to zero. Picking 1 primary + 1 aligned backup track multiplies 2-year income trajectory.',
    bodyRoman:
      'Har 3 mahinay baad field badalne se progress zero ho jati hai. 1 primary aur 1 sahi backup track par tikna aamdani ko tezi se barhata hai.',
  },
  {
    tag: 'FAMILY ALIGNMENT · 03',
    titleEn: 'Clear Timelines Build Parent Trust',
    titleRoman: 'Wazeh Timeline Se Walidain Ka Bharosa Banta Hai',
    bodyEn:
      'Parents worry about wasted years, not modern careers. A 90-day scorecard with clear milestones aligns the entire household.',
    bodyRoman:
      'Walidain ko waqt zaya hone ki fikar hoti hai. Wazeh 90-day milestones aur haftawar report poore ghar ko mutmain karti hai.',
  },
];

function formatMmSs(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(clamped / 60);
  const s = clamped % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const DeepAuditRoom: React.FC<DeepAuditRoomProps> = ({
  language,
  counselorMode,
  firstName,
  city,
  recommendedSkillOrIdea,
  reportAuditStartedAt,
  reportUnlockAt,
  reportApprovedEarly = false,
  reportDataReady = false,
  paymentVerificationStatus,
  answers,
  ideaAnswers,
  onOpenVault,
  onAuditComplete,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [cardIndex, setCardIndex] = useState(0);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [meetingModalType, setMeetingModalType] = useState<'physical' | 'online'>('physical');
  const [showRevealBanner, setShowRevealBanner] = useState(false);

  const isIdea = counselorMode === 'idea';
  const totalDurationMs = Math.max(60_000, reportUnlockAt - reportAuditStartedAt || TEN_MINUTES_MS);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const remainingMs = Math.max(0, reportUnlockAt - nowMs);
  const elapsedMs = Math.min(totalDurationMs, Math.max(0, totalDurationMs - remainingMs));
  const elapsedSec = Math.floor(elapsedMs / 1000);
  const remainingSec = Math.ceil(remainingMs / 1000);
  const progressPct = Math.min(
    100,
    Math.max(0, (elapsedMs / totalDurationMs) * 100)
  );

  const normalizedVerif = String(paymentVerificationStatus || '').toUpperCase();
  const isPaymentApproved =
    normalizedVerif === 'APPROVED' || normalizedVerif === 'VERIFIED';
  const isTimerComplete = remainingMs <= 0;
  const canUnlockReport =
    isPaymentApproved &&
    (isTimerComplete || reportApprovedEarly) &&
    reportDataReady;

  useEffect(() => {
    if (canUnlockReport) {
      setShowRevealBanner(true);
      const t = window.setTimeout(() => {
        onAuditComplete();
      }, 1200);
      return () => window.clearTimeout(t);
    }
  }, [canUnlockReport, onAuditComplete]);

  const phases = isIdea ? IDEA_AUDIT_PHASES : CAREER_AUDIT_PHASES;
  const flashcards = isIdea ? IDEA_FLASHCARDS : CAREER_FLASHCARDS;
  const activeCard = flashcards[cardIndex % flashcards.length];

  const feedLines = useMemo(() => {
    if (isIdea) {
      return [
        `Checkpoint 01 · Capital Bracket & Burn Envelope Indexed (${ideaAnswers.initialCapitalBracket || 'Calibrating'})`,
        `Checkpoint 02 · Competitive Intensity & Edge Matrix Parsed`,
        `Checkpoint 03 · 14-Day <=10% Micro-Experiment Budget Locked`,
        `Checkpoint 04 · Behavioral Timing & Decision Decay Evaluated`,
        `Checkpoint 05 · Bilingual 8-Module Venture Blueprint Queued`,
      ];
    }
    return [
      `Checkpoint 01 · 7-Submit (27 Psychometric Questions) Signals Indexed`,
      `Checkpoint 02 · Device Access Fairly Calibrated (${answers.device || 'Verified'})`,
      `Checkpoint 03 · Temporal Decision Speed & Consistency Mapped`,
      `Checkpoint 04 · 5-Year Pathway Economics & Trap Filters Applied`,
      `Checkpoint 05 · Bilingual 5-Part Career Diagnostic Blueprint Queued`,
    ];
  }, [isIdea, ideaAnswers.initialCapitalBracket, answers.device]);

  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progressPct / 100) * circumference;

  const accentColor = isIdea ? '#818CF8' : '#818CF8';
  const secondaryAccent = isIdea ? '#A5B4FC' : '#C7D2FE';

  return (
    <div className="mx-auto max-w-6xl px-3 sm:px-6 py-6 sm:py-10 space-y-6">
      {isPaymentApproved && !isTimerComplete && (
        <div className="beam-jade-gold sv-surface-elevated rounded-2xl border border-[#818CF8]/45 bg-[#081210] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#A5B4FC]">
            <Clock className="h-4 w-4 shrink-0 text-[#818CF8]" />
            <span>
              {language === 'roman'
                ? 'Payment Verified! Deep Psychometric Audit chal raha hai — timer complete hotay hi report unlock ho jayegi.'
                : 'Payment Verified! Deep Psychometric Synthesis in progress — report unlocks automatically when the audit timer completes.'}
            </span>
          </div>
          <span className="no-border-anim rounded-md border border-[#818CF8]/40 bg-[#818CF8]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#A5B4FC]">
            Payment Verified · Synthesizing
          </span>
        </div>
      )}

      {!isPaymentApproved && paymentVerificationStatus !== 'REJECTED' && (
        <div className="beam-gold-black sv-surface-elevated rounded-2xl border border-[#818CF8]/45 bg-[#0C0B14] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#C7D2FE]">
            <Clock className="h-4 w-4 shrink-0 text-[#818CF8]" />
            <span>
              {isTimerComplete
                ? language === 'roman'
                  ? '10-Minute Deep Audit Mukammal! Admin payment approval verify hotay hi aapki report foran open ho jayegi.'
                  : '10-Minute Deep Audit Complete! Awaiting final Admin payment verification to unlock your report.'
                : 'Payment Submitted — Manual Verification in Progress (Report unlocks once timer completes & Admin approves).'}
            </span>
          </div>
          <span className="no-border-anim rounded-md border border-[#818CF8]/40 bg-[#818CF8]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#C7D2FE]">
            {isTimerComplete ? 'Awaiting Admin Approval' : 'Pending Admin Review'}
          </span>
        </div>
      )}

      {showRevealBanner && (
        <div className="beam-jade-gold sv-surface-card rounded-2xl bg-[#050508] px-5 py-4 text-center shadow-[0_0_40px_rgba(129,140,248,0.28)]">
          <p className="font-display text-base sm:text-lg font-extrabold text-[#A5B4FC]">
            {isIdea
              ? language === 'roman'
                ? '100.0% Deep Audit Mukammal! Aapki Bilingual 8-Module Report Unlock Ho Rahi Hai...'
                : '100.0% Deep Audit Complete! Unlocking Your Bilingual 8-Module Intelligence Report...'
              : language === 'roman'
              ? '100.0% Deep Audit Mukammal! Aapka Bilingual 5-Part Career Diagnostic Blueprint Unlock Ho Raha Hai...'
              : '100.0% Deep Audit Complete! Unlocking Your Bilingual 5-Part Career Diagnostic Blueprint...'}
          </p>
        </div>
      )}

      {/* TOP HUD */}
      <section className="beam-prism-8 beam-thick beam-slow sv-surface-card relative overflow-hidden rounded-2xl bg-[#050508] p-5 sm:p-8 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full blur-[110px]"
          style={{ backgroundColor: isIdea ? 'rgba(129,140,248,0.16)' : 'rgba(129,140,248,0.16)' }}
        />

        <div className="relative grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
          {/* Circular Gauge */}
          <div className="beam-gold-black beam-thick sv-surface-elevated flex flex-col items-center justify-center rounded-2xl bg-[#0C0B14] p-5 text-center lg:col-span-4">
            <span
              className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-widest"
              style={{ color: secondaryAccent }}
            >
              <Cpu className="h-3.5 w-3.5 animate-pulse" />
              <span>{isIdea ? 'VENTURE NEURAL AUDIT' : 'CAREER NEURAL AUDIT'}</span>
            </span>

            <div className="relative mt-3 flex h-36 w-36 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 136 136">
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="7"
                />
                <circle
                  cx="68"
                  cy="68"
                  r={radius}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{
                    filter: `drop-shadow(0 0 10px ${accentColor})`,
                    transition: 'stroke-dashoffset 0.8s ease-out',
                  }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-mono text-2xl font-extrabold text-[#F8FAFC]">
                  {progressPct.toFixed(1)}%
                </span>
                <span className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  AUDIT LOCK
                </span>
              </div>
            </div>

            <div className="mt-4 grid w-full grid-cols-2 gap-2 text-xs">
              <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-2.5">
                <p className="text-[10px] text-[#94A3B8]">Time Elapsed</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-[#F8FAFC]">
                  {formatMmSs(elapsedSec)}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-2.5">
                <p className="text-[10px] text-[#94A3B8]">Remaining</p>
                <p
                  className="mt-0.5 font-mono text-sm font-bold"
                  style={{ color: secondaryAccent }}
                >
                  {formatMmSs(remainingSec)}
                </p>
              </div>
            </div>
          </div>

          {/* Right HUD Headline + Actions */}
          <div className="space-y-4 lg:col-span-8">
            <div className="no-border-anim inline-flex items-center gap-2 rounded-lg border border-[#818CF8]/35 bg-[#0C0B14] px-3 py-1 font-mono text-[11px] font-bold text-[#C7D2FE]">
              <Clock className="h-3.5 w-3.5 text-[#818CF8]" />
              <span>10:00 Executive Behavioral &amp; Market Audit Room</span>
            </div>

            <h1 className="font-display text-xl sm:text-3xl font-extrabold text-grad-prism">
              {isIdea
                ? language === 'roman'
                  ? `${firstName}, Aapke Business Idea Ki 10-Minute Deep Audit Jari Hai`
                  : `${firstName}, Your Venture Deep Audit Room Is Live`
                : language === 'roman'
                ? `${firstName}, Aapke Career Blueprint Ki 10-Minute Deep Audit Jari Hai`
                : `${firstName}, Your Career Deep Audit Room Is Live`}
            </h1>

            <p className="text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
              {isIdea
                ? language === 'roman'
                  ? 'Hamara engine aapke 25 jawabat, capital runway, unit economics aur decision timing ko cross-check kar ke English + Roman Urdu mein 8-Module Venture Blueprint tayar kar raha hai. Yeh timer My Vault mein bhi sync rehta hai.'
                  : 'Our analytical engine is cross-checking your 25 responses, capital runway, unit economics, and decision telemetry to seal your bilingual 8-Module Venture Blueprint. Countdown stays synced in My Vault.'
                : language === 'roman'
                ? 'Hamara engine aapke 7 Submits (27 Psychometric Questions), device setup aur decision timing ko analyze kar ke English + Roman Urdu mein 5-Part Career Diagnostic Blueprint tayar kar raha hai. Yeh timer My Vault mein bhi sync rehta hai.'
                : 'Our analytical engine is synthesizing all 7 Submits (27 Psychometric Questions), device calibration, and decision telemetry into your bilingual 5-Part Career Diagnostic Blueprint. Countdown stays synced in My Vault.'}
            </p>

            {/* Linear Progress Bar */}
            <div>
              <div className="mb-1.5 flex items-center justify-between font-mono text-[11px] text-[#94A3B8]">
                <span>00:00</span>
                <span className="font-bold text-[#C7D2FE]">
                  {progressPct.toFixed(1)}% Complete · 10:00 Window
                </span>
                <span>10:00</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{
                    width: `${progressPct}%`,
                    background: isIdea
                      ? 'linear-gradient(90deg, #818CF8, #818CF8)'
                      : 'linear-gradient(90deg, #818CF8, #6366F1, #818CF8)',
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              {onOpenVault && (
                <button
                  type="button"
                  onClick={onOpenVault}
                  className="btn-jade-dark no-border-anim inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shrink-0"
                >
                  <FolderLock className="h-4 w-4" />
                  <span>Track in My Vault</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMeetingModalType('physical');
                  setIsMeetingModalOpen(true);
                }}
                className="amber-cta no-border-anim inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#050508] shrink-0"
              >
                <Calendar className="h-4 w-4" />
                <span>Book 1-on-1 Physical Meeting</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMeetingModalType('online');
                  setIsMeetingModalOpen(true);
                }}
                className="btn-jade-dark no-border-anim inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold shrink-0"
              >
                <Video className="h-4 w-4" />
                <span>Book 1-on-1 Online Meeting</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6 SEQUENTIAL AUDIT PHASES + NEURAL STREAM + FLASH CARDS */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 6 Audit Phases */}
        <section className="beam-violet-gold beam-slow sv-surface-card rounded-2xl bg-[#050508] p-5 sm:p-6 lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
            <h2 className="font-display text-base sm:text-lg font-extrabold text-grad-gold">
              6-Stage Behavioral &amp; Market Audit Sequence
            </h2>
            <span className="font-mono text-[11px] font-bold text-[#818CF8]">
              LIVE SYNC
            </span>
          </div>

          <div className="space-y-2.5">
            {phases.map((phase) => {
              const isCompleted = elapsedSec >= phase.endSec;
              const isActive =
                !isCompleted && elapsedSec >= phase.startSec && elapsedSec < phase.endSec;
              const phaseRemainingSec = Math.max(0, phase.endSec - elapsedSec);
              const rm = Math.floor(phaseRemainingSec / 60);
              const rs = phaseRemainingSec % 60;

              return (
                <div
                  key={phase.id}
                  className={`rounded-xl border p-3.5 transition-all ${
                    isCompleted
                      ? 'border-[#818CF8]/40 bg-[#818CF8]/8'
                      : isActive
                      ? 'border-[#818CF8]/55 bg-[#0C0B14] shadow-[0_0_24px_rgba(129,140,248,0.14)]'
                      : 'border-white/[0.07] bg-[#0C0B14]/70 opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold text-[#F8FAFC]">
                      {language === 'roman' ? phase.labelRoman : phase.labelEn}
                    </span>
                    {isCompleted ? (
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-[#A5B4FC]">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Completed ✓</span>
                      </span>
                    ) : isActive ? (
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#C7D2FE]">
                        <span className="h-2 w-2 rounded-full bg-[#818CF8] animate-ping" />
                        <span>
                          In Progress — ~{rm}m {rs}s left
                        </span>
                      </span>
                    ) : (
                      <span className="font-mono text-[11px] text-[#94A3B8]">
                        Next
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#CBD5E1]">
                    {language === 'roman' ? phase.detailRoman : phase.detailEn}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Live Neural Pulse + Interactive Flash-Cards */}
        <div className="space-y-6 lg:col-span-5">
          {/* Neural Pulse Feed */}
          <section className="beam-jade-gold beam-slow sv-surface-card rounded-2xl bg-[#050508] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="h-4.5 w-4.5 text-[#818CF8] animate-pulse" />
                <h3 className="font-display text-sm font-bold text-[#F8FAFC]">
                  {isIdea ? 'Live Neural Telemetry Stream' : 'Live Executive Diagnostic Stream'}
                </h3>
              </div>
              <span className="font-mono text-[10px] text-[#C7D2FE]">
                ENCRYPTED
              </span>
            </div>

            {/* Animated Bars */}
            <div className="flex h-12 items-end gap-1.5 rounded-xl border border-white/[0.08] bg-[#0C0B14] px-3 py-2">
              {[42, 78, 55, 92, 64, 84, 48, 96, 70, 58, 88, 62].map((h, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-full animate-pulse"
                  style={{
                    height: `${Math.max(25, ((h + elapsedSec * 7 + i * 11) % 85) + 15)}%`,
                    background: isIdea ? '#818CF8' : '#818CF8',
                    opacity: 0.8,
                    animationDelay: `${i * 90}ms`,
                  }}
                />
              ))}
            </div>

            <div className="space-y-2">
              {feedLines.map((line, idx) => {
                const lit = idx <= Math.floor((progressPct / 100) * feedLines.length);
                return (
                  <div
                    key={line}
                    className={`flex items-center gap-2 rounded-lg border px-3 py-2 font-mono text-[11px] ${
                      lit
                        ? 'border-[#818CF8]/35 bg-[#818CF8]/10 text-[#A5B4FC]'
                        : 'border-white/[0.06] bg-[#0C0B14] text-[#94A3B8]/65'
                    }`}
                  >
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                    <span className="truncate">{line}</span>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Interactive Executive Strategy Flash-Card */}
          <section className="beam-gold-black beam-med sv-surface-card rounded-2xl bg-[#050508] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C7D2FE]">
                <Sparkles className="h-3.5 w-3.5 text-[#818CF8]" />
                <span>{activeCard.tag}</span>
              </span>
              <span className="font-mono text-[10px] text-[#94A3B8]">
                {(cardIndex % flashcards.length) + 1}/{flashcards.length}
              </span>
            </div>

            <h3 className="font-display text-base font-extrabold text-[#F8FAFC]">
              {language === 'roman' ? activeCard.titleRoman : activeCard.titleEn}
            </h3>

            <p className="text-xs leading-relaxed text-[#CBD5E1]">
              {language === 'roman' ? activeCard.bodyRoman : activeCard.bodyEn}
            </p>

            <button
              type="button"
              onClick={() => setCardIndex((prev) => prev + 1)}
              className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              <span>Next Insight</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </section>
        </div>
      </div>

      {/* Inline Physical Meeting Modal while Audit Runs */}
      {isMeetingModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-3 sm:p-6 backdrop-blur-md"
        >
          <div className="beam-gold-black beam-thick sv-surface-card relative my-auto w-full max-w-4xl rounded-2xl bg-[#050508] p-2 sm:p-4">
            <button
              type="button"
              onClick={() => setIsMeetingModalOpen(false)}
              aria-label="Close meeting modal"
              className="no-border-anim absolute right-4 top-4 z-10 rounded-lg border border-white/[0.12] bg-[#0C0B14] p-2 text-[#CBD5E1] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
            <PhysicalMeetingCalendar
              language={language}
              counselorMode={counselorMode}
              studentName={firstName}
              city={city}
              recommendedSkill={recommendedSkillOrIdea}
              initialMeetingType={meetingModalType}
            />
          </div>
        </div>
      )}
    </div>
  );
};
