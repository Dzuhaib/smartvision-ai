import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Calendar,
  CreditCard,
  Download,
  GraduationCap,
  LayoutDashboard,
  LifeBuoy,
  Lightbulb,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  RefreshCw,
  Search,
  Settings,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
  AdminModuleId,
  AdminStudentRecord,
  CounselorConfig,
  MeetingStatus,
  PaymentAccountRecord,
  SupportQueryRecord,
  TelemetryActivityLog,
} from '../../types/telemetry';
import {
  DEFAULT_COUNSELOR_CONFIG,
  PAYMENT_ACCOUNTS_UPDATED_EVENT,
  downloadCsvFile,
  telemetryStore,
} from '../../services/telemetryStore';
import { AdminOverview } from './AdminOverview';
import { AdminUsersVaultModule } from './AdminUsersVaultModule';
import { AdminStudentsModule } from './AdminStudentsModule';
import { AdminIdeasModule } from './AdminIdeasModule';
import { AdminActivityLogs } from './AdminActivityLogs';
import { AdminPaymentsLedger } from './AdminPaymentsLedger';
import { AdminCourseFunnel } from './AdminCourseFunnel';
import { AdminMeetingsModule } from './AdminMeetingsModule';
import { AdminReviewsModule } from './AdminReviewsModule';
import { AdminSettingsModule } from './AdminSettingsModule';
import { AdminSupportQueriesModule } from './AdminSupportQueriesModule';
import { StudentDossierDrawer } from './StudentDossierDrawer';
import {
  AdminVaultOverview,
  UserAccount,
  UserReportSession,
  VAULT_UPDATED_EVENT,
  userVaultStore,
} from '../../services/userVaultStore';
import {
  clearVerifiedAdminPasscode,
  verifyAdminPasscode,
} from '../../services/adminActionsClient';

function buildRemoteVaultOverview(
  bundle: Awaited<ReturnType<typeof telemetryStore.getAdminSyncBundle>>,
  fallback: AdminVaultOverview
): AdminVaultOverview {
  if (!bundle) return fallback;
  const users: UserAccount[] = bundle.registered_users.map((row) => ({
    id: String(row.id || ''),
    fullName: String(row.full_name || 'Student'),
    username: String(row.username || ''),
    phone: String(row.mobile || ''),
    email: String(row.email || ''),
    createdAt: String(row.created_at || new Date().toISOString()),
  })).filter((user) => user.id);
  const rowsBySession = new Map<string, Record<string, unknown>>();
  for (const row of [...bundle.user_vaults, ...bundle.sessions, ...bundle.sv_sessions]) {
    const id = String(row.session_id || '');
    if (id) rowsBySession.set(id, { ...(rowsBySession.get(id) || {}), ...row });
  }
  const sessions: UserReportSession[] = Array.from(rowsBySession.values()).map((row) => {
    const payload = row.payload && typeof row.payload === 'object'
      ? row.payload as Partial<UserReportSession>
      : {};
    const userId = String(row.user_id || row.vault_user_id || payload.userId || '');
    const paymentStatus = String(row.payment_status || '').toLowerCase();
    const isPaid = paymentStatus === 'verified' || paymentStatus === 'approved';
    const mode = row.mode === 'idea' || payload.mode === 'idea' ? 'idea' : 'career';
    return {
      ...payload,
      id: String(row.session_id || payload.id || ''),
      userId,
      mode,
      title: String(row.student_name || payload.title || 'Saved report'),
      status: isPaid ? 'completed' : 'free_preview',
      isPaid,
      amountPaidPkr: isPaid ? Number(row.amount_paid_pkr || 99) : 0,
      transactionId: typeof row.tid === 'string' ? row.tid : payload.transactionId || null,
      paymentMethod: payload.paymentMethod || null,
      paidAt: isPaid ? String(row.updated_at || '') : null,
      answers: payload.answers || {},
      ideaAnswers: payload.ideaAnswers || {},
      messages: payload.messages || [],
      currentQuestionIndex: payload.currentQuestionIndex || 0,
      completedTasks: payload.completedTasks || {},
      voucherCode: payload.voucherCode || '',
      paymentVerificationStatus: isPaid ? 'APPROVED' : payload.paymentVerificationStatus,
      reportStatus: row.report_status === 'ready' ? 'ready_locked' : payload.reportStatus || 'pending',
      dualIntelligenceReport:
        (row.report_json as UserReportSession['dualIntelligenceReport']) ||
        (row.dual_intelligence_report as UserReportSession['dualIntelligenceReport']) ||
        payload.dualIntelligenceReport ||
        null,
      createdAt: String(row.created_at || payload.createdAt || new Date().toISOString()),
      updatedAt: String(row.updated_at || payload.updatedAt || new Date().toISOString()),
    } as UserReportSession;
  });
  const userRows = users.map((user) => {
    const userSessions = sessions.filter((session) =>
      session.userId === user.id || (user.phone && session.userId === user.phone)
    );
    const career = userSessions.filter((session) => session.mode === 'career');
    const ideas = userSessions.filter((session) => session.mode === 'idea');
    const careerPaid = career.filter((session) => session.isPaid).length;
    const ideaPaid = ideas.filter((session) => session.isPaid).length;
    return {
      user,
      sessions: userSessions,
      careerTotalCount: career.length,
      careerPaidCount: careerPaid,
      ideaTotalCount: ideas.length,
      ideaPaidCount: ideaPaid,
      totalPaidCount: careerPaid + ideaPaid,
      totalSpentPkr: userSessions.reduce(
        (sum, session) => sum + (session.isPaid ? session.amountPaidPkr : 0),
        0
      ),
    };
  });
  const paidSessions = sessions.filter((session) => session.isPaid);
  return {
    totalUsers: users.length,
    totalPaidCareer: paidSessions.filter((session) => session.mode === 'career').length,
    totalPaidIdea: paidSessions.filter((session) => session.mode === 'idea').length,
    totalPaidReports: paidSessions.length,
    totalRevenuePkr: paidSessions.reduce((sum, session) => sum + session.amountPaidPkr, 0),
    userRows,
    allSessions: sessions,
  };
}

