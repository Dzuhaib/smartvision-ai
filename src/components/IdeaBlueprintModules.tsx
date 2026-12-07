import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Lightbulb,
  MessageCircle,
  Rocket,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { IdeaAnswers, IdeaBlueprint } from '../types/career';
import {
  IdeaEightModuleLangContent,
  ReportLanguage,
} from '../types/intelligenceReport';
import {
  buildSmartLearningWhatsAppUrl,
  selectThreeSmartLearningDeals,
} from '../data/smartLearningDeals';
import {
  getActiveViralStateSync,
  getCounselorConfigSync,
  telemetryStore,
} from '../services/telemetryStore';

interface IdeaBlueprintModulesProps {
  blueprint: IdeaBlueprint;
  eightModules: IdeaEightModuleLangContent;
  languageTab: ReportLanguage;
  firstName: string;
  voucherCode: string;
  vipDiscountPkr: number;
  ideaAnswers?: IdeaAnswers;
  onClaimTrack?: (trackTitle: string) => void;
}

export const IdeaBlueprintModules: React.FC<IdeaBlueprintModulesProps> = ({
  blueprint,
  eightModules,
  languageTab,
  firstName,
  voucherCode,
  ideaAnswers,
}) => {
  const [copiedInvite, setCopiedInvite] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState(false);

  const advisorWhatsApp = getCounselorConfigSync().whatsappAdvisorNumber;

  const isRoman = languageTab === 'roman';
  const score = Math.min(100, Math.max(0, eightModules.module1.scorePercent));
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  const badge = eightModules.module1.statusBadge;
  const scoreAccent =
    badge === 'HIGH POTENTIAL'
      ? '#818CF8'
      : badge === 'NEEDS RE-ENGINEERING'
      ? '#6366F1'
      : '#818CF8';

  const viral = getActiveViralStateSync(firstName);
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://smartvision.pk';
  const shareUrl = `${origin}/?ref=${viral.referralCode}`;

  const handleCopyViralInvite = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      // ignore clipboard errors
    }
    void telemetryStore.recordDnaCardShared(blueprint.ideaTitle, isRoman ? 'roman' : 'en');
    setCopiedInvite(true);
    window.setTimeout(() => setCopiedInvite(false), 2400);
  };

  const handleShareWhatsApp = () => {
    void telemetryStore.recordDnaCardShared(blueprint.ideaTitle, isRoman ? 'roman' : 'en');
    const shareText = isRoman
      ? `Assalam-o-Alaikum! Maine Smart Vision AI Counselor par apne business idea ka 8-Module Audit karwaya aur ${score}% Venture Viability Score mila (${badge}). Apne kisi dost ka idea bhi loss se bachayein: ${shareUrl}`
      : `I just audited my startup idea on Smart Vision AI Counselor and received an 8-Module Decision Intelligence Report (${score}% Viability · ${badge})! Validate your idea before risking capital: ${shareUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(shareText)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleCopyVoucher = async () => {
    void telemetryStore.recordVoucherCopied(voucherCode, isRoman ? 'roman' : 'en');
    try {
      await navigator.clipboard.writeText(voucherCode);
    } catch {
      // ignore
    }
    setCopiedVoucher(true);
    window.setTimeout(() => setCopiedVoucher(false), 2000);
  };

  const recommendedDeals = useMemo(() => {
    const existing = eightModules.module8?.deals;
    if (existing && existing.length === 3) {
      return existing.map((d) => ({
        ...d,
        svVipNotice: isRoman
          ? `SV-VIP Scholarship Eligible · Code: ${voucherCode}`
          : `SV-VIP Scholarship Eligible · Code: ${voucherCode}`,
      }));
    }
    const generated = selectThreeSmartLearningDeals({
      mode: 'idea',
      ideaAnswers: ideaAnswers || {
        coreBusinessIdea: blueprint.ideaTitle,
        ideaCategory: blueprint.ideaCategory,
        budget: blueprint.budgetTier,
      },
      voucherCode,
    });
    return isRoman ? generated.romanUrdu : generated.english;
  }, [eightModules.module8?.deals, ideaAnswers, blueprint.ideaTitle, blueprint.ideaCategory, blueprint.budgetTier, voucherCode, isRoman]);

  const solutionDirectiveText =
    eightModules.module8?.solutionDirective ||
    (isRoman
      ? 'Kaamyabi hasil karne aur apna waqt ya sarmaya zaya hone se bachane ke liye, aapko yeh verified training Smart Learning se karni hogi — Smart Learning ke verified certificate ke sath yeh practical skills seekhein.'
      : 'To succeed and avoid wasting time or capital, you must complete these verified practical trainings through Smart Learning — master these execution skills with a Smart Learning Verified Certificate.');

  const m5 = eightModules.module5;
  const maxHalfLife = Math.max(1, m5.pivotedHalfLifeDays, m5.capitalHalfLifeDays);

  return (
    <div className="space-y-6">
      {/* MODULE 1: SCORE & EXECUTIVE VERDICT */}
      <section className="beam-gold-black beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-5 sm:p-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center">
          <div className="beam-jade-gold beam-slow flex flex-col items-center justify-center rounded-2xl bg-[#050508]/95 p-6 text-center shadow-[0_0_28px_rgba(129,140,248,0.12)] lg:col-span-4">
            <div className="mb-3 flex w-full items-center justify-between font-mono text-[10px] tracking-[0.12em] text-[#CBD5E1]">
              <span>MODULE 01 · VERDICT</span>
              <span className="inline-flex items-center gap-1.5 text-[#A5B4FC]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#818CF8]" />
                25 SIGNALS
              </span>
            </div>

            <div className="relative flex h-36 w-36 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 128 128">
                <circle cx="64" cy="64" r={radius} fill="none" stroke="#1E1B2E" strokeWidth="6" />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke={scoreAccent}
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ filter: `drop-shadow(0 0 8px ${scoreAccent})` }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <div className="flex items-baseline gap-0.5">
                  <span className="font-display text-3xl font-extrabold text-grad-gold">
                    {score}
                  </span>
                  <span className="font-mono text-xs font-bold text-[#A5B4FC]">%</span>
                </div>
                <span className="mt-0.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-[#CBD5E1]">
                  VIABILITY
                </span>
              </div>
            </div>

            <span
              className={`mt-3 rounded-lg border px-3 py-1 font-mono text-xs font-bold ${
                badge === 'HIGH POTENTIAL'
                  ? 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#A5B4FC]'
                  : badge === 'NEEDS RE-ENGINEERING'
                  ? 'border-[#6366F1]/45 bg-[#6366F1]/15 text-[#A5B4FC]'
                  : 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#C7D2FE]'
              }`}
            >
              {badge}
            </span>
            <p className="mt-2 text-[11px] text-[#CBD5E1]">
              {blueprint.ideaCategory} · {blueprint.budgetTier}
            </p>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-mono font-bold text-[#A5B4FC]">
                <Lightbulb className="h-4 w-4 text-[#818CF8]" />
                <span>8-MODULE VENTURE DECISION INTELLIGENCE REPORT</span>
              </span>
            </div>

            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white print-text-dark">
              {blueprint.ideaTitle}
            </h2>

            <p className="font-display text-sm sm:text-base font-bold text-grad-gold">
              {eightModules.module1.verdictHeadline}
            </p>

            <div className="space-y-2 rounded-xl border border-[#818CF8]/30 bg-[#050508]/85 p-4">
              {eightModules.module1.verdictLines.map((line) => (
                <p key={line} className="text-xs sm:text-sm leading-relaxed text-[#E2E8F0]">
                  • {line}
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* MODULE 2: PSYCHOLOGICAL REALITY GAP & TEMPORAL DECAY */}
      <section className="beam-violet-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
              MODULE 02 · PSYCHOLOGICAL REALITY GAP™ &amp; TEMPORAL DECAY
            </p>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white">
              {isRoman
                ? 'Behavioral & Decision Telemetry vs. Founder Claims'
                : 'Behavioral & Decision Telemetry vs. Founder Claims'}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg border border-[#818CF8]/45 bg-[#818CF8]/15 px-3 py-1 font-mono text-xs font-bold text-[#C7D2FE]">
              {eightModules.module2.temporalDecayPattern}
            </span>
            <span className="rounded-lg border border-[#6366F1]/45 bg-[#6366F1]/15 px-3 py-1 font-mono text-xs font-bold text-[#A5B4FC]">
              Gap: {eightModules.module2.gapPercent}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#6366F1]/25 bg-[#050508]/90 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#CBD5E1]">Self-Reported Confidence</span>
              <span className="font-mono font-bold text-[#A5B4FC]">
                {eightModules.module2.selfReportedConfidence}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#6366F1]"
                style={{ width: `${eightModules.module2.selfReportedConfidence}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#818CF8]/25 bg-[#050508]/90 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#CBD5E1]">Observed Consistency Score</span>
              <span className="font-mono font-bold text-[#A5B4FC]">
                {eightModules.module2.observedConsistency}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#818CF8] to-[#818CF8]"
                style={{ width: `${eightModules.module2.observedConsistency}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#050508]/90 px-4 py-3 text-xs">
          <div className="flex items-center gap-2 text-[#CBD5E1]">
            <Activity className="h-4 w-4 shrink-0 text-[#A5B4FC]" />
            <span>{eightModules.module2.temporalDecaySummary}</span>
          </div>
          <span className="font-mono text-[11px] font-bold text-[#A5B4FC]">
            Baseline {eightModules.module2.baselineSpeedSeconds}s → Hard {eightModules.module2.hardQuestionSpeedSeconds}s
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508] text-[#CBD5E1]">
              <tr>
                <th className="px-4 py-3 font-semibold">Founder Claim</th>
                <th className="px-4 py-3 font-semibold">Observed Behavioral Evidence</th>
                <th className="px-4 py-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] bg-[#0C0B14]">
              {eightModules.module2.evidenceRows.map((row) => (
                <tr key={row.claim}>
                  <td className="px-4 py-3 font-medium text-white">{row.claim}</td>
                  <td className="px-4 py-3 text-[#CBD5E1]">{row.observedBehavior}</td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                        row.status === 'Aligned'
                          ? 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#A5B4FC]'
                          : row.status === 'Gap'
                          ? 'border-[#F43F5E]/45 bg-[#F43F5E]/15 text-[#FDA4AF]'
                          : 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#C7D2FE]'
                      }`}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODULE 3: BRUTALLY HONEST MISTAKE AUDIT */}
      <section className="beam-rose-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-5 sm:p-7 space-y-4">
        <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-3">
          <AlertTriangle className="h-5 w-5 text-[#F43F5E]" />
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FDA4AF]">
              MODULE 03 · BRUTALLY HONEST MISTAKE AUDIT
            </p>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
              {isRoman
                ? '45 Din Mein Sarmaya Zaya Karne Wali 4 Asli Khamiyan'
                : 'Critical Flaws & Projected 45-Day Capital Damage'}
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {eightModules.module3.flaws.map((flaw) => (
            <div
              key={flaw.title}
              className="rounded-xl border border-[#F43F5E]/22 bg-[#050508]/90 p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-white">
                  {flaw.title}
                </h3>
                <span
                  className={`rounded px-2 py-0.5 font-mono text-[10px] font-bold ${
                    flaw.severity === 'Critical'
                      ? 'bg-[#F43F5E]/20 text-[#FDA4AF]'
                      : 'bg-[#818CF8]/20 text-[#C7D2FE]'
                  }`}
                >
                  {flaw.severity}
                </span>
              </div>
              <p className="text-xs text-[#CBD5E1]">{flaw.sourceEvidence}</p>
              <p className="rounded-lg border border-[#F43F5E]/25 bg-[#F43F5E]/10 px-3 py-2 text-xs font-medium text-[#FDA4AF]">
                45-Day Damage: {flaw.day45Damage}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* MODULE 4: IDEA RE-ENGINEERING ENGINE & UNIT ECONOMICS */}
      <section className="beam-jade-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl bg-gradient-to-br from-[#818CF8]/10 via-[#0C0B14] to-[#050508] p-5 sm:p-7 space-y-5">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
              MODULE 04 · IDEA RE-ENGINEERING ENGINE™
            </p>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white">
              {eightModules.module4.reEngineeredModel}
            </h2>
          </div>
          <span className="rounded-lg border border-[#6366F1]/40 bg-[#6366F1]/14 px-3 py-1 font-mono text-[10px] font-bold text-[#A5B4FC]">
            {eightModules.module4.stepsBadge}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/[0.08] bg-[#050508]/85 p-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#CBD5E1]">
              Original Raw Model
            </p>
            <p className="mt-1.5 text-xs sm:text-sm text-[#CBD5E1]">
              {eightModules.module4.originalRawModel}
            </p>
          </div>
          <div className="rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/10 p-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#A5B4FC]">
              Re-Engineered Lean Shift
            </p>
            <p className="mt-1.5 text-xs sm:text-sm font-medium text-white">
              {eightModules.module4.modelShiftSummary}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {[
            { label: 'Selling Price', value: eightModules.module4.unitEconomics.sellingPricePkr },
            { label: 'Unit Cost', value: eightModules.module4.unitEconomics.unitCostPkr },
            { label: 'Gross Margin', value: eightModules.module4.unitEconomics.grossMarginPercent },
            { label: 'Target CAC', value: eightModules.module4.unitEconomics.targetCacPkr },
            { label: 'Pre-Order Rule', value: eightModules.module4.unitEconomics.preOrderStructure },
          ].map((u) => (
            <div
              key={u.label}
              className="rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3"
            >
              <p className="text-[10px] text-[#CBD5E1]">{u.label}</p>
              <p className="mt-1 font-mono text-xs font-bold text-[#A5B4FC]">
                {u.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* MODULE 5: CAPITAL HALF-LIFE & FAILURE SIMULATOR */}
      <section className="beam-gold-black beam-thick beam-xslow sv-surface-card print-surface rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <Flame className="h-5 w-5 text-[#818CF8]" />
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                MODULE 05 · CAPITAL HALF-LIFE &amp; FAILURE SIMULATOR
              </p>
              <h2 className="font-display text-lg font-extrabold text-white">
                {isRoman
                  ? 'Raw Runway vs. Pivoted Capital Survival'
                  : 'Raw Runway vs. Pivoted Capital Survival Curve'}
              </h2>
            </div>
          </div>
          <span className="font-mono text-xs text-[#CBD5E1]">
            Capital: PKR {m5.startingCapitalPkr.toLocaleString()} · Est. Burn: PKR{' '}
            {m5.estimatedMonthlyBurnPkr.toLocaleString()}/mo
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#F43F5E]/30 bg-[#F43F5E]/8 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#FDA4AF]">Unvalidated Burn Half-Life</span>
              <span className="font-mono font-bold text-white">
                {m5.capitalHalfLifeDays} Days ({m5.currentExpiryLabel})
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[#F43F5E]"
                style={{ width: `${Math.round((m5.capitalHalfLifeDays / maxHalfLife) * 100)}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#818CF8]/35 bg-[#818CF8]/8 p-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#A5B4FC]">Pivoted Lean Half-Life</span>
              <span className="font-mono font-bold text-white">
                {m5.pivotedHalfLifeDays} Days ({m5.pivotedRunwayLabel})
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-[#818CF8]"
                style={{ width: `${Math.round((m5.pivotedHalfLifeDays / maxHalfLife) * 100)}%` }}
              />
            </div>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-[#CBD5E1]">{m5.simulatorNote}</p>
      </section>

      {/* MODULE 6: ZERO-RISK 14-DAY VALIDATION & MODULE 7: 30-60-90 + STOP-LOSS SHIELD */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="beam-jade-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-5 sm:p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-3">
            <Rocket className="h-5 w-5 text-[#A5B4FC]" />
            <div>
              <p className="font-mono text-[10px] font-bold text-[#A5B4FC]">
                MODULE 06 · 14-DAY VALIDATION (&lt;=10% CAPITAL)
              </p>
              <h3 className="font-display text-lg font-bold text-white">
                {eightModules.module6.experimentTitle}
              </h3>
            </div>
          </div>

          <div className="rounded-xl border border-[#818CF8]/35 bg-[#818CF8]/10 p-3 text-xs">
            <p className="font-mono font-bold text-[#A5B4FC]">
              Max Test Budget: {eightModules.module6.maxTestBudgetPkr}
            </p>
            <p className="mt-1 text-[#D1FAE5]">{eightModules.module6.budgetCapNote}</p>
          </div>

          <div className="space-y-3">
            {eightModules.module6.steps.map((item) => (
              <div
                key={item.dayRange}
                className="rounded-xl border border-white/[0.08] bg-[#050508]/85 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-[#A5B4FC]">
                    {item.dayRange}
                  </span>
                  <span className="rounded-md bg-[#818CF8]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-[#A5B4FC]">
                    Pass: {item.passSignal}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#E2E8F0]">
                  {item.action}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="beam-rose-gold beam-thick beam-slow beam-rev sv-surface-card print-surface rounded-2xl p-5 sm:p-6 lg:col-span-6 space-y-4">
          <div className="flex items-center gap-2.5 border-b border-white/[0.08] pb-3">
            <ShieldAlert className="h-5 w-5 text-[#F43F5E]" />
            <div>
              <p className="font-mono text-[10px] font-bold text-[#A5B4FC]">
                MODULE 07 · 30-60-90 EXECUTION &amp; STOP-LOSS SHIELD
              </p>
              <h3 className="font-display text-lg font-bold text-white">
                Capital Protection &amp; Phased Rollout
              </h3>
            </div>
          </div>

          <div className="rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/10 p-3.5 text-xs font-semibold leading-relaxed text-[#C7D2FE]">
            {eightModules.module7.stopLossTriggerRule}
          </div>

          <div className="space-y-2">
            {eightModules.module7.stopLossRedFlags.map((rf) => (
              <div
                key={rf}
                className="flex items-start gap-2 rounded-xl border border-[#F43F5E]/25 bg-[#050508]/90 p-3 text-xs text-[#E2E8F0]"
              >
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FDA4AF]" />
                <span>{rf}</span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
            {eightModules.module7.phases.map((phase) => (
              <div
                key={phase.phaseLabel}
                className="rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3"
              >
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-bold text-[#A5B4FC]">
                  <CalendarCheck className="h-3 w-3" />
                  {phase.phaseLabel}
                </span>
                <p className="mt-1 font-display text-xs font-bold text-white">
                  {phase.focus}
                </p>
                <ul className="mt-1.5 space-y-1">
                  {phase.tasks.map((t) => (
                    <li key={t} className="text-[11px] leading-snug text-[#CBD5E1]">
                      • {t}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* MODULE 8: SMART LEARNING VERIFIED VENTURE DEALS (3 TAILORED DEALS - ZERO PRICES) */}
      <section className="beam-gold-black beam-thick beam-xslow sv-surface-card print-surface rounded-2xl bg-gradient-to-br from-[#818CF8]/10 via-[#0C0B14] to-[#818CF8]/10 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#A5B4FC]" />
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                MODULE 08 · SMART LEARNING VERIFIED SKILL DEALS
              </p>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white">
                {isRoman
                  ? `${firstName} Ke Venture Ke Liye 3 Verified Training Deals`
                  : `3 Tailored Smart Learning Verified Trainings for ${firstName}'s Venture`}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="rounded-xl border border-[#818CF8]/50 bg-[#050508] px-3.5 py-2 font-mono text-xs font-extrabold text-[#C7D2FE]">
              SV-VIP · {voucherCode}
            </div>
            <button
              type="button"
              onClick={() => void handleCopyVoucher()}
              className="no-print amber-cta no-border-anim rounded-xl px-3.5 py-2 text-xs font-extrabold text-[#050508]"
            >
              <span>{copiedVoucher ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-[#818CF8]/35 bg-[#050508]/90 px-4 py-3.5 text-xs sm:text-sm leading-relaxed text-[#E2E8F0]">
          <p className="font-semibold text-[#A5B4FC]">
            {isRoman ? 'Smart Learning Action Directive:' : 'Smart Learning Action Directive:'}
          </p>
          <p className="mt-1">{solutionDirectiveText}</p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {recommendedDeals.map((deal, idx) => {
            const isPrimary = deal.tierRole === 'primary' || idx === 0;
            const waHref = buildSmartLearningWhatsAppUrl({
              advisorPhone: advisorWhatsApp,
              firstName,
              dealTitle: deal.title,
            });
            const beamClass =
              idx === 0
                ? 'beam-gold-black beam-thick beam-med'
                : idx === 1
                ? 'beam-jade-gold beam-thick beam-slow beam-rev'
                : 'beam-violet-gold beam-thick beam-slow';
            return (
              <article
                key={deal.dealId}
                className={`${beamClass} flex flex-col justify-between rounded-2xl p-4 sm:p-5 transition-all ${
                  isPrimary
                    ? 'bg-gradient-to-b from-[#818CF8]/14 via-[#0C0B14] to-[#050508] shadow-[0_0_28px_rgba(129,140,248,0.16)]'
                    : 'bg-[#050508]/95'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-md border px-2.5 py-1 font-mono text-[10px] font-extrabold uppercase tracking-wider ${
                        isPrimary
                          ? 'border-[#818CF8]/60 bg-[#818CF8]/20 text-[#C7D2FE]'
                          : idx === 1
                          ? 'border-[#818CF8]/45 bg-[#818CF8]/12 text-[#A5B4FC]'
                          : 'border-[#6366F1]/45 bg-[#6366F1]/15 text-[#A5B4FC]'
                      }`}
                    >
                      {isPrimary
                        ? '1 · Primary Recommended Deal'
                        : `${idx + 1} · Complementary Deal`}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#818CF8]/45 bg-[#818CF8]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#A5B4FC]">
                      <ShieldCheck className="h-3 w-3" />
                      <span>{deal.verifiedBadge}</span>
                    </span>
                  </div>

                  <h3 className="font-display text-base font-extrabold leading-snug text-white">
                    {deal.title}
                  </h3>

                  <div className="flex flex-wrap gap-1.5">
                    <span className="inline-flex items-center gap-1 rounded-md border border-white/[0.12] bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] font-semibold text-[#E2E8F0]">
                      <Clock className="h-3 w-3 text-[#A5B4FC]" />
                      <span>{deal.durationBadge}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md border border-[#818CF8]/35 bg-[#818CF8]/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#C7D2FE]">
                      <Award className="h-3 w-3" />
                      <span>{deal.certificateBadge}</span>
                    </span>
                  </div>

                  <ul className="space-y-2 pt-1">
                    {deal.essentialReasons.slice(0, 2).map((reason) => (
                      <li
                        key={reason}
                        className="flex items-start gap-2 text-xs leading-relaxed text-[#CBD5E1]"
                      >
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                        <span>{reason}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 space-y-2.5 border-t border-white/[0.08] pt-3">
                  <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#C7D2FE]">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                    <span>{deal.svVipNotice}</span>
                  </p>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`no-print inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold ${
                      isPrimary
                        ? 'amber-cta no-border-anim text-[#050508]'
                        : 'btn-jade-dark no-border-anim'
                    }`}
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>
                      {isRoman
                        ? 'Smart Learning se Rabta Karein (WhatsApp)'
                        : 'Contact Smart Learning on WhatsApp'}
                    </span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* VIRAL SHARE CARD (STRICTLY IDEA MODE) */}
      <section className="no-print beam-prism-8 beam-thick beam-slow sv-surface-card rounded-2xl bg-gradient-to-r from-[#050508] via-[#0C0B14] to-[#131120] p-5 sm:p-7 shadow-[0_0_32px_rgba(99,102,241,0.16)]">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#A5B4FC]">
              <Sparkles className="h-3.5 w-3.5 text-[#818CF8]" />
              <span>SMART VISION VENTURE SHIELD</span>
            </div>
            <h3 className="font-display text-base sm:text-xl font-extrabold text-grad-prism">
              Apne kisi dost ka idea bhi loss se bachayein — Idea Validator share karein
            </h3>
            <p className="text-xs sm:text-sm text-[#CBD5E1]">
              {isRoman
                ? 'Jo dost ya cousin naya karobar shuru karne ja raha ho, use bhejein taake woh bina validation bara nuqsan na uthaye.'
                : 'Share Smart Vision Idea Validator with a friend planning a startup so they prove demand before risking capital.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="amber-cta no-border-anim inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[#050508]"
            >
              <Share2 className="h-4 w-4" />
              <span>Share on WhatsApp</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCopyViralInvite()}
              className="btn-jade-dark no-border-anim inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold"
            >
              {copiedInvite ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Link Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Invite Link</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
