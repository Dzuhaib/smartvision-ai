import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Download, LifeBuoy } from 'lucide-react';
import {
  AnswerSubmissionMeta,
  AppStage,
  CareerAnswer27Entry,
  CareerMcqOptionKey,
  ChatMessage,
  CounselorMode,
  IdeaAnswerRecord,
  IdeaAnswers,
  Language,
  StudentAnswers,
} from './types/career';
import { CounselorConfig, InputMethod } from './types/telemetry';
import { DualLanguageIntelligenceReport } from './types/intelligenceReport';
import {
  INTERVIEW_QUESTIONS,
  extractFirstName,
} from './data/careerData';
import {
  CAREER_SUBMITS,
  deriveCareerLegacyFieldsFrom27,
  formatCareer27AnswerDisplay,
  getCareerCompletionMessageText,
  getCareerSubmitOpeningText,
  getNextUnansweredCareerQuestion,
} from './data/careerAssessment27';
import {
  IDEA_QUESTIONS,
  IDEA_SUBMIT_OPENINGS,
  buildIdeaEmpatheticFollowUp,
  getIdeaSubmitOpeningMessage,
  mapIdeaQuestionToLegacyAnswers,
} from './data/ideaData';
import {
  getCounselorConfigSync,
  telemetryStore,
} from './services/telemetryStore';
import {
  UserAccount,
  UserReportSession,
  VAULT_UPDATED_EVENT,
  getDeepResearchRemainingMs,
  isAssessmentSubmitted,
  isPaymentVerified,
  isReportDataReady,
  isReportUnlockEligible,
  mergeStickyPaymentState,
  userVaultStore,
} from './services/userVaultStore';
import {
  clearVerifiedAdminPasscode,
  getDynamicSupabaseClient,
  hydratePublicSupabaseConfigFromServer,
} from './services/adminActionsClient';
import { generateDualLanguageReport } from './services/geminiService';
import {
  buildDeterministicCareerDiagnosticSync,
  generateWebsiteCareerDiagnostic,
} from './career-agent';
import { Navbar } from './components/Navbar';
import { DeepAuditRoom } from './components/DeepAuditRoom';
import { HeroLanding } from './components/HeroLanding';
import {
  AIChatCounselor,
  primeIdeaIntroAudio,
  stopIdeaIntroAudio,
} from './components/AIChatCounselor';
import { IDEA_SUBMITS, IDEA_RADAR_DURATION_MS } from './components/LiveDossierSidebar';
import {
  ManualPaymentSubmissionPayload,
  PaywallModal,
} from './components/PaywallModal';
import { CareerDashboard } from './components/CareerDashboard';
import { AuthGatewayModal, AuthModalTab } from './components/AuthGatewayModal';
import { UserVaultModal } from './components/UserVaultModal';
import { HelpSupportModal } from './components/HelpSupportModal';
import {
  QuantumWelcomeOverlay,
  QuantumWelcomePayload,
} from './components/QuantumWelcomeOverlay';
import { AdminLoginScreen } from './components/admin/AdminLoginScreen';
import { SuperAdminDashboard } from './components/admin/SuperAdminDashboard';
import { TESTING_BYPASS_PAYMENT } from './config';
import { usePWAInstall } from './hooks/usePWAInstall';
import {
  sanitizePhoneInput,
  sanitizeTextInput,
  sanitizeTidInput,
} from './utils/inputSanitizer';

export { TESTING_BYPASS_PAYMENT };

const STORAGE_KEY = 'smart_learning_ai_career_v2';
const ADMIN_AUTH_KEY = 'sl_admin_authenticated';
const DELETED_SESSIONS_STORAGE_KEY = 'sv_deleted_vault_sessions_v1';

interface PendingIntent {
  targetView: 'counselor';
  mode: CounselorMode;
}

interface PersistedUiState {
  language: Language;
  stage: AppStage;
  activeSessionId: string | null;
  counselorMode: CounselorMode;
}

function getDeletedVaultSessionIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(DELETED_SESSIONS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function markVaultSessionDeletedLocally(sessionId: string): void {
  if (!sessionId) return;
  try {
    const current = getDeletedVaultSessionIds();
    current.add(String(sessionId));
    window.localStorage.setItem(
      DELETED_SESSIONS_STORAGE_KEY,
      JSON.stringify(Array.from(current))
    );
  } catch {
    // Ignore storage errors
  }
}

function isSessionApprovedOrCompleted(session: UserReportSession | null | undefined): boolean {
  return isReportUnlockEligible(session);
}

function isPaymentPending(session: UserReportSession | null | undefined): boolean {
  if (!session) return false;
  return (
    String(session.paymentVerificationStatus || '').toUpperCase() ===
      'PENDING_MANUAL_REVIEW' &&
    !isPaymentVerified(session)
  );
}

function hasCompletedFreeIntro(session: UserReportSession | null | undefined): boolean {
  if (!session) return false;
  if (session.mode === 'idea') {
    return (
      Object.keys(session.ideaAnswers?.ideaDetails || {}).length >= 4 ||
      session.currentQuestionIndex >= 4
    );
  }
  const introAnswerCount = Object.keys(
    session.answers?.career_answers_27 || {}
  ).filter((questionId) => /^Q0[1-4]$/i.test(questionId)).length;
  return introAnswerCount >= 4 || session.currentQuestionIndex > 0;
}

function formatResearchCountdown(session: UserReportSession, now: number): string {
  const totalSeconds = Math.ceil(getDeepResearchRemainingMs(session, now) / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function timestampMs(value: number | string | null | undefined): number {
  const numeric = Number(value);
  if (Number.isFinite(numeric) && numeric > 0) return numeric;
  const parsed = Date.parse(String(value || ''));
  return Number.isFinite(parsed) ? parsed : 0;
}

function isValidVaultDisplaySession(
  s: UserReportSession,
  deletedSet: Set<string>
): boolean {
  if (!s || !s.id) return false;
  if (s.deletedByUser || deletedSet.has(String(s.id))) return false;

  const hasTid = Boolean(s.transactionId && String(s.transactionId).trim());
  const hasReport = Boolean(
    s.dualIntelligenceReport ||
      s.careerDiagnosticBundle ||
      s.adminPublishedReport?.content
  );
  const answeredCount =
    s.mode === 'idea'
      ? Math.max(
          s.ideaAnswers?.ideaDetails
            ? Object.keys(s.ideaAnswers.ideaDetails).length
            : 0,
          Object.keys(s.ideaAnswers || {}).filter(
            (k) => k !== 'ideaDetails' && Boolean((s.ideaAnswers as Record<string, unknown>)[k])
          ).length
        )
      : Math.max(
          s.answers?.career_answers_27
            ? Object.keys(s.answers.career_answers_27).length
            : 0,
          Object.keys(s.answers || {}).filter(
            (k) =>
              k !== 'career_answers_27' &&
              k !== 'submit01SubAnswers' &&
              Boolean((s.answers as Record<string, unknown>)[k])
          ).length
        );

  const isApproved = isSessionApprovedOrCompleted(s);
  const rawVerif = String(s.paymentVerificationStatus || '').toUpperCase();
  const isPending = rawVerif === 'PENDING_MANUAL_REVIEW';
  const isRejected = rawVerif === 'REJECTED';

  if (
    !hasTid &&
    !hasReport &&
    answeredCount === 0 &&
    !isPending &&
    !isRejected &&
    !TESTING_BYPASS_PAYMENT
  ) {
    return false;
  }

  return (
    isApproved ||
    isPending ||
    isRejected ||
    s.isPaid === true ||
    Boolean(s.paymentVerificationStatus) ||
    (TESTING_BYPASS_PAYMENT && s.status === 'completed')
  );
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Picks the session that best represents where the user actually is, so a
 * stale/empty preview row can never shadow a paid, submitted or completed one.
 */
function pickBestSession(
  sessions: UserReportSession[]
): UserReportSession | undefined {
  if (sessions.length === 0) return undefined;
  const answeredCount = (s: UserReportSession): number =>
    s.mode === 'idea'
      ? Object.keys(s.ideaAnswers?.ideaDetails || {}).length
      : Object.keys(s.answers?.career_answers_27 || {}).length;
  return (
    sessions.find(
      (s) => s.status === 'in_progress_paid' && !isAssessmentSubmitted(s)
    ) ||
    sessions.find((s) => isAssessmentSubmitted(s)) ||
    sessions.find(
      (s) => s.status === 'in_progress_paid' || answeredCount(s) > 0
    ) ||
    sessions.find((s) => s.status === 'free_preview') ||
    sessions[0]
  );
}

function getQuestionPrompt(
  qIndex: number,
  lang: Language,
  config: CounselorConfig
): string {
  const custom = config.customQuestions[qIndex];
  if (custom) {
    return lang === 'roman' ? custom.romanPrompt : custom.enPrompt;
  }
  return INTERVIEW_QUESTIONS[qIndex]?.prompt[lang] || '';
}

function getIdeaQuestionPrompt(qIndex: number, lang: Language): string {
  return IDEA_QUESTIONS[qIndex]?.prompt[lang] || '';
}

function createInitialGreeting(lang: Language, config: CounselorConfig): ChatMessage {
  return {
    id: `ai-q1-${Date.now()}`,
    sender: 'ai',
    text: getQuestionPrompt(0, lang, config),
    timestamp: nowTimeLabel(),
    questionIndex: 0,
  };
}

function createInitialIdeaGreeting(lang: Language): ChatMessage {
  return {
    id: `ai-idea-q1-${Date.now()}`,
    sender: 'ai',
    text: getIdeaQuestionPrompt(0, lang),
    timestamp: nowTimeLabel(),
    questionIndex: 0,
  };
}

function createCareerSubmit01Opening(lang: Language): ChatMessage {
  return {
    id: `ai-s1-q01-${Date.now()}`,
    sender: 'ai',
    text: getCareerSubmitOpeningText(1, lang),
    timestamp: nowTimeLabel(),
    questionIndex: 0,
    careerSubmitIntroNumber: 1,
    careerQuestionId27: 'Q01',
    voiceAudioUrl: '/audio/career/submit1-intro.mp3',
  };
}

function createIdeaSubmit01Opening(lang: Language): ChatMessage {
  return {
    id: `ai-idea-s1-q1-${Date.now()}`,
    sender: 'ai',
    text: getIdeaSubmitOpeningMessage(1, lang),
    timestamp: nowTimeLabel(),
    questionIndex: 0,
    voiceAudioUrl: IDEA_SUBMIT_OPENINGS[1].audioUrl,
  };
}

function loadSavedUiState(): PersistedUiState | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedUiState;
  } catch {
    return null;
  }
}

function isUrlAdminRoute(): boolean {
  if (typeof window === 'undefined') return false;
  const cleanPath = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  const adminQuery = new URLSearchParams(window.location.search)
    .get('admin')
    ?.trim()
    .toLowerCase();
  return adminQuery === 'smartlearning' || cleanPath === '/admin-sli';
}

export default function App() {
  const initialConfig = getCounselorConfigSync();
  const savedUi = loadSavedUiState();
  const initialUser = userVaultStore.getCurrentUser();
  const initialDeletedSet = getDeletedVaultSessionIds();
  const initialSessions = initialUser
    ? userVaultStore
        .getUserSessions(initialUser.id)
        .filter((s) => !s.deletedByUser && !initialDeletedSet.has(String(s.id)))
    : [];

  const initialRestoredSession: UserReportSession | null = (() => {
    if (!initialUser || initialSessions.length === 0) return null;
    if (savedUi?.activeSessionId) {
      const matched = initialSessions.find((s) => s.id === savedUi.activeSessionId);
      if (matched) return matched;
    }
    return (
      initialSessions.find((s) => s.status === 'in_progress_paid') ||
      pickBestSession(initialSessions) ||
      null
    );
  })();

  const initialLang: Language = savedUi?.language || 'roman';

  const [counselorConfig, setCounselorConfig] =
    useState<CounselorConfig>(initialConfig);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(isUrlAdminRoute);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(ADMIN_AUTH_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const [currentUser, setCurrentUser] = useState<UserAccount | null>(initialUser);
  const [userSessions, setUserSessions] =
    useState<UserReportSession[]>(initialSessions);
  const [researchNowMs, setResearchNowMs] = useState(() => Date.now());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(
    initialRestoredSession?.id || null
  );

  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<AuthModalTab>('signup');
  const [pendingIntent, setPendingIntent] = useState<PendingIntent | null>(null);
  const [isVaultOpen, setIsVaultOpen] = useState(false);
  const [isHelpSupportOpen, setIsHelpSupportOpen] = useState(false);
  const [careerAgentProgress, setCareerAgentProgress] = useState<{
    active: boolean;
    stage: 1 | 2 | 3;
    message: string;
  } | null>(null);
  const [quantumWelcome, setQuantumWelcome] =
    useState<QuantumWelcomePayload | null>(null);
  const {
    isInstallable: isFooterPwaInstallable,
    isInstalled: isPwaInstalled,
    install: triggerPwaInstall,
  } = usePWAInstall();

  const [language, setLanguage] = useState<Language>(initialLang);
  const [counselorMode, setCounselorMode] = useState<CounselorMode>(
    initialRestoredSession?.mode || savedUi?.counselorMode || 'career'
  );
  const [stage, setStage] = useState<AppStage>(() => {
    if (!initialUser) return 'landing';
    if (initialRestoredSession) {
      if (
        !TESTING_BYPASS_PAYMENT &&
        !isPaymentVerified(initialRestoredSession) &&
        (isPaymentPending(initialRestoredSession) ||
          isAssessmentSubmitted(initialRestoredSession))
      ) {
        return 'dashboard';
      }
      return isAssessmentSubmitted(initialRestoredSession)
        ? 'dashboard'
        : 'chat';
    }
    return savedUi?.stage || 'landing';
  });

  useEffect(() => {
    if (stage !== 'dashboard') return;
    const timer = window.setInterval(() => setResearchNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [stage, activeSessionId]);

  const [answers, setAnswers] = useState<StudentAnswers>(
    initialRestoredSession?.mode === 'career'
      ? initialRestoredSession.answers || {}
      : {}
  );
  const [ideaAnswers, setIdeaAnswers] = useState<IdeaAnswers>(
    initialRestoredSession?.mode === 'idea'
      ? initialRestoredSession.ideaAnswers || {}
      : {}
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(
    initialRestoredSession?.mode === 'career' &&
      Number.isFinite(initialRestoredSession.currentQuestionIndex)
      ? Math.max(0, Math.floor(initialRestoredSession.currentQuestionIndex))
      : 0
  );
  const [ideaCurrentQuestionIndex, setIdeaCurrentQuestionIndex] = useState<number>(
    initialRestoredSession?.mode === 'idea' &&
      Number.isFinite(initialRestoredSession.currentQuestionIndex)
      ? Math.max(0, Math.floor(initialRestoredSession.currentQuestionIndex))
      : 0
  );
  const [isPaid, setIsPaid] = useState<boolean>(
    Boolean(
      initialRestoredSession?.isPaid ||
        Boolean(
          initialRestoredSession &&
            isPaymentVerified(initialRestoredSession)
        ) ||
        isSessionApprovedOrCompleted(initialRestoredSession)
    )
  );
  const [isComplete, setIsComplete] = useState<boolean>(
    isSessionApprovedOrCompleted(initialRestoredSession)
  );
  const [completedTasks, setCompletedTasks] = useState<Record<string, boolean>>(
    initialRestoredSession?.completedTasks || {}
  );
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    if (
      initialRestoredSession?.mode === 'career' &&
      initialRestoredSession.messages?.length
    ) {
      if (
        TESTING_BYPASS_PAYMENT &&
        !initialRestoredSession.isPaid &&
        Object.keys(initialRestoredSession.answers?.career_answers_27 || {}).length === 0 &&
        initialRestoredSession.messages.length === 1 &&
        !initialRestoredSession.messages[0]?.voiceAudioUrl
      ) {
        return [createCareerSubmit01Opening(initialLang)];
      }
      return initialRestoredSession.messages;
    }
    return TESTING_BYPASS_PAYMENT
      ? [createCareerSubmit01Opening(initialLang)]
      : [createInitialGreeting(initialLang, initialConfig)];
  });
  const [ideaMessages, setIdeaMessages] = useState<ChatMessage[]>(() => {
    if (
      initialRestoredSession?.mode === 'idea' &&
      initialRestoredSession.messages?.length
    ) {
      if (
        TESTING_BYPASS_PAYMENT &&
        !initialRestoredSession.isPaid &&
        Object.keys(initialRestoredSession.ideaAnswers || {}).length === 0 &&
        initialRestoredSession.messages.length === 1 &&
        !initialRestoredSession.messages[0]?.voiceAudioUrl
      ) {
        return [createIdeaSubmit01Opening(initialLang)];
      }
      return initialRestoredSession.messages;
    }
    return TESTING_BYPASS_PAYMENT
      ? [createIdeaSubmit01Opening(initialLang)]
      : [createInitialIdeaGreeting(initialLang)];
  });
  const [isPaywallOpen, setIsPaywallOpen] = useState(
    Boolean(
      !TESTING_BYPASS_PAYMENT &&
        initialRestoredSession &&
        !isPaymentVerified(initialRestoredSession) &&
        !isPaymentPending(initialRestoredSession) &&
        hasCompletedFreeIntro(initialRestoredSession)
    )
  );
  const [showProcessingIntro, setShowProcessingIntro] = useState(false);
  const [isCareerAiTyping, setIsCareerAiTyping] = useState(false);
  const [activeMilestoneSegment, setActiveMilestoneSegment] = useState<
    0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | null
  >(null);
  const [isIdeaAiTyping, setIsIdeaAiTyping] = useState(false);
  const [ideaMilestoneStep, setIdeaMilestoneStep] = useState<
    1 | 2 | 3 | 4 | 5 | null
  >(null);
  const [isRetryingAi, setIsRetryingAi] = useState(false);

  const careerTypingTimerRef = useRef<number | null>(null);
  const careerMilestoneTimerRef = useRef<number | null>(null);
  const careerPostMilestoneTypingTimerRef = useRef<number | null>(null);
  const ideaTypingTimerRef = useRef<number | null>(null);
  const ideaMilestoneTimerRef = useRef<number | null>(null);
  const ideaRadarLockRef = useRef(false);

  const clearCareerTransitionTimers = useCallback(() => {
    if (careerTypingTimerRef.current !== null) {
      window.clearTimeout(careerTypingTimerRef.current);
      careerTypingTimerRef.current = null;
    }
    if (careerMilestoneTimerRef.current !== null) {
      window.clearTimeout(careerMilestoneTimerRef.current);
      careerMilestoneTimerRef.current = null;
    }
    if (careerPostMilestoneTypingTimerRef.current !== null) {
      window.clearTimeout(careerPostMilestoneTypingTimerRef.current);
      careerPostMilestoneTypingTimerRef.current = null;
    }
    setIsCareerAiTyping(false);
    setActiveMilestoneSegment(null);
  }, []);

  const clearIdeaTransitionTimers = useCallback(() => {
    if (ideaTypingTimerRef.current !== null) {
      window.clearTimeout(ideaTypingTimerRef.current);
      ideaTypingTimerRef.current = null;
    }
    if (ideaMilestoneTimerRef.current !== null) {
      window.clearTimeout(ideaMilestoneTimerRef.current);
      ideaMilestoneTimerRef.current = null;
    }
    ideaRadarLockRef.current = false;
    setIsIdeaAiTyping(false);
    setIdeaMilestoneStep(null);
  }, []);

  useEffect(() => {
    return () => {
      clearCareerTransitionTimers();
      clearIdeaTransitionTimers();
    };
  }, [clearCareerTransitionTimers, clearIdeaTransitionTimers]);

  useEffect(() => {
    void telemetryStore.logEvent(
      'PAGE_VISITED',
      `Visited ${window.location.pathname}`,
      language
    );
  }, []);

  const activeSession = useMemo(
    () => userSessions.find((s) => s.id === activeSessionId) || null,
    [userSessions, activeSessionId]
  );
  const effectiveIsPaid =
    TESTING_BYPASS_PAYMENT ||
    isPaid ||
    Boolean(activeSession && isPaymentVerified(activeSession));

  const paidVaultSessions = useMemo(() => {
    const deletedSet = getDeletedVaultSessionIds();
    return userSessions.filter((s) => isValidVaultDisplaySession(s, deletedSet));
  }, [userSessions]);

  const hasActiveSessionInProgress = useMemo(() => {
    if (!activeSession) return false;
    return (
      activeSession.isPaid ||
      Boolean(activeSession.paymentVerificationStatus) ||
      activeSession.currentQuestionIndex > 0 ||
      Object.keys(activeSession.answers || {}).length > 0 ||
      Object.keys(activeSession.ideaAnswers || {}).length > 0
    );
  }, [activeSession]);

  // Hydrate public Supabase URL / Anon key from runtime server endpoint on mount
  useEffect(() => {
    void hydratePublicSupabaseConfigFromServer();
  }, []);

  // Initialize telemetry session on public load and bind active Vault session
  useEffect(() => {
    if (isAdminRoute) return;
    if (currentUser && activeSessionId && activeSession) {
      void telemetryStore.bindVaultSession({
        vaultUserId: currentUser.id,
        vaultSessionId: activeSession.id,
        fullName: currentUser.fullName,
        phone: currentUser.phone,
        mode: activeSession.mode,
        language,
        messages: activeSession.messages,
        isPaid: activeSession.isPaid,
        paymentVerificationStatus: activeSession.paymentVerificationStatus,
        transactionId: activeSession.transactionId,
        paymentMethod: activeSession.paymentMethod,
        answers: activeSession.answers,
        ideaAnswers: activeSession.ideaAnswers,
      });
    } else {
      void telemetryStore.startOrResumeSession(language);
    }
  }, [isAdminRoute, language, currentUser?.id, activeSessionId]);

  // Listen for remote vault sync from Supabase Realtime/polling (UserVaultModal)
  useEffect(() => {
    if (!currentUser) return;
    const handleRemoteVaultSync = (e: CustomEvent<UserReportSession[]>) => {
      const merged = e.detail;
      if (!Array.isArray(merged)) return;
      const deletedSet = getDeletedVaultSessionIds();
      const validIncoming = merged.filter((s) =>
        isValidVaultDisplaySession(s, deletedSet)
      );

      setUserSessions((prev) => {
        const mergedMap = new Map(validIncoming.map((s) => [s.id, s]));
        const result = prev
          .filter((s) => !s.deletedByUser && !deletedSet.has(String(s.id)))
          .map((s) => {
            const incoming = mergedMap.get(s.id);
            return incoming ? mergeStickyPaymentState(s, incoming) : s;
          });

        for (const remote of validIncoming) {
          if (!result.some((s) => s.id === remote.id)) {
            result.push(remote);
          }
        }
        return result.sort((a, b) =>
          String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
        );
      });

      if (activeSessionId) {
        const updatedActive = validIncoming.find((s) => s.id === activeSessionId);
        if (updatedActive) {
          const verified =
            TESTING_BYPASS_PAYMENT || isPaymentVerified(updatedActive);
          if (verified) {
            setIsPaid(true);
            setIsPaywallOpen(false);
            setStage(
              isAssessmentSubmitted(updatedActive) ? 'dashboard' : 'chat'
            );
          }
          if (isSessionApprovedOrCompleted(updatedActive)) {
            setIsComplete(true);
            setStage('dashboard');
          }
        }
      }
    };
    window.addEventListener(
      'sv_vault_remote_sync',
      handleRemoteVaultSync as EventListener
    );
    return () => {
      window.removeEventListener(
        'sv_vault_remote_sync',
        handleRemoteVaultSync as EventListener
      );
    };
  }, [currentUser, activeSessionId]);

  // Listen to URL route changes for secret Admin portal (?admin=smartlearning or /admin-sli)
  useEffect(() => {
    const syncRoute = () => {
      setIsAdminRoute(isUrlAdminRoute());
    };

    window.addEventListener('hashchange', syncRoute);
    window.addEventListener('popstate', syncRoute);
    return () => {
      window.removeEventListener('hashchange', syncRoute);
      window.removeEventListener('popstate', syncRoute);
    };
  }, []);

  // Handle custom event from AIChatCounselor login gate to open Auth modal
  useEffect(() => {
    const handleOpenAuth = (e: CustomEvent<{ tab: 'login' | 'signup' }>) => {
      const tab = e.detail?.tab || 'signup';
      setAuthModalTab(tab);
      setIsAuthModalOpen(true);
    };
    window.addEventListener('sv:open-auth', handleOpenAuth as EventListener);
    return () => {
      window.removeEventListener('sv:open-auth', handleOpenAuth as EventListener);
    };
  }, []);

  // Persist compact UI pointer state
  useEffect(() => {
    try {
      const payload: PersistedUiState = {
        language,
        stage: currentUser ? stage : 'landing',
        activeSessionId,
        counselorMode,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [language, stage, activeSessionId, counselorMode, currentUser]);

  const refreshSessionsForUser = useCallback((userId: string) => {
    const deletedSet = getDeletedVaultSessionIds();
    const next = userVaultStore
      .getUserSessions(userId)
      .filter((s) => !s.deletedByUser && !deletedSet.has(String(s.id)));
    setUserSessions(next);
    return next;
  }, []);

  const triggerBackgroundDualReportGeneration = useCallback(
    async (params: {
      userId: string;
      sessionId: string;
      userName: string;
      assessmentSubmittedAt?: string;
      mode: CounselorMode;
      answersSnapshot: StudentAnswers;
      ideaAnswersSnapshot: IdeaAnswers;
      langSnapshot: Language;
    }) => {
      try {
        // Backend-first: generateDualLanguageReport already calls the Python AI agent
        // (career/idea) and only falls back to Supabase edge / baseline when unavailable.
        const report = await generateDualLanguageReport({
          mode: params.mode,
          userName: params.userName,
          answers: params.answersSnapshot,
          ideaAnswers: params.ideaAnswersSnapshot,
          language: params.langSnapshot,
        });
        userVaultStore.updateReportSession(
          params.userId,
          params.sessionId,
          {
            dualIntelligenceReport: report,
            reportStatus: 'ready_locked',
            reportJsonReady: true,
          },
          params.langSnapshot
        );
        refreshSessionsForUser(params.userId);
        void telemetryStore.syncAuditState({
          language: params.langSnapshot,
          mode: params.mode,
          dualIntelligenceReport: report,
        });
      } catch {
        // Baseline report automatically renders in CareerDashboard if live AI is unavailable
      }
    },
    [refreshSessionsForUser]
  );

  const triggerLiveCareerAgentDiagnostic = useCallback(
    async (params: {
      userId: string;
      sessionId: string;
      userName: string;
      answersSnapshot: StudentAnswers;
      langSnapshot: Language;
    }) => {
      const STEALTH_STAGE_MESSAGES: Record<1 | 2 | 3, string> = {
        1: 'Phase 1/3: Deep Profile & Cognitive Calibration...',
        2: 'Phase 2/3: Strength & Market Alignment Mapping...',
        3: 'Phase 3/3: Compiling Your Career Blueprint...',
      };
      setCareerAgentProgress({
        active: true,
        stage: 1,
        message: STEALTH_STAGE_MESSAGES[1],
      });
      try {
        const liveBundle = await generateWebsiteCareerDiagnostic({
          userName: params.userName,
          city: params.answersSnapshot.city || 'Pakistan',
          sessionId: params.sessionId,
          preferredLanguage: params.langSnapshot === 'en' ? 'english' : 'roman_urdu',
          answers27: params.answersSnapshot.career_answers_27,
          legacyAnswers: params.answersSnapshot,
          onProgress: (evt) => {
            setCareerAgentProgress({
              active: true,
              stage: evt.stage,
              message: STEALTH_STAGE_MESSAGES[evt.stage],
            });
          },
        });
        const existingSession = userVaultStore
          .getUserSessions(params.userId)
          .find((session) => session.id === params.sessionId);
        const careerReport =
          liveBundle.modulesEnglish && liveBundle.modulesRomanUrdu
            ? { english: liveBundle.modulesEnglish, romanUrdu: liveBundle.modulesRomanUrdu }
            : undefined;
        const dualReport: DualLanguageIntelligenceReport | undefined = careerReport
          ? {
              ...(existingSession?.dualIntelligenceReport || {}),
              mode: 'career',
              generatedAt: liveBundle.generatedAt,
              model: `python:${liveBundle.engine || 'career'}${
                liveBundle.provider ? `:${liveBundle.provider}` : ''
              }`,
              aiGenerated: liveBundle.usedLiveApi !== false,
              aiError: liveBundle.generationError,
              careerReport,
            }
          : existingSession?.dualIntelligenceReport ?? undefined;
        userVaultStore.updateReportSession(
          params.userId,
          params.sessionId,
          {
            careerDiagnosticBundle: {
              dossier: liveBundle.dossier,
              fullReportRomanUrdu: liveBundle.fullReportRomanUrdu,
              fullReportEnglish: liveBundle.fullReportEnglish,
              reportRomanUrdu: liveBundle.modulesRomanUrdu,
              reportEnglish: liveBundle.modulesEnglish,
              usedLiveApi: liveBundle.usedLiveApi,
              generationSource: liveBundle.generationSource,
              generationError: liveBundle.generationError,
              generatedAt: liveBundle.generatedAt,
            },
            ...(dualReport
              ? { dualIntelligenceReport: dualReport, reportJsonReady: true }
              : {}),
          },
          params.langSnapshot
        );
        refreshSessionsForUser(params.userId);
      } catch (err) {
        console.error('[CareerAgent] Diagnostic runner failed unexpectedly:', err);
      } finally {
        setCareerAgentProgress(null);
      }
    },
    [refreshSessionsForUser]
  );

  // Auto-sync user Vault & payment unlock state when Admin updates or publishes a report
  useEffect(() => {
    if (!currentUser) return;
    const syncVault = () => {
      const next = refreshSessionsForUser(currentUser.id);
      if (activeSessionId) {
        const updatedActive = next.find((s) => s.id === activeSessionId);
        if (updatedActive) {
          const approved = isSessionApprovedOrCompleted(updatedActive);
          const verified =
            TESTING_BYPASS_PAYMENT || isPaymentVerified(updatedActive);
          setIsPaid((current) => current || Boolean(updatedActive.isPaid || verified));
          if (verified) {
            setIsPaywallOpen(false);
            setStage(
              isAssessmentSubmitted(updatedActive) ? 'dashboard' : 'chat'
            );
          }
          if (approved) {
            setIsComplete(true);
            setStage('dashboard');
          }
        }
      }
    };
    window.addEventListener(VAULT_UPDATED_EVENT, syncVault);
    window.addEventListener('storage', syncVault);
    return () => {
      window.removeEventListener(VAULT_UPDATED_EVENT, syncVault);
      window.removeEventListener('storage', syncVault);
    };
  }, [currentUser, activeSessionId, refreshSessionsForUser]);

  useEffect(() => {
    if (
      !currentUser ||
      !activeSession ||
      activeSession.mode !== 'career' ||
      !(TESTING_BYPASS_PAYMENT || isPaymentVerified(activeSession))
    ) {
      return;
    }
    const nextSlot = getNextUnansweredCareerQuestion(activeSession.answers || {});
    if (!nextSlot || nextSlot.question.number !== 5) return;
    if (
      activeSession.messages.some(
        (message) =>
          message.careerQuestionId27 === nextSlot.question.id ||
          message.careerSubmitIntroNumber === nextSlot.submitNumber
      )
    ) {
      return;
    }

    const introMessage: ChatMessage = {
      id: `ai-s${nextSlot.submitNumber}-${nextSlot.question.id.toLowerCase()}-${Date.now()}`,
      sender: 'ai',
      text: getCareerSubmitOpeningText(nextSlot.submitNumber, language),
      timestamp: nowTimeLabel(),
      questionIndex: nextSlot.submitIndex,
      careerSubmitIntroNumber: nextSlot.submitNumber,
      careerQuestionId27: nextSlot.question.id,
      voiceAudioUrl: `/audio/career/submit${nextSlot.submitNumber}-intro.mp3`,
    };
    const nextMessages = [...activeSession.messages, introMessage];
    const updated = userVaultStore.updateReportSession(
      currentUser.id,
      activeSession.id,
      {
        messages: nextMessages,
        currentQuestionIndex: nextSlot.submitIndex,
      },
      language
    );
    if (!updated) return;
    setMessages(nextMessages);
    setCurrentQuestionIndex(nextSlot.submitIndex);
    refreshSessionsForUser(currentUser.id);
  }, [activeSession, currentUser, language, refreshSessionsForUser]);

  const hydrateFromSession = useCallback(
    (session: UserReportSession, langOverride?: Language) => {
      clearCareerTransitionTimers();
      clearIdeaTransitionTimers();
      const activeLang = langOverride || language;
      const approved = isSessionApprovedOrCompleted(session);
      const safeQIndex =
        Math.min(
          26,
          Math.max(
            0,
            Number.isFinite(session.currentQuestionIndex)
              ? Math.floor(session.currentQuestionIndex)
              : 0
          )
        );

      setActiveSessionId(session.id);
      setCounselorMode(session.mode);
      setIsPaid(Boolean(session.isPaid || approved));
      setIsComplete(approved || session.status === 'completed');
      setCompletedTasks(session.completedTasks || {});

      if (session.mode === 'idea') {
        setIdeaAnswers(session.ideaAnswers || {});
        setIdeaCurrentQuestionIndex(safeQIndex);
        setIdeaMessages(
          session.messages?.length
            ? session.messages
            : [createInitialIdeaGreeting(activeLang)]
        );
      } else {
        setAnswers(session.answers || {});
        setCurrentQuestionIndex(safeQIndex);
        setMessages(
          session.messages?.length
            ? session.messages
            : [createInitialGreeting(activeLang, counselorConfig)]
        );
      }
    },
    [language, counselorConfig, clearCareerTransitionTimers, clearIdeaTransitionTimers]
  );

  const openOrCreateModeSession = useCallback(
    (
      user: UserAccount,
      mode: CounselorMode,
      options?: {
        forceNew?: boolean;
        deferPaymentPrompt?: boolean;
      }
    ) => {
      const deletedSet = getDeletedVaultSessionIds();
      const existingList = userVaultStore
        .getUserSessions(user.id)
        .filter((s) => !s.deletedByUser && !deletedSet.has(String(s.id)));
      let target: UserReportSession | undefined;

      if (!options?.forceNew) {
        const modeSessions = existingList.filter((s) => s.mode === mode);
        target =
          modeSessions.find((s) => s.status === 'in_progress_paid') ||
          modeSessions.find((s) => isAssessmentSubmitted(s)) ||
          pickBestSession(modeSessions);
      }

      if (!target) {
        // Reuse any existing unstarted/incomplete free_preview session instead of creating duplicate "Untitled Report" rows
        const existingReusableFree = existingList.find(
          (s) =>
            s.mode === mode &&
            s.status === 'free_preview' &&
            !s.isPaid &&
            !s.transactionId &&
            !s.paymentVerificationStatus
        );
        if (existingReusableFree) {
          target = existingReusableFree;
        }
      }

      if (target && !target.isPaid && target.selectedDealContext) {
        target =
          userVaultStore.updateReportSession(
            user.id,
            target.id,
            { selectedDealContext: null },
            language
          ) || target;
      }

      if (!target) {
        const baseMsg =
          mode === 'idea'
            ? [
                TESTING_BYPASS_PAYMENT
                  ? createIdeaSubmit01Opening(language)
                  : createInitialIdeaGreeting(language),
              ]
            : [
                TESTING_BYPASS_PAYMENT
                  ? createCareerSubmit01Opening(language)
                  : createInitialGreeting(language, counselorConfig),
              ];

        target = userVaultStore.createReportSession({
          userId: user.id,
          mode,
          language,
          initialMessages: baseMsg,
          selectedDealContext: null,
        });
      } else if (
        TESTING_BYPASS_PAYMENT &&
        !target.isPaid &&
        target.currentQuestionIndex === 0 &&
        Object.keys(target.answers || {}).length === 0 &&
        Object.keys(target.ideaAnswers || {}).length === 0 &&
        target.messages.length <= 1 &&
        !target.messages[0]?.voiceAudioUrl
      ) {
        const upgradedMsg =
          mode === 'idea'
            ? [createIdeaSubmit01Opening(language)]
            : [createCareerSubmit01Opening(language)];
        target =
          userVaultStore.updateReportSession(
            user.id,
            target.id,
            { messages: upgradedMsg },
            language
          ) || target;
      }

      refreshSessionsForUser(user.id);
      hydrateFromSession(target);
      setShowProcessingIntro(false);
      setIsVaultOpen(false);
      const verified = TESTING_BYPASS_PAYMENT || isPaymentVerified(target);
      const paymentPending = isPaymentPending(target);
      setStage(
        isAssessmentSubmitted(target)
          ? 'dashboard'
          : paymentPending
            ? 'dashboard'
            : 'chat'
      );
      setIsPaywallOpen(
        !TESTING_BYPASS_PAYMENT &&
          !verified &&
          !paymentPending &&
          hasCompletedFreeIntro(target) &&
          !options?.deferPaymentPrompt
      );
      void telemetryStore
        .upsertPaymentSession({
          userId: user.id,
          sessionId: target.id,
          fullName: user.fullName,
          city: user.city || target.answers.city || 'Pakistan',
          mode,
          ...(target.transactionId
            ? { transactionId: target.transactionId }
            : {}),
          ...(target.paymentMethod
            ? { paymentMethod: target.paymentMethod }
            : {}),
          ...(target.senderAccountNameOrNumber
            ? { senderMobile: target.senderAccountNameOrNumber }
            : {}),
        })
        .catch((err) => {
          console.error('[App] Supabase payment session upsert failed:', err);
        });
      void telemetryStore
        .bindVaultSession({
          vaultUserId: user.id,
          vaultSessionId: target.id,
          fullName: user.fullName,
          phone: user.phone,
          mode,
          language,
          messages: target.messages,
          isPaid: target.isPaid,
          paymentVerificationStatus: target.paymentVerificationStatus,
          transactionId: target.transactionId,
          paymentMethod: target.paymentMethod,
          answers: target.answers,
          ideaAnswers: target.ideaAnswers,
        })
        .then(() => {
          void telemetryStore.recordModeSelected(mode, language);
          void telemetryStore.recordChatStarted(language, mode);
        });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [language, counselorConfig, refreshSessionsForUser, hydrateFromSession]
  );

  const requireAuthForCounselor = useCallback(
    (mode: CounselorMode) => {
      if (!currentUser) {
        setPendingIntent({
          targetView: 'counselor',
          mode,
        });
        setAuthModalTab('signup');
        setIsAuthModalOpen(true);
        return false;
      }
      return true;
    },
    [currentUser]
  );

  const exitAdminToPublic = (logout = false) => {
    if (logout) {
      clearVerifiedAdminPasscode();
      setIsAdminAuthenticated(false);
      try {
        window.sessionStorage.removeItem(ADMIN_AUTH_KEY);
      } catch {
        // Ignore error
      }
    }
    const url = new URL(window.location.href);
    url.searchParams.delete('admin');
    if (url.pathname.toLowerCase().replace(/\/+$/, '') === '/admin-sli') {
      url.pathname = '/';
    }
    if (url.hash.toLowerCase() === '#admin') {
      url.hash = '';
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}` || '/');
    setIsAdminRoute(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminLoginSuccess = () => {
    setIsAdminAuthenticated(true);
    try {
      window.sessionStorage.setItem(ADMIN_AUTH_KEY, 'true');
    } catch {
      // Ignore error
    }
  };

  const handleToggleLanguage = (nextLang: Language) => {
    setLanguage(nextLang);
    void telemetryStore.recordLanguageToggled(nextLang);
    if (
      currentQuestionIndex === 0 &&
      Object.keys(answers.career_answers_27 || {}).length === 0 &&
      Object.keys(answers.submit01SubAnswers || {}).length === 0 &&
      messages.length === 1
    ) {
      const updated = effectiveIsPaid
        ? [createCareerSubmit01Opening(nextLang)]
        : [createInitialGreeting(nextLang, counselorConfig)];
      setMessages(updated);
      if (currentUser && activeSessionId && counselorMode === 'career') {
        userVaultStore.updateReportSession(
          currentUser.id,
          activeSessionId,
          { messages: updated },
          nextLang
        );
        refreshSessionsForUser(currentUser.id);
      }
    }
    if (ideaCurrentQuestionIndex === 0 && ideaMessages.length === 1) {
      const updated = effectiveIsPaid
        ? [createIdeaSubmit01Opening(nextLang)]
        : [createInitialIdeaGreeting(nextLang)];
      setIdeaMessages(updated);
      if (currentUser && activeSessionId && counselorMode === 'idea') {
        userVaultStore.updateReportSession(
          currentUser.id,
          activeSessionId,
          { messages: updated },
          nextLang
        );
        refreshSessionsForUser(currentUser.id);
      }
    }
  };

  const handleSelectModeLanding = (nextMode: CounselorMode) => {
    if (nextMode === 'idea') {
      primeIdeaIntroAudio();
    } else {
      stopIdeaIntroAudio();
    }
    setCounselorMode(nextMode);
    void telemetryStore.recordModeSelected(nextMode, language);
  };

  const handleSelectModeInCounselor = (nextMode: CounselorMode) => {
    if (nextMode === 'idea' && counselorMode !== 'idea') {
      primeIdeaIntroAudio();
    } else if (nextMode !== 'idea') {
      stopIdeaIntroAudio();
    }
    if (!currentUser) {
      setCounselorMode(nextMode);
      return;
    }
    if (nextMode === counselorMode && activeSession) return;
    openOrCreateModeSession(currentUser, nextMode);
  };

  const handleNavigateStage = (nextStage: AppStage, scrollToReviews?: boolean) => {
    if (nextStage === 'chat' || nextStage === 'dashboard') {
      if (!requireAuthForCounselor(counselorMode)) return;
      if (currentUser && (!activeSession || stage === 'landing')) {
        const hasSubmittedSession = userVaultStore
          .getUserSessions(currentUser.id)
          .some(
            (session) =>
              session.mode === counselorMode &&
              (isAssessmentSubmitted(session) ||
                isSessionApprovedOrCompleted(session))
          );
        if (hasSubmittedSession) {
          setIsVaultOpen(true);
          return;
        }
        openOrCreateModeSession(currentUser, counselorMode);
        return;
      }
    }

    setStage(nextStage);
    if (nextStage === 'landing' && scrollToReviews) {
      window.setTimeout(() => {
        document
          .getElementById('verified-reviews')
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleStartCheckup = (modeOverride?: CounselorMode) => {
    const activeMode = modeOverride || counselorMode;
    if (activeMode === 'idea') {
      primeIdeaIntroAudio();
    } else {
      stopIdeaIntroAudio();
    }
    setCounselorMode(activeMode);
    if (!requireAuthForCounselor(activeMode)) return;
    if (currentUser) {
      openOrCreateModeSession(currentUser, activeMode);
    }
  };

  const handleAuthSuccess = (user: UserAccount, authAction: AuthModalTab) => {
    setCurrentUser(user);
    setIsAuthModalOpen(false);
    void telemetryStore.logEvent(
      authAction === 'signup' ? 'ACCOUNT_SIGNED_UP' : 'ACCOUNT_LOGGED_IN',
      authAction === 'signup' ? 'Created an account' : 'Signed in to an account',
      language
    );
    const sessions = refreshSessionsForUser(user.id);
    const deletedSet = getDeletedVaultSessionIds();

    const paidVaultCount = sessions.filter((s) =>
      isValidVaultDisplaySession(s, deletedSet)
    ).length;

    const welcomePayload: QuantumWelcomePayload = {
      mode: authAction,
      userName: user.fullName,
      vaultId: `SV-2026-${user.id.slice(-4).toUpperCase()}`,
      savedReportsCount: paidVaultCount,
    };

    if (pendingIntent) {
      const intent = pendingIntent;
      setPendingIntent(null);
      openOrCreateModeSession(user, intent.mode, {
        deferPaymentPrompt: true,
      });
      setQuantumWelcome(welcomePayload);
      return;
    }

    if (authAction === 'login' && sessions.length > 0) {
      const savedSession =
        sessions.find((session) => session.id === activeSessionId) ||
        pickBestSession(sessions) ||
        sessions[0];
      hydrateFromSession(savedSession);
      const verified =
        TESTING_BYPASS_PAYMENT || isPaymentVerified(savedSession);
      const paymentPending = isPaymentPending(savedSession);
      setStage(
        isAssessmentSubmitted(savedSession)
          ? 'dashboard'
          : paymentPending
            ? 'dashboard'
            : 'chat'
      );
      setIsPaywallOpen(
        !TESTING_BYPASS_PAYMENT &&
          !verified &&
          !paymentPending &&
          hasCompletedFreeIntro(savedSession)
      );
      setQuantumWelcome(null);
      return;
    }

    if (paidVaultCount > 0) {
      setIsVaultOpen(true);
    }
    setQuantumWelcome(welcomePayload);
  };

  const handleLogout = () => {
    clearCareerTransitionTimers();
    clearIdeaTransitionTimers();
    userVaultStore.logoutUser();
    setCurrentUser(null);
    setUserSessions([]);
    setActiveSessionId(null);
    setPendingIntent(null);
    setQuantumWelcome(null);
    setIsVaultOpen(false);
    setIsPaywallOpen(false);
    setShowProcessingIntro(false);
    setAnswers({});
    setIdeaAnswers({});
    setCurrentQuestionIndex(0);
    setIdeaCurrentQuestionIndex(0);
    setIsPaid(false);
    setIsComplete(false);
    setCompletedTasks({});
    setMessages([createInitialGreeting(language, counselorConfig)]);
    setIdeaMessages([createInitialIdeaGreeting(language)]);
    setStage('landing');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

 const handleSelectVaultSession = (session: UserReportSession) => {
    const reportReady = isSessionApprovedOrCompleted(session);
    const interviewComplete = isAssessmentSubmitted(session);
    const paymentVerified =
      TESTING_BYPASS_PAYMENT || isPaymentVerified(session);
    const paymentPending = isPaymentPending(session);
    const normalizedSession = (
      reportReady
        ? {
            ...session,
            status: 'completed',
            isPaid: true,
            amountPaidPkr:
              session.amountPaidPkr ?? counselorConfig.consultationFeePkr,
            paidAt: session.paidAt ?? new Date().toISOString(),
            paymentVerificationStatus: 'VERIFIED',
          }
        : {
            ...session,
            status: interviewComplete
              ? session.status
              : session.isPaid
                ? 'in_progress_paid'
                : 'free_preview',
          }
    ) as unknown as UserReportSession;

    hydrateFromSession(normalizedSession);
    setIsComplete(interviewComplete);
    setIsVaultOpen(false);

    if (currentUser) {
      if (reportReady) {
        userVaultStore.updateReportSession(
          currentUser.id,
          normalizedSession.id,
          {
            status: 'completed',
          },
          language
        );
        refreshSessionsForUser(currentUser.id);
      }

      void telemetryStore.bindVaultSession({
        vaultUserId: currentUser.id,
        vaultSessionId: normalizedSession.id,
        fullName: currentUser.fullName,
        phone: currentUser.phone,
        mode: normalizedSession.mode,
        language,
        messages: normalizedSession.messages,
        isPaid: normalizedSession.isPaid,
        paymentVerificationStatus: normalizedSession.paymentVerificationStatus,
        transactionId: normalizedSession.transactionId,
        paymentMethod: normalizedSession.paymentMethod,
        answers: normalizedSession.answers,
        ideaAnswers: normalizedSession.ideaAnswers,
      });

      // Idea reports are generated backend-first. Career reports use the dedicated
      // live career agent below so we never run two career LLM jobs in parallel.
      if (
        reportReady &&
        normalizedSession.mode === 'idea' &&
        !normalizedSession.dualIntelligenceReport
      ) {
        void triggerBackgroundDualReportGeneration({
          userId: currentUser.id,
          sessionId: normalizedSession.id,
          userName: currentUser.fullName,
          mode: normalizedSession.mode,
          answersSnapshot: normalizedSession.answers || {},
          ideaAnswersSnapshot: normalizedSession.ideaAnswers || {},
          langSnapshot: language,
        });
      }
      if (
        reportReady &&
        normalizedSession.mode === 'career' &&
        !normalizedSession.careerDiagnosticBundle
      ) {
        void triggerLiveCareerAgentDiagnostic({
          userId: currentUser.id,
          sessionId: normalizedSession.id,
          userName: currentUser.fullName,
          answersSnapshot: normalizedSession.answers || {},
          langSnapshot: language,
        });
      }
    }

    if (interviewComplete) {
      setShowProcessingIntro(false);
      setStage('dashboard');
    } else if (paymentVerified) {
      setIsPaywallOpen(false);
      setStage('chat');
    } else if (paymentPending) {
      setIsPaywallOpen(false);
      setStage('dashboard');
    } else {
      setIsPaywallOpen(
        !TESTING_BYPASS_PAYMENT && hasCompletedFreeIntro(normalizedSession)
      );
      setStage('chat');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResubmitVaultPayment = (session: UserReportSession) => {
    hydrateFromSession(session);
    setIsVaultOpen(false);
    if (currentUser) {
      void telemetryStore.bindVaultSession({
        vaultUserId: currentUser.id,
        vaultSessionId: session.id,
        fullName: currentUser.fullName,
        phone: currentUser.phone,
        mode: session.mode,
        language,
        messages: session.messages,
        isPaid: session.isPaid,
        paymentVerificationStatus: session.paymentVerificationStatus,
        transactionId: session.transactionId,
        paymentMethod: session.paymentMethod,
        answers: session.answers,
        ideaAnswers: session.ideaAnswers,
      });
    }
    setIsPaywallOpen(true);
  };

  const handleStartNewCheck = (mode: CounselorMode) => {
    if (mode === 'idea') {
      primeIdeaIntroAudio();
    } else {
      stopIdeaIntroAudio();
    }
    if (!currentUser) {
      requireAuthForCounselor(mode);
      return;
    }
    if (
      activeSession &&
      !activeSession.isPaid &&
      activeSession.status !== 'completed' &&
      activeSession.mode === mode
    ) {
      const initialMsgs =
        mode === 'idea'
          ? [
              TESTING_BYPASS_PAYMENT
                ? createIdeaSubmit01Opening(language)
                : createInitialIdeaGreeting(language),
            ]
          : [
              TESTING_BYPASS_PAYMENT
                ? createCareerSubmit01Opening(language)
                : createInitialGreeting(language, counselorConfig),
            ];
      const reset = userVaultStore.resetFreePreviewSession({
        userId: currentUser.id,
        sessionId: activeSession.id,
        mode,
        language,
        initialMessages: initialMsgs,
        selectedDealContext: null,
      });
      if (reset) {
        refreshSessionsForUser(currentUser.id);
        hydrateFromSession(reset);
        setShowProcessingIntro(false);
        setIsVaultOpen(false);
        setStage('chat');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
    }
    openOrCreateModeSession(currentUser, mode, {
      forceNew: true,
    });
  };

  const handleDeleteVaultSession = (sessionId: string) => {
    if (!currentUser) return;
    markVaultSessionDeletedLocally(sessionId);
    userVaultStore.deleteUserVaultSession(sessionId, currentUser.id);
    setUserSessions((prev) => prev.filter((s) => s.id !== sessionId));

    try {
      const supabase = getDynamicSupabaseClient();
      if (supabase) {
        void supabase.from('sv_sessions').delete().eq('session_id', sessionId);
        void supabase.from('payments').delete().eq('session_id', sessionId);
      }
    } catch {
      // Ignore remote delete error if offline
    }

    if (activeSessionId === sessionId) {
      clearCareerTransitionTimers();
      clearIdeaTransitionTimers();
      setActiveSessionId(null);
      setIsPaid(false);
      setIsComplete(false);
      setShowProcessingIntro(false);
      setAnswers({});
      setIdeaAnswers({});
      setCurrentQuestionIndex(0);
      setIdeaCurrentQuestionIndex(0);
      setCompletedTasks({});
      setMessages([createInitialGreeting(language, counselorConfig)]);
      setIdeaMessages([createInitialIdeaGreeting(language)]);
      if (stage !== 'landing') {
        setStage('landing');
      }
    }
  };

  const handleSubmitAnswer = (
    rawAnswerText: string,
    inputMethod: InputMethod,
    rawMeta?: AnswerSubmissionMeta
  ) => {
    if (!currentUser || !activeSessionId || isComplete) return;
    const answerText = sanitizeTextInput(rawAnswerText);
    if (!answerText) return;
    const meta: AnswerSubmissionMeta | undefined = rawMeta
      ? {
          ...rawMeta,
          ...(rawMeta.textResponse
            ? { textResponse: sanitizeTextInput(rawMeta.textResponse) }
            : {}),
        }
      : undefined;

    // MODE B: IDEA VALIDATOR & BLUEPRINT INTERVIEW (5 SUBMITS, 25 QUESTIONS)
    if (counselorMode === 'idea') {
      if (!effectiveIsPaid && ideaCurrentQuestionIndex >= 4) {
        setIsPaywallOpen(true);
        return;
      }
      if (
        ideaRadarLockRef.current ||
        isIdeaAiTyping ||
        ideaMilestoneStep !== null
      ) {
        return;
      }
      const q = IDEA_QUESTIONS[ideaCurrentQuestionIndex];
      if (!q) return;
      const finishesIdeaSubmit = IDEA_SUBMITS.some(
        (s) =>
          s.questionIndexes[s.questionIndexes.length - 1] ===
          ideaCurrentQuestionIndex
      );

      const legacyPatch = mapIdeaQuestionToLegacyAnswers(
        q.id,
        answerText,
        ideaAnswers
      );
      const resolvedIdeaKey = meta?.ideaSelectedKey || meta?.selectedKey;
      const record: IdeaAnswerRecord = {
        questionId: q.id,
        submitNumber: q.submitNumber,
        questionCode: q.code,
        questionText: getIdeaQuestionPrompt(ideaCurrentQuestionIndex, language),
        answerValue: answerText,
        ...(resolvedIdeaKey ? { selectedKey: resolvedIdeaKey } : {}),
        ...(meta?.responseTimeSeconds !== undefined
          ? { responseTimeSeconds: meta.responseTimeSeconds }
          : {}),
        answeredAt: new Date().toISOString(),
      };
      const updatedIdeaAnswers: IdeaAnswers = {
        ...ideaAnswers,
        ...legacyPatch,
        [q.id]: answerText,
        ideaDetails: {
          ...(ideaAnswers.ideaDetails || {}),
          [q.id]: record,
        },
      };
      setIdeaAnswers(updatedIdeaAnswers);
      if (!effectiveIsPaid && currentUser && activeSessionId) {
        void telemetryStore
          .saveIntroProgress({
            userId: currentUser.id,
            sessionId: activeSessionId,
            mode: 'idea',
            answers,
            ideaAnswers: updatedIdeaAnswers,
          })
          .catch((err) => {
            console.error('[App] Supabase intro progress save failed:', err);
          });
      }

      const userMsg: ChatMessage = {
        id: `user-idea-${q.id}-${Date.now()}`,
        sender: 'user',
        text: answerText,
        timestamp: nowTimeLabel(),
        questionIndex: ideaCurrentQuestionIndex,
      };

      const nextIndex = ideaCurrentQuestionIndex + 1;
      if (
        !TESTING_BYPASS_PAYMENT &&
        nextIndex === 4 &&
        !isPaid
      ) {
        setIdeaCurrentQuestionIndex(nextIndex);
        void telemetryStore.recordPaywallReached(
          answers,
          language,
          'idea',
          updatedIdeaAnswers
        );
        const firstName = extractFirstName(updatedIdeaAnswers.nameAndAge);
        const qSummaryMsg: ChatMessage = {
          id: `ai-idea-paywall-bridge-${Date.now()}`,
          sender: 'ai',
          text:
            language === 'roman'
              ? `Dil se shukriya ${firstName}! Aapka idea aur profile sun kar maine real market demand audit shuru kar di hai. Ab PKR ${counselorConfig.consultationFeePkr} mein mukammal 5-Submit Venture Audit aur Executive Blueprint unlock karein.`
              : `Thank you for trusting me with your idea, ${firstName}! Unlock the full 5-Submit Venture Audit and Executive Blueprint below for PKR ${counselorConfig.consultationFeePkr}.`,
          timestamp: nowTimeLabel(),
        };
        const nextMsgs = [...ideaMessages, userMsg, qSummaryMsg];
        setIdeaMessages(nextMsgs);
        userVaultStore.updateReportSession(
          currentUser.id,
          activeSessionId,
          {
            ideaAnswers: updatedIdeaAnswers,
            messages: nextMsgs,
            currentQuestionIndex: nextIndex,
          },
          language
        );
        refreshSessionsForUser(currentUser.id);
        window.setTimeout(() => {
          setIsPaywallOpen(true);
        }, 650);
        return;
      }

      if (nextIndex >= IDEA_QUESTIONS.length) {
        void telemetryStore.recordRoadmapGenerated(
          answers,
          language,
          'idea',
          updatedIdeaAnswers
        );
        const firstName = extractFirstName(updatedIdeaAnswers.nameAndAge);
        const doneMsg: ChatMessage = {
          id: `ai-idea-done-${Date.now()}`,
          sender: 'ai',
          text:
            language === 'roman'
              ? `MashaAllah ${firstName}! Aapke 5 Submits aur 25 sawalat 100% mukammal ho chuke hain. Aapka Executive Venture Blueprint tayar hai — is mein Viability Score Gauge, Flaw Audit, Zero-Risk Launch Formula, Stop-Loss Shield aur 30-60-90 Day Roadmap shamil hai!`
              : `Amazing work, ${firstName}! All 5 Submits and 25 questions are 100% complete. Your Executive Venture Blueprint is ready — complete with Viability Score Gauge, Flaw Audit, Zero-Risk Launch Formula, Stop-Loss Shield & 30-60-90 Day Roadmap!`,
          timestamp: nowTimeLabel(),
        };
        const afterUserMsgs = [...ideaMessages, userMsg];
        const finalMsgs = [...afterUserMsgs, doneMsg];
        const auditStartMs = Date.now();
        // Payment is already approved by the time the interview can finish,
        // so the report unlocks immediately instead of waiting 10 minutes.
        const auditUnlockMs = auditStartMs;
        setIdeaMessages(afterUserMsgs);
        userVaultStore.updateReportSession(
          currentUser.id,
          activeSessionId,
          {
            ideaAnswers: updatedIdeaAnswers,
            messages: finalMsgs,
            currentQuestionIndex: nextIndex,
            status: 'completed',
            reportAuditStartedAt: auditStartMs,
            assessmentSubmittedAt: new Date(auditStartMs).toISOString(),
            reportUnlockAt: auditUnlockMs,
            reportApprovedEarly: true,
          },
          language
        );
        void telemetryStore.saveAssessmentSubmission({
          userId: currentUser.id,
          sessionId: activeSessionId,
          answers,
          ideaAnswers: updatedIdeaAnswers,
          assessmentSubmittedAt: new Date(auditStartMs).toISOString(),
          reportUnlockAt: new Date(auditUnlockMs).toISOString(),
        }).catch((err) => {
          console.error('[App] Supabase assessment save failed:', err);
        });
        refreshSessionsForUser(currentUser.id);
        void telemetryStore.syncAuditState({
          language,
          mode: 'idea',
          reportAuditStartedAt: auditStartMs,
          reportUnlockAt: auditUnlockMs,
          reportApprovedEarly: true,
        });
        void telemetryStore.logEvent(
          'RESEARCH_STARTED',
          'Mode B answers complete - preparing the report immediately',
          language
        );
        void triggerBackgroundDualReportGeneration({
          userId: currentUser.id,
          sessionId: activeSessionId,
          userName: currentUser.fullName,
          assessmentSubmittedAt: new Date(auditStartMs).toISOString(),
          mode: 'idea',
          answersSnapshot: answers,
          ideaAnswersSnapshot: updatedIdeaAnswers,
          langSnapshot: language,
        });

        ideaRadarLockRef.current = true;
        setIdeaMilestoneStep(5);
        ideaMilestoneTimerRef.current = window.setTimeout(() => {
          ideaMilestoneTimerRef.current = null;
          ideaRadarLockRef.current = false;
          setIdeaMilestoneStep(null);
          setIdeaCurrentQuestionIndex(nextIndex);
          setIsComplete(true);
          setIdeaMessages((prev) =>
            prev.some((m) => m.id === doneMsg.id) ? prev : [...prev, doneMsg]
          );
          window.setTimeout(() => {
            setShowProcessingIntro(false);
            setStage('dashboard');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }, 950);
        }, IDEA_RADAR_DURATION_MS);
        return;
      }

      const nextQ = IDEA_QUESTIONS[nextIndex];
      const afterUserMsgs = [...ideaMessages, userMsg];

      if (finishesIdeaSubmit) {
        const nextSubmitNum = nextQ.submitNumber;
        const openingCfg = IDEA_SUBMIT_OPENINGS[nextSubmitNum];
        const nextSubmitMsg: ChatMessage = {
          id: `ai-idea-s${nextSubmitNum}-q${nextQ.number}-${Date.now()}`,
          sender: 'ai',
          text: getIdeaSubmitOpeningMessage(nextSubmitNum, language),
          timestamp: nowTimeLabel(),
          questionIndex: nextIndex,
          ...(openingCfg?.audioUrl ? { voiceAudioUrl: openingCfg.audioUrl } : {}),
        };
        const afterAiMsgs = [...afterUserMsgs, nextSubmitMsg];
        setIdeaMessages(afterUserMsgs);
        userVaultStore.updateReportSession(
          currentUser.id,
          activeSessionId,
          {
            ideaAnswers: updatedIdeaAnswers,
            messages: afterAiMsgs,
            currentQuestionIndex: nextIndex,
          },
          language
        );
        refreshSessionsForUser(currentUser.id);

        ideaRadarLockRef.current = true;
        setIdeaMilestoneStep(q.submitNumber);
        ideaMilestoneTimerRef.current = window.setTimeout(() => {
          ideaMilestoneTimerRef.current = null;
          ideaRadarLockRef.current = false;
          setIdeaMilestoneStep(null);
          setIdeaCurrentQuestionIndex(nextIndex);
          setIdeaMessages((prev) =>
            prev.some((m) => m.id === nextSubmitMsg.id)
              ? prev
              : [...prev, nextSubmitMsg]
          );
        }, IDEA_RADAR_DURATION_MS);
        return;
      }

      const rawPrompt = getIdeaQuestionPrompt(nextIndex, language);
      const empatheticText = buildIdeaEmpatheticFollowUp(
        ideaCurrentQuestionIndex,
        answerText,
        updatedIdeaAnswers,
        rawPrompt,
        language
      );
      const nextAiMsg: ChatMessage = {
        id: `ai-idea-q${nextQ.number}-${Date.now()}`,
        sender: 'ai',
        text: empatheticText,
        timestamp: nowTimeLabel(),
        questionIndex: nextIndex,
      };

      const afterAiMsgs = [...afterUserMsgs, nextAiMsg];
      setIdeaMessages(afterUserMsgs);
      setIsIdeaAiTyping(true);
      userVaultStore.updateReportSession(
        currentUser.id,
        activeSessionId,
        {
          ideaAnswers: updatedIdeaAnswers,
          messages: afterAiMsgs,
          currentQuestionIndex: nextIndex,
        },
        language
      );
      refreshSessionsForUser(currentUser.id);

      ideaTypingTimerRef.current = window.setTimeout(() => {
        ideaTypingTimerRef.current = null;
        setIsIdeaAiTyping(false);
        setIdeaCurrentQuestionIndex(nextIndex);
        setIdeaMessages((prev) =>
          prev.some((m) => m.id === nextAiMsg.id) ? prev : [...prev, nextAiMsg]
        );
      }, 2000);
      return;
    }

    // MODE A: CAREER DISCOVERY (7 SUBMITS, 27 QUESTIONS: Q01–Q27)
    if (!effectiveIsPaid) {
      setIsPaywallOpen(true);
      return;
    }
    if (isCareerAiTyping || activeMilestoneSegment !== null) {
      return;
    }

    const slot = getNextUnansweredCareerQuestion(answers);
    if (!slot) return;
    if (!effectiveIsPaid && slot.question.number > 4) {
      setIsPaywallOpen(true);
      return;
    }

    const q = slot.question;
    let resolvedSelectedOption: CareerMcqOptionKey | undefined =
      meta?.selectedOption;
    if (!resolvedSelectedOption && meta?.selectedKey && q.options) {
      const matchedByKey = q.options.find((o) => o.key === meta.selectedKey);
      if (matchedByKey) {
        resolvedSelectedOption = matchedByKey.key;
      }
    }
    if (!resolvedSelectedOption && q.options) {
      const matchedByLabel = q.options.find((o) => {
        const romanFmt = `${o.key} — ${o.roman}`;
        const enFmt = `${o.key} — ${o.en}`;
        return (
          answerText === romanFmt ||
          answerText === enFmt ||
          answerText === o.roman ||
          answerText === o.en
        );
      });
      if (matchedByLabel) {
        resolvedSelectedOption = matchedByLabel.key;
      }
    }

    const resolvedTextResponse: string | undefined =
      q.kind === 'voice_text'
        ? answerText
        : meta?.textResponse
        ? meta.textResponse
        : resolvedSelectedOption &&
          q.options?.find((o) => o.key === resolvedSelectedOption)?.isOther
        ? answerText.replace(/^(E|OTHER)\s*—\s*/i, '').trim()
        : undefined;

    const entry: CareerAnswer27Entry = {
      questionId: q.id,
      submitNumber: slot.submitNumber,
      questionText: q.prompt[language],
      ...(resolvedSelectedOption
        ? { selectedOption: resolvedSelectedOption }
        : {}),
      ...(resolvedTextResponse ? { textResponse: resolvedTextResponse } : {}),
      inputMethod,
      responseTimeSeconds: meta?.responseTimeSeconds ?? 0,
      answeredAt: new Date().toISOString(),
    };

    const formattedDisplay =
      formatCareer27AnswerDisplay(entry, language) || answerText;
    const nextMap27 = {
      ...(answers.career_answers_27 || {}),
      [q.id]: entry,
    };
    const legacyPatch = deriveCareerLegacyFieldsFrom27(
      q.id,
      entry,
      formattedDisplay,
      answers
    );
    const updatedAnswers: StudentAnswers = {
      ...answers,
      ...legacyPatch,
      career_answers_27: nextMap27,
    };
    setAnswers(updatedAnswers);
    if (!effectiveIsPaid && q.number <= 4) {
      void telemetryStore
        .saveIntroProgress({
          userId: currentUser.id,
          sessionId: activeSessionId,
          mode: 'career',
          answers: updatedAnswers,
          ideaAnswers,
        })
        .catch((err) => {
          console.error('[App] Supabase intro progress save failed:', err);
        });
    }

    const userMsg: ChatMessage = {
      id: `user-${q.id.toLowerCase()}-${Date.now()}`,
      sender: 'user',
      text: answerText,
      timestamp: nowTimeLabel(),
      questionIndex: slot.submitIndex,
      ...(meta?.imageSrc ? { selectedImageSrc: meta.imageSrc } : {}),
      ...(meta?.selectedKey && meta.selectedKey !== 'OTHER'
        ? { selectedImageKey: meta.selectedKey }
        : {}),
    };
    const afterUserMsgs = [...messages, userMsg];

    const nextSlot = getNextUnansweredCareerQuestion(updatedAnswers);

    // Completed all 7 Submits / 27 Questions (Q01–Q27)
    if (!nextSlot) {
      void telemetryStore.recordRoadmapGenerated(
        updatedAnswers,
        language,
        'career'
      );
      const firstName = extractFirstName(
        updatedAnswers.nameAndAge ||
          updatedAnswers.career_answers_27?.Q01?.textResponse
      );
      const doneMsg: ChatMessage = {
        id: `ai-done-${Date.now()}`,
        sender: 'ai',
        text: getCareerCompletionMessageText(firstName, language),
        timestamp: nowTimeLabel(),
        careerIsCompletionMessage: true,
        careerFirstName: firstName,
      };
      const nextMsgs = [...afterUserMsgs, doneMsg];
      const auditStartMs = Date.now();
      // Payment is already approved by the time the interview can finish,
      // so the report unlocks immediately instead of waiting 10 minutes.
      const auditUnlockMs = auditStartMs;
      const instantCareerDiag = buildDeterministicCareerDiagnosticSync({
        userName: currentUser.fullName,
        city: updatedAnswers.city || 'Pakistan',
        sessionId: activeSessionId,
        preferredLanguage: language === 'en' ? 'english' : 'roman_urdu',
        answers27: updatedAnswers.career_answers_27,
        legacyAnswers: updatedAnswers,
      });
      setMessages(afterUserMsgs);
      setIsCareerAiTyping(true);

      userVaultStore.updateReportSession(
        currentUser.id,
        activeSessionId,
        {
          answers: updatedAnswers,
          messages: nextMsgs,
          currentQuestionIndex: CAREER_SUBMITS.length,
          status: 'completed',
          reportAuditStartedAt: auditStartMs,
          assessmentSubmittedAt: new Date(auditStartMs).toISOString(),
          reportUnlockAt: auditUnlockMs,
          reportApprovedEarly: true,
          careerDiagnosticBundle: {
            dossier: instantCareerDiag.dossier,
            fullReportRomanUrdu: instantCareerDiag.fullReportRomanUrdu,
            fullReportEnglish: instantCareerDiag.fullReportEnglish,
            usedLiveApi: instantCareerDiag.usedLiveApi,
            generationSource: instantCareerDiag.generationSource,
            generatedAt: instantCareerDiag.generatedAt,
          },
          reportStatus: 'ready_locked',
          reportJsonReady: true,
        },
        language
      );
      void telemetryStore.saveAssessmentSubmission({
        userId: currentUser.id,
        sessionId: activeSessionId,
        answers: updatedAnswers,
        ideaAnswers,
        assessmentSubmittedAt: new Date(auditStartMs).toISOString(),
        reportUnlockAt: new Date(auditUnlockMs).toISOString(),
      }).catch((err) => {
        console.error('[App] Supabase assessment save failed:', err);
      });
      refreshSessionsForUser(currentUser.id);
      void telemetryStore.syncAuditState({
        language,
        mode: 'career',
        reportAuditStartedAt: auditStartMs,
        reportUnlockAt: auditUnlockMs,
        reportApprovedEarly: true,
      });
      void telemetryStore.logEvent(
        'RESEARCH_STARTED',
        '27-question interview complete - preparing the report immediately',
        language
      );
      void triggerLiveCareerAgentDiagnostic({
        userId: currentUser.id,
        sessionId: activeSessionId,
        userName: currentUser.fullName,
        answersSnapshot: updatedAnswers,
        langSnapshot: language,
      });

      careerTypingTimerRef.current = window.setTimeout(() => {
        careerTypingTimerRef.current = null;
        setIsCareerAiTyping(false);
        setActiveMilestoneSegment(7);

        careerMilestoneTimerRef.current = window.setTimeout(() => {
          careerMilestoneTimerRef.current = null;
          setActiveMilestoneSegment(null);
          setCurrentQuestionIndex(CAREER_SUBMITS.length);
          setIsComplete(true);
          setMessages((prev) =>
            prev.some((m) => m.id === doneMsg.id) ? prev : [...prev, doneMsg]
          );
          setShowProcessingIntro(false);
          setStage('dashboard');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }, 4000);
      }, 2000);
      return;
    }

    if (!effectiveIsPaid && nextSlot.question.number > 4) {
      const bridgeMessage: ChatMessage = {
        id: `ai-career-paywall-bridge-${Date.now()}`,
        sender: 'ai',
        text:
          language === 'roman'
            ? `Q1 se Q4 mukammal karne ka shukriya, ${extractFirstName(
                updatedAnswers.nameAndAge ||
                  updatedAnswers.career_answers_27?.Q01?.textResponse
              )}. Aapka initial profile save ho gaya hai. Ab Q5 se aage barhne ke liye payment verification zaroori hai.`
            : `Thank you for completing Q1–Q4, ${extractFirstName(
                updatedAnswers.nameAndAge ||
                  updatedAnswers.career_answers_27?.Q01?.textResponse
              )}. Your introductory profile is saved. Payment verification is required before continuing to Q5.`,
        timestamp: nowTimeLabel(),
      };
      const nextMessages = [...afterUserMsgs, bridgeMessage];
      setMessages(nextMessages);
      setCurrentQuestionIndex(nextSlot.submitIndex);
      userVaultStore.updateReportSession(
        currentUser.id,
        activeSessionId,
        {
          answers: updatedAnswers,
          messages: nextMessages,
          currentQuestionIndex: nextSlot.submitIndex,
        },
        language
      );
      refreshSessionsForUser(currentUser.id);
      setIsPaywallOpen(true);
      return;
    }

    // Completed a Submit -> 2s typing -> 4s Milestone Celebration -> Next Submit opening + Submit Voice Intro
    if (nextSlot.submitNumber > slot.submitNumber) {
      const nextSubmitNum = nextSlot.submitNumber;
      const nextSubmitAiMsg: ChatMessage = {
        id: `ai-s${nextSubmitNum}-${nextSlot.question.id.toLowerCase()}-${Date.now()}`,
        sender: 'ai',
        text: getCareerSubmitOpeningText(nextSubmitNum, language),
        timestamp: nowTimeLabel(),
        questionIndex: nextSlot.submitIndex,
        careerSubmitIntroNumber: nextSubmitNum,
        careerQuestionId27: nextSlot.question.id,
        voiceAudioUrl: `/audio/career/submit${nextSubmitNum}-intro.mp3`,
      };

      setMessages(afterUserMsgs);
      setIsCareerAiTyping(true);

      userVaultStore.updateReportSession(
        currentUser.id,
        activeSessionId,
        {
          answers: updatedAnswers,
          messages: [...afterUserMsgs, nextSubmitAiMsg],
          currentQuestionIndex: nextSlot.submitIndex,
        },
        language
      );
      refreshSessionsForUser(currentUser.id);

      careerTypingTimerRef.current = window.setTimeout(() => {
        careerTypingTimerRef.current = null;
        setIsCareerAiTyping(false);
        setActiveMilestoneSegment(slot.submitNumber);

        careerMilestoneTimerRef.current = window.setTimeout(() => {
          careerMilestoneTimerRef.current = null;
          setActiveMilestoneSegment(null);
          setCurrentQuestionIndex(nextSlot.submitIndex);
          setMessages((prev) =>
            prev.some((m) => m.id === nextSubmitAiMsg.id)
              ? prev
              : [...prev, nextSubmitAiMsg]
          );
        }, 4000);
      }, 2000);
      return;
    }

    // Next question inside the same Submit -> 2s live AI typing indicator
    const nextAiMsg: ChatMessage = {
      id: `ai-s${nextSlot.submitNumber}-${nextSlot.question.id.toLowerCase()}-${Date.now()}`,
      sender: 'ai',
      text: nextSlot.question.prompt[language],
      timestamp: nowTimeLabel(),
      questionIndex: nextSlot.submitIndex,
      careerQuestionId27: nextSlot.question.id,
    };

    setMessages(afterUserMsgs);
    setIsCareerAiTyping(true);

    userVaultStore.updateReportSession(
      currentUser.id,
      activeSessionId,
      {
        answers: updatedAnswers,
        messages: [...afterUserMsgs, nextAiMsg],
        currentQuestionIndex: nextSlot.submitIndex,
      },
      language
    );
    refreshSessionsForUser(currentUser.id);

    careerTypingTimerRef.current = window.setTimeout(() => {
      careerTypingTimerRef.current = null;
      setIsCareerAiTyping(false);
      setCurrentQuestionIndex(nextSlot.submitIndex);
      setMessages((prev) =>
        prev.some((m) => m.id === nextAiMsg.id) ? prev : [...prev, nextAiMsg]
      );
    }, 2000);
  };

  const handlePaymentSuccess = (payload: ManualPaymentSubmissionPayload) => {
    if (!currentUser || !activeSessionId) return;

    const cleanTid = sanitizeTidInput(payload.transactionId);
    const cleanWalletName = sanitizeTextInput(payload.walletName, 80);
    const cleanSender = sanitizePhoneInput(payload.senderAccountNameOrNumber);

    const proofRes = userVaultStore.submitManualPaymentProof({
      userId: currentUser.id,
      sessionId: activeSessionId,
      transactionId: cleanTid,
      method: payload.method,
      walletName: cleanWalletName,
      senderAccountNameOrNumber: cleanSender,
      screenshotDataUrl: payload.screenshotDataUrl,
      screenshotHash: payload.screenshotHash,
      screenshotFile: payload.screenshotFile,
      amountPkr: counselorConfig.consultationFeePkr,
      language,
    });
    if (!proofRes.ok) return;

    setIsPaid(false);
    setIsPaywallOpen(false);
    void telemetryStore.recordManualPaymentSubmitted({
      method: payload.method,
      accountId: payload.accountId,
      walletName: cleanWalletName,
      accountTitle: sanitizeTextInput(payload.accountTitle, 100),
      recipientNumber: sanitizePhoneInput(payload.recipientNumber),
      senderAccountNameOrNumber: cleanSender,
      transactionId: cleanTid,
      screenshotDataUrl: payload.screenshotDataUrl,
      screenshotHash: payload.screenshotHash,
      answers,
      language,
      mode: counselorMode,
      ideaAnswers,
      sessionId: activeSessionId,
      userId: currentUser.id,
      userName: currentUser.fullName,
    }).catch((err) => {
      console.error('[App] Supabase payment proof save failed:', err);
    });

    setShowProcessingIntro(false);
    setStage('dashboard');
    refreshSessionsForUser(currentUser.id);
    void telemetryStore
      .upsertPaymentSession({
        userId: currentUser.id,
        sessionId: activeSessionId,
        fullName: currentUser.fullName,
        city: currentUser.city || answers.city || 'Pakistan',
        mode: counselorMode,
        transactionId: cleanTid,
        paymentMethod: cleanWalletName,
        senderMobile: cleanSender,
      })
      .catch((err) => {
        console.error('[App] Supabase pending payment session update failed:', err);
      });
  };

  const handleRestartInterview = () => {
    if (!currentUser) {
      requireAuthForCounselor(counselorMode);
      return;
    }
    if (
      !TESTING_BYPASS_PAYMENT &&
      (!activeSession || !isPaymentVerified(activeSession))
    ) {
      setStage('dashboard');
      setIsPaywallOpen(
        Boolean(activeSession && !isPaymentPending(activeSession))
      );
      return;
    }
    if (
      activeSession &&
      !activeSession.isPaid &&
      activeSession.status !== 'completed'
    ) {
      const initialMsgs =
        counselorMode === 'idea'
          ? [
              TESTING_BYPASS_PAYMENT
                ? createIdeaSubmit01Opening(language)
                : createInitialIdeaGreeting(language),
            ]
          : [
              TESTING_BYPASS_PAYMENT
                ? createCareerSubmit01Opening(language)
                : createInitialGreeting(language, counselorConfig),
            ];
      const reset = userVaultStore.resetFreePreviewSession({
        userId: currentUser.id,
        sessionId: activeSession.id,
        mode: counselorMode,
        language,
        initialMessages: initialMsgs,
        selectedDealContext: null,
      });
      if (reset) {
        refreshSessionsForUser(currentUser.id);
        hydrateFromSession(reset);
        setShowProcessingIntro(false);
        setStage('chat');
        void telemetryStore.resetActiveSession(language).then(() => {
          void telemetryStore.recordChatStarted(language, counselorMode);
        });
        return;
      }
    }
    openOrCreateModeSession(currentUser, counselorMode, { forceNew: true });
    void telemetryStore.resetActiveSession(language).then(() => {
      void telemetryStore.recordChatStarted(language, counselorMode);
    });
  };

  const handleResetSession = () => {
    clearCareerTransitionTimers();
    clearIdeaTransitionTimers();
    window.localStorage.removeItem(STORAGE_KEY);
    setShowProcessingIntro(false);
    setIsPaid(false);
    setIsComplete(false);
    setStage('landing');
    void telemetryStore.resetActiveSession(language);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleTask = (
    taskId: string,
    taskTitle: string,
    totalTasksInTrack: number
  ) => {
    setCompletedTasks((prev) => {
      const nextChecked = !prev[taskId];
      const nextMap = { ...prev, [taskId]: nextChecked };
      if (currentUser && activeSessionId) {
        userVaultStore.updateReportSession(
          currentUser.id,
          activeSessionId,
          { completedTasks: nextMap },
          language
        );
        refreshSessionsForUser(currentUser.id);
      }
      void telemetryStore.recordTaskToggled({
        taskId,
        taskTitle,
        checked: nextChecked,
        totalTasksInTrack,
        completedTasksMap: nextMap,
        language,
      });
      return nextMap;
    });
  };

  const handleProcessingComplete = useCallback(() => {
    setShowProcessingIntro(false);
  }, []);

  const effectiveDashboardAnswers: StudentAnswers = useMemo(
    () => answers,
    [answers]
  );

  const handleRetryAiReport = useCallback(async () => {
    if (!currentUser || !activeSessionId || isRetryingAi) return;
    setIsRetryingAi(true);
    try {
      if (counselorMode === 'career') {
        // Single backend AI call: it also refreshes the dual report internally.
        await triggerLiveCareerAgentDiagnostic({
          userId: currentUser.id,
          sessionId: activeSessionId,
          userName: currentUser.fullName,
          answersSnapshot: effectiveDashboardAnswers,
          langSnapshot: language,
        });
        return;
      }
      const report = await generateDualLanguageReport({
        mode: counselorMode,
        userName: currentUser.fullName,
        answers: effectiveDashboardAnswers,
        ideaAnswers,
        language,
      });
      userVaultStore.updateReportSession(
        currentUser.id,
        activeSessionId,
        { dualIntelligenceReport: report },
        language
      );
      refreshSessionsForUser(currentUser.id);
      void telemetryStore.syncAuditState({
        language,
        mode: counselorMode,
        dualIntelligenceReport: report,
      });
    } finally {
      setIsRetryingAi(false);
    }
  }, [
    currentUser,
    activeSessionId,
    isRetryingAi,
    counselorMode,
    effectiveDashboardAnswers,
    ideaAnswers,
    language,
    refreshSessionsForUser,
    triggerLiveCareerAgentDiagnostic,
  ]);

  const handleAuditComplete = useCallback(async () => {
    if (!currentUser || !activeSessionId || !activeSession) return;
    try {
      let report =
        activeSession.dualIntelligenceReport ||
        activeSession.careerDiagnosticBundle;
      if (!report) {
        if (counselorMode === 'career') {
          await triggerLiveCareerAgentDiagnostic({
            userId: currentUser.id,
            sessionId: activeSessionId,
            userName: currentUser.fullName,
            answersSnapshot: effectiveDashboardAnswers,
            langSnapshot: language,
          });
        } else {
          await triggerBackgroundDualReportGeneration({
            userId: currentUser.id,
            sessionId: activeSessionId,
            userName: currentUser.fullName,
            mode: counselorMode,
            answersSnapshot: effectiveDashboardAnswers,
            ideaAnswersSnapshot: ideaAnswers,
            langSnapshot: language,
          });
        }
        const refreshed = userVaultStore
          .getUserSessions(currentUser.id)
          .find((session) => session.id === activeSessionId);
        report =
          refreshed?.dualIntelligenceReport ||
          refreshed?.careerDiagnosticBundle;
      }
      if (!report) {
        console.error('[App] Report data is still unavailable for unlock.');
        return;
      }
      await telemetryStore.unlockReport({
        userId: currentUser.id,
        sessionId: activeSessionId,
        report,
      });
      userVaultStore.updateReportSession(
        currentUser.id,
        activeSessionId,
        {
          status: 'completed',
          reportApprovedEarly: true,
          reportStatus: 'ready',
          reportJsonReady: true,
        },
        language
      );
      refreshSessionsForUser(currentUser.id);
      setShowProcessingIntro(false);
      setStage('dashboard');
      setResearchNowMs(Date.now());
    } catch (err) {
      console.error('[App] Supabase report unlock failed:', err);
    }
  }, [
    currentUser,
    activeSessionId,
    activeSession,
    triggerBackgroundDualReportGeneration,
    triggerLiveCareerAgentDiagnostic,
    counselorMode,
    effectiveDashboardAnswers,
    ideaAnswers,
    language,
    refreshSessionsForUser,
  ]);

  // SECRET ADMIN VIEW (Completely isolated from public frontend)
  if (isAdminRoute) {
    if (!isAdminAuthenticated) {
      return (
        <AdminLoginScreen
          onLoginSuccess={handleAdminLoginSuccess}
          onExitToPublic={() => exitAdminToPublic(false)}
        />
      );
    }
    return (
      <SuperAdminDashboard
        onLogoutToPublic={() => exitAdminToPublic(true)}
        onConfigUpdated={(next) => setCounselorConfig(next)}
      />
    );
  }

  return (
    <div className="theme-dark bg-obsidian-grid min-h-screen flex flex-col text-[#E2E8F0]">
      <Navbar
        language={language}
        onToggleLanguage={handleToggleLanguage}
        stage={stage}
        onNavigateStage={handleNavigateStage}
        currentUser={currentUser}
        savedReportsCount={paidVaultSessions.length}
        onOpenAuth={(tab = 'login') => {
          setPendingIntent(null);
          setAuthModalTab(tab);
          setIsAuthModalOpen(true);
        }}
        onOpenVault={() => {
          setIsVaultOpen(true);
          void telemetryStore.logEvent('VAULT_OPENED', 'Opened My Vault', language);
        }}
        onLogout={handleLogout}
      />

      <main className="flex-1 overflow-x-hidden">
        {stage === 'landing' && (
          <HeroLanding
            language={language}
            selectedMode={counselorMode}
            consultationFeePkr={counselorConfig.consultationFeePkr}
            onSelectMode={handleSelectModeLanding}
            onStartCheckup={handleStartCheckup}
            onOpenSupport={() => setIsHelpSupportOpen(true)}
          />
        )}

        {stage === 'chat' && currentUser && (
          <AIChatCounselor
            language={language}
            counselorMode={counselorMode}
            answers={answers}
            ideaAnswers={ideaAnswers}
            messages={counselorMode === 'idea' ? ideaMessages : messages}
            currentQuestionIndex={
              counselorMode === 'idea'
                ? ideaCurrentQuestionIndex
                : currentQuestionIndex
            }
            isAiTypingExternal={
              counselorMode === 'career' ? isCareerAiTyping : isIdeaAiTyping
            }
            activeMilestoneSegment={
              counselorMode === 'career' ? activeMilestoneSegment : null
            }
            ideaMilestoneStep={
              counselorMode === 'idea' ? ideaMilestoneStep : null
            }
            paywallTriggerAfterQuestion={0}
            consultationFeePkr={counselorConfig.consultationFeePkr}
            isPaid={effectiveIsPaid}
            isComplete={isComplete}
            savedReportsCount={paidVaultSessions.length}
            activeSessionTransactionId={activeSession?.transactionId}
            selectedDealContext={null}
            onSelectMode={handleSelectModeInCounselor}
            onSubmitAnswer={handleSubmitAnswer}
            onOpenPaywall={() => {
              if (!TESTING_BYPASS_PAYMENT) {
                setIsPaywallOpen(true);
              }
            }}
            onGoToDashboard={() => {
              setShowProcessingIntro(true);
              setStage('dashboard');
            }}
            onRestartInterview={handleRestartInterview}
            onOpenVault={() => {
              setIsVaultOpen(true);
              void telemetryStore.logEvent('VAULT_OPENED', 'Opened My Vault', language);
            }}
            onStartNewCheck={handleStartNewCheck}
            isUserLoggedIn={true}
          />
        )}

        {stage === 'dashboard' &&
          currentUser &&
          activeSession &&
          isPaymentPending(activeSession) && (
            <section className="mx-auto my-12 max-w-3xl rounded-3xl border border-amber-indigo-400/30 bg-[#0A0A0F] p-8 text-center shadow-[0_0_40px_rgba(129,140,248,0.12)]">
              <h1 className="font-display text-2xl font-extrabold text-amber-indigo-300">
                {language === 'roman'
                  ? 'Payment Verification Pending'
                  : 'Payment Verification Pending'}
              </h1>
              <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-300">
                {language === 'roman'
                  ? 'Aapki payment details mil gayi hain. Admin verification ke baad aapka assessment unlock ho jayega.'
                  : 'We received your payment details. Your assessment will unlock as soon as an admin verifies the payment.'}
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('sv_vault_refresh'))}
                  className="rounded-xl border border-amber-indigo-400/40 px-5 py-3 text-sm font-bold text-amber-indigo-200 hover:bg-amber-indigo-400/10"
                >
                  {language === 'roman'
                    ? 'Verification Status Check Karein'
                    : 'Check Verification Status'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsHelpSupportOpen(true)}
                  className="rounded-xl border border-sky-indigo-400/40 px-5 py-3 text-sm font-bold text-sky-indigo-200 hover:bg-sky-indigo-400/10"
                >
                  {language === 'roman' ? 'Help & Support' : 'Help & Support'}
                </button>
              </div>
            </section>
          )}

        {stage === 'dashboard' &&
          currentUser &&
          activeSession &&
          isAssessmentSubmitted(activeSession) &&
          !isSessionApprovedOrCompleted(activeSession) && (
            <DeepAuditRoom
              language={language}
              counselorMode={counselorMode}
              firstName={(currentUser.fullName || 'Student').trim().split(/\s+/)[0]}
              city={effectiveDashboardAnswers.city || undefined}
              recommendedSkillOrIdea={
                counselorMode === 'idea'
                  ? 'Startup & Business Blueprint'
                  : 'High-Income Digital Career Blueprint'
              }
              reportAuditStartedAt={
                timestampMs(activeSession.reportAuditStartedAt) ||
                timestampMs(activeSession.assessmentSubmittedAt) ||
                Date.now()
              }
              reportUnlockAt={
                timestampMs(activeSession.reportUnlockAt) ||
                timestampMs(activeSession.reportAuditStartedAt) ||
                timestampMs(activeSession.assessmentSubmittedAt) ||
                Date.now()
              }
              reportApprovedEarly={Boolean(activeSession.reportApprovedEarly)}
              reportDataReady={isReportDataReady(activeSession)}
              paymentVerificationStatus={activeSession.paymentVerificationStatus}
              answers={effectiveDashboardAnswers}
              ideaAnswers={ideaAnswers}
              onOpenVault={() => {
                setIsVaultOpen(true);
                void telemetryStore.logEvent('VAULT_OPENED', 'Opened My Vault', language);
              }}
              onAuditComplete={handleAuditComplete}
            />
          )}

        {stage === 'dashboard' &&
          currentUser &&
          isSessionApprovedOrCompleted(activeSession) && (
            <CareerDashboard
              language={language}
              counselorMode={counselorMode}
              answers={effectiveDashboardAnswers}
              ideaAnswers={ideaAnswers}
              completedTasks={completedTasks}
              showProcessingIntro={showProcessingIntro}
              savedReportsCount={paidVaultSessions.length}
              activeSessionTransactionId={activeSession?.transactionId}
              activeSessionId={activeSessionId}
              activeSession={activeSession}
              selectedDealContext={activeSession?.selectedDealContext ?? null}
              onProcessingComplete={handleProcessingComplete}
              onToggleTask={handleToggleTask}
              onRerunInterview={handleRestartInterview}
              onOpenVault={() => {
                setIsVaultOpen(true);
                void telemetryStore.logEvent('VAULT_OPENED', 'Opened My Vault', language);
              }}
              onStartNewCheck={handleStartNewCheck}
              onOpenPaywall={() => {
                if (!TESTING_BYPASS_PAYMENT) {
                  setIsPaywallOpen(true);
                }
              }}
              onOpenSupport={() => setIsHelpSupportOpen(true)}
              onRetryAiReport={handleRetryAiReport}
              isRetryingAi={isRetryingAi}
              careerAgentProgress={careerAgentProgress}
            />
          )}
      </main>

      {/* Public Footer */}
      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-2 text-center sm:justify-start sm:gap-3 sm:text-left">
            <img
              src="/smart-vision-logo.png"
              alt="Smart Vision AI"
              className="h-7 w-7 shrink-0 rounded-lg border border-slate-200 object-cover"
            />
            <span className="font-display font-bold text-slate-900">
              Smart Vision <span className="text-indigo-600">AI</span> Counselor
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span>Powered by Fatima Zara · Neutral AI Career &amp; Idea Diagnostic Lab</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
            {!isPwaInstalled && isFooterPwaInstallable && (
              <button
                type="button"
                onClick={() => void triggerPwaInstall()}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5 text-indigo-600" />
                <span>Install App</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setIsHelpSupportOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              <LifeBuoy className="h-3.5 w-3.5 text-indigo-600" />
              <span>Help &amp; Support</span>
            </button>
            <button
              type="button"
              onClick={handleResetSession}
              className="inline-flex min-h-[40px] items-center rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700"
            >
              <span>{language === 'roman' ? 'Home Par Wapas Jayein' : 'Back to Home'}</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Auth Gateway Modal (Login / Create Free Account) */}
      <AuthGatewayModal
        isOpen={isAuthModalOpen}
        initialTab={authModalTab}
        language={language}
        whatsappSupportNumber={counselorConfig.whatsappAdvisorNumber}
        pendingContextLabel={
          pendingIntent
            ? pendingIntent.mode === 'idea'
              ? language === 'roman'
                ? 'Next: Mode B Idea Verification (Q1–Q4 Free)'
                : 'Next: Mode B Idea Verification (Q1–Q4 Free)'
              : language === 'roman'
              ? 'Next: Mode A Career Assessment'
              : 'Next: Mode A Career Assessment'
            : undefined
        }
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingIntent(null);
        }}
        onAuthSuccess={handleAuthSuccess}
        onOpenSupport={() => setIsHelpSupportOpen(true)}
      />

      {/* Private User Vault Modal */}
      <UserVaultModal
        isOpen={isVaultOpen}
        user={currentUser}
        sessions={paidVaultSessions}
        activeSessionId={activeSessionId}
        singleSessionOnly={Boolean(
          activeSession &&
            (isPaymentPending(activeSession) ||
              (isAssessmentSubmitted(activeSession) &&
                !isSessionApprovedOrCompleted(activeSession)))
        )}
        language={language}
        feePkr={counselorConfig.consultationFeePkr}
        paywallTriggerAfterQuestion={counselorConfig.paywallTriggerAfterQuestion}
        hasActiveSessionInProgress={hasActiveSessionInProgress}
        activeSessionIsPaid={Boolean(
          activeSession?.isPaid || isSessionApprovedOrCompleted(activeSession)
        )}
        onClose={() => setIsVaultOpen(false)}
        onSelectSession={handleSelectVaultSession}
        onResubmitPayment={handleResubmitVaultPayment}
        onStartNewCheck={handleStartNewCheck}
        onDeleteSession={handleDeleteVaultSession}
        onUserUpdated={(updatedUser) => setCurrentUser(updatedUser)}
      />

      {/* Stage 3 PKR 99 Paywall Modal */}
      <PaywallModal
        isOpen={TESTING_BYPASS_PAYMENT ? false : isPaywallOpen}
        language={language}
        counselorMode={counselorMode}
        answers={answers}
        ideaAnswers={ideaAnswers}
        feePkr={counselorConfig.consultationFeePkr}
        vipDiscountPkr={counselorConfig.vipDiscountPkr}
        onClose={() => setIsPaywallOpen(false)}
        onPaymentSuccess={handlePaymentSuccess}
        onOpenSupport={() => setIsHelpSupportOpen(true)}
      />

      {/* Help & Support Center Modal */}
      <HelpSupportModal
        isOpen={isHelpSupportOpen}
        language={language}
        onClose={() => setIsHelpSupportOpen(false)}
      />

      {/* Quantum Access & Royal Welcome Overlay */}
      {quantumWelcome && (
        <QuantumWelcomeOverlay
          mode={quantumWelcome.mode}
          userName={quantumWelcome.userName}
          vaultId={quantumWelcome.vaultId}
          savedReportsCount={quantumWelcome.savedReportsCount}
          onComplete={() => {
            setQuantumWelcome(null);
          }}
        />
      )}
    </div>
  );
}