function buildBundleStudents(
  bundle: Awaited<ReturnType<typeof telemetryStore.getAdminSyncBundle>>
): AdminStudentRecord[] {
  if (!bundle) return [];
  const students = [...bundle.sessions, ...bundle.sv_sessions].map((row) => {
    const payload = row.payload && typeof row.payload === 'object'
      ? row.payload as Partial<AdminStudentRecord>
      : {};
    const sessionId = String(row.session_id || payload.sessionId || '');
    const paymentStatus = String(row.payment_status || '').toLowerCase();
    const status: AdminStudentRecord['status'] =
      paymentStatus === 'verified' || paymentStatus === 'approved'
        ? 'Paid (PKR 99)'
        : paymentStatus === 'pending'
          ? 'Pending Verification'
          : 'In Progress';
    return {
      ...payload,
      sessionId,
      counselorMode: row.mode === 'idea' || payload.counselorMode === 'idea' ? 'idea' : 'career',
      name: String(row.student_name || payload.name || 'Student'),
      ageGroup: payload.ageGroup || '',
      city: String(row.city || payload.city || ''),
      education: String(row.education || payload.education || ''),
      device: String(row.device || payload.device || ''),
      deviceBrowser: payload.deviceBrowser || '',
      language: payload.language || 'roman',
      status,
      answers: payload.answers || {},
      ideaAnswers: payload.ideaAnswers || {},
      qaTranscript: payload.qaTranscript || [],
      recommendedSkill: payload.recommendedSkill || '',
      backupSkills: payload.backupSkills || [],
      voucherCode: payload.voucherCode || '',
      voucherCopied: payload.voucherCopied || false,
      voucherRedeemed: payload.voucherRedeemed || false,
      roadmapCompletionPercent: payload.roadmapCompletionPercent || 0,
      checkedTaskIds: payload.checkedTaskIds || [],
      courseClicks: payload.courseClicks || [],
      adminNotes: payload.adminNotes || '',
      createdAt: String(row.created_at || payload.createdAt || new Date().toISOString()),
      lastActiveAt: String(row.updated_at || payload.lastActiveAt || new Date().toISOString()),
      vaultUserId: String(row.user_id || payload.vaultUserId || ''),
      phoneWhatsApp: String(row.mobile || payload.phoneWhatsApp || ''),
      reportStatus: row.report_status === 'ready' ? 'Generated' : payload.reportStatus || 'Pending',
      isRealUser: true,
    } as AdminStudentRecord;
  }).filter((student) => student.sessionId);
  const bySessionId = new Map(students.map((student) => [student.sessionId, student]));
  for (const payment of bundle.payments) {
    const sessionId = String(payment.session_id || payment.tid || payment.id || '');
    if (!sessionId) continue;
    const statusValue = String(payment.payment_status || payment.status || '').toLowerCase();
    const paymentStatus: NonNullable<AdminStudentRecord['payment']>['status'] =
      statusValue === 'verified' || statusValue === 'approved'
        ? 'Verified'
        : statusValue === 'rejected' ? 'Rejected' : 'Pending Verification';
    const existing = bySessionId.get(sessionId);
    const base: AdminStudentRecord = existing || {
      sessionId,
      counselorMode: 'career',
      name: String(payment.user_name || 'Student'),
      ageGroup: '',
      city: '',
      education: '',
      device: '',
      deviceBrowser: '',
      language: 'roman',
      status: paymentStatus === 'Verified' ? 'Paid (PKR 99)' : 'Pending Verification',
      answers: {},
      qaTranscript: [],
      recommendedSkill: '',
      backupSkills: [],
      voucherCode: '',
      voucherCopied: false,
      voucherRedeemed: false,
      roadmapCompletionPercent: 0,
      checkedTaskIds: [],
      courseClicks: [],
      adminNotes: '',
      createdAt: String(payment.created_at || new Date().toISOString()),
      lastActiveAt: String(payment.created_at || new Date().toISOString()),
      isRealUser: true,
    };
    bySessionId.set(sessionId, {
      ...base,
      vaultUserId: String(payment.user_id || base.vaultUserId || ''),
      phoneWhatsApp: String(payment.mobile || payment.phone || base.phoneWhatsApp || ''),
      status: paymentStatus === 'Verified' ? 'Paid (PKR 99)' : base.status,
      payment: {
        id: String(payment.id || ''),
        mobile: String(payment.mobile || payment.phone || ''),
        transactionId: String(payment.tid || ''),
        method: String(payment.method || 'bank') as NonNullable<AdminStudentRecord['payment']>['method'],
        grossAmountPkr: Number(payment.amount_pkr || 99),
        gatewayFeePkr: 0,
        netAmountPkr: Number(payment.amount_pkr || 99),
        timestamp: String(payment.created_at || base.createdAt),
        status: paymentStatus,
        screenshotDataUrl: String(
          payment.receipt_url ||
          payment.proof_url ||
          payment.screenshot_preview ||
          ''
        ) || undefined,
        verificationStatus:
          paymentStatus === 'Verified'
            ? 'APPROVED'
            : paymentStatus === 'Rejected' ? 'REJECTED' : 'PENDING_MANUAL_REVIEW',
        senderAccountNameOrNumber: String(payment.mobile || payment.phone || ''),
      } as NonNullable<AdminStudentRecord['payment']> & {
        id: string;
        mobile: string;
      },
    });
  }
  for (const row of bundle.meetings) {
    const payload =
      row.payload && typeof row.payload === 'object'
        ? row.payload as Record<string, unknown>
        : {};
    const meetingPayload =
      payload.physicalMeeting && typeof payload.physicalMeeting === 'object'
        ? payload.physicalMeeting as Record<string, unknown>
        : payload;
    const field = (...keys: string[]) => {
      for (const key of keys) {
        const value = meetingPayload[key] ?? row[key];
        if (typeof value === 'string' && value) return value;
      }
      return '';
    };
    const sessionId = String(
      row.session_id ||
      meetingPayload.session_id ||
      meetingPayload.sessionId ||
      row.id ||
      ''
    );
    if (!sessionId) continue;
    let student = bySessionId.get(sessionId);
    if (!student) {
      student = {
        sessionId,
        counselorMode: 'career',
        name: field('student_name', 'studentName', 'name') || 'Student',
        ageGroup: '',
        city: field('city'),
        education: '',
        device: '',
        deviceBrowser: '',
        language: 'roman',
        status: 'In Progress',
        answers: {},
        qaTranscript: [],
        recommendedSkill: '',
        backupSkills: [],
        voucherCode: '',
        voucherCopied: false,
        voucherRedeemed: false,
        roadmapCompletionPercent: 0,
        checkedTaskIds: [],
        courseClicks: [],
        adminNotes: '',
        createdAt: field('booked_at', 'bookedAt', 'created_at') || new Date().toISOString(),
        lastActiveAt: field('booked_at', 'bookedAt', 'created_at') || new Date().toISOString(),
        isRealUser: true,
      };
      bySessionId.set(sessionId, student);
    }
    const rawStatus = field('status');
    const status =
      rawStatus === 'Confirmed' || rawStatus === 'Completed'
        ? rawStatus
        : 'Pending';
    const rawType = field('meeting_type', 'meetingType', 'type');
    const rawPlatform = field('meeting_platform', 'meetingPlatform');
    student.physicalMeeting = {
      bookingId: field('booking_id', 'bookingId') || `MEET-${sessionId.slice(-6)}`,
      studentName: field('student_name', 'studentName', 'name') || student.name,
      email: field('email') || undefined,
      phoneWhatsApp:
        field('phone_whatsapp', 'phoneWhatsApp', 'mobile') ||
        student.phoneWhatsApp ||
        '',
      city: field('city') || student.city || undefined,
      meetingType: rawType === 'online' ? 'online' : 'physical',
      meetingPlatform:
        rawPlatform === 'zoom'
          ? 'zoom'
          : rawPlatform === 'google_meet' || rawPlatform === 'google-meet'
            ? 'google_meet'
            : 'in_person',
      date: field('date', 'meeting_date'),
      timeSlot: field('time_slot', 'timeSlot'),
      campus: field('campus', 'location'),
      bringingParents:
        meetingPayload.bringing_parents === true ||
        meetingPayload.bringingParents === true ||
        row.bringing_parents === true,
      recommendedSkill:
        field('recommended_skill', 'recommendedSkill') ||
        student.recommendedSkill,
      status,
      bookedAt: field('booked_at', 'bookedAt', 'created_at') || student.createdAt,
    };
  }
  return Array.from(bySessionId.values());
}

