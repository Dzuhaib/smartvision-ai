import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Award,
  Calendar,
  Check,
  Copy,
  FileText,
  FolderLock,
  Languages,
  LifeBuoy,
  Loader2,
  Lock,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import {
  CounselorMode,
  IdeaAnswers,
  Language,
  SelectedDealContext,
  SmartLearningCourse,
  StudentAnswers,
} from '../types/career';
import { ReportLanguage } from '../types/intelligenceReport';
import {
  UI_COPY,
  extractFirstName,
  generateCareerRecommendations,
} from '../data/careerData';
import {
  DEFAULT_DEMO_IDEA_ANSWERS,
  extractCityFromIdeaQ1,
  generateIdeaBlueprint,
} from '../data/ideaData';
import {
  buildBaselineDualReport,
  isDedicatedNonItStudent,
} from '../services/geminiService';
import { CourseEnrollmentDrawer } from './CourseEnrollmentDrawer';
import { DeepAuditRoom } from './DeepAuditRoom';
import { IdeaBlueprintModules } from './IdeaBlueprintModules';
import { CareerReportModules } from './CareerReportModules';
import { CareerMasterRevelationSection } from './CareerMasterRevelationSection';
import { ParentsBriefCard } from './ParentsBriefCard';
import { PhysicalMeetingCalendar } from './PhysicalMeetingCalendar';
import {
  getActiveSessionVoucherSync,
  getCounselorConfigSync,
  telemetryStore,
} from '../services/telemetryStore';
import {
  UserReportSession,
  isReportUnlockEligible,
} from '../services/userVaultStore';
import { TESTING_BYPASS_PAYMENT } from '../config';
import { buildDeterministicCareerDiagnosticSync } from '../career-agent';
import { extractCleanShortName } from '../services/directPdfDownloader';
import {
  downloadCareerDossierPdf,
  downloadIdeaDossierPdf,
} from '../services/dossierPdfDownloader';
import type { DossierDimensions } from '../services/dossierHtmlRenderer';
import { sanitizeCareerReportForDisplay } from '../services/reportDisplaySanitizer';

interface CareerDashboardProps {
  language: Language;
  counselorMode: CounselorMode;
  answers: StudentAnswers;
  ideaAnswers: IdeaAnswers;
  completedTasks: Record<string, boolean>;
  showProcessingIntro: boolean;
  savedReportsCount?: number;
  activeSessionTransactionId?: string | null;
  activeSessionId?: string | null;
  activeSession?: UserReportSession | null;
  selectedDealContext?: SelectedDealContext | null;
  onProcessingComplete: () => void;
  onToggleTask: (taskId: string, taskTitle: string, totalTasksInTrack: number) => void;
  onRerunInterview: () => void;
  onOpenVault?: () => void;
  onOpenPaywall?: () => void;
  onOpenSupport?: () => void;
  onStartNewCheck?: (mode: CounselorMode) => void;
  onRetryAiReport?: () => Promise<void> | void;
  isRetryingAi?: boolean;
  careerAgentProgress?: {
    active: boolean;
    stage: 1 | 2 | 3;
    message: string;
  } | null;
}

