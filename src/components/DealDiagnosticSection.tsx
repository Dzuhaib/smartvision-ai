import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FileCheck2,
  Layers,
  Lock,
  Printer,
  ShieldCheck,
  Sparkles,
  Target,
  Ticket,
  X,
  XCircle,
} from 'lucide-react';
import {
  DealDiagnosticBlueprint,
  Language,
  SmartLearningDeal,
  StudentAnswers,
} from '../types/career';
import { telemetryStore } from '../services/telemetryStore';

interface DealDiagnosticSectionProps {
  blueprint: DealDiagnosticBlueprint;
  answers: StudentAnswers;
  language: Language;
  vipDiscountPkr: number;
  studentName?: string;
  activeSessionId?: string | null;
  activeSessionTransactionId?: string | null;
  onPrint: () => void;
  onOpenVault?: () => void;
}

type SelectedTrainingOption =
  | { type: 'prescribed' }
  | { type: 'deal'; dealId: string };

export const DealDiagnosticSection: React.FC<DealDiagnosticSectionProps> = ({
  blueprint,
  answers,
  language,
  vipDiscountPkr,
  studentName,
  activeSessionId,
  activeSessionTransactionId,
  onPrint,
  onOpenVault,
}) => {
  const [selectedTrainingOption, setSelectedTrainingOption] =
    useState<SelectedTrainingOption>({ type: 'prescribed' });
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);
  const [copiedSlip, setCopiedSlip] = useState(false);
  const [copiedVipCode, setCopiedVipCode] = useState(false);
  const [vaultLockedNotice, setVaultLockedNotice] = useState(false);

  const isRoman = language === 'roman';
  const {
    recommendedDeal,
    matchedDeals,
    matchPercent,
    tier1Steps,
    whyChosenSummary,
    parentBundleComparison,
    selectionAudit,
    ruledOutDeals,
    deterministicVoucherCode,
  } = blueprint;

  useEffect(() => {
    setSelectedTrainingOption({ type: 'prescribed' });
    setIsSlipModalOpen(false);
    setCopiedSlip(false);
  }, [recommendedDeal.id, activeSessionId]);

  const activeDealList: SmartLearningDeal[] =
    matchedDeals && matchedDeals.length > 0 ? matchedDeals.slice(0, 3) : [recommendedDeal];

  const selectedDeal: SmartLearningDeal | null =
    selectedTrainingOption.type === 'deal'
      ? activeDealList.find((d) => d.id === selectedTrainingOption.dealId) ||
        activeDealList[0]
      : null;

  const displayStudentName = (
    studentName ||
    answers.nameAndAge ||
    'Student'
  ).trim();
  const displayReportId =
    activeSessionTransactionId || activeSessionId || 'SV-VERIFIED-REPORT';

  const selectedTrackTitle =
    selectedTrainingOption.type === 'prescribed'
      ? isRoman
        ? `Fatima Zara Prescribed ${tier1Steps.length}-Course Fast Track`
        : `Fatima Zara's Prescribed ${tier1Steps.length}-Course Fast Track`
      : `Deal ${selectedDeal?.dealNumber || recommendedDeal.dealNumber} · ${
          selectedDeal?.title || recommendedDeal.title
        }`;

  const selectedModulesList: string[] =
    selectedTrainingOption.type === 'prescribed'
      ? tier1Steps.map(
          (step) => `${step.phaseLabel[language]}: ${step.courseName}`
        )
      : selectedDeal?.courses || recommendedDeal.courses;

  const formattedSlipText = [
    'SMART VISION AI COUNSELOR — OFFICIAL TRAINING & SCHOLARSHIP SLIP',
    '----------------------------------------------------------------',
    `Student Name: ${displayStudentName}`,
    `Report / Transaction ID: ${displayReportId}`,
    `Device & Availability: ${answers.device || 'Laptop / PC'} · ${
      answers.dailyHours || '3–4 Hours Daily'
    }`,
    `Selected Training Track: ${selectedTrackTitle}`,
    'Included Courses / Modules:',
    ...selectedModulesList.map((mod, idx) => `  ${idx + 1}. ${mod}`),
    `Applied VIP Scholarship Voucher: ${deterministicVoucherCode} (PKR ${vipDiscountPkr.toLocaleString()} Discount)`,
    'Execution Partner: Smart Learning',
    '----------------------------------------------------------------',
  ].join('\n');

  const handleCopyDeterministicVoucher = async () => {
    void telemetryStore.recordVoucherCopied(deterministicVoucherCode, language);
    try {
      await navigator.clipboard.writeText(deterministicVoucherCode);
    } catch {
      // Clipboard fallback handled cleanly via visual confirmation
    }
    setCopiedVipCode(true);
    window.setTimeout(() => setCopiedVipCode(false), 2200);
  };

  const handleCopyTrainingSlip = async () => {
    void telemetryStore.recordVoucherCopied(deterministicVoucherCode, language);
    void telemetryStore.recordCourseFunnelClick(
      'Enroll Clicked',
      `Training Slip Copied · ${selectedTrackTitle}`,
      language
    );
    try {
      await navigator.clipboard.writeText(formattedSlipText);
    } catch {
      // Clipboard fallback handled cleanly via visual confirmation
    }
    setCopiedSlip(true);
    window.setTimeout(() => setCopiedSlip(false), 2400);
  };

  const handleSaveAndLockVault = () => {
    setVaultLockedNotice(true);
    window.setTimeout(() => {
      if (onOpenVault) {
        onOpenVault();
      }
    }, 550);
  };

  const isPrescribedSelected = selectedTrainingOption.type === 'prescribed';

  return (
    <div className="space-y-6">
      {/* PART A: PRIMARY RECOMMENDATION — FATIMA ZARA'S PRESCRIBED 2–3 SPECIFIC COURSES */}
      <section
        className={`beam-violet-gold beam-thick beam-slow sv-surface-card print-surface relative overflow-hidden rounded-2xl p-6 sm:p-8 transition-all ${
          isPrescribedSelected ? 'shadow-[0_0_45px_rgba(99,102,241,0.18)]' : ''
        }`}
      >
        <div
          aria-hidden="true"
          className="no-print pointer-events-none absolute -top-24 right-0 h-56 w-56 rounded-full bg-[#6366F1]/12 blur-[100px]"
        />

        <div className="relative z-10">
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold">
                <span className="text-[#A5B4FC]">PART A · PRIMARY RECOMMENDATION</span>
                <span aria-hidden="true" className="text-[#CBD5E1]/50">·</span>
                <span className="text-[#A5B4FC]">Fatima Zara Prescribed Fast Track</span>
              </div>
              <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold text-white print-text-dark">
                {isRoman
                  ? `Fatima Zara Ke Tajweez Shuda ${tier1Steps.length} Khas Courses`
                  : `Fatima Zara's Prescribed ${tier1Steps.length} Specific Courses`}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-[#CBD5E1] print-text-muted">
                {isRoman
                  ? `Aapki real profile aur device ke mutabiq 6–7 courses ke bajaye sirf yeh ${tier1Steps.length} focused courses tarteeb se mukammal karein.`
                  : `Tailored strictly to your hardware and goal — master these exact ${tier1Steps.length} courses in sequence instead of scattering focus across 6+ modules.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="flex items-center gap-2.5 rounded-xl border border-[#6366F1]/35 bg-[#050508]/90 px-4 py-2.5">
                <Target className="h-5 w-5 text-[#A5B4FC]" />
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#CBD5E1]">
                    AI Profile Match
                  </p>
                  <p className="font-mono text-base font-extrabold text-[#A5B4FC]">
                    {matchPercent}% {isRoman ? 'Fit' : 'Match'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                aria-pressed={isPrescribedSelected}
                onClick={() => setSelectedTrainingOption({ type: 'prescribed' })}
                className={`no-print inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-all ${
                  isPrescribedSelected
                    ? 'border-[#6366F1] bg-[#6366F1]/20 text-[#A5B4FC]'
                    : 'border-white/[0.14] bg-[#050508] text-[#E2E8F0] hover:border-[#6366F1]/50'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>
                  {isPrescribedSelected
                    ? 'Selected Track'
                    : isRoman
                    ? 'Yeh Courses Chunein'
                    : 'Select Prescribed'}
                </span>
              </button>
            </div>
          </div>

          {/* Sequenced 2–3 Step Course Cards (Phase 1 Core Earning + Phase 2 Client & Growth) */}
          <div
            className={`mt-6 grid grid-cols-1 gap-4 ${
              tier1Steps.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
            }`}
          >
            {tier1Steps.map((step) => (
              <div
                key={step.stepNumber}
                className="flex flex-col justify-between rounded-2xl border border-white/[0.1] bg-[#050508]/90 p-5 print-surface hover:border-[#818CF8]/45 transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="font-bold text-[#A5B4FC]">
                      {step.phaseLabel[language]}
                    </span>
                    <span className="text-[#A5B4FC]">
                      {step.roleLabel[language]}
                    </span>
                  </div>

                  <div className="mt-3 flex items-start gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[#818CF8]/45 bg-[#818CF8]/15 font-mono text-xs font-extrabold text-[#C7D2FE]">
                      0{step.stepNumber}
                    </span>
                    <h3 className="font-display text-base sm:text-lg font-bold text-white print-text-dark">
                      {step.courseName}
                    </h3>
                  </div>

                  <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#CBD5E1] print-text-muted">
                    {step.description[language]}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] font-mono text-[#CBD5E1]">
                  <span>{step.durationLabel[language]}</span>
                  <span className="inline-flex items-center gap-1 text-[#A5B4FC]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#818CF8]" />
                    {step.stepNumber === 1 ? 'Core Skill' : 'Growth Skill'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Personalized "Why Fatima Zara Selected These 2–3 Courses For You" */}
          <div className="mt-5 rounded-xl border border-[#818CF8]/30 bg-gradient-to-r from-[#818CF8]/10 via-[#0C0B14] to-[#6366F1]/10 p-4 sm:p-5 print-surface">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="inline-flex items-center gap-2 font-display text-sm sm:text-base font-bold text-white print-text-dark">
                <Sparkles className="h-4 w-4 text-[#A5B4FC]" />
                <span>
                  Why Fatima Zara Selected These {tier1Steps.length} Courses For You:
                </span>
              </p>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#A5B4FC]">
                <span>{answers.device || 'Laptop / PC'}</span>
                <span aria-hidden="true">·</span>
                <span>{answers.dailyHours || '3–4 Hours Daily'}</span>
                {answers.experience && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{answers.experience}</span>
                  </>
                )}
              </div>
            </div>
            <p className="mt-2.5 text-xs sm:text-sm leading-relaxed text-[#E2E8F0] print-text-muted">
              {whyChosenSummary[language]}
            </p>
          </div>
        </div>
      </section>

      {/* PART B: VERIFIED EXECUTION PARTNER — SMART LEARNING ACTIVE SCHOLARSHIP DEALS (TOP 2–3 ONLY) */}
      <section className="beam-jade-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-6 sm:p-8">
        <div className="border-b border-white/[0.08] pb-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono font-bold text-[#A5B4FC]">
                <Layers className="h-4 w-4 text-[#818CF8]" />
                <span>PART B · VERIFIED EXECUTION PARTNER</span>
              </div>
              <h2 className="mt-1.5 font-display text-xl sm:text-2xl font-extrabold text-white print-text-dark">
                Verified Execution Partner: Smart Learning Active Deals
              </h2>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#818CF8]/35 bg-[#818CF8]/10 px-3 py-1.5 font-mono text-xs font-bold text-[#A5B4FC]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Top {activeDealList.length} Matching Deals Only</span>
            </span>
          </div>

          <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#CBD5E1] print-text-muted">
            {parentBundleComparison[language]}
          </p>
        </div>

        <div
          className={`mt-6 grid grid-cols-1 gap-4 ${
            activeDealList.length === 3 ? 'lg:grid-cols-3' : 'lg:grid-cols-2'
          }`}
        >
          {activeDealList.map((deal, idx) => {
            const isDealSelected =
              selectedTrainingOption.type === 'deal' &&
              selectedTrainingOption.dealId === deal.id;

            return (
              <button
                key={deal.id}
                type="button"
                aria-pressed={isDealSelected}
                onClick={() =>
                  setSelectedTrainingOption({ type: 'deal', dealId: deal.id })
                }
                className={`group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all print-surface ${
                  isDealSelected
                    ? 'beam-gold-black beam-fast border-[#818CF8]/60 bg-gradient-to-br from-[#818CF8]/16 via-[#0C0B14] to-[#818CF8]/10 shadow-[0_0_32px_rgba(129,140,248,0.22)]'
                    : 'border-white/[0.1] bg-[#050508]/85 hover:border-[#818CF8]/45'
                }`}
              >
                <div className="relative z-10 w-full">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                    <span className="font-bold text-[#C7D2FE]">
                      {deal.badge[language]}
                    </span>
                    {idx === 0 && (
                      <span className="rounded bg-[#818CF8]/15 border border-[#818CF8]/30 px-2 py-0.5 font-bold text-[#A5B4FC]">
                        {isRoman ? 'Top Match' : 'Top Match'}
                      </span>
                    )}
                  </div>

                  <h3 className="mt-2.5 font-display text-base sm:text-lg font-extrabold text-white print-text-dark">
                    {deal.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8] print-text-muted">
                    {deal.subtitle[language]}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-y border-white/[0.08] py-2.5 text-[11px] font-mono">
                    <span className="text-[#CBD5E1]">
                      {deal.deviceType === 'mobile_pc'
                        ? 'Mobile + PC'
                        : 'Laptop / PC'}
                    </span>
                    <span className="font-bold text-[#A5B4FC]">
                      {deal.earningRange}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1.5">
                    {deal.courses.map((courseName) => {
                      const isInPrescribed = tier1Steps.some(
                        (s) =>
                          s.courseName.toLowerCase() === courseName.toLowerCase()
                      );
                      return (
                        <li
                          key={courseName}
                          className="flex items-center justify-between gap-2 text-xs text-[#E2E8F0] print-text-dark"
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                            <span className="truncate">{courseName}</span>
                          </span>
                          {isInPrescribed && (
                            <span className="shrink-0 font-mono text-[10px] font-bold text-[#A5B4FC]">
                              {isRoman ? 'Prescribed' : 'Prescribed'}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>

                <div className="relative z-10 mt-5 flex w-full items-center justify-between gap-2 border-t border-white/[0.08] pt-3.5 text-xs font-bold">
                  <span
                    className={
                      isDealSelected ? 'text-[#C7D2FE]' : 'text-[#94A3B8] group-hover:text-white'
                    }
                  >
                    {isDealSelected
                      ? isRoman
                        ? `Selected · Deal ${deal.dealNumber}`
                        : `Selected · Deal ${deal.dealNumber}`
                      : isRoman
                      ? `Deal ${deal.dealNumber} Chunein`
                      : `Select Deal ${deal.dealNumber}`}
                  </span>
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                      isDealSelected
                        ? 'border-[#818CF8] bg-gradient-to-br from-[#C7D2FE] to-[#818CF8] text-[#050508]'
                        : 'border-white/20 text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* TRANSPARENCY REPORT: WHY WE RULED OUT OTHER TRACKS (PLUS LEGACY VAULT AUDIT IF PRESENT) */}
      <div
        className={`grid grid-cols-1 gap-5 ${
          selectionAudit ? 'lg:grid-cols-2' : ''
        }`}
      >
        {selectionAudit && (
          <section className="sv-surface-card beam-jade-gold beam-slow print-surface rounded-2xl p-6">
            <div className="relative z-10 flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <p className="font-mono text-[11px] font-bold text-[#A5B4FC]">
                  SAVED SESSION DIAGNOSTIC NOTE
                </p>
                <h3 className="mt-1 font-display text-lg font-extrabold text-white print-text-dark">
                  Deal {selectionAudit.selectedDealNumber} · {selectionAudit.selectedDealTitle}
                </h3>
              </div>

              <span className="shrink-0 rounded-lg border border-[#818CF8]/40 bg-[#818CF8]/15 px-2.5 py-1 font-mono text-xs font-bold text-[#A5B4FC]">
                {selectionAudit.statusLabel[language]}
              </span>
            </div>

            <p className="relative z-10 mt-4 text-xs sm:text-sm leading-relaxed text-[#E2E8F0] print-text-dark">
              {selectionAudit.honestFeedback[language]}
            </p>
          </section>
        )}

        <section className="sv-surface-card beam-rose-gold beam-slow beam-rev print-surface rounded-2xl p-6">
          <div className="relative z-10 border-b border-white/[0.08] pb-4">
            <p className="font-mono text-[11px] font-bold text-[#FDA4AF]">
              TRANSPARENCY REPORT · ELIMINATION LOGIC
            </p>
            <h3 className="mt-1 font-display text-lg font-extrabold text-white print-text-dark">
              {isRoman
                ? 'Humne Doosri Deals Kyun Rule Out Kein'
                : 'Why We Ruled Out Other Tracks'}
            </h3>
          </div>

          <div className="relative z-10 mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {ruledOutDeals.map((item) => (
              <div
                key={item.dealId}
                className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-4 print-surface"
              >
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 shrink-0 text-[#F43F5E]" />
                  <p className="font-display text-sm font-bold text-white print-text-dark">
                    Deal {item.dealNumber} · {item.dealTitle}
                  </p>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1] print-text-muted">
                  {item.reason[language]}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* PART C: INTERACTIVE TRAINING SELECTOR, DETERMINISTIC VIP VOUCHER & SMART LEARNING SLIP CTA */}
      <section className="sv-surface-card beam-gold-black beam-thick beam-slow sv-metallic-sweep print-surface relative overflow-hidden rounded-2xl p-6 sm:p-7 shadow-[0_0_45px_rgba(129,140,248,0.14)]">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
          <div className="space-y-4 flex-1">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#A5B4FC]">
                <Award className="h-4 w-4 text-[#818CF8]" />
                <span>PART C · TRAINING &amp; SCHOLARSHIP SELECTION</span>
              </span>
              <span aria-hidden="true" className="text-[#94A3B8]">
                ·
              </span>
              <span className="text-grad-gold">
                PKR {vipDiscountPkr.toLocaleString()} OFF VIP VOUCHER
              </span>
            </div>

            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-white print-text-dark">
                {isRoman
                  ? 'Apna Training Path Confirm Karein & Smart Learning Slip Haasil Karein'
                  : 'Confirm Your Training Selection & Claim Your Smart Learning Slip'}
              </h3>
              <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#CBD5E1] print-text-muted">
                {isRoman
                  ? `Fatima Zara ke ${tier1Steps.length} Prescribed Courses ya upar ki ${activeDealList.length} matching Deals mein se kisi 1 ko select karein aur PKR ${vipDiscountPkr.toLocaleString()} VIP Scholarship Slip generate karein.`
                  : `Choose either Fatima Zara's ${tier1Steps.length} Prescribed Courses or 1 of the ${activeDealList.length} matched Smart Learning Deals below, then open your official Scholarship Slip.`}
              </p>
            </div>

            {/* Interactive Selector Pills */}
            <div className="no-print flex flex-wrap gap-2.5">
              <button
                type="button"
                aria-pressed={isPrescribedSelected}
                onClick={() => setSelectedTrainingOption({ type: 'prescribed' })}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-all ${
                  isPrescribedSelected
                    ? 'border-[#818CF8] bg-[#818CF8]/15 text-[#A5B4FC]'
                    : 'border-white/[0.12] bg-[#050508]/85 text-[#CBD5E1] hover:border-white/30'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>
                  {isRoman
                    ? `Fatima Zara's ${tier1Steps.length} Prescribed Courses`
                    : `Fatima Zara's ${tier1Steps.length} Prescribed Courses`}
                </span>
              </button>

              {activeDealList.map((deal) => {
                const active =
                  selectedTrainingOption.type === 'deal' &&
                  selectedTrainingOption.dealId === deal.id;
                return (
                  <button
                    key={`selector-${deal.id}`}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setSelectedTrainingOption({ type: 'deal', dealId: deal.id })
                    }
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition-all ${
                      active
                        ? 'border-[#818CF8] bg-[#818CF8]/18 text-[#C7D2FE]'
                        : 'border-white/[0.12] bg-[#050508]/85 text-[#CBD5E1] hover:border-white/30'
                    }`}
                  >
                    <Layers className="h-3.5 w-3.5" />
                    <span>
                      Deal {deal.dealNumber}: {deal.title.replace(' Program', '')}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Selection Summary */}
            <div className="rounded-xl border border-white/[0.08] bg-[#050508]/85 p-4 print-surface">
              <p className="font-mono text-[11px] font-bold text-[#A5B4FC]">
                {isRoman ? 'SELECTED TRAINING TRACK:' : 'SELECTED TRAINING TRACK:'}
              </p>
              <p className="mt-1 font-display text-sm sm:text-base font-bold text-white print-text-dark">
                {selectedTrackTitle}
              </p>
              <p className="mt-1.5 text-xs text-[#94A3B8] print-text-muted">
                {selectedModulesList.join(' · ')}
              </p>
            </div>
          </div>

          {/* Voucher & Slip CTA Box */}
          <div className="flex flex-col gap-3 sm:min-w-[320px] lg:max-w-[360px]">
            <div className="flex items-center justify-between gap-3 rounded-xl border border-[#818CF8]/50 bg-[#050508] px-4 py-3">
              <div>
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                  VIP Scholarship Voucher (PKR {vipDiscountPkr.toLocaleString()} Off)
                </p>
                <p className="font-mono text-lg font-extrabold tracking-wider text-grad-gold print-text-dark">
                  {deterministicVoucherCode}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyDeterministicVoucher}
                className="no-print inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#C7D2FE] via-[#818CF8] to-[#6366F1] px-3.5 py-2 text-xs font-extrabold text-[#050508] hover:brightness-110 transition-all whitespace-nowrap"
              >
                {copiedVipCode ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>

            {/* Primary CTA: Smart Learning Se Baat Karein / Connect with Smart Learning */}
            <button
              type="button"
              onClick={() => {
                void telemetryStore.recordCourseFunnelClick(
                  'Enroll Clicked',
                  `Smart Learning Slip Opened · ${selectedTrackTitle}`,
                  language
                );
                setIsSlipModalOpen(true);
              }}
              className="no-print amber-cta flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-extrabold"
            >
              <Ticket className="h-4 w-4" />
              <span>
                {isRoman
                  ? 'Smart Learning Se Baat Karein'
                  : 'Connect with Smart Learning'}
              </span>
            </button>

            <div className="no-print grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleSaveAndLockVault}
                className="btn-prestige inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors"
              >
                {vaultLockedNotice ? (
                  <>
                    <ShieldCheck className="h-3.5 w-3.5 text-[#818CF8]" />
                    <span>{isRoman ? 'Saved in Vault!' : 'Locked in Vault!'}</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3.5 w-3.5 text-[#A5B4FC]" />
                    <span>{isRoman ? 'Save in My Vault' : 'Save in My Vault'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onPrint}
                className="btn-jade-dark inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold transition-colors"
              >
                <Printer className="h-3.5 w-3.5" />
                <span>{isRoman ? 'Print / Save Report' : 'Print / Save Report'}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-4 flex flex-wrap items-center gap-4 border-t border-white/[0.08] pt-3.5 text-[11px] text-[#94A3B8] print-text-muted">
          <span className="inline-flex items-center gap-1.5 text-[#A5B4FC]">
            <BookOpen className="h-3.5 w-3.5 text-[#818CF8]" />
            <span>
              {isRoman
                ? `Valid for: Fatima Zara's ${tier1Steps.length} Prescribed Courses OR Selected Smart Learning Deal`
                : `Valid for: Fatima Zara's ${tier1Steps.length} Prescribed Courses OR Selected Smart Learning Deal`}
            </span>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {isRoman
              ? 'Urdu + English A-to-Z Classes · Verified Certificate'
              : 'Bilingual Urdu + English · Verified Diploma Track'}
          </span>
        </div>
      </section>

      {/* OFFICIAL IN-APP SMART LEARNING TRAINING & SCHOLARSHIP SLIP MODAL (NO WHATSAPP YET) */}
      {isSlipModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="smart-learning-slip-title"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#050508]/85 p-4 backdrop-blur-md"
        >
          <div className="sv-surface-elevated beam-prism-8 beam-thick beam-slow w-full max-w-lg overflow-hidden rounded-2xl shadow-[0_0_60px_rgba(129,140,248,0.2)]">
            <div className="relative z-10 h-1.5 w-full bg-gradient-to-r from-[#6366F1] via-[#A5B4FC] to-[#818CF8]" />
            <div className="relative z-10 p-6">
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold text-[#A5B4FC]">
                    <FileCheck2 className="h-3.5 w-3.5 text-[#818CF8]" />
                    <span>OFFICIAL TRAINING &amp; SCHOLARSHIP SLIP</span>
                  </p>
                  <h3
                    id="smart-learning-slip-title"
                    className="mt-1 font-display text-xl font-extrabold text-white"
                  >
                    {isRoman
                      ? 'Smart Learning Admission & Voucher Slip'
                      : 'Smart Learning Training & Voucher Slip'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSlipModalOpen(false)}
                  aria-label="Close slip modal"
                  className="rounded-lg border border-white/[0.1] p-2 text-[#94A3B8] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-5 space-y-3.5 text-xs sm:text-sm">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-3.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                      Student Name
                    </p>
                    <p className="mt-1 font-display text-sm font-bold text-white">
                      {displayStudentName}
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-3.5">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#94A3B8]">
                      Report / Transaction ID
                    </p>
                    <p className="mt-1 font-mono text-xs sm:text-sm font-bold text-[#A5B4FC] break-all">
                      {displayReportId}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-4">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#C7D2FE]">
                    {isRoman ? 'Selected Track' : 'Selected Track'}
                  </p>
                  <p className="mt-1 font-display text-base font-extrabold text-white">
                    {selectedTrackTitle}
                  </p>
                  <ul className="mt-2.5 space-y-1.5 border-t border-white/[0.06] pt-2.5">
                    {selectedModulesList.map((mod) => (
                      <li
                        key={mod}
                        className="flex items-start gap-2 text-xs text-[#E2E8F0]"
                      >
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#818CF8]" />
                        <span>{mod}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-[#818CF8]/45 bg-[#818CF8]/10 p-4">
                  <div>
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#C7D2FE]">
                      Applied VIP Scholarship Voucher
                    </p>
                    <p className="mt-0.5 font-mono text-lg font-extrabold tracking-wider text-white">
                      {deterministicVoucherCode}
                    </p>
                  </div>
                  <span className="rounded-lg border border-[#818CF8]/40 bg-[#818CF8]/15 px-3 py-1 font-mono text-xs font-bold text-[#A5B4FC]">
                    PKR {vipDiscountPkr.toLocaleString()} Discount
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#94A3B8]">
                  {isRoman
                    ? 'Is official slip ko copy karke mehfooz rakhein — is mein aapki selected training, verified Report ID aur PKR 1,000 VIP Scholarship Voucher darj hai.'
                    : 'Copy and keep this official slip — it verifies your chosen Smart Learning track, locked Report ID, and PKR 1,000 VIP Scholarship Voucher.'}
                </p>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:items-center sm:justify-end">
                <button
                  type="button"
                  onClick={() => setIsSlipModalOpen(false)}
                  className="btn-prestige rounded-xl px-4 py-2.5 text-xs font-semibold"
                >
                  <span>{isRoman ? 'Band Karein' : 'Close'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleCopyTrainingSlip}
                  className="amber-cta inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-xs font-extrabold"
                >
                  {copiedSlip ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>Copy Training &amp; Voucher Slip</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