interface SuperAdminDashboardProps {
  onLogoutToPublic: () => void;
  onConfigUpdated: (config: CounselorConfig) => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  onLogoutToPublic,
  onConfigUpdated,
}) => {
  const [activeModule, setActiveModule] = useState<AdminModuleId>('overview');
  const [students, setStudents] = useState<AdminStudentRecord[]>([]);
  const [logs, setLogs] = useState<TelemetryActivityLog[]>([]);
  const [supportQueries, setSupportQueries] = useState<SupportQueryRecord[]>([]);
  const [config, setConfig] = useState<CounselorConfig>(DEFAULT_COUNSELOR_CONFIG);
  const [globalSearch, setGlobalSearch] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('sv_admin_sidebar_collapsed_v1') === '1';
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      window.localStorage.setItem(
        'sv_admin_sidebar_collapsed_v1',
        sidebarCollapsed ? '1' : '0'
      );
    } catch {
      /* ignore storage errors */
    }
  }, [sidebarCollapsed]);
  const [inspectedStudent, setInspectedStudent] =
    useState<AdminStudentRecord | null>(null);
  const [vaultOverview, setVaultOverview] = useState<AdminVaultOverview>(() =>
    userVaultStore.getAdminVaultOverview()
  );
  const [dataScope, setDataScope] = useState<'all' | 'real'>('real');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [paymentAccounts, setPaymentAccounts] = useState<PaymentAccountRecord[]>(
    () => telemetryStore.getPaymentAccountsSync()
  );
  const [adminActionError, setAdminActionError] = useState<string | null>(null);
  const [pendingReauthAction, setPendingReauthAction] = useState<
    | { type: 'verify' | 'reject'; sessionId: string }
    | { type: 'resolve_support'; queryId: string; status: 'new' | 'resolved' }
    | null
  >(null);
  const [reauthPasscode, setReauthPasscode] = useState('');
  const [isReauthing, setIsReauthing] = useState(false);
  const [reauthError, setReauthError] = useState<string | null>(null);

  const handleAdminLogout = () => {
    clearVerifiedAdminPasscode();
    onLogoutToPublic();
  };

  const loadAll = useCallback(async () => {
    setIsRefreshing(true);
    const [nextStudents, nextLogs, nextConfig, nextQueries, syncBundle] = await Promise.all([
      telemetryStore.getStudents(),
      telemetryStore.getActivityLogs(),
      telemetryStore.getConfig(),
      telemetryStore.getSupportQueries(),
      telemetryStore.getAdminSyncBundle(),
    ]);
    if (syncBundle) {
      telemetryStore.mergeCloudPaymentAccounts(syncBundle.payment_accounts);
    }
    const bundleStudents = buildBundleStudents(syncBundle);
    const studentsById = new Map(
      nextStudents.map((student) => [student.sessionId, student])
    );
    for (const student of bundleStudents) {
      const localStudent = studentsById.get(student.sessionId);
      if (
        localStudent &&
        telemetryStore.isPaymentUpdateInFlight(
          student.sessionId,
          student.payment?.transactionId
        )
      ) {
        continue;
      }
      studentsById.set(student.sessionId, student);
    }
    const mergedStudents = Array.from(studentsById.values());
    setStudents((current) => {
      const mergedById = new Map(
        mergedStudents.map((student) => [student.sessionId, student])
      );
      for (const previous of current) {
        const remote = mergedById.get(previous.sessionId);
        const isLocalDecision =
          previous.payment?.verificationStatus === 'APPROVED' ||
          previous.payment?.verificationStatus === 'REJECTED';
        const remoteIsPending =
          remote?.payment?.verificationStatus === 'PENDING_MANUAL_REVIEW';
        if (
          remote &&
          isLocalDecision &&
          remoteIsPending &&
          (previous.lastActiveAt || '') >= (remote.lastActiveAt || '')
        ) {
          mergedById.set(previous.sessionId, previous);
        }
      }
      return Array.from(mergedById.values());
    });
    setLogs(nextLogs);
    setConfig(nextConfig);
    setSupportQueries(nextQueries);
    setPaymentAccounts(telemetryStore.getPaymentAccountsSync());
    setVaultOverview(
      buildRemoteVaultOverview(syncBundle, userVaultStore.getAdminVaultOverview())
    );
    setInspectedStudent((previous) => {
      if (!previous) return null;
      const refreshed =
        mergedStudents.find((s) => s.sessionId === previous.sessionId) || null;
      const previousHasDecision =
        previous.payment?.verificationStatus === 'APPROVED' ||
        previous.payment?.verificationStatus === 'REJECTED';
      if (
        refreshed?.payment?.verificationStatus === 'PENDING_MANUAL_REVIEW' &&
        previousHasDecision &&
        (previous.lastActiveAt || '') >= (refreshed.lastActiveAt || '')
      ) {
        return previous;
      }
      return refreshed;
    });
    window.setTimeout(() => setIsRefreshing(false), 250);
  }, []);

  useEffect(() => {
    void loadAll();
    const handleStorage = () => {
      void loadAll();
    };
    const handleAccountsUpdated = () => {
      setPaymentAccounts(telemetryStore.getPaymentAccountsSync());
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener(VAULT_UPDATED_EVENT, handleStorage);
    window.addEventListener(PAYMENT_ACCOUNTS_UPDATED_EVENT, handleAccountsUpdated);
    const interval = window.setInterval(() => {
      void loadAll();
    }, 5000);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener(VAULT_UPDATED_EVENT, handleStorage);
      window.removeEventListener(
        PAYMENT_ACCOUNTS_UPDATED_EVENT,
        handleAccountsUpdated
      );
      window.clearInterval(interval);
    };
  }, [loadAll]);

  const handleExportMasterCsv = () => {
    const rows = [
      [
        'Session ID',
        'Student Name',
        'Age Group',
        'City',
        'Education',
        'Device',
        'Status',
        'Recommended Skill',
        'VIP Voucher',
        'Voucher Redeemed',
        'Roadmap %',
        'Transaction ID',
        'Net PKR',
        'Last Active',
      ],
      ...students.map((s) => [
        s.sessionId,
        s.name,
        s.ageGroup,
        s.city,
        s.education,
        s.device,
        s.status,
        s.recommendedSkill,
        s.voucherCode,
        s.voucherRedeemed ? 'Yes' : 'No',
        `${s.roadmapCompletionPercent}%`,
        s.payment?.transactionId || 'N/A',
        s.payment ? String(s.payment.netAmountPkr) : '0',
        s.lastActiveAt,
      ]),
    ];
    downloadCsvFile(`smart-vision-admin-report-${Date.now()}.csv`, rows);
  };

  const handleToggleVoucherRedeemed = async (sessionId: string) => {
    const next = await telemetryStore.toggleVoucherRedeemed(sessionId);
    setStudents(next);
    setInspectedStudent((prev) =>
      prev ? next.find((s) => s.sessionId === prev.sessionId) || null : null
    );
  };

  const handleSaveAdminNote = async (sessionId: string, note: string) => {
    const next = await telemetryStore.addAdminNote(sessionId, note);
    setStudents(next);
    setInspectedStudent((prev) =>
      prev ? next.find((s) => s.sessionId === prev.sessionId) || null : null
    );
  };

  const handleDeleteStudent = async (sessionId: string) => {
    const next = await telemetryStore.deleteStudentRecord(sessionId);
    setStudents(next);
    setInspectedStudent(null);
  };

  const handleClearLogs = async () => {
    const next = await telemetryStore.clearActivityLogs();
    setLogs(next);
  };

  const handleSaveConfig = async (nextConfig: CounselorConfig) => {
    await telemetryStore.saveConfig(nextConfig);
    setConfig(nextConfig);
    onConfigUpdated(nextConfig);
  };

  const handleUpdateMeetingStatus = async (
    sessionId: string,
    status: MeetingStatus
  ) => {
    const next = await telemetryStore.updateMeetingStatus(sessionId, status);
    setStudents(next);
    setInspectedStudent((prev) =>
      prev ? next.find((s) => s.sessionId === prev.sessionId) || null : null
    );
  };

  const handleVerifyPayment = async (
    sessionId: string,
    identifiers?: {
      paymentId?: string;
      tid?: string;
      userId?: string;
      mobile?: string;
    }
  ) => {
    setAdminActionError(null);
    const res = await telemetryStore.adminVerifyPayment(sessionId, identifiers);
    if (!res.ok) {
      if (res.requiresReauth) {
        setPendingReauthAction({ type: 'verify', sessionId });
        setReauthError(null);
        return;
      }
      setAdminActionError(res.error || 'Failed to verify payment.');
      return;
    }
    const updateApprovedStudent = (student: AdminStudentRecord): AdminStudentRecord =>
      student.sessionId !== sessionId
        ? student
        : {
            ...student,
            status: 'Paid (PKR 99)',
            payment: {
              ...student.payment,
              transactionId: student.payment?.transactionId ?? '',
              method: student.payment?.method ?? 'jazzcash',
              grossAmountPkr: student.payment?.grossAmountPkr ?? 99,
              gatewayFeePkr: student.payment?.gatewayFeePkr ?? 0,
              netAmountPkr: student.payment?.netAmountPkr ?? 99,
              timestamp: student.payment?.timestamp ?? student.lastActiveAt,
              status: 'Verified' as const,
              verificationStatus: 'APPROVED' as const,
            },
          };
    setStudents((current) => current.map(updateApprovedStudent));
    setVaultOverview(userVaultStore.getAdminVaultOverview());
    setInspectedStudent((previous) =>
      previous?.sessionId === sessionId
        ? updateApprovedStudent(previous)
        : previous
    );
    await loadAll();
  };

  const handleRejectPayment = async (sessionId: string) => {
    setAdminActionError(null);
    const res = await telemetryStore.adminRejectPayment(sessionId);
    if (!res.ok) {
      if (res.requiresReauth) {
        setPendingReauthAction({ type: 'reject', sessionId });
        setReauthError(null);
        return;
      }
      setAdminActionError(res.error || 'Failed to reject payment.');
      return;
    }
    await loadAll();
  };

  const handleResolveSupportQuery = async (
    queryId: string,
    status: 'new' | 'resolved' = 'resolved'
  ) => {
    setAdminActionError(null);
    const res = await telemetryStore.resolveSupportQuery(queryId, status);
    if (!res.ok) {
      if (res.requiresReauth) {
        setPendingReauthAction({ type: 'resolve_support', queryId, status });
        setReauthError(null);
        return;
      }
      setAdminActionError(res.error || 'Failed to update support query.');
      return;
    }
    setSupportQueries(res.queries);
  };

  const handleConfirmReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = reauthPasscode.trim();
    if (!cleaned || isReauthing || !pendingReauthAction) return;
    setIsReauthing(true);
    setReauthError(null);
    const authRes = await verifyAdminPasscode(cleaned);
    setIsReauthing(false);
    if (!authRes.ok) {
      setReauthError(authRes.error || 'Invalid admin passcode.');
      return;
    }
    const pending = pendingReauthAction;
    setReauthPasscode('');
    setPendingReauthAction(null);
    if (pending.type === 'verify') {
      await handleVerifyPayment(pending.sessionId);
    } else if (pending.type === 'reject') {
      await handleRejectPayment(pending.sessionId);
    } else if (pending.type === 'resolve_support') {
      await handleResolveSupportQuery(pending.queryId, pending.status);
    }
  };

  const handleAddPaymentAccount = (input: {
    walletName: string;
    accountTitle: string;
    accountNumber: string;
    qrCodeDataUrl?: string;
    isActive?: boolean;
  }) => {
    const next = telemetryStore.addPaymentAccount(input);
    setPaymentAccounts(next);
  };

  const handleUpdatePaymentAccount = (
    id: string,
    patch: Partial<
      Pick<
        PaymentAccountRecord,
        'walletName' | 'accountTitle' | 'accountNumber' | 'qrCodeDataUrl' | 'isActive'
      >
    >
  ) => {
    const next = telemetryStore.updatePaymentAccount(id, patch);
    setPaymentAccounts(next);
  };

  const handleTogglePaymentAccount = (id: string) => {
    const next = telemetryStore.togglePaymentAccountActive(id);
    setPaymentAccounts(next);
  };

  const handleDeletePaymentAccount = (id: string) => {
    const next = telemetryStore.deletePaymentAccount(id);
    setPaymentAccounts(next);
  };

  const handleSaveReportDraft = async (
    sessionId: string,
    params: {
      content: string;
      viabilityScore?: number;
      customCoachingNotes?: string;
      generatedByAi?: boolean;
    }
  ) => {
    const next = await telemetryStore.saveAdminReportDraft(sessionId, params);
    setStudents(next);
    setInspectedStudent((prev) =>
      prev ? next.find((s) => s.sessionId === prev.sessionId) || null : null
    );
  };

  const handlePublishReportToVault = async (
    sessionId: string,
    params: {
      content: string;
      viabilityScore?: number;
      customCoachingNotes?: string;
      generatedByAi?: boolean;
    }
  ) => {
    const res = await telemetryStore.publishAdminReportToVault(sessionId, params);
    setStudents(res.students);
    setVaultOverview(userVaultStore.getAdminVaultOverview());
    setInspectedStudent((prev) =>
      prev
        ? res.students.find((s) => s.sessionId === prev.sessionId) || null
        : null
    );
    return res.vaultLinked;
  };

  const handleApproveReleaseNow = async (sessionId: string) => {
    const res = await telemetryStore.approveAndReleaseReportNow(sessionId);
    setStudents(res.students);
    setVaultOverview(userVaultStore.getAdminVaultOverview());
    setInspectedStudent((prev) =>
      prev
        ? res.students.find((s) => s.sessionId === prev.sessionId) || null
        : null
    );
  };

  const unreadSupportCount = supportQueries.filter(
    (q) => q.status === 'new'
  ).length;

  const navItems: {
    id: AdminModuleId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount?: number;
  }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Registered Users & Vaults', icon: Users },
    { id: 'students', label: 'Students & Q&A', icon: Users },
    { id: 'ideas', label: 'Submitted Ideas & Founders', icon: Lightbulb },
    { id: 'activity', label: 'Activity Logs', icon: Activity },
    { id: 'payments', label: 'Payments & Accounts', icon: CreditCard },
    { id: 'courses', label: 'Course Funnel', icon: GraduationCap },
    { id: 'meetings', label: 'Physical & Online Meetings', icon: Calendar },
    {
      id: 'support',
      label: 'Help & Support Queries',
      icon: LifeBuoy,
      badgeCount: unreadSupportCount,
    },
    { id: 'reviews', label: 'Reviews Manager', icon: Star },
    { id: 'settings', label: 'Settings & APIs', icon: Settings },
  ];

  const renderSidebarContent = (collapsed: boolean) => (
    <div className="flex h-full min-h-0 flex-col">
      {/* Brand + collapse controls */}
      <div
        className={`flex shrink-0 items-center gap-2 px-3 py-4 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        {collapsed ? (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            title="Expand menu"
            aria-label="Expand menu"
            className="relative inline-flex"
          >
            <img
              src="/smart-vision-logo.png"
              alt="Smart Vision AI"
              className="h-9 w-9 shrink-0 rounded-full border border-[#818CF8]/40 object-cover shadow-[0_0_14px_rgba(99,102,241,0.35)]"
            />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0C0B14] bg-[#818CF8]" />
          </button>
        ) : (
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative inline-flex">
              <img
                src="/smart-vision-logo.png"
                alt="Smart Vision AI"
                className="h-10 w-10 shrink-0 rounded-full border border-[#818CF8]/40 object-cover shadow-[0_0_16px_rgba(99,102,241,0.32)]"
              />
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[#0C0B14] bg-[#818CF8]" />
            </span>
            <div className="min-w-0">
              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.22em] text-[#A5B4FC]">
                Command Center
              </p>
              <h1 className="truncate font-display text-sm font-extrabold text-white">
                Smart Vision AI
              </h1>
            </div>
          </div>
        )}

        {!collapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(true)}
            title="Collapse to icons"
            aria-label="Collapse menu to icons"
            className="hidden rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-white/[0.06] hover:text-white lg:inline-flex"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="rounded-lg p-1.5 text-[#94A3B8] hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="sv-divider mx-3" />

      {/* Scrollable navigation */}
      <nav className="sv-admin-scroll mt-2 min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeModule === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveModule(item.id);
                setMobileMenuOpen(false);
              }}
              data-active={active}
              title={collapsed ? item.label : undefined}
              aria-label={collapsed ? item.label : undefined}
              aria-pressed={active}
              className={`sv-admin-nav-item whitespace-nowrap ${
                collapsed ? 'justify-center' : 'justify-between'
              }`}
            >
              <span
                className={`flex min-w-0 items-center truncate ${
                  collapsed ? 'justify-center' : 'gap-3'
                }`}
              >
                <Icon className="sv-nav-glyph h-4 w-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed &&
                typeof item.badgeCount === 'number' &&
                item.badgeCount > 0 && (
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold ${
                      active
                        ? 'bg-[#050508] text-[#C7D2FE]'
                        : 'bg-[#818CF8] text-[#050508]'
                    }`}
                  >
                    {item.badgeCount}
                  </span>
                )}
              {collapsed &&
                typeof item.badgeCount === 'number' &&
                item.badgeCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-[#818CF8]" />
                )}
            </button>
          );
        })}
      </nav>

      {/* Pinned footer — always reachable */}
      <div className="shrink-0 border-t border-white/[0.08] p-2.5">
        <button
          type="button"
          onClick={handleAdminLogout}
          title={collapsed ? 'Logout & Exit to Website' : undefined}
          aria-label="Logout & Exit to Website"
          className={`btn-prestige no-border-anim flex w-full items-center rounded-xl py-2.5 text-xs font-semibold transition-colors ${
            collapsed ? 'justify-center px-0' : 'gap-2.5 px-3.5'
          }`}
        >
          <LogOut className="h-4 w-4 shrink-0 text-[#C7D2FE]" />
          {!collapsed && (
            <span className="text-left leading-tight">
              Logout &amp; Exit to Website
            </span>
          )}
        </button>
      </div>
    </div>
  );

  const inspectedLogs = inspectedStudent
    ? logs.filter((l) => l.sessionId === inspectedStudent.sessionId)
    : [];

  const realStudentsCount = students.filter((s) => s.isRealUser).length;
  const scopedStudents =
    dataScope === 'real' ? students.filter((s) => s.isRealUser) : students;
  const scopedSessionIds = new Set(scopedStudents.map((s) => s.sessionId));
  const scopedLogs =
    dataScope === 'real'
      ? logs.filter((l) => scopedSessionIds.has(l.sessionId))
      : logs;

  const activeNavItem = navItems.find((item) => item.id === activeModule);

  return (
    <div className="bg-obsidian-grid min-h-screen flex text-[#E2E8F0]">
      {/* Desktop Left Sidebar (260px) */}
      <aside
        className={`sticky top-0 hidden h-screen shrink-0 overflow-hidden border-r border-white/[0.08] bg-[#0C0B14]/95 backdrop-blur-xl transition-[width] duration-300 ease-out lg:block ${
          sidebarCollapsed ? 'w-[74px]' : 'w-[260px]'
        }`}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 left-1/2 h-56 w-56 -translate-x-1/2 rounded-full bg-[#818CF8]/10 blur-[90px]"
        />
        <div className="relative h-full">
          {renderSidebarContent(sidebarCollapsed)}
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <aside className="h-full w-[280px] max-w-[84vw] border-r border-white/[0.1] bg-[#0C0B14] shadow-2xl">
            {renderSidebarContent(false)}
          </aside>
          <button
            type="button"
            aria-label="Close menu"
            className="flex-1 bg-[#050508]/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Admin Header */}
        <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#08070E]/85 px-4 py-3 backdrop-blur-xl sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open admin menu"
                className="rounded-lg border border-white/[0.1] bg-[#0C0B14] p-2 text-white lg:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>

              <div className="hidden flex-col leading-tight md:flex">
                <span className="sv-kicker text-[9px]">Command Center</span>
                <span className="font-display text-sm font-bold text-white">
                  {activeNavItem?.label ?? 'Overview'}
                </span>
              </div>
              <div className="hidden h-8 w-px bg-white/10 md:block" />

              <div className="relative w-44 sm:w-72">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#8b93a7]" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Live search students, cities, logs..."
                  className="h-9 w-full rounded-xl border border-white/[0.1] bg-[#0C0B14] pl-9 pr-3 text-xs text-white placeholder-[#64748b] transition-colors focus:border-[#818CF8] focus:outline-none focus:ring-2 focus:ring-[#818CF8]/20"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Real Users Only vs All Data Toggle Pill */}
              <div
                role="group"
                aria-label="Data scope filter"
                className="inline-flex items-center rounded-xl border border-white/[0.12] bg-[#0C0B14] p-0.5 text-[11px] font-bold"
              >
                <button
                  type="button"
                  onClick={() => setDataScope('real')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap ${
                    dataScope === 'real'
                      ? 'bg-[#818CF8] text-[#050508]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      dataScope === 'real' ? 'bg-[#050508]' : 'bg-[#818CF8]'
                    }`}
                  />
                  <span>Real Users Only ({realStudentsCount})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setDataScope('all')}
                  className={`rounded-lg px-2.5 py-1.5 transition-colors whitespace-nowrap ${
                    dataScope === 'all'
                      ? 'bg-gradient-to-r from-[#C7D2FE] via-[#818CF8] to-[#6366F1] text-[#050508]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  All Data ({students.length})
                </button>
              </div>

              {/* Live Telemetry Active Badge */}
              <div className="hidden xl:inline-flex items-center gap-2 rounded-lg border border-[#818CF8]/35 bg-[#818CF8]/10 px-3 py-1.5 text-[11px] font-semibold text-[#A5B4FC]">
                <span className="h-2 w-2 rounded-full bg-[#818CF8] animate-pulse" />
                <span>Live Telemetry Active</span>
              </div>

              <button
                type="button"
                onClick={() => void loadAll()}
                className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 text-[#C7D2FE] ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                />
                <span className="hidden sm:inline">Refresh Data</span>
              </button>

              <button
                type="button"
                onClick={handleExportMasterCsv}
                className="amber-cta no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV Report</span>
              </button>
            </div>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {adminActionError && (
            <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-rose-500/45 bg-rose-500/12 px-4 py-3 text-xs font-semibold text-rose-200">
              <span>{adminActionError}</span>
              <button
                type="button"
                onClick={() => setAdminActionError(null)}
                className="rounded-lg px-2 py-1 text-[11px] text-rose-100 hover:bg-rose-500/20"
              >
                Dismiss
              </button>
            </div>
          )}
          {activeModule === 'overview' && (
            <AdminOverview
              students={scopedStudents}
              logs={scopedLogs}
              vaultOverview={vaultOverview}
              feePkr={config.consultationFeePkr}
              onInspectStudent={setInspectedStudent}
              onOpenUsersModule={() => setActiveModule('users')}
            />
          )}

          {activeModule === 'users' && (
            <AdminUsersVaultModule
              vaultOverview={vaultOverview}
              globalSearch={globalSearch}
              feePkr={config.consultationFeePkr}
            />
          )}

          {activeModule === 'students' && (
            <AdminStudentsModule
              students={scopedStudents}
              globalSearch={globalSearch}
              onInspectStudent={setInspectedStudent}
              onApproveReleaseNow={(id) => void handleApproveReleaseNow(id)}
            />
          )}

          {activeModule === 'ideas' && (
            <AdminIdeasModule
              students={scopedStudents}
              globalSearch={globalSearch}
              onInspectStudent={setInspectedStudent}
              onApproveReleaseNow={(id) => void handleApproveReleaseNow(id)}
            />
          )}

          {activeModule === 'activity' && (
            <AdminActivityLogs
              logs={scopedLogs}
              students={scopedStudents}
              globalSearch={globalSearch}
              onClearLogs={() => void handleClearLogs()}
              onInspectStudent={setInspectedStudent}
            />
          )}

          {activeModule === 'payments' && (
            <AdminPaymentsLedger
              students={scopedStudents}
              paymentAccounts={paymentAccounts}
              onInspectStudent={setInspectedStudent}
              onVerifyPayment={(id, identifiers) =>
                void handleVerifyPayment(id, identifiers)
              }
              onRejectPayment={(id) => void handleRejectPayment(id)}
              onAddPaymentAccount={handleAddPaymentAccount}
              onUpdatePaymentAccount={handleUpdatePaymentAccount}
              onTogglePaymentAccount={handleTogglePaymentAccount}
              onDeletePaymentAccount={handleDeletePaymentAccount}
            />
          )}

          {activeModule === 'courses' && (
            <AdminCourseFunnel
              students={scopedStudents}
              onToggleVoucherRedeemed={(id) => void handleToggleVoucherRedeemed(id)}
              onInspectStudent={setInspectedStudent}
            />
          )}

          {activeModule === 'meetings' && (
            <AdminMeetingsModule
              students={scopedStudents}
              globalSearch={globalSearch}
              onUpdateMeetingStatus={(id, status) =>
                void handleUpdateMeetingStatus(id, status)
              }
              onInspectStudent={setInspectedStudent}
            />
          )}

          {activeModule === 'support' && (
            <AdminSupportQueriesModule
              queries={supportQueries}
              globalSearch={globalSearch}
              onMarkResolved={(id) => handleResolveSupportQuery(id, 'resolved')}
              onReopenQuery={(id) => handleResolveSupportQuery(id, 'new')}
            />
          )}

          {activeModule === 'reviews' && (
            <AdminReviewsModule globalSearch={globalSearch} />
          )}

          {activeModule === 'settings' && (
            <AdminSettingsModule
              config={config}
              onSaveConfig={(next) => void handleSaveConfig(next)}
            />
          )}
        </main>
      </div>

      {/* Full Student A-to-Z Dossier Drawer */}
      <StudentDossierDrawer
        student={inspectedStudent}
        studentLogs={inspectedLogs}
        onClose={() => setInspectedStudent(null)}
        onToggleVoucherRedeemed={(id) => void handleToggleVoucherRedeemed(id)}
        onSaveAdminNote={(id, note) => void handleSaveAdminNote(id, note)}
        onDeleteStudent={(id) => void handleDeleteStudent(id)}
        onVerifyPayment={(id) => void handleVerifyPayment(id)}
        onRejectPayment={(id) => void handleRejectPayment(id)}
        onSaveReportDraft={handleSaveReportDraft}
        onPublishReportToVault={handlePublishReportToVault}
        onApproveReleaseNow={(id) => void handleApproveReleaseNow(id)}
      />

      {/* In-Memory Passcode Re-Verification Modal (triggered after tab reload if Supabase is active) */}
      {pendingReauthAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#050508]/80 px-4 backdrop-blur-sm">
          <form
            onSubmit={(e) => void handleConfirmReauth(e)}
            className="sv-surface-elevated beam-gold-black w-full max-w-md rounded-2xl p-6 shadow-2xl"
          >
            <div className="relative z-10 space-y-4">
              <div>
                <h2 className="font-display text-base font-extrabold text-white">
                  Verify Admin Passcode
                </h2>
                <p className="mt-1 text-xs text-[#94A3B8]">
                  For security, admin passcodes stay in memory only. Re-enter your passcode to{' '}
                  {pendingReauthAction.type === 'verify'
                    ? 'approve this payment'
                    : pendingReauthAction.type === 'reject'
                    ? 'reject this payment'
                    : 'update this support query'}{' '}
                  on Supabase.
                </p>
              </div>
              <input
                type="password"
                required
                autoFocus
                autoComplete="off"
                value={reauthPasscode}
                onChange={(e) => setReauthPasscode(e.target.value)}
                placeholder="Enter Admin Secret Passcode"
                className="h-10 w-full rounded-xl border border-white/[0.14] bg-[#050508] px-3 font-mono text-xs text-white placeholder-[#94A3B8]/50 focus:border-[#818CF8] focus:outline-none"
              />
              {reauthError && (
                <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                  {reauthError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPendingReauthAction(null);
                    setReauthPasscode('');
                    setReauthError(null);
                  }}
                  className="btn-prestige no-border-anim rounded-xl px-4 py-2 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isReauthing || !reauthPasscode.trim()}
                  className="amber-cta no-border-anim rounded-xl px-4 py-2 text-xs font-extrabold disabled:opacity-50"
                >
                  {isReauthing ? 'Verifying...' : 'Verify & Continue'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
