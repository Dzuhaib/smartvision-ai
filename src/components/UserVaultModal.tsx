import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  AtSign,
  Briefcase,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  FolderLock,
  KeyRound,
  Lightbulb,
  Loader2,
  Mail,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { CounselorMode, Language } from '../types/career';
import {
  UserAccount,
  UserReportSession,
  buildReportSummarySubtitle,
  getDeepResearchRemainingMs,
  hasDeepResearchCompleted,
  isAssessmentSubmitted,
  isReportUnlockEligible,
  mergeStickyPaymentState,
  userVaultStore,
} from '../services/userVaultStore';
import { TESTING_BYPASS_PAYMENT } from '../config';
import { getDynamicSupabaseClient } from '../services/adminActionsClient';

interface UserVaultModalProps {
  isOpen: boolean;
  user: UserAccount | null;
  sessions: UserReportSession[];
  activeSessionId: string | null;
  singleSessionOnly?: boolean;
  language: Language;
  feePkr: number;
  paywallTriggerAfterQuestion: number;
  hasActiveSessionInProgress?: boolean;
  activeSessionIsPaid?: boolean;
  onClose: () => void;
  onSelectSession: (session: UserReportSession) => void;
  onResubmitPayment?: (session: UserReportSession) => void;
  onStartNewCheck: (mode: CounselorMode) => void;
  onDeleteSession: (sessionId: string) => void;
  onUserUpdated?: (user: UserAccount) => void;
}

type VaultFilter = 'all' | 'career' | 'idea';
type VaultSectionTab = 'reports' | 'account';

const DELETED_SESSIONS_STORAGE_KEY = 'sv_deleted_vault_sessions_v1';

