import {
  ChatMessage,
  CounselorMode,
  IdeaAnswers,
  Language,
  PaymentMethod,
  StudentAnswers,
} from './career';
import { DualLanguageIntelligenceReport } from './intelligenceReport';

export type TelemetryEventType =
  | 'SESSION_STARTED'
  | 'PAGE_VISITED'
  | 'ACCOUNT_SIGNED_UP'
  | 'ACCOUNT_LOGGED_IN'
  | 'REVIEW_SUBMITTED'
  | 'MODE_SELECTED'
  | 'LANGUAGE_TOGGLED'
  | 'CHAT_STARTED'
  | 'QUESTION_ANSWERED'
  | 'VOICE_MIC_USED'
  | 'PAYWALL_REACHED'
  | 'PAYMENT_METHOD_SELECTED'
  | 'PAYMENT_SUBMITTED'
  | 'PAYMENT_VERIFIED'
  | 'PAYMENT_REJECTED'
  | 'ROADMAP_GENERATED'
  | 'RESEARCH_STARTED'
  | 'VAULT_OPENED'
  | 'PDF_DOWNLOADED'
  | 'IDEA_SUBMITTED'
  | 'ROADMAP_TASK_CHECKED'
  | 'VOUCHER_COPIED'
  | 'COURSE_FUNNEL_CLICKED'
  | 'REPORT_EXPORTED'
  | 'MEETING_BOOKED'
  | 'POLL_CREATED'
  | 'DNA_CARD_SHARED'
  | 'DAILY_CHECKIN_COMPLETED'
  | 'REFERRAL_LINK_COPIED'
  | 'ACTION_KIT_COPIED';

export type InputMethod = 'Chip' | 'Typed' | 'Voice Mic';

export type LeadStatus =
  | 'In Progress'
  | 'Paywall Reached - Unpaid'
  | 'Pending Verification'
  | 'Paid (PKR 99)';

export type MeetingStatus = 'Pending' | 'Confirmed' | 'Completed';

export type ConsultationMeetingType = 'physical' | 'online';

export type ConsultationMeetingPlatform =
  | 'in_person'
  | 'google_meet'
  | 'zoom';

export interface PhysicalMeetingRecord {
  bookingId: string;
  studentName: string;
  email?: string;
  phoneWhatsApp: string;
  city?: string;
  meetingType?: ConsultationMeetingType;
  meetingPlatform?: ConsultationMeetingPlatform;
  date: string;
  timeSlot: string;
  campus: string;
  bringingParents: boolean;
  recommendedSkill: string;
  status: MeetingStatus;
  bookedAt: string;
}

export type SupportQueryStatus = 'new' | 'resolved';

export interface SupportQueryRecord {
  id: string;
  fullName: string;
  phone: string;
  email: string;
  message: string;
  status: SupportQueryStatus;
  createdAt: string;
}

export interface QuestionAnswerRecord {
  questionNumber: number;
  questionId: keyof StudentAnswers | keyof IdeaAnswers;
  questionCode?: string;
  subQuestionId?: string;
  questionText: string;
  answerText: string;
  selectedKey?: string;
  hiddenBackendValue?: string;
  inputMethod: InputMethod;
  responseTimeSeconds?: number;
  timestamp: string;
}

export interface CourseClickRecord {
  action: 'Syllabus Viewed' | 'Enroll Clicked' | 'WhatsApp Advisor';
  courseName: string;
  timestamp: string;
}

export type ManualPaymentVerificationStatus =
  | 'PENDING_MANUAL_REVIEW'
  | 'APPROVED'
  | 'REJECTED';

