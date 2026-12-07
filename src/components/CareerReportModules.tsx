import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Briefcase,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  MessageCircle,
  Printer,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { StudentAnswers } from '../types/career';
import {
  CareerEightModuleLangContent,
  ReportLanguage,
} from '../types/intelligenceReport';
import {
  buildSmartLearningWhatsAppUrl,
  selectThreeSmartLearningDeals,
} from '../data/smartLearningDeals';
import { getCounselorConfigSync } from '../services/telemetryStore';

interface CareerReportModulesProps {
  content: CareerEightModuleLangContent;
  languageTab: ReportLanguage;
  firstName: string;
  voucherCode: string;
  vipDiscountPkr: number;
  hideModule8NonIt: boolean;
  answers?: StudentAnswers;
  onPrint: () => void;
  onCopyBrief?: (briefText: string) => void;
  onOpenLearningTrack?: (trackTitle: string) => void;
}

export const CareerReportModules: React.FC<CareerReportModulesProps> = ({
  content,
  languageTab,
  firstName,
  voucherCode,
  answers,
  onPrint,
  onCopyBrief,
}) => {
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedVoucher, setCopiedVoucher] = useState(false);

  const isRoman = languageTab === 'roman';
  const clarity = Math.min(100, Math.max(0, content.module1.clarityScore));
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (clarity / 100) * circumference;

  const advisorWhatsApp = getCounselorConfigSync().whatsappAdvisorNumber;

  const module7Bullets = useMemo(() => {
    const raw = content.module7.summaryBullets || [];
    const hasSmartLearning = raw.some((b) =>
      b.toLowerCase().includes('smart learning')
    );
    if (hasSmartLearning) return raw;
    const mandatoryLine = isRoman
      ? 'Practical Skill Security: Smart Learning se yeh verified skills seekhein taake degree ke saath practical earning aur career security pakki ho sake.'
      : 'Practical Skill Security: Learn these verified practical skills through Smart Learning alongside formal education to secure real earning capability and long-term career stability.';
    return [...raw, mandatoryLine];
  }, [content.module7.summaryBullets, isRoman]);

  const recommendedDeals = useMemo(() => {
    const existing = content.module8?.deals;
    if (existing && existing.length === 3) {
      return existing.map((d) => ({
        ...d,
        svVipNotice: isRoman
          ? `SV-VIP Scholarship Eligible · Code: ${voucherCode}`
          : `SV-VIP Scholarship Eligible · Code: ${voucherCode}`,
      }));
    }
    const generated = selectThreeSmartLearningDeals({
      mode: 'career',
      answers,
      voucherCode,
    });
    return isRoman ? generated.romanUrdu : generated.english;
  }, [content.module8?.deals, answers, voucherCode, isRoman]);

  const solutionDirectiveText =
    content.module8?.solutionDirective ||
    (isRoman
      ? 'Kaamyabi hasil karne aur apna waqt ya career zaya hone se bachane ke liye, aapko yeh verified training Smart Learning se karni hogi — Smart Learning ke verified certificate ke sath yeh practical skills seekhein.'
      : 'To succeed and avoid wasting years in trial-and-error, you must complete these verified practical trainings through Smart Learning — master these career skills with a Smart Learning Verified Certificate.');

  const parentBriefFormatted = `${content.module7.greetingHeader}\n\n${module7Bullets
    .map((b, i) => `${i + 1}. ${b}`)
    .join('\n')}\n\n${content.module7.closingAssurance}`;

  const handleCopyParentBrief = async () => {
    try {
      await navigator.clipboard.writeText(parentBriefFormatted);
    } catch {
      // ignore clipboard errors
    }
    onCopyBrief?.(parentBriefFormatted);
    setCopiedBrief(true);
    window.setTimeout(() => setCopiedBrief(false), 2200);
  };

  const handleCopyVoucher = async () => {
    try {
      await navigator.clipboard.writeText(voucherCode);
    } catch {
      // ignore
    }
    setCopiedVoucher(true);
    window.setTimeout(() => setCopiedVoucher(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* MODULE 1: COGNITIVE & BEHAVIORAL X-RAY */}
      <section className="beam-gold-black beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-5 sm:p-8">
        <div className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-center">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#818CF8]/35 bg-[#050508]/95 p-5 text-center shadow-[0_0_28px_rgba(129,140,248,0.12)] lg:col-span-4">
            <span className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#A5B4FC]">
              MODULE 01 · CLARITY X-RAY
            </span>

            <div className="relative mt-3 flex h-32 w-32 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#1E1B2E"
                  strokeWidth="6"
                />
                <circle
                  cx="60"
                  cy="60"
                  r={radius}
                  fill="none"
                  stroke="#818CF8"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  style={{ filter: 'drop-shadow(0 0 8px rgba(129,140,248,0.6))' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-display text-3xl font-extrabold text-grad-gold">
                  {clarity}%
                </span>
                <span className="font-mono text-[9px] tracking-wider text-[#CBD5E1]">
                  CLARITY INDEX
                </span>
              </div>
            </div>

            <p className="mt-3 text-xs text-[#A5B4FC]">
              {content.module1.deviceCalibrationNote}
            </p>
          </div>

          <div className="space-y-4 lg:col-span-8">
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                BEHAVIORAL &amp; DECISION TELEMETRY (NON-CLINICAL)
              </p>
              <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white print-text-dark">
                {isRoman
                  ? `${firstName} Ka Cognitive & Behavioral X-Ray`
                  : `${firstName}'s Cognitive & Behavioral X-Ray`}
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-[#818CF8]/30 bg-[#818CF8]/8 p-4">
                <p className="flex items-center gap-1.5 font-display text-xs font-bold text-[#A5B4FC]">
                  <CheckCircle2 className="h-4 w-4 text-[#818CF8]" />
                  <span>{isRoman ? '3 Core Strengths' : '3 Core Strengths'}</span>
                </p>
                <ul className="mt-2.5 space-y-2">
                  {content.module1.coreStrengths.map((s) => (
                    <li key={s} className="text-xs leading-relaxed text-[#E2E8F0]">
                      • {s}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-[#818CF8]/35 bg-[#818CF8]/8 p-4">
                <p className="flex items-center gap-1.5 font-display text-xs font-bold text-[#A5B4FC]">
                  <AlertTriangle className="h-4 w-4 text-[#818CF8]" />
                  <span>{isRoman ? '2 Blind Spots' : '2 Blind Spots'}</span>
                </p>
                <ul className="mt-2.5 space-y-2">
                  {content.module1.blindSpots.map((b) => (
                    <li key={b} className="text-xs leading-relaxed text-[#E2E8F0]">
                      • {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#818CF8]/20 bg-[#050508]/90 px-4 py-3 text-xs">
              <div className="flex items-center gap-2 text-[#CBD5E1]">
                <Activity className="h-4 w-4 shrink-0 text-[#A5B4FC]" />
                <span>{content.module1.temporalDecayCurveSummary}</span>
              </div>
              <span className="font-mono text-[11px] font-bold text-[#A5B4FC]">
                {content.module1.baselineSpeedSeconds}s → {content.module1.hardQuestionSpeedSeconds}s
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* MODULE 2: IDENTITY VS EXECUTION GAP */}
      <section className="beam-jade-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
              MODULE 02 · IDENTITY VS. EXECUTION GAP
            </p>
            <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white print-text-dark">
              {isRoman
                ? 'Self-Image vs. Observed Behavioral Insights'
                : 'Self-Image vs. Observed Behavioral Insights'}
            </h2>
          </div>
          <span className="rounded-lg border border-[#818CF8]/45 bg-[#818CF8]/15 px-3 py-1 font-mono text-xs font-bold text-[#A5B4FC]">
            Gap Delta: {content.module2.gapPercent}%
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-[#6366F1]/25 bg-[#050508]/90 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#CBD5E1]">Self-Reported Confidence</span>
              <span className="font-mono font-bold text-[#A5B4FC]">
                {content.module2.selfImageScore}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#6366F1]"
                style={{ width: `${content.module2.selfImageScore}%` }}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#818CF8]/25 bg-[#050508]/90 p-4">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#CBD5E1]">Observed Behavioral Consistency</span>
              <span className="font-mono font-bold text-[#A5B4FC]">
                {content.module2.observedBehavioralScore}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#818CF8] to-[#818CF8]"
                style={{ width: `${content.module2.observedBehavioralScore}%` }}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508] text-[#CBD5E1]">
              <tr>
                <th className="px-4 py-3 font-semibold">
                  {isRoman ? 'Student Ka Dawa' : 'Stated Claim'}
                </th>
                <th className="px-4 py-3 font-semibold">
                  {isRoman ? 'Amli Saboot' : 'Observed Behavioral Trait'}
                </th>
                <th className="px-4 py-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] bg-[#0C0B14]">
              {content.module2.evidenceRows.map((row) => (
                <tr key={row.claim}>
                  <td className="px-4 py-3 font-medium text-white">{row.claim}</td>
                  <td className="px-4 py-3 text-[#CBD5E1]">{row.observedTrait}</td>
                  <td className="px-4 py-3 text-right">
                    <span
                      className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-bold ${
                        row.alignment === 'Aligned'
                          ? 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#A5B4FC]'
                          : row.alignment === 'Divergent'
                          ? 'border-[#F43F5E]/45 bg-[#F43F5E]/15 text-[#FDA4AF]'
                          : 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#A5B4FC]'
                      }`}
                    >
                      {row.alignment}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODULE 3: #1 PRIMARY & #2 BACKUP CAREER TRACKS */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="beam-gold-black beam-thick beam-slow sv-surface-card print-surface rounded-2xl bg-gradient-to-br from-[#818CF8]/10 via-[#0C0B14] to-[#050508] p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#A5B4FC]">
              <Compass className="h-4 w-4 text-[#818CF8]" />
              <span>MODULE 03 · #1 PRIMARY TRACK</span>
            </span>
            <span className="rounded-lg border border-[#818CF8]/45 bg-[#818CF8]/15 px-2.5 py-1 font-mono text-xs font-extrabold text-[#A5B4FC]">
              {content.module3.primaryMatchPercent}% Match
            </span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-extrabold text-grad-gold">
            {content.module3.primaryTrackTitle}
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed text-[#E2E8F0]">
            {content.module3.primaryCognitiveReasoning}
          </p>
          <div className="rounded-xl border border-[#818CF8]/25 bg-[#050508]/90 p-3 text-xs text-[#A5B4FC]">
            <strong className="font-mono text-white">2026–2027 Trajectory: </strong>
            {content.module3.primaryTrajectory2026_2027}
          </div>
        </div>

        <div className="beam-violet-gold beam-thick beam-med beam-rev sv-surface-card print-surface rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#A5B4FC]">
              <Briefcase className="h-4 w-4 text-[#6366F1]" />
              <span>#2 ALIGNED BACKUP TRACK</span>
            </span>
            <span className="rounded-lg border border-[#6366F1]/45 bg-[#6366F1]/15 px-2.5 py-1 font-mono text-xs font-extrabold text-[#A5B4FC]">
              {content.module3.backupMatchPercent}% Match
            </span>
          </div>
          <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
            {content.module3.backupTrackTitle}
          </h3>
          <p className="text-xs sm:text-sm leading-relaxed text-[#E2E8F0]">
            {content.module3.backupReasoning}
          </p>
          <div className="rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3 text-xs text-[#CBD5E1]">
            <strong className="font-mono text-white">Backup Outlook: </strong>
            {content.module3.backupTrajectory}
          </div>
        </div>
      </section>

      {/* MODULE 4: 5-YEAR PATHWAY SIMULATOR TABLE */}
      <section className="beam-jade-gold beam-thick beam-xslow sv-surface-card print-surface rounded-2xl p-5 sm:p-7 space-y-4">
        <div className="border-b border-white/[0.08] pb-3">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
            MODULE 04 · 5-YEAR PATHWAY SIMULATOR (2026–2031)
          </p>
          <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white print-text-dark">
            {isRoman
              ? '4 Career Raaston Ka 5-Saala Timeline, Cost aur ROI Mawazna'
              : '4-Pathway 5-Year Timeline, Cost & Earning Growth Comparison'}
          </h2>
        </div>

        <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508] text-[#CBD5E1]">
              <tr>
                <th className="px-4 py-3 font-semibold">Pathway</th>
                <th className="px-4 py-3 font-semibold">5-Year Timeline</th>
                <th className="px-4 py-3 font-semibold">Skill / Exam Gap</th>
                <th className="px-4 py-3 font-semibold">Est. Cost</th>
                <th className="px-4 py-3 font-semibold">Income Growth</th>
                <th className="px-4 py-3 font-semibold">Verdict</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] bg-[#0C0B14]">
              {content.module4.rows.map((r) => (
                <tr key={r.pathway}>
                  <td className="px-4 py-3 font-bold text-white">{r.pathway}</td>
                  <td className="px-4 py-3 text-[#CBD5E1]">{r.fiveYearTimeline}</td>
                  <td className="px-4 py-3 text-[#CBD5E1]">{r.skillGap}</td>
                  <td className="px-4 py-3 font-mono text-[#A5B4FC]">{r.estimatedCost}</td>
                  <td className="px-4 py-3 text-[#A5B4FC]">{r.incomeGrowthTrajectory}</td>
                  <td className="px-4 py-3 font-semibold text-[#A5B4FC]">{r.fitVerdict}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* MODULE 5: 2-YEAR CAREER TRAP WARNING */}
      <section className="beam-rose-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl bg-gradient-to-br from-[#F43F5E]/8 via-[#0C0B14] to-[#050508] p-5 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-[#F43F5E]" />
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FDA4AF]">
                MODULE 05 · RISK &amp; TIME PROTECTION
              </p>
              <h2 className="font-display text-lg font-extrabold text-white">
                {content.module5.trapTitle}
              </h2>
            </div>
          </div>
          <span className="rounded-lg border border-[#F43F5E]/45 bg-[#F43F5E]/15 px-3 py-1 font-mono text-xs font-bold text-[#FDA4AF]">
            {content.module5.riskLevel}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {content.module5.trapsToAvoid.map((trap) => (
            <div
              key={trap.pathName}
              className="rounded-xl border border-[#F43F5E]/25 bg-[#050508]/90 p-4"
            >
              <p className="font-display text-sm font-bold text-white">
                {trap.pathName}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E2E8F0]">
                {trap.whyWastes24Months}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* MODULE 6: 30-60-90 DAY ACTION PLAN & DAILY SCHEDULE */}
      <section className="beam-violet-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <CalendarCheck className="h-5 w-5 text-[#A5B4FC]" />
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                MODULE 06 · 30-60-90 DAY EXECUTION PLAN
              </p>
              <h2 className="font-display text-lg sm:text-xl font-extrabold text-white">
                {isRoman
                  ? '3-Mahinay Ka Action Plan aur Rozana Time Table'
                  : '90-Day Milestone Execution & Daily Routine'}
              </h2>
            </div>
          </div>
          <span className="font-mono text-xs text-[#A5B4FC]">
            {content.module6.dailyHoursLabel} · {content.module6.deviceCalibration}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {content.module6.months.map((m) => (
            <div
              key={m.horizon}
              className="rounded-xl border border-[#6366F1]/20 bg-[#050508]/90 p-4"
            >
              <span className="inline-block rounded-md border border-[#6366F1]/40 bg-[#6366F1]/14 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#A5B4FC]">
                {m.horizon}
              </span>
              <h3 className="mt-2 font-display text-sm font-bold text-white">
                {m.goal}
              </h3>
              <ul className="mt-2.5 space-y-1.5">
                {m.milestones.map((ms) => (
                  <li key={ms} className="text-xs leading-relaxed text-[#CBD5E1]">
                    • {ms}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {content.module6.dailyRoutine.map((slot) => (
            <div
              key={slot.timeBlock}
              className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#A5B4FC]">{slot.timeBlock}</span>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#A5B4FC]">
                  <Clock className="h-3 w-3" />
                  {slot.duration}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#E2E8F0]">
                {slot.focus}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* MODULE 7: 5-BULLET PARENT & FAMILY ALIGNMENT BRIEF */}
      <section className="beam-jade-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-5 sm:p-7 space-y-4">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <Shield className="h-5 w-5 text-[#818CF8]" />
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                MODULE 07 · PARENT &amp; FAMILY ALIGNMENT BRIEF
              </p>
              <h2 className="font-display text-lg font-extrabold text-white">
                {content.module7.greetingHeader}
              </h2>
            </div>
          </div>

          <div className="no-print flex flex-wrap gap-2">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(parentBriefFormatted)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-jade-dark no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>
                {isRoman
                  ? 'Walidain ko WhatsApp Par Bhejein'
                  : 'Share Brief on WhatsApp'}
              </span>
            </a>
            <button
              type="button"
              onClick={() => void handleCopyParentBrief()}
              className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              {copiedBrief ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#A5B4FC]" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5 text-[#A5B4FC]" />
                  <span>Copy Parents Brief</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onPrint}
              className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              <Printer className="h-3.5 w-3.5 text-[#818CF8]" />
              <span>Print Brief</span>
            </button>
          </div>
        </div>

        <ul className="space-y-2.5">
          {module7Bullets.map((bullet, idx) => (
            <li
              key={bullet}
              className="flex items-start gap-2.5 rounded-xl border border-[#818CF8]/18 bg-[#050508]/85 px-4 py-3 text-xs sm:text-sm leading-relaxed text-[#E2E8F0]"
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#818CF8]/20 font-mono text-[10px] font-bold text-[#A5B4FC]">
                {idx + 1}
              </span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>

        <p className="text-xs sm:text-sm font-medium text-[#A5B4FC]">
          {content.module7.closingAssurance}
        </p>
      </section>

      {/* MODULE 8: SMART LEARNING VERIFIED SKILL DEALS (3 TAILORED DEALS - ZERO PRICES) */}
      <section className="beam-gold-black beam-thick beam-xslow sv-surface-card print-surface rounded-2xl bg-gradient-to-br from-[#818CF8]/10 via-[#0C0B14] to-[#818CF8]/8 p-5 sm:p-7 space-y-5">
        <div className="flex flex-col justify-between gap-3 border-b border-white/[0.08] pb-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#A5B4FC]" />
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                MODULE 08 · SMART LEARNING VERIFIED SKILL DEALS
              </p>
              <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white">
                {isRoman
                  ? `${firstName} Ke Liye 3 Tailored Verified Training Deals`
                  : `3 Tailored Smart Learning Verified Trainings for ${firstName}`}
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

        <div className="rounded-xl border border-[#6366F1]/30 bg-[#050508]/90 px-4 py-3.5 text-xs sm:text-sm leading-relaxed text-[#E2E8F0]">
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
                        ? isRoman
                          ? '1 · Primary Recommended Deal'
                          : '1 · Primary Recommended Deal'
                        : isRoman
                        ? `${idx + 1} · Complementary Deal`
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
    </div>
  );
};