function getLocallyDeletedSessionIds(): Set<string> {
  try {
    const raw = window.localStorage.getItem(DELETED_SESSIONS_STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function addLocallyDeletedSessionId(sessionId: string): void {
  if (!sessionId) return;
  try {
    const current = getLocallyDeletedSessionIds();
    current.add(String(sessionId));
    window.localStorage.setItem(
      DELETED_SESSIONS_STORAGE_KEY,
      JSON.stringify(Array.from(current))
    );
  } catch {
    // Ignore storage errors
  }
}

function deriveSafeSessionTitle(
  rawTitle: unknown,
  mode: CounselorMode,
  answers: Record<string, any>,
  ideaAnswers: Record<string, any>
): string {
  const cleaned = typeof rawTitle === 'string' ? rawTitle.trim() : '';
  if (cleaned && cleaned.toLowerCase() !== 'untitled report') {
    return cleaned;
  }
  if (mode === 'idea') {
    const ideaTitle =
      ideaAnswers?.ideaTitle ||
      ideaAnswers?.businessIdea ||
      ideaAnswers?.problemSolved ||
      ideaAnswers?.Q01;
    if (typeof ideaTitle === 'string' && ideaTitle.trim()) {
      return ideaTitle.trim().slice(0, 72);
    }
    return 'Venture Idea Verification Blueprint';
  }
  const careerTitle =
    answers?.targetRole ||
    answers?.dreamField ||
    answers?.career_answers_27?.Q03?.textResponse ||
    answers?.career_answers_27?.Q01?.textResponse;
  if (typeof careerTitle === 'string' && careerTitle.trim()) {
    return careerTitle.trim().slice(0, 72);
  }
  return 'Career Discovery Roadmap';
}

function countAnsweredItems(
  mode: CounselorMode,
  answers: Record<string, any>,
  ideaAnswers: Record<string, any>
): number {
  if (mode === 'idea') {
    if (!ideaAnswers || typeof ideaAnswers !== 'object') return 0;
    const detailsCount =
      ideaAnswers.ideaDetails && typeof ideaAnswers.ideaDetails === 'object'
        ? Object.keys(ideaAnswers.ideaDetails).length
        : 0;
    const keysCount = Object.keys(ideaAnswers).filter(
      (k) => k !== 'ideaDetails' && Boolean(ideaAnswers[k])
    ).length;
    return Math.max(detailsCount, keysCount);
  }
  if (!answers || typeof answers !== 'object') return 0;
  const map27Count =
    answers.career_answers_27 && typeof answers.career_answers_27 === 'object'
      ? Object.keys(answers.career_answers_27).length
      : 0;
  const legacyCount = Object.keys(answers).filter(
    (k) =>
      k !== 'career_answers_27' &&
      k !== 'submit01SubAnswers' &&
      Boolean(answers[k])
  ).length;
  return Math.max(map27Count, legacyCount);
}

function isSessionApprovedOrUnlocked(session: UserReportSession): boolean {
  return isReportUnlockEligible(session);
}

export const UserVaultModal: React.FC<UserVaultModalProps> = ({
  isOpen,
  user,
  sessions,
  activeSessionId,
  singleSessionOnly = false,
  language,
  feePkr,
  hasActiveSessionInProgress = false,
  activeSessionIsPaid = false,
  onClose,
  onSelectSession,
  onResubmitPayment,
  onStartNewCheck,
  onDeleteSession,
  onUserUpdated,
}) => {
  const [sectionTab, setSectionTab] = useState<VaultSectionTab>('reports');
  const [filter, setFilter] = useState<VaultFilter>('all');
  const [deleteTarget, setDeleteTarget] = useState<UserReportSession | null>(
    null
  );
  const [pendingNewCheckMode, setPendingNewCheckMode] =
    useState<CounselorMode | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [deletedIdsVersion, setDeletedIdsVersion] = useState<number>(0);

  const sessionsRef = useRef<UserReportSession[]>(sessions);
  sessionsRef.current = sessions;

  React.useEffect(() => {
    if (!isOpen) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen]);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwdStatus, setPwdStatus] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isUpdatingPwd, setIsUpdatingPwd] = useState(false);

  const paidSessions = useMemo(() => {
    const deletedSet = getLocallyDeletedSessionIds();
    return sessions.filter((s) => {
      if (!s || !s.id) return false;
      if (s.deletedByUser || deletedSet.has(String(s.id))) return false;

      const hasTid = Boolean(s.transactionId && String(s.transactionId).trim());
      const hasReport = Boolean(
        s.dualIntelligenceReport ||
          s.careerDiagnosticBundle ||
          s.adminPublishedReport?.content
      );
      const answeredCount = countAnsweredItems(
        s.mode,
        s.answers || {},
        s.ideaAnswers || {}
      );
      const isApproved = isSessionApprovedOrUnlocked(s);
      const isPending =
        String(s.paymentVerificationStatus || '').toUpperCase() ===
        'PENDING_MANUAL_REVIEW';
      const isRejected =
        String(s.paymentVerificationStatus || '').toUpperCase() === 'REJECTED';

      // Ignore empty ghost "Untitled Report" drafts that have no TID, no report, and 0 answers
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
    });
  }, [sessions, deletedIdsVersion]);

  const filteredSessions = useMemo(() => {
    if (filter === 'all') return paidSessions;
    return paidSessions.filter((s) => s.mode === filter);
  }, [paidSessions, filter]);

  // Supabase Realtime + visibility-aware polling for live My Vault auto-unlock
  const realtimeChannelRef = useRef<any>(null);
  const pollingIntervalRef = useRef<number | null>(null);

  const syncVaultFromSupabase = useCallback(async () => {
    if (!user) return;
    if (singleSessionOnly && !activeSessionId) return;
    try {
      const supabase = getDynamicSupabaseClient();
      if (!supabase) return;

      const deletedSet = getLocallyDeletedSessionIds();

      let legacyData: Record<string, any>[] = [];
      let unifiedData: Record<string, any>[] = [];
      let paymentRows: Record<string, unknown>[] = [];
      const passwordHash = userVaultStore.getPasswordHashForUser(user.id);
      if (passwordHash) {
        const { data: syncData, error } = await supabase.functions.invoke<{
          ok?: boolean;
          error?: string;
          user_vaults?: Record<string, any>[];
          sessions?: Record<string, any>[];
          legacy_sessions?: Record<string, any>[];
          payments?: Record<string, unknown>[];
        }>('career-diagnostic-agent', {
          body: {
            mode: 'vault_sync',
            user_id: user.id,
            ...(singleSessionOnly && activeSessionId
              ? { session_id: activeSessionId }
              : {}),
            password_hash: passwordHash,
          },
        });
        if (error || !syncData?.ok) {
          console.warn('[UserVault] Protected vault sync failed:', error?.message || syncData?.error);
          return;
        }
        legacyData = syncData.legacy_sessions || [];
        unifiedData = [...(syncData.user_vaults || []), ...(syncData.sessions || [])];
        paymentRows = syncData.payments || [];
      } else {
        const { data, error } = await supabase
          .from('sv_sessions')
          .select('*')
          .eq('vault_user_id', user.id)
          .match(
            singleSessionOnly && activeSessionId
              ? { session_id: activeSessionId }
              : {}
          )
          .order('updated_at', { ascending: false })
          .limit(singleSessionOnly ? 1 : 50);
        if (error) console.warn('[UserVault] Legacy session fetch error:', error.message);
        legacyData = (data || []) as Record<string, any>[];
      }
      const rowsById = new Map<string, Record<string, any>>();
      for (const row of [
        ...(legacyData || []),
        ...unifiedData,
      ] as Record<string, any>[]) {
        const rowId = String(row.session_id || row.id || '');
        if (rowId) rowsById.set(rowId, { ...(rowsById.get(rowId) || {}), ...row });
      }
      const data = Array.from(rowsById.values());

      // Also check payments table for any admin-approved TIDs/sessions
      const approvedSessionIdsFromPayments = new Set<string>();
      const approvedTidsFromPayments = new Set<string>();
      const paymentsBySessionId = new Map<string, Record<string, unknown>>();
      if (Array.isArray(paymentRows)) {
        for (const p of paymentRows) {
          const pStat = String(p.payment_status || p.status || '').toLowerCase();
          if (p.session_id) {
            paymentsBySessionId.set(String(p.session_id), p);
          }
          if (pStat === 'approved' || pStat === 'verified') {
            if (p.session_id)
              approvedSessionIdsFromPayments.add(String(p.session_id));
            if (p.tid) approvedTidsFromPayments.add(String(p.tid).trim());
          }
        }
      }

      const localStoreSessions = userVaultStore.getUserSessions(user.id);
      const currentPropSessions = sessionsRef.current;
      const localLookup = new Map<string, UserReportSession>();
      for (const s of [...localStoreSessions, ...currentPropSessions]) {
        if (s?.id) localLookup.set(s.id, s);
      }

      if (data && data.length > 0) {
        const remoteSessions: UserReportSession[] = [];

        for (const row of data as Record<string, any>[]) {
          const payload = (row.payload as Partial<UserReportSession>) || {};
          const resolvedId = String(payload.id || row.session_id || '');
          if (!resolvedId || deletedSet.has(resolvedId)) continue;

          const existingLocal = localLookup.get(resolvedId);
          if (existingLocal?.deletedByUser) continue;
          const matchingPayment = paymentsBySessionId.get(resolvedId);

          const resolvedMode: CounselorMode =
            (payload.mode ||
              row.counselor_mode ||
              existingLocal?.mode ||
              'career') === 'idea'
              ? 'idea'
              : 'career';

          const mergedAnswers =
            (payload.answers && Object.keys(payload.answers).length > 0
              ? payload.answers
              : null) ||
            (row.answers && Object.keys(row.answers).length > 0
              ? row.answers
              : null) ||
            existingLocal?.answers ||
            {};

          const mergedIdeaAnswers =
            (payload.ideaAnswers && Object.keys(payload.ideaAnswers).length > 0
              ? payload.ideaAnswers
              : null) ||
            (row.idea_answers && Object.keys(row.idea_answers).length > 0
              ? row.idea_answers
              : null) ||
            existingLocal?.ideaAnswers ||
            {};

          const mergedMessages =
            (Array.isArray(payload.messages) && payload.messages.length > 0
              ? payload.messages
              : null) ||
            (Array.isArray(row.messages) && row.messages.length > 0
              ? row.messages
              : null) ||
            (Array.isArray(row.chat_transcript) &&
            row.chat_transcript.length > 0
              ? row.chat_transcript
              : null) ||
            existingLocal?.messages ||
            [];

          const resolvedTid = String(
            row.tid ||
              row.payment?.transactionId ||
              matchingPayment?.tid ||
              payload.transactionId ||
              existingLocal?.transactionId ||
              ''
          ).trim();

          const rawRowStatus = String(row.status || '').toLowerCase();
          const rawPayloadStatus = String(
            payload.status || existingLocal?.status || ''
          ).toLowerCase();
          const rawVerifStatus = String(
            row.payment_verification_status ||
              row.payment_status ||
            matchingPayment?.payment_status ||
            matchingPayment?.status ||
              row.payment?.verificationStatus ||
              payload.paymentVerificationStatus ||
              existingLocal?.paymentVerificationStatus ||
              ''
          ).toUpperCase();

          const isPublished =
            row.is_published === true &&
            String(row.report_status || '').toLowerCase() === 'published';
          const isPaymentVerified =
            rawVerifStatus === 'VERIFIED' ||
            rawVerifStatus === 'APPROVED' ||
            rawVerifStatus === 'PAID' ||
            approvedSessionIdsFromPayments.has(resolvedId) ||
            (Boolean(resolvedTid) && approvedTidsFromPayments.has(resolvedTid));
          const isApprovedInDb = isPaymentVerified;

          const isRejectedInDb =
            !isApprovedInDb && rawVerifStatus === 'REJECTED';

          const finalVerificationStatus = isApprovedInDb
            ? ('APPROVED' as const)
            : isRejectedInDb
            ? ('REJECTED' as const)
            : rawVerifStatus === 'PENDING_MANUAL_REVIEW'
            ? ('PENDING_MANUAL_REVIEW' as const)
            : rawVerifStatus === 'PENDING' && resolvedTid
            ? ('PENDING_MANUAL_REVIEW' as const)
            : existingLocal?.paymentVerificationStatus;

          const finalIsPaid =
            isApprovedInDb ||
            Boolean(
              row.is_paid ?? payload.isPaid ?? existingLocal?.isPaid ?? false
            );

          const answeredCount = countAnsweredItems(
            resolvedMode,
            mergedAnswers,
            mergedIdeaAnswers
          );
          const hasValidRemoteReport =
            row.report_json !== null &&
            typeof row.report_json === 'object' &&
            !Array.isArray(row.report_json) &&
            Object.keys(row.report_json as Record<string, unknown>).length > 0;

          const hasReportBundle = Boolean(
            payload.dualIntelligenceReport ||
              row.dual_intelligence_report ||
            row.report_json ||
              existingLocal?.dualIntelligenceReport ||
              payload.careerDiagnosticBundle ||
              existingLocal?.careerDiagnosticBundle ||
              payload.adminPublishedReport?.content ||
              existingLocal?.adminPublishedReport?.content
          );

          // Skip completely empty ghost rows that have no TID, no report, and 0 answers
          if (
            !resolvedTid &&
            !hasReportBundle &&
            answeredCount === 0 &&
            !finalVerificationStatus &&
            !TESTING_BYPASS_PAYMENT
          ) {
            continue;
          }

          const finalStatus: UserReportSession['status'] =
            isApprovedInDb ||
            rawPayloadStatus === 'completed' ||
            rawRowStatus === 'completed'
              ? 'completed'
              : finalIsPaid
              ? 'in_progress_paid'
              : 'free_preview';

          const safeQuestionIndex = Number.isFinite(
            payload.currentQuestionIndex
          )
            ? Number(payload.currentQuestionIndex)
            : Number.isFinite(row.current_question_index)
            ? Number(row.current_question_index)
            : Number.isFinite(existingLocal?.currentQuestionIndex)
            ? Number(existingLocal?.currentQuestionIndex)
            : answeredCount;

          const resolvedTitle = deriveSafeSessionTitle(
            payload.title || existingLocal?.title,
            resolvedMode,
            mergedAnswers,
            mergedIdeaAnswers
          );

          const mergedSession = {
            ...(existingLocal || ({} as UserReportSession)),
            ...payload,
            id: resolvedId,
            userId: String(payload.userId || row.user_id || row.vault_user_id || user.id),
            mode: resolvedMode,
            title: resolvedTitle,
            status: finalStatus,
            isPaid: finalIsPaid,
            amountPaidPkr:
              payload.amountPaidPkr ??
              row.amount_paid_pkr ??
              existingLocal?.amountPaidPkr ??
              feePkr,
            transactionId: resolvedTid || undefined,
            paymentMethod:
              payload.paymentMethod ||
              row.payment?.method ||
              existingLocal?.paymentMethod,
            paidAt: payload.paidAt || row.paid_at || existingLocal?.paidAt,
            paymentVerificationStatus: finalVerificationStatus,
            answers: mergedAnswers,
            ideaAnswers: mergedIdeaAnswers,
            messages: mergedMessages,
            currentQuestionIndex: safeQuestionIndex,
            completedTasks:
              payload.completedTasks || existingLocal?.completedTasks || {},
            reportUnlockAt:
              payload.reportUnlockAt ||
              row.report_unlock_at ||
              existingLocal?.reportUnlockAt,
            assessmentSubmittedAt:
              payload.assessmentSubmittedAt ||
              row.assessment_submitted_at ||
              existingLocal?.assessmentSubmittedAt,
            reportStatus:
              (row.report_status === 'ready' && hasValidRemoteReport
                ? 'ready_locked'
                : row.report_status === 'published' && hasValidRemoteReport
                  ? 'published'
                  : payload.reportStatus || row.report_status) ||
              existingLocal?.reportStatus ||
              'pending',
            isPublished: Boolean(
              isApprovedInDb &&
                hasValidRemoteReport &&
                (row.is_published ??
                  payload.isPublished ??
                  existingLocal?.isPublished)
            ),
            approvedAt:
              row.approved_at ||
              payload.approvedAt ||
              existingLocal?.approvedAt ||
              null,
            reportApprovedEarly:
              Boolean(
                payload.reportApprovedEarly ||
                  row.report_approved_early ||
                  existingLocal?.reportApprovedEarly
              ),
            reportAuditStartedAt:
              payload.reportAuditStartedAt ||
              row.report_audit_started_at ||
              existingLocal?.reportAuditStartedAt,
            dualIntelligenceReport:
              row.report_json ||
              row.dual_intelligence_report ||
              payload.dualIntelligenceReport ||
              row.dual_intelligence_report ||
              existingLocal?.dualIntelligenceReport,
            reportJsonReady:
              hasValidRemoteReport &&
              ['ready', 'published'].includes(
                String(row.report_status || '').toLowerCase()
              ),
            careerDiagnosticBundle:
              payload.careerDiagnosticBundle ||
              existingLocal?.careerDiagnosticBundle,
            adminPublishedReport:
              payload.adminPublishedReport ||
              existingLocal?.adminPublishedReport,
            walletName:
              payload.walletName ||
              row.payment?.walletName ||
              existingLocal?.walletName,
            senderAccountNameOrNumber:
              payload.senderAccountNameOrNumber ||
              row.payment?.senderAccountNameOrNumber ||
              existingLocal?.senderAccountNameOrNumber,
            screenshotDataUrl:
              payload.screenshotDataUrl ||
              row.payment?.screenshotDataUrl ||
              existingLocal?.screenshotDataUrl,
            screenshotHash:
              payload.screenshotHash ||
              row.payment?.screenshotHash ||
              existingLocal?.screenshotHash,
            paymentRejectionReason:
              payload.paymentRejectionReason ||
              row.payment?.rejectionReason ||
              existingLocal?.paymentRejectionReason,
            deletedByUser: false,
            createdAt:
              payload.createdAt ||
              row.created_at ||
              existingLocal?.createdAt ||
              new Date().toISOString(),
            updatedAt:
              row.updated_at ||
              payload.updatedAt ||
              existingLocal?.updatedAt ||
              new Date().toISOString(),
          };

          // Persist approved/updated state back into local userVaultStore so App.tsx stays in sync
          if (existingLocal) {
            userVaultStore.updateReportSession(
              user.id,
              resolvedId,
              {
                status: mergedSession.status,
                isPaid: mergedSession.isPaid,
                paymentVerificationStatus:
                  mergedSession.paymentVerificationStatus,
                paidAt: mergedSession.paidAt,
                reportApprovedEarly: mergedSession.reportApprovedEarly,
                reportStatus: mergedSession.reportStatus,
                reportJsonReady: mergedSession.reportJsonReady,
                title: mergedSession.title,
                dualIntelligenceReport: mergedSession.dualIntelligenceReport,
              },
              language
            );
          }

          remoteSessions.push(
            mergeStickyPaymentState(
              existingLocal,
              mergedSession as unknown as UserReportSession
            )
          );
        }

        // Keep local-only valid sessions that aren't in Supabase yet (excluding deleted ones)
        for (const local of localLookup.values()) {
          if (local.deletedByUser || deletedSet.has(String(local.id))) continue;
          if (!remoteSessions.some((m) => m.id === local.id)) {
            remoteSessions.push(local);
          }
        }

        window.dispatchEvent(
          new CustomEvent('sv_vault_remote_sync', { detail: remoteSessions })
        );
      }
    } catch (err) {
      console.warn('[UserVault] Sync error:', err);
    }
  }, [user, feePkr, language, activeSessionId, singleSessionOnly]);

  // Setup Supabase Realtime subscription
  useEffect(() => {
    if (!user) return;

    const supabase = getDynamicSupabaseClient();
    if (!supabase) return;
    if (!document.hidden) void syncVaultFromSupabase();
    const channel = isOpen
      ? supabase
          .channel(`vault-sync-${user.id}`)
          .on(
            'postgres_changes',
            {
              event: '*',
              schema: 'public',
              table: 'sv_sessions',
              filter: `vault_user_id=eq.${user.id}`,
            },
            () => void syncVaultFromSupabase()
          )
          .subscribe()
      : null;
    realtimeChannelRef.current = channel;

    const pollInterval = window.setInterval(() => {
      if (!document.hidden) void syncVaultFromSupabase();
    }, 15000);
    pollingIntervalRef.current = pollInterval;
    const handleFocus = () => {
      if (!document.hidden) void syncVaultFromSupabase();
    };
    const handleVisibility = () => {
      if (!document.hidden) void syncVaultFromSupabase();
    };
    const handleManualRefresh = () => {
      if (!document.hidden) void syncVaultFromSupabase();
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('sv_vault_refresh', handleManualRefresh);

    return () => {
      if (realtimeChannelRef.current) {
        supabase.removeChannel(realtimeChannelRef.current);
        realtimeChannelRef.current = null;
      }
      if (pollingIntervalRef.current) {
        window.clearInterval(pollingIntervalRef.current);
        pollingIntervalRef.current = null;
      }
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('sv_vault_refresh', handleManualRefresh);
    };
  }, [isOpen, user, syncVaultFromSupabase]);

  // Listen for remote sync events from the subscription/polling
  useEffect(() => {
    const handleRemoteSync = () => {
      setNowMs(Date.now());
    };
    window.addEventListener(
      'sv_vault_remote_sync',
      handleRemoteSync as EventListener
    );
    return () => {
      window.removeEventListener(
        'sv_vault_remote_sync',
        handleRemoteSync as EventListener
      );
    };
  }, []);

  if (!isOpen || !user) return null;

  const isRoman = language === 'roman';
  const careerCount = paidSessions.filter((s) => s.mode === 'career').length;
  const ideaCount = paidSessions.filter((s) => s.mode === 'idea').length;
  const paidCount = paidSessions.filter(
    (s) =>
      TESTING_BYPASS_PAYMENT ||
      (isSessionApprovedOrUnlocked(s) &&
        s.paymentVerificationStatus !== 'REJECTED' &&
        s.paymentVerificationStatus !== 'PENDING_MANUAL_REVIEW')
  ).length;

  const handleRequestNewCheck = (mode: CounselorMode) => {
    if (hasActiveSessionInProgress) {
      setPendingNewCheckMode(mode);
      return;
    }
    onStartNewCheck(mode);
  };

  const contactSummary = [
    user.username ? `@${user.username}` : null,
    user.phone || null,
    user.email || null,
  ]
    .filter(Boolean)
    .join(' · ');

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdStatus(null);

    if (newPassword.length < 6) {
      setPwdStatus({
        type: 'error',
        message: 'New password must be at least 6 characters long.',
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      setPwdStatus({
        type: 'error',
        message: 'New password and confirmation do not match.',
      });
      return;
    }

    setIsUpdatingPwd(true);
    const res = await userVaultStore.changeUserPassword(
      user.id,
      currentPassword,
      newPassword
    );
    setIsUpdatingPwd(false);

    if (!res.success) {
      setPwdStatus({ type: 'error', message: res.error });
      return;
    }

    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPwdStatus({
      type: 'success',
      message: 'Password updated successfully!',
    });
    onUserUpdated?.(res.user);
  };

  const handlePermanentDeleteConfirm = async (target: UserReportSession) => {
    const targetId = String(target.id);
    addLocallyDeletedSessionId(targetId);
    setDeletedIdsVersion((v) => v + 1);
    setDeleteTarget(null);
    onDeleteSession(targetId);

    try {
      const supabase = getDynamicSupabaseClient();
      if (supabase) {
        await supabase.from('sv_sessions').delete().eq('session_id', targetId);
        await supabase.from('payments').delete().eq('session_id', targetId);
      }
    } catch (err) {
      console.warn('[UserVault] Supabase delete warning:', err);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-vault-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#050508]/85 p-3 sm:p-6 backdrop-blur-md overflow-y-auto"
    >
      <div className="sv-surface-elevated beam-gold-black beam-thick beam-slow relative my-auto w-full max-w-4xl overflow-hidden rounded-2xl shadow-[0_0_70px_rgba(129,140,248,0.16)]">
        <div className="relative z-10 h-1 w-full bg-gradient-to-r from-[#6366F1] via-[#A5B4FC] to-[#818CF8]" />

        <div className="relative z-10 max-h-[88vh] overflow-y-auto p-5 sm:p-7">
          {/* Header */}
          <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <img
                src="/smart-vision-logo.png"
                alt="Smart Vision AI"
                className="mt-0.5 w-10 h-10 shrink-0 rounded-full object-cover border border-amber-indigo-400/50 shadow-[0_0_15px_rgba(129,140,248,0.35)]"
              />
              <div>
                <div className="inline-flex items-center gap-2 font-mono text-[11px] font-bold text-[#A5B4FC]">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#A5B4FC]" />
                  <span>
                    Private User Vault · {contactSummary || 'Verified Member'}
                  </span>
                </div>
                <h2
                  id="user-vault-title"
                  className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white"
                >
                  {user.fullName} —{' '}
                  {isRoman ? 'Aapke Saved Reports' : 'Saved Reports Vault'}
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  {paidCount}{' '}
                  {isRoman
                    ? 'unlocked paid reports'
                    : 'unlocked paid reports'}{' '}
                  (PKR {feePkr} per report)
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close vault modal"
              className="self-end sm:self-start min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/[0.1] p-2 text-[#94A3B8] hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Primary Vault Section Switcher: Saved Reports vs Account & Password */}
          <div className="mt-4 inline-flex rounded-xl border border-[#818CF8]/25 bg-[#050508] p-1">
            <button
              type="button"
              onClick={() => setSectionTab('reports')}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                sectionTab === 'reports'
                  ? 'bg-gradient-to-r from-[#6366F1] to-[#818CF8] text-[#050508]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <FolderLock className="h-3.5 w-3.5" />
              <span>Saved Reports</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSectionTab('account');
                setPwdStatus(null);
              }}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors ${
                sectionTab === 'account'
                  ? 'bg-gradient-to-r from-[#C7D2FE] via-[#818CF8] to-[#6366F1] text-[#050508]'
                  : 'text-[#94A3B8] hover:text-white'
              }`}
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>Account &amp; Password</span>
            </button>
          </div>

          {sectionTab === 'account' ? (
            <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-12">
              {/* Account Credentials Summary */}
              <div className="rounded-xl border border-white/[0.08] bg-[#050508]/90 p-5 md:col-span-5 space-y-4">
                <div>
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#A5B4FC]">
                    Registered Profile
                  </p>
                  <h3 className="mt-1 font-display text-base font-bold text-white">
                    {user.fullName}
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-[#0C0B14] px-3 py-2.5">
                    <AtSign className="h-4 w-4 text-[#A5B4FC] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">Username</p>
                      <p className="truncate font-mono font-semibold text-white">
                        {user.username ? `@${user.username}` : 'Legacy account'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-[#0C0B14] px-3 py-2.5">
                    <Phone className="h-4 w-4 text-[#A5B4FC] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">11-Digit Mobile</p>
                      <p className="truncate font-mono font-semibold text-white">
                        {user.phone || '—'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-lg border border-white/[0.07] bg-[#0C0B14] px-3 py-2.5">
                    <Mail className="h-4 w-4 text-[#94A3B8] shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[10px] text-[#94A3B8]">Email Address</p>
                      <p className="truncate font-mono font-semibold text-white">
                        {user.email || 'Not provided'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Change Password Form */}
              <div className="rounded-xl border border-white/[0.08] bg-[#050508]/90 p-5 md:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-bold text-white">
                      Change Password
                    </h3>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      Update your account password securely anytime.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPasswords((prev) => !prev)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/[0.1] px-2.5 py-1.5 text-[11px] font-medium text-[#94A3B8] hover:text-white"
                  >
                    {showPasswords ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" />
                        <span>Show</span>
                      </>
                    )}
                  </button>
                </div>

                <form
                  onSubmit={(e) => void handlePasswordSubmit(e)}
                  className="mt-4 space-y-3"
                >
                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      Current Password
                    </label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Enter current password"
                      className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#0C0B14] px-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      New Password (min 6 characters)
                    </label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Enter new password"
                      className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#0C0B14] px-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#CBD5E1]">
                      Confirm New Password
                    </label>
                    <input
                      type={showPasswords ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="mt-1 h-11 w-full rounded-xl border border-white/[0.12] bg-[#0C0B14] px-3 text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
                    />
                  </div>

                  {pwdStatus && (
                    <div
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-medium ${
                        pwdStatus.type === 'success'
                          ? 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#D1FAE5]'
                          : 'border-[#F43F5E]/45 bg-[#F43F5E]/12 text-[#FECDD3]'
                      }`}
                    >
                      {pwdStatus.message}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isUpdatingPwd}
                    className="amber-cta flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-extrabold disabled:opacity-60"
                  >
                    {isUpdatingPwd ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Update Password</span>
                      </>
                    )}
                  </button>
                </form>
              </div>
            </div>
          ) : (
            <>
              {/* Quick New Check CTAs */}
              <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleRequestNewCheck('career')}
                  className="amber-cta flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-xs sm:text-sm font-extrabold"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>+ New Career Check (PKR {feePkr})</span>
                  </span>
                  <Briefcase className="h-4 w-4 shrink-0 opacity-90" />
                </button>

                <button
                  type="button"
                  onClick={() => handleRequestNewCheck('idea')}
                  className="btn-jade-dark flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-4 py-3 text-left text-xs sm:text-sm font-bold transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Plus className="h-4 w-4 shrink-0" />
                    <span>+ Verify New Idea (PKR {feePkr})</span>
                  </span>
                  <Lightbulb className="h-4 w-4 shrink-0" />
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="mt-5 flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'all', label: `All (${paidSessions.length})` },
                    { id: 'career', label: `Career Roadmaps (${careerCount})` },
                    { id: 'idea', label: `Idea Verifications (${ideaCount})` },
                  ] as { id: VaultFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[40px] rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                      filter === tab.id
                        ? 'bg-gradient-to-r from-[#C7D2FE] via-[#818CF8] to-[#6366F1] text-[#050508] font-extrabold'
                        : 'border border-white/[0.1] bg-[#050508] text-[#94A3B8] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Sessions List */}
              <div className="mt-5 space-y-3">
                {filteredSessions.length === 0 ? (
                  <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-8 text-center">
                    <p className="font-display text-base font-bold text-white">
                      {paidSessions.length === 0
                        ? isRoman
                          ? 'Abhi koi paid report save nahi hai'
                          : 'No unlocked reports saved yet'
                        : isRoman
                        ? 'Is category mein koi paid report nahi hai'
                        : 'No unlocked reports in this category yet'}
                    </p>
                    <p className="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-[#94A3B8]">
                      {paidSessions.length === 0
                        ? isRoman
                          ? `Abhi aapki koi paid report save nahi hai. Jab aap PKR ${feePkr} se apni Career ya Idea report unlock karenge, to woh yahan hamesha ke liye mehfooz ho jayegi.`
                          : `No unlocked reports saved yet. Once you unlock a Career or Idea report for PKR ${feePkr}, it will stay safely stored here even if your internet disconnects.`
                        : isRoman
                        ? 'Doosri category check karein ya upar diye gaye button se naya check shuru karein.'
                        : 'Check the other category tab or start a new Career / Idea check above.'}
                    </p>
                  </div>
                ) : (
                  filteredSessions.map((session) => {
                    const isIdea = session.mode === 'idea';
                    const isActive = session.id === activeSessionId;

                    const verificationStatus = String(
                      session.paymentVerificationStatus || ''
                    ).toUpperCase();
                    const isRejected =
                      verificationStatus === 'REJECTED';
                    const isApprovedUnlocked =
                      isSessionApprovedOrUnlocked(session);
                    const isPendingReview =
                      !isApprovedUnlocked &&
                      verificationStatus === 'PENDING_MANUAL_REVIEW';
                    const isAssessmentComplete = isAssessmentSubmitted(session);
                    const isResearchComplete = hasDeepResearchCompleted(
                      session,
                      nowMs
                    );
                    const isAuditLocked =
                      !isRejected && isAssessmentComplete && !isResearchComplete;

                    const remainingSec = isAuditLocked
                      ? Math.ceil(getDeepResearchRemainingMs(session, nowMs) / 1000)
                      : 0;
                    const remMin = Math.floor(remainingSec / 60);
                    const remSec = remainingSec % 60;
                    const remFormatted = `${String(remMin).padStart(
                      2,
                      '0'
                    )}:${String(remSec).padStart(2, '0')}`;
                    const auditPct = isAuditLocked
                      ? Math.min(
                          99.9,
                          Math.max(
                            0.5,
                            ((10 * 60 * 1000 -
                              getDeepResearchRemainingMs(session, nowMs)) /
                              (10 * 60 * 1000)) *
                              100
                          )
                        )
                      : 100;

                    const safeQIndex = Math.min(
                      26,
                      Math.max(
                        0,
                        Number.isFinite(session.currentQuestionIndex)
                          ? Math.floor(session.currentQuestionIndex)
                          : 0
                      )
                    );
                    const displayQuestionNumber = isAssessmentComplete
                      ? 27
                      : safeQIndex + 1;

                    const displayTitle = deriveSafeSessionTitle(
                      session.title,
                      session.mode,
                      session.answers || {},
                      session.ideaAnswers || {}
                    );

                    const statusBadge = isRejected
                      ? {
                          text: 'Rejected — Fake/Invalid ✗',
                          cls: 'border-rose-500/50 bg-rose-500/15 text-rose-200',
                          icon: XCircle,
                        }
                      : isPendingReview
                      ? {
                          text: 'Payment Submitted — Manual Verification in Progress (Report unlocks upon Admin approval).',
                          cls: 'border-[#818CF8]/50 bg-[#818CF8]/15 text-[#C7D2FE]',
                          icon: Clock,
                        }
                      : isAuditLocked
                      ? {
                          text: `Deep Audit · ${remFormatted} left`,
                          cls: 'border-[#818CF8]/50 bg-[#818CF8]/15 text-[#C7D2FE]',
                          icon: Clock,
                        }
                      : isApprovedUnlocked
                      ? {
                          text:
                            TESTING_BYPASS_PAYMENT && !session.isPaid
                              ? 'Report Unlocked ✓ (Test Mode)'
                              : `Report Unlocked ✓ (Paid PKR ${
                                  session.amountPaidPkr || feePkr
                                })`,
                          cls: 'border-[#818CF8]/45 bg-[#818CF8]/15 text-[#A5B4FC]',
                          icon: CheckCircle2,
                        }
                      : {
                          text: `In Progress (Q${displayQuestionNumber})`,
                          cls: 'border-[#6366F1]/45 bg-[#6366F1]/15 text-[#A5B4FC]',
                          icon: Clock,
                        };

                    const StatusIcon = statusBadge.icon;
                    const actionLabel = isRejected
                      ? isRoman
                        ? 'Valid Payment Submit Karein'
                        : 'Submit Valid Payment'
                      : isAuditLocked
                      ? isRoman
                        ? 'Audit Dekhein'
                        : 'Track Audit'
                      : isPendingReview
                      ? isRoman
                        ? 'Status Dekhein'
                        : 'View Status'
                      : isApprovedUnlocked
                      ? isRoman
                        ? 'Report Kholein'
                        : 'Open Report'
                      : `Continue (Q${displayQuestionNumber})`;

                    const updatedDate = new Date(session.updatedAt);
                    const formattedTime = Number.isNaN(updatedDate.getTime())
                      ? ''
                      : ` · ${updatedDate.toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`;

                    return (
                      <div
                        key={session.id}
                        className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center transition-colors ${
                          isRejected
                            ? 'border-rose-500/45 bg-rose-950/20'
                            : isActive
                            ? 'border-[#818CF8]/55 bg-[#131120]'
                            : 'border-white/[0.08] bg-[#050508]/85 hover:border-[#6366F1]/40'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-[11px]">
                            <span
                              className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-mono font-bold ${
                                isIdea
                                  ? 'bg-[#818CF8]/15 text-[#A5B4FC]'
                                  : 'bg-[#6366F1]/15 text-[#A5B4FC]'
                              }`}
                            >
                              {isIdea ? (
                                <Lightbulb className="h-3 w-3" />
                              ) : (
                                <Briefcase className="h-3 w-3" />
                              )}
                              <span>
                                {isIdea
                                  ? 'Idea Verification'
                                  : 'Career Roadmap'}
                              </span>
                            </span>

                            <span
                              className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-semibold ${statusBadge.cls}`}
                            >
                              <StatusIcon className="h-3 w-3 shrink-0" />
                              <span>{statusBadge.text}</span>
                            </span>

                            {session.transactionId && (
                              <span className="font-mono text-[#94A3B8]">
                                TID: {session.transactionId}
                              </span>
                            )}

                            {session.adminPublishedReport?.content &&
                              !isAuditLocked &&
                              !isRejected &&
                              !isPendingReview && (
                                <span className="inline-flex items-center gap-1 rounded border border-[#818CF8]/50 bg-[#818CF8]/15 px-2 py-0.5 font-semibold text-[#A5B4FC]">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>Advisor Report Published ✓</span>
                                </span>
                              )}
                          </div>

                          <h3 className="mt-2 truncate font-display text-sm sm:text-base font-bold text-white">
                            {displayTitle}
                          </h3>
                          <p className="mt-0.5 text-xs text-[#94A3B8]">
                            {buildReportSummarySubtitle(session, language)}
                            {formattedTime}
                          </p>

                          {isRejected && (
                            <p className="mt-2 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-[11px] font-medium text-rose-200">
                              {isRoman
                                ? `Aapka payment proof reject ho chuka hai aur report locked hai. Unlock karne ke liye naya asli PKR ${feePkr} payment proof submit karein.`
                                : `Payment proof was rejected (Fake/Invalid) and this report is locked. Please submit a valid PKR ${feePkr} payment proof to unlock.`}
                            </p>
                          )}

                          {isAuditLocked && (
                            <div className="mt-2.5 max-w-md space-y-1">
                              <div className="flex items-center justify-between text-[10px] font-mono text-[#94A3B8]">
                                <span>
                                  {isRoman
                                    ? 'Multi-Pass Audit Jari Hai'
                                    : 'Multi-Pass Decision Audit Running'}
                                </span>
                                <span className="font-bold text-[#C7D2FE]">
                                  {auditPct.toFixed(1)}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                                <div
                                  className="h-full rounded-full bg-gradient-to-r from-[#6366F1] via-[#818CF8] to-[#818CF8] transition-all duration-700"
                                  style={{ width: `${auditPct}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              if (isRejected && onResubmitPayment) {
                                onResubmitPayment(session);
                                return;
                              }
                              if (isApprovedUnlocked) {
                                onSelectSession({
                                  ...session,
                                  title: displayTitle,
                                  status: 'completed',
                                  isPaid: true,
                                  paymentVerificationStatus: 'VERIFIED',
                                  reportApprovedEarly: false,
                                  currentQuestionIndex: safeQIndex,
                                } as unknown as UserReportSession);
                                return;
                              }
                              onSelectSession({
                                ...session,
                                title: displayTitle,
                                currentQuestionIndex: safeQIndex,
                              });
                            }}
                            className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap transition-colors ${
                              isRejected
                                ? 'amber-cta text-[#050508]'
                                : isAuditLocked || isPendingReview
                                ? 'border border-[#818CF8]/50 bg-[#818CF8]/15 text-[#C7D2FE] hover:bg-[#818CF8] hover:text-[#050508]'
                                : isApprovedUnlocked
                                ? 'border border-[#818CF8]/50 bg-[#818CF8]/15 text-[#A5B4FC] hover:bg-[#818CF8] hover:text-[#050508]'
                                : 'border border-[#6366F1]/50 bg-[#6366F1]/15 text-[#A5B4FC] hover:bg-[#6366F1] hover:text-[#050508]'
                            }`}
                          >
                            <span>{actionLabel}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(session)}
                            aria-label={`Delete ${displayTitle}`}
                            title={
                              isRoman ? 'Report Delete Karein' : 'Delete Report'
                            }
                            className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#F43F5E]/35 bg-[#F43F5E]/10 px-3 py-2.5 text-xs font-bold text-[#FDA4AF] hover:border-[#F43F5E]/65 hover:bg-[#F43F5E]/20 transition-colors whitespace-nowrap"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete</span>
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* New Check Confirmation Modal when active paid/in-progress session is open */}
      {pendingNewCheckMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-new-check-title"
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#050508]/85 p-4 backdrop-blur-md"
        >
          <div className="sv-surface-elevated beam-prism-8 beam-thick beam-slow relative w-full max-w-md overflow-hidden rounded-2xl shadow-[0_0_60px_rgba(129,140,248,0.2)]">
            <div className="relative z-10 h-1 w-full bg-gradient-to-r from-[#6366F1] via-[#A5B4FC] to-[#818CF8]" />
            <div className="relative z-10 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/15 text-[#A5B4FC]">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <h3
                    id="vault-new-check-title"
                    className="font-display text-base sm:text-lg font-extrabold text-white"
                  >
                    {activeSessionIsPaid
                      ? isRoman
                        ? `Naya Check Shuru Karein? (PKR ${feePkr} Notice)`
                        : `Start a New Check? (PKR ${feePkr} Notice)`
                      : isRoman
                      ? 'Chat Reset Karein?'
                      : 'Reset Current Check?'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingNewCheckMode(null)}
                  aria-label="Close confirmation modal"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/[0.1] p-1.5 text-[#94A3B8] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                {activeSessionIsPaid
                  ? isRoman
                    ? `Agar aap ne is report ki payment (PKR ${feePkr}) di hui hai aur ab aap koi doosra Career ya naya Idea check karna chahte hain, to naye check ki mukammal report ke liye aapko dobara PKR ${feePkr} dene honge. (Aapki purani paid report My Vault mein mehfooz rahegi.) Kya aap naya check shuru karna chahte hain?`
                    : `You have already unlocked this report (PKR ${feePkr}). If you want to check another Career path or a new Idea, you will need to pay PKR ${feePkr} again to unlock the new full report. (Your existing paid report will stay safe in My Vault.) Do you want to start a new check?`
                  : isRoman
                  ? 'Kya aap apni maujooda free chat ko reset karke Q1 se naya check shuru karna chahte hain?'
                  : 'Do you want to reset your current free preview chat and start fresh from Question 1?'}
              </p>

              <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setPendingNewCheckMode(null)}
                  className="btn-prestige min-h-[44px] rounded-xl px-4 py-2.5 text-xs font-bold transition-colors"
                >
                  <span>{activeSessionIsPaid ? 'No, Keep Current' : 'No, Cancel'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const targetMode = pendingNewCheckMode;
                    setPendingNewCheckMode(null);
                    onStartNewCheck(targetMode);
                  }}
                  className="amber-cta min-h-[44px] rounded-xl px-4 py-2.5 text-xs font-extrabold"
                >
                  <span>{activeSessionIsPaid ? 'Yes, Start New Check' : 'Yes, Reset'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Permanent Delete Warning Modal (z-[95]) */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="vault-delete-confirm-title"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-[#050508]/90 p-4 backdrop-blur-md"
        >
          <div className="sv-surface-elevated beam-rose-gold beam-thick beam-slow relative w-full max-w-md overflow-hidden rounded-2xl shadow-[0_0_70px_rgba(244,63,94,0.22)]">
            <div className="relative z-10 h-1 w-full bg-gradient-to-r from-[#F43F5E] via-[#818CF8] to-[#6366F1]" />
            <div className="relative z-10 p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F43F5E]/45 bg-[#F43F5E]/15 text-[#FDA4AF]">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div>
                    <h3
                      id="vault-delete-confirm-title"
                      className="font-display text-base sm:text-lg font-extrabold text-white"
                    >
                      {isRoman
                        ? 'Report Hamesha Ke Liye Delete Karein?'
                        : 'Permanently Delete This Report?'}
                    </h3>
                    <p className="mt-1 truncate text-xs font-medium text-[#C7D2FE]">
                      {deriveSafeSessionTitle(
                        deleteTarget.title,
                        deleteTarget.mode,
                        deleteTarget.answers || {},
                        deleteTarget.ideaAnswers || {}
                      )}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  aria-label="Close delete warning"
                  className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-white/[0.1] p-1.5 text-[#94A3B8] hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3.5 text-xs sm:text-sm leading-relaxed text-[#CBD5E1]">
                {isRoman
                  ? 'Kya aap apna yeh Career / Idea report delete karna chahte hain? Delete karne ke baad yeh report hamesha ke liye khatam ho jayegi aur wapas nahi aayegi!'
                  : 'Are you sure you want to delete this Career / Idea report? Once deleted, it will be permanently removed and cannot be recovered!'}
              </p>

              <div className="mt-5 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className="btn-prestige min-h-[44px] rounded-xl px-4 py-2.5 text-xs font-bold transition-colors"
                >
                  <span>No, Keep Report</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePermanentDeleteConfirm(deleteTarget)}
                  className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#E11D48] to-[#F43F5E] px-4 py-2.5 text-xs font-bold text-white shadow-[0_0_24px_rgba(244,63,94,0.3)] hover:brightness-110 transition-all"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Yes, Delete Permanently</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};