export interface PaymentAccountRecord {
  id: string;
  walletName: string;
  accountTitle: string;
  accountNumber: string;
  qrCodeDataUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransactionRecord {
  transactionId: string;
  method: PaymentMethod;
  grossAmountPkr: number;
  gatewayFeePkr: number;
  netAmountPkr: number;
  timestamp: string;
  status: 'Verified' | 'Pending Verification' | 'Rejected';
  accountId?: string;
  walletName?: string;
  accountTitle?: string;
  recipientNumber?: string;
  senderAccountNameOrNumber?: string;
  screenshotDataUrl?: string;
  screenshotHash?: string;
  verificationStatus?: ManualPaymentVerificationStatus;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface IdeaAnalysisRecord {
  ideaTitle: string;
  ideaCategory: string;
  ideaDescription: string;
  budgetTier: string;
  viabilityScore: number;
  pivotNeeded: boolean;
  pivotSummary: string;
}

export interface ViralTelemetryRecord {
  pollsCreated: number;
  dnaCardsShared: number;
  dailyCheckinsCount: number;
  referralCode: string;
  referredCount: number;
  actionKitCopiedCount: number;
}

export type AdminReportStatus = 'Pending' | 'Generated' | 'Published to Vault';

export interface AdminGeneratedReport {
  content: string;
  viabilityScore?: number;
  customCoachingNotes?: string;
  generatedByAi: boolean;
  generatedAt?: string;
  publishedToVaultAt?: string;
  updatedAt: string;
}

export interface SupabaseSyncConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  enabled: boolean;
  lastSyncedAt?: string;
  lastTestStatus?: 'untested' | 'connected' | 'error';
  lastTestMessage?: string;
}

export interface LivePaymentAccountSettings {
  paymentMethod: string;
  accountTitle: string;
  accountNumber: string;
  updatedAt: string;
}

export interface AdminStudentRecord {
  sessionId: string;
  counselorMode: CounselorMode;
  name: string;
  ageGroup: string;
  city: string;
  education: string;
  device: string;
  deviceBrowser: string;
  language: Language;
  status: LeadStatus;
  answers: StudentAnswers;
  career_answers_27?: StudentAnswers['career_answers_27'];
  ideaAnswers?: IdeaAnswers;
  ideaAnalysis?: IdeaAnalysisRecord;
  viralTelemetry?: ViralTelemetryRecord;
  qaTranscript: QuestionAnswerRecord[];
  chatTranscript?: ChatMessage[];
  recommendedSkill: string;
  backupSkills: string[];
  voucherCode: string;
  voucherCopied: boolean;
  voucherRedeemed: boolean;
  roadmapCompletionPercent: number;
  checkedTaskIds: string[];
  courseClicks: CourseClickRecord[];
  payment?: PaymentTransactionRecord;
  lastPaymentMethodSelected?: PaymentMethod;
  physicalMeeting?: PhysicalMeetingRecord;
  adminNotes: string;
  createdAt: string;
  lastActiveAt: string;
  isLiveSession?: boolean;
  isRealUser?: boolean;
  vaultUserId?: string;
  vaultSessionId?: string;
  phoneWhatsApp?: string;
  reportStatus?: AdminReportStatus;
  isPublished?: boolean;
  approvedAt?: string;
  adminGeneratedReport?: AdminGeneratedReport;
  reportAuditStartedAt?: number | null;
  reportUnlockAt?: number | null;
  reportApprovedEarly?: boolean;
  dualIntelligenceReport?: DualLanguageIntelligenceReport | null;
}

export interface TelemetryActivityLog {
  id: string;
  sessionId: string;
  studentName: string;
  eventType: TelemetryEventType;
  description: string;
  devicePlatform: string;
  timestamp: string;
}

export interface CounselorConfig {
  consultationFeePkr: number;
  vipDiscountPkr: number;
  whatsappAdvisorNumber: string;
  paywallTriggerAfterQuestion: 0 | 3 | 4 | 5;
  customQuestions: {
    number: number;
    id: keyof StudentAnswers;
    romanPrompt: string;
    enPrompt: string;
  }[];
}

export type AdminModuleId =
  | 'overview'
  | 'users'
  | 'students'
  | 'ideas'
  | 'activity'
  | 'payments'
  | 'courses'
  | 'meetings'
  | 'support'
  | 'reviews'
  | 'settings';