export const CareerDashboard: React.FC<CareerDashboardProps> = ({
  language,
  counselorMode,
  answers,
  ideaAnswers,
  showProcessingIntro,
  activeSessionTransactionId,
  activeSession,
  onProcessingComplete,
  onRerunInterview,
  onOpenVault,
  onOpenPaywall,
  onOpenSupport,
  onStartNewCheck,
  onRetryAiReport,
  isRetryingAi = false,
  careerAgentProgress = null,
}) => {
  const copy = UI_COPY[language].dashboard;
  const config = getCounselorConfigSync();

  // Strictly isolated mode (no cross-mode toggle between Career and Idea)
  const isIdeaMode = counselorMode === 'idea';

  // Sticky report language tab synchronized with user's active language
  const [reportLangTab, setReportLangTab] = useState<ReportLanguage>(
    language === 'en' ? 'en' : 'roman'
  );
  useEffect(() => {
    setReportLangTab(language === 'en' ? 'en' : 'roman');
  }, [language]);

  // Report access requires verified payment and a finished 10-minute audit
  // (or an explicit early approval). It no longer waits for a manual publish,
  // because the report itself is generated from the user's own answers.
  const paymentVerificationStatus = activeSession?.paymentVerificationStatus;
  const rawSessionMeta = activeSession as unknown as Record<string, unknown> | null;
  const isPaymentApproved = ['VERIFIED', 'APPROVED'].includes(
    String(paymentVerificationStatus || '').toUpperCase()
  );
  const isSessionApproved =
    isReportUnlockEligible(activeSession) ||
    (isPaymentApproved &&
      activeSession?.isPublished === true &&
      activeSession.reportStatus === 'published');

  // Live clock to enforce strict Double-Lock Gate:
  // Report stays locked until BOTH 10-min timer completes AND Admin approves payment
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const unlockAt = activeSession?.reportUnlockAt ?? null;
  const reportApprovedEarly = activeSession?.reportApprovedEarly === true;
  const isTimerRunning = Boolean(
    unlockAt && nowMs < unlockAt && !reportApprovedEarly
  );
  const isAuditLocked = isTimerRunning || !isSessionApproved;

  useEffect(() => {
    if (!isTimerRunning) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isTimerRunning]);

  // Clear legacy processing state immediately if still flagged
  useEffect(() => {
    if (showProcessingIntro) {
      onProcessingComplete();
    }
  }, [showProcessingIntro, onProcessingComplete]);
  // Prioritize activeSession saved answers when opening a report from My Vault
  const resolvedAnswers: StudentAnswers = useMemo(
    () =>
      activeSession?.answers && Object.keys(activeSession.answers).length > 0
        ? activeSession.answers
        : answers,
    [activeSession?.answers, answers]
  );

  const effectiveIdeaAnswers: IdeaAnswers = useMemo(() => {
    const sourceIdea =
      activeSession?.ideaAnswers && Object.keys(activeSession.ideaAnswers).length > 0
        ? activeSession.ideaAnswers
        : ideaAnswers;
    return Object.keys(sourceIdea).length >= 3
      ? sourceIdea
      : { ...DEFAULT_DEMO_IDEA_ANSWERS, ...sourceIdea };
  }, [activeSession?.ideaAnswers, ideaAnswers]);

  const ideaBlueprint = useMemo(
    () =>
      generateIdeaBlueprint(
        effectiveIdeaAnswers,
        reportLangTab === 'roman' ? 'roman' : 'en'
      ),
    [effectiveIdeaAnswers, reportLangTab]
  );

  const tracks = useMemo(
    () =>
      generateCareerRecommendations(
        resolvedAnswers,
        reportLangTab === 'roman' ? 'roman' : 'en'
      ),
    [resolvedAnswers, reportLangTab]
  );
  const activeTrack = tracks[0];

  const nonItCheck = useMemo(
    () =>
      isIdeaMode
        ? { hide: false }
        : isDedicatedNonItStudent(resolvedAnswers),
    [isIdeaMode, resolvedAnswers]
  );

  // Use persisted dualIntelligenceReport if matching mode, otherwise compute telemetry-backed baseline
  const dualReport = useMemo(() => {
    const stored = activeSession?.dualIntelligenceReport;
    if (stored && stored.mode === counselorMode) {
      return stored;
    }
    return buildBaselineDualReport({
      mode: counselorMode,
      answers: resolvedAnswers,
      ideaAnswers: effectiveIdeaAnswers,
      language,
      aiGenerated: false,
    });
  }, [
    activeSession?.dualIntelligenceReport,
    counselorMode,
    resolvedAnswers,
    effectiveIdeaAnswers,
    language,
  ]);

  const [copiedVoucher, setCopiedVoucher] = useState(false);
  const [copiedAdvisorReport, setCopiedAdvisorReport] = useState(false);
  const [copiedCircleLink, setCopiedCircleLink] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [enrollCourse, setEnrollCourse] = useState<SmartLearningCourse | null>(null);

  const firstName = isIdeaMode
    ? extractFirstName(
        (typeof rawSessionMeta?.userName === 'string' ? rawSessionMeta.userName : '') ||
          effectiveIdeaAnswers.founderIdentity ||
          effectiveIdeaAnswers.nameAndAge
      )
    : extractCleanShortName(
        (typeof rawSessionMeta?.userName === 'string' ? rawSessionMeta.userName : '') ||
          resolvedAnswers.nameAndAge ||
          resolvedAnswers.career_answers_27?.Q01?.textResponse
      );
  const displayCity = isIdeaMode
    ? extractCityFromIdeaQ1(
        effectiveIdeaAnswers.founderIdentity || effectiveIdeaAnswers.nameAndAge
      )
    : resolvedAnswers.city || 'Pakistan';

  const voucherCode =
    activeSession?.voucherCode || getActiveSessionVoucherSync(language);
  const adminPublishedReport = activeSession?.adminPublishedReport ?? null;

  const recommendedHeadline = isIdeaMode
    ? `Idea: ${ideaBlueprint.ideaTitle}`
    : nonItCheck.hide
    ? `${nonItCheck.detectedLabel || 'Dedicated Career Track'}`
    : activeTrack?.title || 'Personalized Career Track';

  const careerDiagnosticBundle = useMemo(() => {
    if (isIdeaMode) return null;
    if (activeSession?.careerDiagnosticBundle) {
      return activeSession.careerDiagnosticBundle;
    }
    return buildDeterministicCareerDiagnosticSync({
      userName: (typeof rawSessionMeta?.userName === 'string' ? rawSessionMeta.userName : '') || resolvedAnswers.nameAndAge || firstName || 'Student',
      city: displayCity || 'Pakistan',
      sessionId: activeSession?.id || 'sv-career-session',
      preferredLanguage: reportLangTab === 'en' ? 'english' : 'roman_urdu',
      answers27: resolvedAnswers.career_answers_27,
      legacyAnswers: resolvedAnswers,
    });
  }, [
    isIdeaMode,
    activeSession?.careerDiagnosticBundle,
    (typeof rawSessionMeta?.userName === 'string' ? rawSessionMeta.userName : ''),
    activeSession?.id,
    resolvedAnswers,
    firstName,
    displayCity,
    reportLangTab,
  ]);

  const activeCareerFullReport = useMemo(() => {
    if (!careerDiagnosticBundle) return null;
    const rawReport =
      reportLangTab === 'en'
        ? careerDiagnosticBundle.fullReportEnglish
        : careerDiagnosticBundle.fullReportRomanUrdu;
    if (!rawReport) return null;
    return sanitizeCareerReportForDisplay(
      rawReport,
      careerDiagnosticBundle.dossier
    );
  }, [careerDiagnosticBundle, reportLangTab]);

  // Block report only if Admin rejected payment proof AND session is not approved
  if (
    !TESTING_BYPASS_PAYMENT &&
    !isSessionApproved &&
    paymentVerificationStatus === 'REJECTED'
  ) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
        <div className="beam-rose-gold beam-thick sv-surface-card rounded-2xl bg-[#050508] p-6 sm:p-8 text-center shadow-[0_24px_70px_rgba(244,63,94,0.2)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/45 bg-rose-500/15 text-rose-300">
            <XCircle className="h-7 w-7" />
          </div>
          <div className="no-border-anim mt-4 inline-flex items-center gap-1.5 rounded-full border border-rose-500/45 bg-rose-500/15 px-3 py-1 font-mono text-[11px] font-bold text-rose-200">
            <span>Rejected — Fake/Invalid ✗</span>
          </div>
          <h2 className="mt-3 font-display text-xl sm:text-2xl font-extrabold text-white">
            {language === 'roman'
              ? 'Payment Proof Reject Ho Gaya — Report Locked Hai'
              : 'Payment Proof Rejected — Report Remains Locked'}
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
            {language === 'roman'
              ? `Aapki pichli PKR ${config.consultationFeePkr} payment proof verify nahi ho saki. Report unlock karne ke liye barah-e-karam apna naya aur asli Payment TID + Screenshot submit karein.`
              : `Your submitted PKR ${config.consultationFeePkr} payment proof could not be verified and was marked invalid. Please submit a new valid payment TID and screenshot to unlock your report.`}
          </p>
          {activeSession?.transactionId && (
            <p className="mt-3 font-mono text-xs text-rose-300/90">
              Rejected TID: {activeSession.transactionId}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onOpenPaywall && (
              <button
                type="button"
                onClick={onOpenPaywall}
                className="amber-cta no-border-anim inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs sm:text-sm font-extrabold text-[#050508]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Submit Valid PKR {config.consultationFeePkr} Payment</span>
              </button>
            )}
            {onOpenVault && (
              <button
                type="button"
                onClick={onOpenVault}
                className="btn-prestige no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold"
              >
                <FolderLock className="h-4 w-4" />
                <span>Open My Vault</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const renderCareerProgressBanner = () => {
    if (isIdeaMode || !careerAgentProgress?.active) return null;
    const stages = [
      { stage: 1 as const, label: 'Phase 1/3: Deep Profile & Cognitive Calibration...' },
      { stage: 2 as const, label: 'Phase 2/3: Strength & Market Alignment Mapping...' },
      { stage: 3 as const, label: 'Phase 3/3: Compiling Your Career Blueprint...' },
    ];
    return (
      <div className="no-print mx-auto max-w-6xl px-3 sm:px-6 pt-4">
        <div className="no-border-anim rounded-2xl border border-[#6366F1]/45 bg-[#0C0B14]/95 px-4 py-3.5 shadow-[0_12px_32px_rgba(99,102,241,0.16)]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-xs font-bold text-[#F8FAFC]">
              <RefreshCw className="h-4 w-4 animate-spin text-[#A5B4FC]" />
              <span>{careerAgentProgress.message}</span>
            </div>
            <span className="no-border-anim rounded-full border border-[#818CF8]/40 bg-[#818CF8]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C7D2FE]">
              Executive Blueprint Synthesis · {careerAgentProgress.stage}/3
            </span>
          </div>
          <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {stages.map((s) => {
              const done = careerAgentProgress.stage > s.stage;
              const current = careerAgentProgress.stage === s.stage;
              return (
                <div
                  key={s.stage}
                  className={`no-border-anim rounded-xl border px-3 py-1.5 font-mono text-[10px] font-semibold transition-colors ${
                    done
                      ? 'border-[#818CF8]/45 bg-[#818CF8]/12 text-[#A5B4FC]'
                      : current
                      ? 'border-[#6366F1]/60 bg-[#6366F1]/18 text-[#F8FAFC]'
                      : 'border-white/[0.08] bg-[#050508]/70 text-[#94A3B8]'
                  }`}
                >
                  {done ? '✓ ' : current ? '● ' : '○ '}
                  {s.label}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // Render 10-Minute Deep Audit Room while the 10-minute countdown timer is actively running
  if (isTimerRunning && unlockAt) {
    return (
      <>
        {renderCareerProgressBanner()}
        <DeepAuditRoom
          language={language}
          counselorMode={counselorMode}
          firstName={firstName}
          city={displayCity}
          recommendedSkillOrIdea={recommendedHeadline}
          reportAuditStartedAt={
            activeSession?.reportAuditStartedAt || unlockAt - 10 * 60 * 1000
          }
          reportUnlockAt={unlockAt}
          reportApprovedEarly={reportApprovedEarly}
          paymentVerificationStatus={paymentVerificationStatus}
          answers={resolvedAnswers}
          ideaAnswers={effectiveIdeaAnswers}
          onOpenVault={onOpenVault}
          onAuditComplete={() => setNowMs(Date.now() + 1000)}
        />
      </>
    );
  }

  // Keep report locked when 10-min timer has finished but payment is still awaiting Admin approval
  if (
    !TESTING_BYPASS_PAYMENT &&
    !isSessionApproved &&
    paymentVerificationStatus !== 'REJECTED'
  ) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:py-16">
        <div className="beam-gold-black beam-thick sv-surface-card rounded-2xl bg-[#050508] p-6 sm:p-8 text-center shadow-[0_24px_70px_rgba(129,140,248,0.18)]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[#818CF8]/45 bg-[#818CF8]/15 text-[#C7D2FE]">
            <Lock className="h-7 w-7" />
          </div>
          <div className="no-border-anim mt-4 inline-flex items-center gap-2 rounded-full border border-[#818CF8]/45 bg-[#818CF8]/15 px-3.5 py-1.5 text-xs font-bold text-[#C7D2FE]">
            <Sparkles className="h-3.5 w-3.5 text-[#818CF8]" />
            <span>
              Payment Submitted — Manual Verification in Progress (Report unlocks upon Admin approval).
            </span>
          </div>
          <h2 className="mt-4 font-display text-xl sm:text-2xl font-extrabold text-grad-gold">
            {language === 'roman'
              ? `${firstName}, Aapki Report Tayar Hai — Admin Payment Approval Ka Intezar Hai`
              : `${firstName}, Your Report Is Ready — Awaiting Admin Payment Verification`}
          </h2>
          <p className="mx-auto mt-2.5 max-w-xl text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
            {language === 'roman'
              ? 'Aapka 10-minute Deep Audit mukammal ho chuka hai. Hamari team aapke submitted TID aur screenshot ko verify kar rahi hai — approve hote hi report My Vault mein khud-ba-khud unlock ho jayegi.'
              : 'Your 10-minute Deep Audit is complete. Our team is verifying your submitted TID and screenshot — your report will unlock automatically in My Vault as soon as Admin approves.'}
          </p>
          <div className="mx-auto mt-5 max-w-md rounded-xl border border-white/[0.1] bg-[#0C0B14] p-4 text-left text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[#94A3B8]">Wallet:</span>
              <span className="font-bold text-white">
                {activeSession?.walletName || activeSession?.paymentMethod || 'Wallet'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#94A3B8]">Transaction ID (TID):</span>
              <span className="font-mono font-bold text-[#C7D2FE]">
                {activeSession?.transactionId || 'Pending'}
              </span>
            </div>
            {activeSession?.senderAccountNameOrNumber && (
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Sender:</span>
                <span className="font-semibold text-[#E2E8F0]">
                  {activeSession.senderAccountNameOrNumber}
                </span>
              </div>
            )}
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {onOpenVault && (
              <button
                type="button"
                onClick={onOpenVault}
                className="btn-jade-dark no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold"
              >
                <FolderLock className="h-4 w-4" />
                <span>Track in My Vault</span>
              </button>
            )}
            {onOpenSupport && (
              <button
                type="button"
                onClick={onOpenSupport}
                className="btn-prestige no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-3 text-xs font-bold"
              >
                <LifeBuoy className="h-4 w-4 text-[#818CF8]" />
                <span>Payment Help / Receipt Issue? Help &amp; Support</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const handleCopyVoucher = async () => {
    void telemetryStore.recordVoucherCopied(voucherCode, language);
    try {
      await navigator.clipboard.writeText(voucherCode);
    } catch {
      // ignore
    }
    setCopiedVoucher(true);
    window.setTimeout(() => setCopiedVoucher(false), 2000);
  };

  const handleShareWhatsAppSummary = () => {
    void telemetryStore.recordReportExported('WhatsApp Summary Shared', language);
    if (isIdeaMode) {
      const ideaModules =
        reportLangTab === 'roman'
          ? dualReport.ideaReport?.romanUrdu
          : dualReport.ideaReport?.english;
      const summary = `Assalam-o-Alaikum! Mera Smart Vision Venture Decision Intelligence Report ready hai:\n• Business Idea: ${ideaBlueprint.ideaTitle}\n• Viability Score: ${ideaModules?.module1.scorePercent ?? ideaBlueprint.viabilityScore}% (${ideaModules?.module1.statusBadge ?? 'AUDITED'})\n• City: ${displayCity}\n• Next Step: Smart Learning counseling session se 14-day validation plan.`;
      window.open(
        `https://wa.me/?text=${encodeURIComponent(summary)}`,
        '_blank',
        'noopener,noreferrer'
      );
      return;
    }

    const careerModules =
      reportLangTab === 'roman'
        ? dualReport.careerReport?.romanUrdu
        : dualReport.careerReport?.english;
    const summary = `Assalam-o-Alaikum! Mera Smart Vision Career Decision Intelligence Report ready hai:\n• #1 Primary Track: ${careerModules?.module3.primaryTrackTitle || activeTrack.title} (${careerModules?.module3.primaryMatchPercent || activeTrack.matchPercent}% Fit)\n• City & Device: ${displayCity} · ${resolvedAnswers.device || 'Calibrated'}\n• 2026–2027 Outlook: ${careerModules?.module3.primaryTrajectory2026_2027 || activeTrack.salaryProjection[2]?.localPkr}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(summary)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handlePrint = () => {
    void telemetryStore.recordReportExported('PDF Report Print', language);
    window.print();
  };

  const handleDownloadCareerPdf = async () => {
    const bundleModules =
      reportLangTab === 'roman'
        ? careerDiagnosticBundle?.reportRomanUrdu
        : careerDiagnosticBundle?.reportEnglish;
    const modules =
      bundleModules ||
      (dualReport.careerReport
        ? reportLangTab === 'roman'
          ? dualReport.careerReport.romanUrdu
          : dualReport.careerReport.english
        : null);
    if (!activeCareerFullReport || !modules) {
      handlePrint();
      return;
    }
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    void telemetryStore.recordReportExported('Career Dossier PDF', language);
    try {
      await downloadCareerDossierPdf(activeCareerFullReport, modules, {
        userName:
          (typeof rawSessionMeta?.userName === 'string'
            ? rawSessionMeta.userName
            : '') ||
          resolvedAnswers.nameAndAge ||
          firstName,
        city: displayCity,
        sessionId: activeSession?.id || 'sv-career-session',
        generatedAt: careerDiagnosticBundle?.generatedAt,
        edition: reportLangTab === 'en' ? 'ENGLISH EDITION' : 'ROMAN URDU EDITION',
      });
    } catch (err) {
      console.error('[CareerDashboard] Career dossier PDF generation failed:', err);
      handlePrint();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleDownloadIdeaPdf = async () => {
    const modules = dualReport.ideaReport
      ? reportLangTab === 'roman'
        ? dualReport.ideaReport.romanUrdu
        : dualReport.ideaReport.english
      : null;
    if (!modules) {
      handlePrint();
      return;
    }
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    void telemetryStore.recordReportExported('Idea Validation Dossier PDF', language);
    try {
      await downloadIdeaDossierPdf(modules, {
        userName:
          (typeof rawSessionMeta?.userName === 'string'
            ? rawSessionMeta.userName
            : '') ||
          effectiveIdeaAnswers.founderIdentity ||
          firstName,
        city: displayCity,
        sessionId: activeSession?.id || 'sv-idea-session',
        generatedAt: dualReport.generatedAt,
        edition: reportLangTab === 'en' ? 'ENGLISH EDITION' : 'ROMAN URDU EDITION',
        dimensions: dualReport.ideaVerdict?.dimensions as
          | DossierDimensions
          | undefined,
      });
    } catch (err) {
      console.error('[CareerDashboard] Idea dossier PDF generation failed:', err);
      handlePrint();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const scrollToMeetingBooking = () => {
    document
      .getElementById('physical-meeting-booking')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleOpenEnrollmentForTrack = (trackTitle: string) => {
    const matchedCourse =
      activeTrack?.courses.find((c) =>
        c.title.toLowerCase().includes(trackTitle.toLowerCase().slice(0, 10))
      ) || activeTrack?.courses[0];
    if (matchedCourse) {
      setEnrollCourse(matchedCourse);
      return;
    }
    setEnrollCourse({
      id: 'sv-custom-track',
      levelBadge: 'Verified 1–4 Month Track',
      title: trackTitle,
      subtitle: 'Practical step-by-step training calibrated for Pakistani & remote markets.',
      classesCount: 24,
      duration: '1–4 Months',
      languageNote: 'Urdu + English',
      originalPricePkr: 5000,
      voucherPricePkr: Math.max(500, 5000 - config.vipDiscountPkr),
      highlights: [
        'Live practical projects & commercial assignments',
        'Verified Smart Learning Completion Certificate',
        `Smart Learning support voucher (${voucherCode}) applied`,
      ],
      syllabusModules: [],
    });
  };

  const ideaModules = dualReport.ideaReport
    ? reportLangTab === 'roman'
      ? dualReport.ideaReport.romanUrdu
      : dualReport.ideaReport.english
    : null;

  const careerModules = dualReport.careerReport
    ? reportLangTab === 'roman'
      ? dualReport.careerReport.romanUrdu
      : dualReport.careerReport.english
    : null;

  return (
    <div className="relative overflow-x-clip pb-16">
      {/* Ambient Dashboard Glow */}
      <div
        aria-hidden="true"
        className={`no-print pointer-events-none absolute -top-28 left-1/3 h-[420px] w-[420px] rounded-full blur-[140px] ${
          isIdeaMode ? 'bg-[#818CF8]/12' : 'bg-[#6366F1]/12'
        }`}
      />

      {/* STICKY BILINGUAL REPORT TOGGLE PILL */}
      <div className="no-print sticky top-[101px] lg:top-[64px] z-30 mb-4 border-b border-[#818CF8]/18 bg-[#050508]/95 px-3 py-2.5 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-1 sm:px-3">
          <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#CBD5E1]">
            <Languages className="h-3.5 w-3.5 text-[#A5B4FC]" />
            <span>
              {isIdeaMode
                ? '8-Module Venture Decision Intelligence Report'
                : '5-Part Career Diagnostic Blueprint'}
            </span>
          </div>

          <div
            role="group"
            aria-label="Report language toggle"
            className="no-border-anim inline-flex items-center rounded-xl border border-[#818CF8]/25 bg-[#0C0B14] p-1 text-xs font-bold"
          >
            <button
              type="button"
              onClick={() => setReportLangTab('en')}
              className={`rounded-lg px-3.5 py-1.5 transition-all ${
                reportLangTab === 'en'
                  ? 'bg-gradient-to-r from-[#C7D2FE] via-[#818CF8] to-[#6366F1] text-[#050508] font-extrabold shadow-[0_0_16px_rgba(129,140,248,0.35)]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setReportLangTab('roman')}
              className={`rounded-lg px-3.5 py-1.5 transition-all ${
                reportLangTab === 'roman'
                  ? isIdeaMode
                    ? 'bg-gradient-to-r from-[#A5B4FC] to-[#818CF8] text-[#050508] font-extrabold shadow-[0_0_16px_rgba(129,140,248,0.35)]'
                    : 'bg-gradient-to-r from-[#A5B4FC] to-[#6366F1] text-[#050508] font-extrabold shadow-[0_0_16px_rgba(99,102,241,0.35)]'
                  : 'text-[#CBD5E1] hover:text-white'
              }`}
            >
              Roman Urdu
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl space-y-6 sm:space-y-8 px-3 sm:px-6 pt-4">
        {/* DEDICATED PRINT EXECUTIVE HEADER (STRICTLY MODE-ISOLATED) */}
        <div className="hidden print-only border-b-2 border-slate-900 pb-4 mb-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <img
                src="/smart-vision-logo.png"
                alt="Smart Vision AI"
                className="h-12 w-12 shrink-0 rounded-full object-cover border border-amber-indigo-500/60"
              />
              <div>
                <h1 className="font-display text-2xl font-extrabold text-slate-900">
                  {isIdeaMode
                    ? 'Smart Vision Venture Validator — 8-Module Decision Intelligence Blueprint'
                    : 'Smart Vision AI Counselor — 5-Part Career Diagnostic Blueprint'}
                </h1>
                <p className="text-sm text-slate-600">
                  {isIdeaMode
                    ? `Founder: ${firstName} · City: ${displayCity} · Business Idea: ${ideaBlueprint.ideaTitle}`
                    : `Counselor: Fatima Zara · Student: ${firstName} · City: ${displayCity} · Education: ${resolvedAnswers.education || 'N/A'} · Device: ${resolvedAnswers.device || 'N/A'}`}
                </p>
              </div>
            </div>
            {!nonItCheck.hide && (
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-500">
                  Smart Learning Scholarship Voucher
                </p>
                <p className="font-mono text-lg font-bold text-slate-900">
                  {voucherCode}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* STEALTH BLUEPRINT SYNTHESIS PROGRESS BANNER */}
        {!isIdeaMode && careerAgentProgress?.active && (
          <div className="no-print no-border-anim rounded-2xl border border-[#6366F1]/45 bg-[#0C0B14]/95 px-4 py-3.5 shadow-[0_12px_32px_rgba(99,102,241,0.16)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-xs font-bold text-[#F8FAFC]">
                <RefreshCw className="h-4 w-4 animate-spin text-[#A5B4FC]" />
                <span>{careerAgentProgress.message}</span>
              </div>
              <span className="no-border-anim rounded-full border border-[#818CF8]/40 bg-[#818CF8]/12 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C7D2FE]">
                Executive Blueprint Synthesis · {careerAgentProgress.stage}/3
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {[
                { stage: 1 as const, label: 'Phase 1/3: Deep Profile & Cognitive Calibration...' },
                { stage: 2 as const, label: 'Phase 2/3: Strength & Market Alignment Mapping...' },
                { stage: 3 as const, label: 'Phase 3/3: Compiling Your Career Blueprint...' },
              ].map((s) => {
                const done = careerAgentProgress.stage > s.stage;
                const current = careerAgentProgress.stage === s.stage;
                return (
                  <div
                    key={s.stage}
                    className={`no-border-anim rounded-xl border px-3 py-1.5 font-mono text-[10px] font-semibold transition-colors ${
                      done
                        ? 'border-[#818CF8]/45 bg-[#818CF8]/12 text-[#A5B4FC]'
                        : current
                        ? 'border-[#6366F1]/60 bg-[#6366F1]/18 text-[#F8FAFC]'
                        : 'border-white/[0.08] bg-[#050508]/70 text-[#94A3B8]'
                    }`}
                  >
                    {done ? '✓ ' : current ? '● ' : '○ '}
                    {s.label}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Retry synthesis banner only appears when live AI synthesis actually failed. */}
        {Boolean(
          ((dualReport.aiGenerated === false && dualReport.aiError) ||
            (!isIdeaMode &&
              careerDiagnosticBundle?.generationSource === 'deterministic_fallback' &&
              careerDiagnosticBundle?.generationError))
        ) && (
          <div className="hidden no-print flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#818CF8]/45 bg-[#818CF8]/10 px-4 py-3 text-xs text-[#C7D2FE]">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#A5B4FC]" />
              <div>
                <p className="font-bold text-white">
                  Deep calibration server busy — click below to complete synthesis
                </p>
                <p className="mt-0.5 text-[11px] text-[#C7D2FE]/90">
                  {language === 'roman'
                    ? 'Aapka buniyadi blueprint mehfooz hai. Mukammal executive synthesis dobara run karne ke liye Retry Synthesis dabayein.'
                    : 'Your diagnostic baseline is active below. Tap Retry Synthesis to complete your full executive synthesis.'}
                </p>
              </div>
            </div>
            {onRetryAiReport && (
              <button
                type="button"
                disabled={isRetryingAi}
                onClick={() => {
                  if (onRetryAiReport) void onRetryAiReport();
                }}
                className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#A5B4FC] ${isRetryingAi ? 'animate-spin' : ''}`}
                />
                <span>{isRetryingAi ? 'Completing Synthesis...' : 'Retry Synthesis'}</span>
              </button>
            )}
          </div>
        )}

        {/* 1. DASHBOARD TOP ACTION BAR (NO CROSS-MODE TOGGLE) */}
        <section className="beam-gold-black beam-thick beam-slow sv-surface-card print-surface rounded-2xl px-4 pb-5 pt-6 sm:px-7 sm:pb-7 sm:pt-7">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#A5B4FC] print-text-muted">
                <span>{displayCity}</span>
                <span aria-hidden="true" className="text-[#CBD5E1]/50">·</span>
                <span className="text-[#A5B4FC]">
                  {isIdeaMode
                    ? ideaBlueprint.ideaCategory
                    : resolvedAnswers.education || 'Student'}
                </span>
                <span aria-hidden="true" className="text-[#CBD5E1]/50">·</span>
                <span className="text-[#CBD5E1]">
                  {isIdeaMode
                    ? ideaBlueprint.budgetTier
                    : resolvedAnswers.device || 'Calibrated Device'}
                </span>
                {!isIdeaMode && careerDiagnosticBundle && (
                  <>
                    <span aria-hidden="true" className="text-[#CBD5E1]/50">·</span>
                    <span className="no-border-anim inline-flex items-center gap-1 rounded-full border border-[#6366F1]/45 bg-[#6366F1]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#DDD6FE]">
                      RIASEC: {careerDiagnosticBundle.dossier.riasecProfile?.topTwoCode || 'IA'}
                    </span>
                    <span className="no-border-anim inline-flex items-center gap-1.5 rounded-full border border-[#818CF8]/50 bg-gradient-to-r from-[#818CF8]/20 to-[#818CF8]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C7D2FE]">
                      <Award className="h-3 w-3 text-[#A5B4FC]" />
                      <span>Top 8% Rare Wiring · High Execution Potential</span>
                    </span>
                    <span className="no-border-anim inline-flex items-center gap-1.5 rounded-full border border-[#6366F1]/45 bg-[#6366F1]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#DDD6FE]">
                      <Sparkles className="h-3 w-3 text-[#A5B4FC]" />
                      <span>Verified Executive Blueprint</span>
                    </span>
                  </>
                )}
                {(activeSession?.transactionId || activeSessionTransactionId) && (
                  <>
                    <span aria-hidden="true" className="text-[#CBD5E1]/50">·</span>
                    <span className="inline-flex items-center gap-1 font-mono text-[#A5B4FC]">
                      <ShieldCheck className="h-3 w-3" />
                      Unlocked Report ({activeSession?.transactionId || activeSessionTransactionId})
                    </span>
                  </>
                )}
              </div>
              <h1 className="mt-2 font-display text-xl sm:text-3xl font-extrabold tracking-tight text-grad-prism print-text-dark">
                {isIdeaMode
                  ? reportLangTab === 'roman'
                    ? `${firstName}, Aapka 8-Module Venture Blueprint Ready Hai`
                    : `${firstName}'s 8-Module Venture Intelligence Blueprint`
                  : reportLangTab === 'roman'
                  ? `${firstName}, Aapka 5-Part Career Diagnostic Blueprint Ready Hai`
                  : `${firstName}'s 5-Part Career Diagnostic Blueprint`}
              </h1>
              {!isIdeaMode && careerDiagnosticBundle && (
                <p className="mt-1.5 text-xs sm:text-[13px] text-[#A5B4FC]/95 print-text-muted">
                  {reportLangTab === 'roman'
                    ? '100 mein se sirf 8 students mein yeh structured people-and-systems execution profile pai jati hai.'
                    : 'Only 8 out of 100 students share this structured people-and-systems execution profile.'}
                </p>
              )}
            </div>

            <div className="no-print flex flex-wrap items-center gap-2.5">
              {!isIdeaMode ? (
                <>
                  <button
                    type="button"
                    disabled={isGeneratingPdf}
                    onClick={() => void handleDownloadCareerPdf()}
                    className="amber-cta no-border-anim inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#050508] whitespace-nowrap disabled:opacity-70"
                  >
                    {isGeneratingPdf ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Generating PDF...</span>
                      </>
                    ) : (
                      <>
                        <FileText className="h-4 w-4" />
                        <span>Download 6-Page Career Blueprint (PDF)</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={scrollToMeetingBooking}
                    className="btn-prestige no-border-anim inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                  >
                    <Calendar className="h-4 w-4 text-[#A5B4FC]" />
                    <span>Book Physical / Online Consultation</span>
                  </button>

                  {onOpenVault && (
                    <button
                      type="button"
                      onClick={onOpenVault}
                      className="btn-prestige no-border-anim inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                    >
                      <FolderLock className="h-3.5 w-3.5 text-[#A5B4FC]" />
                      <span>My Vault</span>
                    </button>
                  )}
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={handlePrint}
                    className="amber-cta no-border-anim inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#050508] whitespace-nowrap"
                  >
                    <Printer className="h-4 w-4" />
                    <span>{copy.printPdf}</span>
                  </button>

                  <button
                    type="button"
                    onClick={scrollToMeetingBooking}
                    className="btn-prestige no-border-anim inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                  >
                    <Calendar className="h-4 w-4 text-[#A5B4FC]" />
                    <span>Book Physical / Online Consultation</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleShareWhatsAppSummary}
                    className="btn-jade-dark no-border-anim inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                  >
                    <Share2 className="h-4 w-4" />
                    <span>{copy.shareWhatsApp}</span>
                  </button>

                  {onOpenVault && (
                    <button
                      type="button"
                      onClick={onOpenVault}
                      className="btn-prestige no-border-anim inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                    >
                      <FolderLock className="h-3.5 w-3.5 text-[#A5B4FC]" />
                      <span>My Vault</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onStartNewCheck
                        ? onStartNewCheck(counselorMode)
                        : onRerunInterview()
                    }
                    className="btn-prestige no-border-anim inline-flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap"
                  >
                    {onStartNewCheck ? (
                      <>
                        <Plus className="h-3.5 w-3.5 text-[#A5B4FC]" />
                        <span>
                          + New Idea Check (PKR {config.consultationFeePkr})
                        </span>
                      </>
                    ) : (
                      <>
                        <RotateCcw className="h-3.5 w-3.5 text-[#A5B4FC]" />
                        <span>{copy.rerunInterview}</span>
                      </>
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        {/* VIP VOUCHER BANNER (HIDDEN FOR DEDICATED NON-IT CAREER STUDENTS) */}
        {!nonItCheck.hide && (
          <section className="beam-gold-black beam-thick beam-slow sv-metallic-sweep sv-surface-card print-surface relative rounded-2xl bg-gradient-to-r from-[#818CF8]/15 via-[#0C0B14] to-[#6366F1]/14 p-4 sm:p-6 shadow-[0_0_40px_rgba(129,140,248,0.16)]">
            <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <p className="font-mono text-xs font-bold text-[#A5B4FC]">
                  SMART LEARNING SCHOLARSHIP VOUCHER · PKR {config.vipDiscountPkr.toLocaleString()} OFF
                </p>
                <h2 className="mt-1 font-display text-lg sm:text-xl font-extrabold text-white print-text-dark">
                  {copy.voucherTitle.replace('1,000', config.vipDiscountPkr.toLocaleString())}
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#CBD5E1] print-text-muted">
                  {copy.voucherSubtitle}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="no-border-anim rounded-xl border border-[#818CF8]/55 bg-[#050508] px-3.5 sm:px-4 py-2.5 font-mono text-sm sm:text-base font-bold tracking-wider text-[#C7D2FE] print-text-dark">
                  {voucherCode}
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyVoucher()}
                  className="no-print amber-cta no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold text-[#050508] whitespace-nowrap"
                >
                  {copiedVoucher ? (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{copy.copied}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      <span>{copy.copyCode}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </section>
        )}

        {/* ADVISOR-PUBLISHED PERSONALIZED REPORT IF PUBLISHED FROM ADMIN STUDIO */}
        {adminPublishedReport?.content &&
          adminPublishedReport.mode === counselorMode && (
            <section className="beam-jade-gold beam-thick beam-slow sv-surface-card print-surface relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#818CF8]/12 via-[#0C0B14] to-[#818CF8]/10 p-5 sm:p-7 shadow-[0_0_45px_rgba(129,140,248,0.16)]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#818CF8]/15 pb-4">
                <div>
                  <span className="no-border-anim inline-flex items-center gap-1.5 rounded-full border border-[#818CF8]/50 bg-[#818CF8]/20 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#A5B4FC]">
                    <Sparkles className="h-3 w-3" />
                    <span>SENIOR ADVISOR REVIEW PUBLISHED</span>
                  </span>
                  <h2 className="mt-2 font-display text-lg sm:text-xl font-extrabold text-white print-text-dark">
                    {isIdeaMode
                      ? 'Senior Strategist Venture Addendum'
                      : 'Senior Counselor Career Addendum'}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    const fullText = adminPublishedReport.customCoachingNotes
                      ? `${adminPublishedReport.content}\n\n---\nSenior Advisor Notes:\n${adminPublishedReport.customCoachingNotes}`
                      : adminPublishedReport.content;
                    try {
                      await navigator.clipboard.writeText(fullText);
                    } catch {
                      // ignore
                    }
                    setCopiedAdvisorReport(true);
                    window.setTimeout(() => setCopiedAdvisorReport(false), 2000);
                  }}
                  className="no-print btn-jade-dark no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
                >
                  {copiedAdvisorReport ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Advisor Note</span>
                    </>
                  )}
                </button>
              </div>

              {adminPublishedReport.customCoachingNotes && (
                <div className="mt-4 rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/10 px-4 py-3">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                    Custom Advisor Coaching Note
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-white">
                    {adminPublishedReport.customCoachingNotes}
                  </p>
                </div>
              )}

              <div className="mt-4 space-y-2 text-xs sm:text-sm leading-relaxed text-[#E2E8F0] print-text-dark whitespace-pre-wrap">
                {adminPublishedReport.content}
              </div>
            </section>
          )}

        {/* STRICTLY MODE-ISOLATED REPORT */}
        {isIdeaMode && ideaModules ? (
          <IdeaBlueprintModules
            blueprint={ideaBlueprint}
            eightModules={ideaModules}
            languageTab={reportLangTab}
            firstName={firstName}
            voucherCode={voucherCode}
            vipDiscountPkr={config.vipDiscountPkr}
            ideaAnswers={effectiveIdeaAnswers}
            onClaimTrack={handleOpenEnrollmentForTrack}
          />
        ) : careerDiagnosticBundle &&
          activeCareerFullReport?.master_revelation_five_parts ? (
          <>
            <CareerMasterRevelationSection
              dossier={careerDiagnosticBundle.dossier}
              report={activeCareerFullReport}
              languageTab={reportLangTab}
              firstName={firstName}
              city={displayCity}
              onBookPhysicalMeeting={scrollToMeetingBooking}
              onEnrollCourseTrack={handleOpenEnrollmentForTrack}
            />

            {/* HOOK 2: COST OF WAITING 12 MONTHS LOSS-AVERSION CARD */}
            <section className="no-border-anim rounded-2xl border border-rose-500/45 bg-gradient-to-r from-rose-950/60 via-[#0C0B14] to-[#818CF8]/15 p-4 sm:p-6 shadow-[0_14px_38px_rgba(244,63,94,0.14)]">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="no-border-anim flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-400/50 bg-rose-500/20 text-rose-300">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="no-border-anim rounded-full border border-rose-400/45 bg-rose-500/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-rose-200">
                      PKR 300,000+ Opportunity Warning
                    </span>
                    <h3 className="font-display text-base sm:text-lg font-extrabold text-white">
                      Cost of Waiting 12 Months
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#FEE2E2]">
                    {reportLangTab === 'roman'
                      ? 'Agar aap agle 48 ghanton mein amli qadam nahi uthate aur akele random videos ya passive degree mein waqt lagate hain, to agle 12 mahinay mein PKR 300,000+ ki mumkina kamai, qeemti waqt, aur self-confidence zaya ho sakta hai.'
                      : 'If you delay practical execution beyond the next 48 hours and spend another year drifting through random tutorials or passive degrees, you risk losing PKR 300,000+ in realistic earning momentum, critical months, and self-confidence.'}
                  </p>
                </div>
              </div>
            </section>

            <ParentsBriefCard
              language={reportLangTab === 'roman' ? 'roman' : 'en'}
              counselorMode="career"
              answers={resolvedAnswers}
              track={activeTrack}
              customTrackTitle={
                activeCareerFullReport.master_revelation_five_parts
                  .part_4_hyper_aligned_paths?.[0]?.path_title
              }
              recommendedDealTitle={
                activeCareerFullReport.page_4_six_month_roadmap_and_earning
                  ?.smart_learning_recommendation?.primary_deal
              }
              onPrint={() => void handleDownloadCareerPdf()}
            />
          </>
        ) : (
          careerModules && (
            <CareerReportModules
              content={careerModules}
              languageTab={reportLangTab}
              firstName={firstName}
              voucherCode={voucherCode}
              vipDiscountPkr={config.vipDiscountPkr}
              hideModule8NonIt={false}
              answers={resolvedAnswers}
              onPrint={() => void handleDownloadCareerPdf()}
              onCopyBrief={() => {
                void telemetryStore.recordReportExported('Parents Brief Copied', language);
              }}
              onOpenLearningTrack={handleOpenEnrollmentForTrack}
            />
          )
        )}

        {/* HOOK 3 & HOOK 4: CIRCLE CHALLENGE & OFFICIAL VIP COUNSELING PASS (CAREER MODE) */}
        {!isIdeaMode && (
          <div className="no-print space-y-5">
            {/* Hook 3: Challenge Your Circle */}
            <section className="no-border-anim rounded-2xl border border-[#6366F1]/40 bg-gradient-to-r from-[#6366F1]/14 via-[#0C0B14] to-[#818CF8]/12 p-4 sm:p-6">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5 min-w-0">
                  <span className="no-border-anim inline-flex items-center gap-1.5 rounded-full border border-[#6366F1]/45 bg-[#6366F1]/20 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#DDD6FE]">
                    <Users className="h-3 w-3 text-[#A5B4FC]" />
                    <span>Challenge Your Circle (Build Your Team)</span>
                  </span>
                  <h3 className="font-display text-base sm:text-lg font-extrabold text-white">
                    {reportLangTab === 'roman'
                      ? 'Apne 3–5 Kareebi Doston Ke Sath Profile Compare Karein'
                      : 'Invite 3–5 Close Friends & Build Your Execution Circle'}
                  </h3>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                    {reportLangTab === 'roman'
                      ? 'Apne 3 se 5 doston ko yeh diagnostic link bhejein taake aap apni cognitive profiles compare kar sakein aur future ka freelance ya business team circle ek sath tayar karein.'
                      : 'Share this checkup link with 3–5 trusted friends to compare strengths side by side and assemble a high-trust freelance or business team together.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Assalam-o-Alaikum! Maine abhi apna Smart Vision Career Diagnostic complete kiya aur mujhe apna Top 8% profile blueprint mil gaya hai. Tum bhi apna checkup complete karo taake hum apni career/freelance team compare karein: ${typeof window !== 'undefined' ? window.location.origin : ''}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-jade-dark no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-extrabold whitespace-nowrap"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    <span>Share on WhatsApp</span>
                  </a>
                  <button
                    type="button"
                    onClick={async () => {
                      const shareUrl =
                        typeof window !== 'undefined' ? window.location.origin : '';
                      try {
                        await navigator.clipboard.writeText(shareUrl);
                      } catch {
                        // ignore
                      }
                      setCopiedCircleLink(true);
                      window.setTimeout(() => setCopiedCircleLink(false), 2000);
                    }}
                    className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap"
                  >
                    {copiedCircleLink ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#A5B4FC]" />
                        <span>Link Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5 text-[#A5B4FC]" />
                        <span>Copy Invite Link</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </section>

            {/* Hook 4: Official VIP Counseling Pass */}
            <section className="no-border-anim rounded-2xl border border-[#818CF8]/55 bg-gradient-to-br from-[#0F172A] via-[#0C0B14] to-[#1E293B] p-4 sm:p-6 shadow-[0_18px_46px_rgba(129,140,248,0.16)]">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="no-border-anim inline-flex items-center gap-1.5 rounded-full border border-[#818CF8]/55 bg-[#818CF8]/20 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#C7D2FE]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#A5B4FC]" />
                      <span>48-Hour Priority Counseling &amp; Scholarship Pass</span>
                    </span>
                    <span className="no-border-anim rounded-md border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#A5B4FC]">
                      Dossier ID: SV-SLI-2026
                    </span>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
                    Smart Learning Institute
                  </h3>
                  <p className="text-xs sm:text-sm font-medium text-[#C7D2FE]">
                    Wah Cantt, Barrier No. 3, Ahmad Nagar Stop
                  </p>
                  <p className="text-xs text-[#CBD5E1]">
                    {reportLangTab === 'roman'
                      ? 'Yeh VIP pass apni physical consultation par dikha kar priority advisor mapping, live course demo aur scholarship discount claim karein.'
                      : 'Present this verified VIP pass on arrival for priority one-on-one career mapping, live class demos, and scholarship activation.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={scrollToMeetingBooking}
                  className="amber-cta no-border-anim inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-3 text-xs font-extrabold text-[#050508] whitespace-nowrap"
                >
                  <Calendar className="h-4 w-4" />
                  <span>Book Physical / Online Consultation</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {/* PHYSICAL & ONLINE CONSULTATION BOOKING CALENDAR */}
        <PhysicalMeetingCalendar
          language={language}
          counselorMode={counselorMode}
          studentName={firstName}
          city={displayCity}
          recommendedSkill={recommendedHeadline}
          onOpenSupport={onOpenSupport}
        />
      </div>

      {/* COURSE ENROLLMENT DRAWER */}
      <CourseEnrollmentDrawer
        course={enrollCourse}
        language={language}
        studentName={firstName}
        voucherCode={voucherCode}
        onClose={() => setEnrollCourse(null)}
      />
    </div>
  );
};