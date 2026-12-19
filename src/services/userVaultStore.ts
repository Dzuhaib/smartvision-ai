import {
  ChatMessage,
  CounselorMode,
  IdeaAnswers,
  Language,
  PaymentMethod,
  SelectedDealContext,
  StudentAnswers,
} from '../types/career';
import {
  extractFirstName,
  generateCareerRecommendations,
  generateUniqueVoucherCode,
} from '../data/careerData';
import { generateIdeaBlueprint } from '../data/ideaData';
import {
  CareerEightModuleLangContent,
  DualLanguageIntelligenceReport,
} from '../types/intelligenceReport';
import { ManualPaymentVerificationStatus } from '../types/telemetry';
import {
  sanitizeEmailInput,
  sanitizeNameInput,
  sanitizePhoneInput,
  sanitizeTextInput,
  sanitizeUsernameInput,
} from '../utils/inputSanitizer';
import type {
  DeterministicPsychometricDossier,
  FullCareerDiagnosticReport,
} from '../career-agent';
import { getDynamicSupabaseClient } from './adminActionsClient';

export interface PersistedCareerDiagnosticBundle {
  dossier: DeterministicPsychometricDossier;
  fullReportRomanUrdu: FullCareerDiagnosticReport;
  fullReportEnglish: FullCareerDiagnosticReport;
  reportRomanUrdu?: CareerEightModuleLangContent;
  reportEnglish?: CareerEightModuleLangContent;
  usedLiveApi?: boolean;
  generationSource?: 'live_3_agent_ai' | 'deterministic_fallback';
  generationError?: string;
  generatedAt: string;
}

export const TEN_MINUTES_MS = 10 * 60 * 1000;

export type ReportSessionStatus =
  | 'free_preview'
  | 'in_progress_paid'
  | 'completed';

export interface UserAccount {
  id: string;
  fullName: string;
  city?: string;
  username: string; // normalized lowercase, unique, alphanumeric (letters + numbers)
  phone: string; // normalized 11-digit Pakistani format: "03XXXXXXXXX", unique
  email: string; // normalized lowercase email or "" if omitted, unique when non-empty
  createdAt: string;
}

export interface AdminPublishedVaultReport {
  content: string;
  viabilityScore?: number;
  customCoachingNotes?: string;
  publishedAt: string;
  updatedAt: string;
  mode: CounselorMode;
}

export interface UserReportSession {
  id: string;
  userId: string;
  mode: CounselorMode;
  title: string;
  status: ReportSessionStatus;
  isPaid: boolean;
  amountPaidPkr: number;
  transactionId: string | null;
  paymentMethod: PaymentMethod | null;
  paidAt: string | null;
  answers: StudentAnswers;
  ideaAnswers: IdeaAnswers;
  messages: ChatMessage[];
  currentQuestionIndex: number;
  completedTasks: Record<string, boolean>;
  voucherCode: string;
  selectedDealContext?: SelectedDealContext | null;
  adminPublishedReport?: AdminPublishedVaultReport;
  reportAuditStartedAt?: number | null;
  assessmentSubmittedAt?: string | null;
  reportUnlockAt?: number | null;
  reportApprovedEarly?: boolean;
  reportStatus?: string;
  reportJsonReady?: boolean;
  isPublished?: boolean;
  approvedAt?: string | null;
  dualIntelligenceReport?: DualLanguageIntelligenceReport | null;
  careerDiagnosticBundle?: PersistedCareerDiagnosticBundle | null;
  paymentVerificationStatus?: ManualPaymentVerificationStatus;
  walletName?: string | null;
  senderAccountNameOrNumber?: string | null;
  screenshotDataUrl?: string | null;
  screenshotHash?: string | null;
  paymentRejectionReason?: string | null;
  deletedByUser?: boolean;
  createdAt: string;
  updatedAt: string;
}

function reportTimestamp(value: number | string | null | undefined): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') return Date.parse(value);
  return Number.NaN;
}

export function isAssessmentSubmitted(session: UserReportSession): boolean {
  if (session.mode === 'idea') {
    return Object.keys(session.ideaAnswers?.ideaDetails || {}).length >= 25;
  }
  if (session.assessmentSubmittedAt) return true;
  const answers27 = session.answers?.career_answers_27 || {};
  return Object.keys(answers27).filter((key) => /^Q(?:0[1-9]|1\d|2[0-7])$/i.test(key)).length >= 27;
}

export function getDeepResearchRemainingMs(
  session: UserReportSession,
  now = Date.now()
): number {
  const submittedAt =
    reportTimestamp(session.assessmentSubmittedAt) ||
    reportTimestamp(session.reportAuditStartedAt);
  return Number.isFinite(submittedAt)
    ? Math.max(0, submittedAt + TEN_MINUTES_MS - now)
    : TEN_MINUTES_MS;
}

export function hasDeepResearchCompleted(
  session: UserReportSession,
  now = Date.now()
): boolean {
  return getDeepResearchRemainingMs(session, now) === 0;
}

export function isReportDataReady(session: UserReportSession): boolean {
  const status = String(session.reportStatus || '').toLowerCase();
  const report = session.dualIntelligenceReport || session.careerDiagnosticBundle ||
    session.adminPublishedReport?.content;
  return (
    session.reportJsonReady === true &&
    (status === 'ready_locked' || status === 'ready' || status === 'published') &&
    Boolean(report && typeof report === 'object' && Object.keys(report).length > 0)
  );
}

export function isPaymentVerified(
  session: Pick<UserReportSession, 'isPaid' | 'paymentVerificationStatus'>
): boolean {
  const status = String(session.paymentVerificationStatus || '').toLowerCase();
  return (
    session.isPaid === true ||
    ['verified', 'approved', 'paid'].includes(status)
  );
}

export function mergeStickyPaymentState(
  existing: UserReportSession | undefined,
  incoming: UserReportSession
): UserReportSession {
  if (!existing || !isPaymentVerified(existing)) return incoming;
  return {
    ...existing,
    ...incoming,
    isPaid: true,
    paymentVerificationStatus: 'APPROVED',
  };
}

export function isReportUnlockEligible(
  session: UserReportSession | null | undefined,
  now = Date.now()
): boolean {
  if (!session || !isAssessmentSubmitted(session)) return false;
  return (
    isPaymentVerified(session) &&
    (session.reportApprovedEarly === true || hasDeepResearchCompleted(session, now)) &&
    isReportDataReady(session)
  );
}

export interface AdminUserVaultRow {
  user: UserAccount;
  sessions: UserReportSession[];
  careerTotalCount: number;
  careerPaidCount: number;
  ideaTotalCount: number;
  ideaPaidCount: number;
  totalPaidCount: number;
  totalSpentPkr: number;
}

export interface AdminVaultOverview {
  totalUsers: number;
  totalPaidCareer: number;
  totalPaidIdea: number;
  totalPaidReports: number;
  totalRevenuePkr: number;
  userRows: AdminUserVaultRow[];
  allSessions: UserReportSession[];
}

const USERS_KEY = 'sv_vault_users_v1';
const SESSIONS_KEY = 'sv_vault_sessions_v1';
const AUTH_SESSION_KEY = 'sv_vault_auth_user_v1';
export const USED_TIDS_KEY = 'sv_used_tids';
export const USED_SCREENSHOT_HASHES_KEY = 'sv_used_screenshot_hashes';
export const USED_RECEIPT_SIGNATURES_KEY = 'sv_used_receipt_signatures';

export const VAULT_UPDATED_EVENT = 'sv_vault_updated';
let legacyPasswordMigration: Promise<void> | null = null;

export function normalizeTransactionId(rawTid: string): string {
  return String(rawTid || '').trim().toUpperCase().replace(/\s+/g, '');
}

function readStringArrayKey(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((v): v is string => typeof v === 'string')
      : [];
  } catch {
    return [];
  }
}

function appendUniqueStringKey(key: string, value: string): void {
  if (typeof window === 'undefined' || !value) return;
  try {
    const current = readStringArrayKey(key);
    if (!current.includes(value)) {
      window.localStorage.setItem(key, JSON.stringify([...current, value]));
    }
  } catch {
    // ignore storage quota errors
  }
}

function emitVaultUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(VAULT_UPDATED_EVENT));
  }
}

const DUMMY_PHONES = new Set([
  '03000000000',
  '03111111111',
  '03222222222',
  '03333333333',
  '03444444444',
  '03123456789',
  '03012345678',
  '03987654321',
]);

const FAKE_EMAIL_DOMAINS = new Set(['example.com', 'test.com', 'fake.com']);

export function normalizePhoneCandidate(raw: string): string {
  let cleaned = raw.trim().replace(/[\s\-()]/g, '');
  if (cleaned.startsWith('+92')) {
    cleaned = `0${cleaned.slice(3)}`;
  } else if (cleaned.startsWith('92') && cleaned.length === 12) {
    cleaned = `0${cleaned.slice(2)}`;
  }
  return cleaned;
}

export function validatePakistaniPhone(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizePhoneCandidate(raw);
  if (!/^03[0-9]{9}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error:
        'Please enter a valid 11-digit Pakistani mobile number (03XXXXXXXXX).',
    };
  }

  if (
    DUMMY_PHONES.has(normalized) ||
    /^(03)(\d)\2{8}$/.test(normalized) ||
    /^03\d(\d)\1{7}$/.test(normalized)
  ) {
    return {
      valid: false,
      normalized,
      error:
        'Please enter your real active 11-digit mobile number (dummy numbers are not allowed).',
    };
  }

  return { valid: true, normalized };
}

export function validateOptionalEmail(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = raw.trim().toLowerCase();
  if (!normalized) {
    return { valid: true, normalized: '' };
  }

  if (!/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(normalized)) {
    return {
      valid: false,
      normalized,
      error: 'Please enter a valid email address (or leave it blank).',
    };
  }

  const domain = normalized.split('@')[1] || '';
  if (
    FAKE_EMAIL_DOMAINS.has(domain) ||
    Array.from(FAKE_EMAIL_DOMAINS).some((fake) => domain.endsWith(`.${fake}`))
  ) {
    return {
      valid: false,
      normalized,
      error: 'Please use a real email address (example/test/fake domains are not allowed).',
    };
  }

  return { valid: true, normalized };
}

export function validateAlphanumericUsername(raw: string): {
  valid: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = raw.trim().toLowerCase();
  if (
    normalized.length < 4 ||
    normalized.length > 20 ||
    !/^[a-z0-9_]+$/.test(normalized) ||
    !/[a-z]/.test(normalized) ||
    !/[0-9]/.test(normalized)
  ) {
    return {
      valid: false,
      normalized,
      error:
        'Must be 4–20 characters mixing both letters and numbers (e.g. ali99)',
    };
  }

  return { valid: true, normalized };
}

function fallbackHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 =
    Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^
    Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 =
    Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^
    Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0))
    .toString(16)
    .padStart(16, '0');
}

async function legacyHashPassword(
  password: string,
  salt: string
): Promise<string> {
  const material = `sv_v1:${salt}:${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(material);
      const digest = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return fallbackHash(material);
    }
  }
  return fallbackHash(material);
}

async function hashPassword(password: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure password hashing is unavailable in this browser.');
  }
  const digest = await globalThis.crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(password)
  );
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

interface StoredRawUser extends Partial<UserAccount> {
  identifier?: string;
  displayContact?: string;
  contactType?: 'email' | 'phone';
  passwordSalt?: string;
  passwordHash?: string;
  password?: string;
}

function migrateUserRecord(raw: StoredRawUser): UserAccount {
  const legacyId = typeof raw.identifier === 'string' ? raw.identifier.trim() : '';
  const isLegacyEmail = raw.contactType === 'email' || legacyId.includes('@');

  let phone = typeof raw.phone === 'string' ? raw.phone.trim() : '';
  if (!phone && !isLegacyEmail && legacyId) {
    phone = normalizePhoneCandidate(legacyId);
  }

  let email = typeof raw.email === 'string' ? raw.email.trim().toLowerCase() : '';
  if (!email && isLegacyEmail && legacyId) {
    email = legacyId.toLowerCase();
  }

  const username =
    typeof raw.username === 'string' ? raw.username.trim().toLowerCase() : '';

  return {
    id:
      typeof raw.id === 'string' && raw.id
        ? raw.id
        : `usr_legacy_${Math.random().toString(36).slice(2, 8)}`,
    fullName:
      typeof raw.fullName === 'string' && raw.fullName.trim()
        ? raw.fullName.trim()
        : 'Student',
    city: typeof raw.city === 'string' ? raw.city.trim() : '',
    username,
    phone,
    email,
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt
        ? raw.createdAt
        : new Date().toISOString(),
  };
}

function readRawUsersSync(): StoredRawUser[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(USERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredRawUser[]) : [];
  } catch {
    return [];
  }
}

function readUsersSync(): UserAccount[] {
  return readRawUsersSync().map(migrateUserRecord);
}

function writeUsersSync(users: (UserAccount | StoredRawUser)[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
  } catch {
    // ignore quota errors
  }
}

async function migrateStoredPlaintextPasswords(): Promise<void> {
  const rawUsers = readRawUsersSync();
  let changed = false;
  const migrated: StoredRawUser[] = [];
  for (const raw of rawUsers) {
    if (typeof raw.password !== 'string' || !raw.password) {
      migrated.push(raw);
      continue;
    }
    try {
      const passwordHash = raw.passwordHash || await hashPassword(raw.password);
      const cleaned = { ...raw, passwordHash };
      delete cleaned.password;
      delete cleaned.passwordSalt;
      migrated.push(cleaned);
      changed = true;
    } catch (err) {
      console.error('[UserVault] Legacy password migration failed:', err);
      migrated.push(raw);
    }
  }
  if (changed) writeUsersSync(migrated);
}

export function checkUsernameAvailability(raw: string): {
  valid: boolean;
  available: boolean;
  normalized: string;
  status: 'empty' | 'invalid' | 'taken' | 'available';
  message: string;
} {
  if (!raw.trim()) {
    return {
      valid: false,
      available: false,
      normalized: '',
      status: 'empty',
      message: '',
    };
  }

  const check = validateAlphanumericUsername(raw);
  if (!check.valid) {
    return {
      valid: false,
      available: false,
      normalized: check.normalized,
      status: 'invalid',
      message:
        check.error ||
        'Must be 4–20 characters mixing both letters and numbers (e.g. ali99)',
    };
  }

  const exists = readUsersSync().some(
    (acc) => acc.username && acc.username.toLowerCase() === check.normalized
  );

  if (exists) {
    return {
      valid: true,
      available: false,
      normalized: check.normalized,
      status: 'taken',
      message: 'âœ— Username already taken — please choose another',
    };
  }

  return {
    valid: true,
    available: true,
    normalized: check.normalized,
    status: 'available',
    message: 'âœ“ Username available',
  };
}

function readSessionsSync(): UserReportSession[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as UserReportSession[]).map((session) =>
      session.isPaid &&
      String(session.paymentVerificationStatus || '').toUpperCase() ===
        'PENDING_MANUAL_REVIEW'
        ? { ...session, isPaid: false, paidAt: null }
        : session
    );
  } catch {
    return [];
  }
}

function writeSessionsSync(sessions: UserReportSession[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // ignore quota errors
  }
}

export function deriveReportTitle(
  mode: CounselorMode,
  answers: StudentAnswers,
  ideaAnswers: IdeaAnswers,
  language: Language = 'roman'
): string {
  if (mode === 'idea') {
    const summary =
      ideaAnswers.coreBusinessIdea?.trim() || ideaAnswers.ideaSummary?.trim();
    if (summary) {
      return summary.length > 56 ? `${summary.slice(0, 56)}…` : summary;
    }
    if (ideaAnswers.ideaCategory) {
      return `${ideaAnswers.ideaCategory} Venture Blueprint`;
    }
    const name = extractFirstName(
      ideaAnswers.founderIdentity || ideaAnswers.nameAndAge
    );
    return name && name !== 'Dost'
      ? `${name}'s Venture Blueprint`
      : language === 'roman'
      ? 'Naya Idea Verification'
      : 'New Idea Verification';
  }

  if (answers.interest || answers.device || answers.education) {
    const tracks = generateCareerRecommendations(answers, language);
    if (tracks[0]?.title) {
      return tracks[0].title;
    }
  }
  const name = extractFirstName(answers.nameAndAge);
  return name && name !== 'Dost'
    ? `${name}'s Career Roadmap`
    : language === 'roman'
    ? 'Naya Career Checkup'
    : 'New Career Checkup';
}

export function buildReportSummarySubtitle(
  session: UserReportSession,
  language: Language = 'roman'
): string {
  if (session.mode === 'idea') {
    const dualScore = session.dualIntelligenceReport?.ideaReport?.english.module1.scorePercent;
    if (
      session.ideaAnswers.coreBusinessIdea ||
      session.ideaAnswers.ideaSummary ||
      session.ideaAnswers.ideaCategory
    ) {
      const bp = generateIdeaBlueprint(session.ideaAnswers, language);
      const score = dualScore ?? bp.viabilityScore;
      return `Venture Audit Â· ${score}% Viability Score`;
    }
    const answered = Object.keys(session.ideaAnswers.ideaDetails || {}).length;
    return `${Math.min(answered || session.currentQuestionIndex + 1, 25)}/25 Signals Â· Idea Validator`;
  }
  const city = session.answers.city || 'Pakistan';
  const device = session.answers.device || 'Pending Device';
  return `Career Discovery Â· ${city} Â· ${device}`;
}

export const userVaultStore = {
  getCurrentUser(): UserAccount | null {
    if (typeof window === 'undefined') return null;
    if (!legacyPasswordMigration) {
      legacyPasswordMigration = migrateStoredPlaintextPasswords();
    }
    try {
      const raw = window.localStorage.getItem(AUTH_SESSION_KEY);
      if (!raw) return null;
      const { userId } = JSON.parse(raw) as { userId: string };
      if (!userId) return null;
      return readUsersSync().find((u) => u.id === userId) || null;
    } catch {
      return null;
    }
  },

  getPasswordHashForUser(userId: string): string | null {
    const raw = readRawUsersSync().find(
      (entry) => migrateUserRecord(entry).id === userId
    );
    return typeof raw?.passwordHash === 'string' ? raw.passwordHash : null;
  },

  logoutUser(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(AUTH_SESSION_KEY);
    } catch {
      // ignore
    }
    emitVaultUpdated();
  },

  async registerUser(params: {
    fullName: string;
    city: string;
    phoneRaw: string;
    emailRaw?: string;
    usernameRaw: string;
    password: string;
  }): Promise<
    | { success: true; ok: true; user: UserAccount }
    | {
        success: false;
        ok: false;
        errorCode: 'INVALID_INPUT' | 'DUPLICATE_ACCOUNT';
        duplicateField?: 'username' | 'phone' | 'email';
        error: string;
        message: string;
      }
  > {
    const cleanName = sanitizeNameInput(params.fullName);
    const city = sanitizeTextInput(params.city, 80);
    if (cleanName.length < 2) {
      const msg = 'Please enter your full name (at least 2 characters).';
      return {
        success: false,
        ok: false,
        errorCode: 'INVALID_INPUT',
        error: msg,
        message: msg,
      };
    }
    if (!city) {
      const msg = 'Please enter your city.';
      return {
        success: false,
        ok: false,
        errorCode: 'INVALID_INPUT',
        error: msg,
        message: msg,
      };
    }

    const phoneRes = validatePakistaniPhone(sanitizePhoneInput(params.phoneRaw));
    if (!phoneRes.valid) {
      const msg =
        phoneRes.error ||
        'Please enter a valid 11-digit Pakistani mobile number (03XXXXXXXXX).';
      return {
        success: false,
        ok: false,
        errorCode: 'INVALID_INPUT',
        error: msg,
        message: msg,
      };
    }

    const emailRes = validateOptionalEmail(
      sanitizeEmailInput(params.emailRaw || '')
    );
    if (!emailRes.valid) {
      const msg = emailRes.error || 'Please enter a valid email address.';
      return {
        success: false,
        ok: false,
        errorCode: 'INVALID_INPUT',
        error: msg,
        message: msg,
      };
    }

    const usernameRes = validateAlphanumericUsername(
      sanitizeUsernameInput(params.usernameRaw)
    );
    if (!usernameRes.valid) {
      const msg =
        usernameRes.error ||
        'Must be 4–20 characters mixing both letters and numbers (e.g. ali99)';
      return {
        success: false,
        ok: false,
        errorCode: 'INVALID_INPUT',
        error: msg,
        message: msg,
      };
    }

    if (params.password.length < 6) {
      const msg = 'Password must be at least 6 characters long.';
      return {
        success: false,
        ok: false,
        errorCode: 'INVALID_INPUT',
        error: msg,
        message: msg,
      };
    }

    const existingUsers = readUsersSync();

    if (
      existingUsers.some(
        (acc) => acc.username && acc.username.toLowerCase() === usernameRes.normalized
      )
    ) {
      const msg =
        'This username is already in use. Please try a different username.';
      return {
        success: false,
        ok: false,
        errorCode: 'DUPLICATE_ACCOUNT',
        duplicateField: 'username',
        error: msg,
        message: msg,
      };
    }

    if (existingUsers.some((acc) => acc.phone === phoneRes.normalized)) {
      const msg =
        'An account with this 11-digit mobile number already exists. Please sign in.';
      return {
        success: false,
        ok: false,
        errorCode: 'DUPLICATE_ACCOUNT',
        duplicateField: 'phone',
        error: msg,
        message: msg,
      };
    }

    if (
      emailRes.normalized !== '' &&
      existingUsers.some(
        (acc) => acc.email && acc.email.toLowerCase() === emailRes.normalized
      )
    ) {
      const msg =
        'This email address is already registered. Please sign in.';
      return {
        success: false,
        ok: false,
        errorCode: 'DUPLICATE_ACCOUNT',
        duplicateField: 'email',
        error: msg,
        message: msg,
      };
    }

    let passwordHash: string;
    try {
      passwordHash = await hashPassword(params.password);
    } catch (err) {
      const msg = err instanceof Error
        ? err.message
        : 'Secure password hashing is unavailable in this browser.';
      return {
        success: false,
        ok: false,
        errorCode: 'INVALID_INPUT',
        error: msg,
        message: msg,
      };
    }

    let remoteId: string | null = null;
    const supabase = getDynamicSupabaseClient();
    if (supabase) {
      try {
        const sessionId = window.localStorage.getItem('sl_active_session_id') || '';
        const { data, error } = await supabase.functions.invoke<{
          ok?: boolean;
          error?: string;
          user?: { id?: string };
        }>('career-diagnostic-agent', {
          body: {
            mode: 'register_user',
            full_name: cleanName,
            city,
            username: usernameRes.normalized,
            mobile: phoneRes.normalized,
            email: emailRes.normalized,
            password_hash: passwordHash,
            session_id: sessionId,
          },
        });
        if (error || !data?.ok || !data.user?.id) {
          try {
            const { data: existingRows, error: lookupError } = await supabase
              .from('registered_users')
              .select('id,full_name,username,mobile,email,city,password_hash,created_at')
              .or(`mobile.eq.${phoneRes.normalized},username.eq.${usernameRes.normalized}`)
              .limit(1);
            if (!lookupError && Array.isArray(existingRows) && existingRows[0]?.id) {
              remoteId = String(existingRows[0].id);
            } else {
              const { data: upsertRows, error: upsertError } = await supabase
                .from('registered_users')
                .upsert({
                  full_name: cleanName,
                  city,
                  username: usernameRes.normalized,
                  mobile: phoneRes.normalized,
                  phone: phoneRes.normalized,
                  email: emailRes.normalized || null,
                  password_hash: passwordHash,
                  session_id: sessionId,
                }, { onConflict: 'mobile' })
                .select('id')
                .limit(1);
              if (upsertError || !upsertRows?.[0]?.id) {
                throw new Error(upsertError?.message || 'Direct account registration failed.');
              }
              remoteId = String(upsertRows[0].id);
            }
          } catch (directError) {
            console.error('[UserVault] Direct account registration fallback failed:', directError);
          }
        }
        remoteId = data?.user?.id ?? remoteId;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Account service is unavailable.';
        return {
          success: false,
          ok: false,
          errorCode: 'INVALID_INPUT',
          error: msg,
          message: msg,
        };
      }
    }

    const newUser: UserAccount = {
      id: remoteId || (globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : `usr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`),
      fullName: cleanName,
      username: usernameRes.normalized,
      phone: phoneRes.normalized,
      email: emailRes.normalized,
      city,
      createdAt: new Date().toISOString(),
    };

    const rawExisting = readRawUsersSync();
    writeUsersSync([{ ...newUser, passwordHash }, ...rawExisting]);
    if (supabase) {
      const sessionId = window.localStorage.getItem('sl_active_session_id') || '';
      if (sessionId) {
        void supabase.from('sessions').update({ user_id: newUser.id, mobile: newUser.phone }).eq('session_id', sessionId).then(() => undefined);
        void supabase.from('user_vaults').update({ user_id: newUser.id, mobile: newUser.phone }).eq('session_id', sessionId).then(() => undefined);
        void supabase.from('sv_sessions').update({ vault_user_id: newUser.id, mobile: newUser.phone }).eq('session_id', sessionId).then(() => undefined);
      }
    }
    try {
      window.localStorage.setItem(
        AUTH_SESSION_KEY,
        JSON.stringify({ userId: newUser.id })
      );
    } catch {
      // ignore
    }
    emitVaultUpdated();
    return { success: true, ok: true, user: newUser };
  },

  async loginUser(
    identifierRaw: string,
    passwordRaw: string
  ): Promise<
    | { success: true; ok: true; user: UserAccount }
    | { success: false; ok: false; error: string; message: string }
  > {
    if (!legacyPasswordMigration) {
      legacyPasswordMigration = migrateStoredPlaintextPasswords();
    }
    await legacyPasswordMigration;
    const sanitizedIdentifier = sanitizeTextInput(identifierRaw, 120);
    const normalizedId = sanitizedIdentifier.toLowerCase();
    const normalizedPhone = normalizePhoneCandidate(sanitizedIdentifier);

    if (!normalizedId || !passwordRaw) {
      const msg =
        'Please enter your username, 11-digit mobile number, or email and your password.';
      return { success: false, ok: false, error: msg, message: msg };
    }

    const rawUsers = readRawUsersSync();
    const supabase = getDynamicSupabaseClient();
    if (supabase) {
      try {
        const passwordHash = await hashPassword(passwordRaw);
        const { data, error } = await supabase.functions.invoke<{
          ok?: boolean;
          user?: {
            id?: string;
            fullName?: string;
            username?: string;
            phone?: string;
            email?: string;
            city?: string;
            createdAt?: string;
          };
        }>('career-diagnostic-agent', {
          body: {
            mode: 'authenticate_user',
            identifier: sanitizedIdentifier,
            password_hash: passwordHash,
          },
        });
        if (error) {
          console.error('[UserVault] Remote account login failed:', error.message);
        } else if (data?.ok && data.user?.id) {
          const user: UserAccount = {
            id: data.user.id,
            fullName: data.user.fullName || 'Student',
            username: data.user.username || '',
            phone: data.user.phone || '',
            email: data.user.email || '',
            city: data.user.city || '',
            createdAt: data.user.createdAt || new Date().toISOString(),
          };
          const oldAccount = rawUsers
            .map(migrateUserRecord)
            .find((account) =>
              account.id !== user.id &&
              (account.phone === user.phone ||
                account.username === user.username ||
                (user.email && account.email === user.email))
            );
          if (oldAccount) {
            writeSessionsSync(
              readSessionsSync().map((session) =>
                session.userId === oldAccount.id
                  ? { ...session, userId: user.id }
                  : session
              )
            );
          }
          const nextUsers = rawUsers.filter((raw) => {
            const existing = migrateUserRecord(raw);
            return existing.id !== oldAccount?.id && existing.id !== user.id;
          });
          writeUsersSync([{ ...user, passwordHash }, ...nextUsers]);
          window.localStorage.setItem(
            AUTH_SESSION_KEY,
            JSON.stringify({ userId: user.id })
          );
          emitVaultUpdated();
          return { success: true, ok: true, user };
        }
      } catch (err) {
        console.error('[UserVault] Remote account login unavailable:', err);
      }

      try {
        const passwordHash = await hashPassword(passwordRaw);
        const normalizedMobile = normalizePhoneCandidate(sanitizedIdentifier);
        const identifierValue = sanitizedIdentifier.toLowerCase();
        const query = /^\d+$/.test(normalizedMobile)
          ? supabase
              .from('registered_users')
              .select('id,full_name,username,mobile,email,city,password_hash,created_at')
              .eq('mobile', normalizedMobile)
          : identifierValue.includes('@')
            ? supabase
                .from('registered_users')
                .select('id,full_name,username,mobile,email,city,password_hash,created_at')
                .eq('email', identifierValue)
            : supabase
                .from('registered_users')
                .select('id,full_name,username,mobile,email,city,password_hash,created_at')
                .eq('username', identifierValue);
        const { data: directRows, error: directError } = await query.limit(1);
        const directUser = !directError && Array.isArray(directRows) ? directRows[0] : null;
        if (directUser?.id && directUser.password_hash === passwordHash) {
          const user: UserAccount = {
            id: String(directUser.id),
            fullName: String(directUser.full_name || 'Student'),
            username: String(directUser.username || ''),
            phone: String(directUser.mobile || normalizedMobile),
            email: String(directUser.email || ''),
            city: String(directUser.city || ''),
            createdAt: String(directUser.created_at || new Date().toISOString()),
          };
          writeUsersSync([{ ...user, passwordHash }, ...rawUsers]);
          window.localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify({ userId: user.id }));
          emitVaultUpdated();
          return { success: true, ok: true, user };
        }
      } catch (directError) {
        console.error('[UserVault] Direct account login fallback unavailable:', directError);
      }
    }

    const migratedUsers = rawUsers.map(migrateUserRecord);

    const matchedIndex = migratedUsers.findIndex(
      (acc) =>
        (acc.username !== '' && acc.username.toLowerCase() === normalizedId) ||
        (acc.phone !== '' &&
          (acc.phone === normalizedId || acc.phone === normalizedPhone)) ||
        (acc.email !== '' && acc.email.toLowerCase() === normalizedId)
    );

    if (matchedIndex === -1) {
      const msg =
        'No account found with this username, mobile number, or email.';
      return { success: false, ok: false, error: msg, message: msg };
    }

    const matchedUser = migratedUsers[matchedIndex];
    const matchedRaw = rawUsers[matchedIndex];

    let passwordValid = false;
    if (matchedRaw?.passwordHash && /^[a-f0-9]{64}$/i.test(matchedRaw.passwordHash)) {
      passwordValid = (await hashPassword(passwordRaw)) === matchedRaw.passwordHash;
    } else if (matchedRaw?.passwordHash && matchedRaw?.passwordSalt) {
      const attempted = await legacyHashPassword(
        passwordRaw,
        matchedRaw.passwordSalt
      );
      if (attempted === matchedRaw.passwordHash) {
        passwordValid = true;
        const passwordHash = await hashPassword(passwordRaw);
        const upgraded = rawUsers.map((entry, idx) => {
          if (idx !== matchedIndex) return entry;
          const cleaned = { ...matchedUser, passwordHash } as StoredRawUser;
          delete cleaned.password;
          delete cleaned.passwordSalt;
          return cleaned;
        });
        writeUsersSync(upgraded);
      }
    } else if (typeof matchedRaw?.password === 'string' && matchedRaw.password) {
      passwordValid = matchedRaw.password === passwordRaw;
      if (passwordValid) {
        const passwordHash = await hashPassword(passwordRaw);
        const cleaned = { ...matchedUser, passwordHash } as StoredRawUser;
        delete cleaned.password;
        delete cleaned.passwordSalt;
        writeUsersSync(rawUsers.map((entry, idx) =>
          idx === matchedIndex ? cleaned : entry
        ));
      }
    }

    if (!passwordValid) {
      const msg =
        'Incorrect password. Please check your password and try again.';
      return { success: false, ok: false, error: msg, message: msg };
    }

    try {
      window.localStorage.setItem(
        AUTH_SESSION_KEY,
        JSON.stringify({ userId: matchedUser.id })
      );
    } catch {
      // ignore
    }
    emitVaultUpdated();
    return { success: true, ok: true, user: matchedUser };
  },

  async changeUserPassword(
    userId: string,
    currentPassword: string,
    newPassword: string
  ): Promise<
    | { success: true; ok: true; user: UserAccount }
    | { success: false; ok: false; error: string; message: string }
  > {
    const rawUsers = readRawUsersSync();
    const migratedUsers = rawUsers.map(migrateUserRecord);
    const idx = migratedUsers.findIndex((u) => u.id === userId);

    if (idx === -1) {
      const msg = 'Account not found. Please sign in again.';
      return { success: false, ok: false, error: msg, message: msg };
    }

    const acc = migratedUsers[idx];
    const rawAcc = rawUsers[idx];

    let currentValid = false;
    if (rawAcc?.passwordHash && /^[a-f0-9]{64}$/i.test(rawAcc.passwordHash)) {
      currentValid = (await hashPassword(currentPassword)) === rawAcc.passwordHash;
    } else if (rawAcc?.passwordHash && rawAcc?.passwordSalt) {
      const attempted = await legacyHashPassword(
        currentPassword,
        rawAcc.passwordSalt
      );
      currentValid = attempted === rawAcc.passwordHash;
    } else if (typeof rawAcc?.password === 'string') {
      currentValid = rawAcc.password === currentPassword;
    }

    if (!currentValid) {
      const msg = 'Current password is incorrect.';
      return { success: false, ok: false, error: msg, message: msg };
    }

    if (newPassword.length < 6) {
      const msg = 'New password must be at least 6 characters long.';
      return { success: false, ok: false, error: msg, message: msg };
    }

    if (newPassword === currentPassword) {
      const msg =
        'New password must be different from your current password.';
      return { success: false, ok: false, error: msg, message: msg };
    }

    let passwordHash: string;
    try {
      passwordHash = await hashPassword(newPassword);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Secure password hashing is unavailable.';
      return { success: false, ok: false, error: msg, message: msg };
    }
    const supabase = getDynamicSupabaseClient();
    if (
      supabase &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId) &&
      rawAcc?.passwordHash &&
      /^[a-f0-9]{64}$/i.test(rawAcc.passwordHash)
    ) {
      try {
        const currentHash = await hashPassword(currentPassword);
        const { data, error } = await supabase.functions.invoke<{
          ok?: boolean;
          error?: string;
        }>('career-diagnostic-agent', {
          body: {
            mode: 'change_password',
            user_id: userId,
            current_password_hash: currentHash,
            new_password_hash: passwordHash,
          },
        });
        if (error || !data?.ok) {
          const msg = data?.error || error?.message || 'Account password could not be updated.';
          return { success: false, ok: false, error: msg, message: msg };
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Account password could not be updated.';
        return { success: false, ok: false, error: msg, message: msg };
      }
    }
    const updatedUser: UserAccount = { ...acc };

    const nextRawUsers = rawUsers.map((entry, index) =>
      index === idx ? { ...updatedUser, passwordHash } : entry
    );
    writeUsersSync(nextRawUsers);
    emitVaultUpdated();
    return { success: true, ok: true, user: updatedUser };
  },

  getUserSessions(userId: string): UserReportSession[] {
    return readSessionsSync()
      .filter((s) => s.userId === userId && !s.deletedByUser)
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  getUserPaidVaultSessions(userId: string): UserReportSession[] {
    return readSessionsSync()
      .filter(
        (s) =>
          s.userId === userId &&
          (s.isPaid === true || Boolean(s.paymentVerificationStatus)) &&
          !s.deletedByUser
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },

  getSessionById(userId: string, sessionId: string): UserReportSession | null {
    return (
      readSessionsSync().find(
        (s) => s.id === sessionId && s.userId === userId && !s.deletedByUser
      ) || null
    );
  },

  deleteUserVaultSession(sessionId: string, userId: string): boolean {
    const all = readSessionsSync();
    let found = false;
    const next = all.map((s) => {
      if (s.id === sessionId && s.userId === userId) {
        found = true;
        return {
          ...s,
          deletedByUser: true,
        };
      }
      return s;
    });
    if (!found) return false;
    writeSessionsSync(next);
    emitVaultUpdated();
    return true;
  },

  resetFreePreviewSession(params: {
    userId: string;
    sessionId: string;
    mode: CounselorMode;
    language: Language;
    initialMessages: ChatMessage[];
    selectedDealContext?: SelectedDealContext | null;
  }): UserReportSession | null {
    const all = readSessionsSync();
    const target = all.find(
      (s) =>
        s.id === params.sessionId &&
        s.userId === params.userId &&
        !s.isPaid &&
        !s.deletedByUser
    );
    if (!target) return null;

    const now = new Date().toISOString();
    const resetSession: UserReportSession = {
      ...target,
      mode: params.mode,
      title:
        params.mode === 'idea'
          ? params.language === 'roman'
            ? 'Naya Idea Verification'
            : 'New Idea Verification'
          : params.language === 'roman'
          ? 'Naya Career Checkup'
          : 'New Career Checkup',
      status: 'free_preview',
      answers: {},
      ideaAnswers: {},
      messages: params.initialMessages,
      currentQuestionIndex: 0,
      completedTasks: {},
      selectedDealContext: params.selectedDealContext ?? null,
      careerDiagnosticBundle: null,
      updatedAt: now,
    };

    const next = all.map((s) => (s.id === params.sessionId ? resetSession : s));
    writeSessionsSync(next);
    emitVaultUpdated();
    return resetSession;
  },

  createReportSession(params: {
    userId: string;
    mode: CounselorMode;
    language: Language;
    initialMessages: ChatMessage[];
    selectedDealContext?: SelectedDealContext | null;
  }): UserReportSession {
    const all = readSessionsSync();
    const existingEmpty = all.find(
      (s) =>
        s.userId === params.userId &&
        s.mode === params.mode &&
        s.status === 'free_preview' &&
        !s.isPaid &&
        !s.deletedByUser &&
        s.currentQuestionIndex === 0 &&
        Object.keys(s.answers || {}).length === 0 &&
        Object.keys(s.ideaAnswers || {}).length === 0
    );

    const now = new Date().toISOString();

    if (existingEmpty) {
      const reused: UserReportSession = {
        ...existingEmpty,
        messages: params.initialMessages,
        selectedDealContext:
          params.selectedDealContext !== undefined
            ? params.selectedDealContext
            : existingEmpty.selectedDealContext ?? null,
        updatedAt: now,
      };
      const updatedAll = all.map((s) =>
        s.id === existingEmpty.id ? reused : s
      );
      writeSessionsSync(updatedAll);
      emitVaultUpdated();
      return reused;
    }

    const usedVouchers = new Set(all.map((s) => s.voucherCode));
    const voucherCode = generateUniqueVoucherCode(usedVouchers);

    const session: UserReportSession = {
      id: `rep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      userId: params.userId,
      mode: params.mode,
      title:
        params.mode === 'idea'
          ? params.language === 'roman'
            ? 'Naya Idea Verification'
            : 'New Idea Verification'
          : params.language === 'roman'
          ? 'Naya Career Checkup'
          : 'New Career Checkup',
      status: 'free_preview',
      isPaid: false,
      amountPaidPkr: 0,
      transactionId: null,
      paymentMethod: null,
      paidAt: null,
      answers: {},
      ideaAnswers: {},
      messages: params.initialMessages,
      currentQuestionIndex: 0,
      completedTasks: {},
      voucherCode,
      selectedDealContext: params.selectedDealContext ?? null,
      deletedByUser: false,
      createdAt: now,
      updatedAt: now,
    };

    writeSessionsSync([session, ...all]);
    emitVaultUpdated();
    return session;
  },

  updateReportSession(
    userId: string,
    sessionId: string,
    patch: Partial<
      Pick<
        UserReportSession,
        | 'answers'
        | 'ideaAnswers'
        | 'messages'
        | 'currentQuestionIndex'
        | 'completedTasks'
        | 'status'
        | 'isPaid'
        | 'paymentVerificationStatus'
        | 'paidAt'
        | 'title'
        | 'selectedDealContext'
        | 'reportAuditStartedAt'
        | 'assessmentSubmittedAt'
        | 'reportUnlockAt'
        | 'reportApprovedEarly'
        | 'reportStatus'
        | 'reportJsonReady'
        | 'dualIntelligenceReport'
        | 'careerDiagnosticBundle'
      >
    >,
    language: Language = 'roman'
  ): UserReportSession | null {
    const all = readSessionsSync();
    let updated: UserReportSession | null = null;

    const next = all.map((s) => {
      if (s.id !== sessionId || s.userId !== userId) return s;

      // Tamper Lock: Completed reports only allow checklist progress, audit timer initialization, or intelligence report updates
      if (s.status === 'completed') {
        const hasAllowedCompletedPatch =
          patch.completedTasks !== undefined ||
          patch.isPaid !== undefined ||
          patch.paymentVerificationStatus !== undefined ||
          patch.paidAt !== undefined ||
          patch.dualIntelligenceReport !== undefined ||
          patch.careerDiagnosticBundle !== undefined ||
          patch.reportStatus !== undefined ||
          patch.reportJsonReady !== undefined ||
          patch.reportApprovedEarly !== undefined ||
          (patch.reportUnlockAt !== undefined && !s.reportUnlockAt) ||
          (patch.reportAuditStartedAt !== undefined && !s.reportAuditStartedAt);

        if (!hasAllowedCompletedPatch) {
          updated = s;
          return s;
        }
        updated = {
          ...s,
          ...(patch.completedTasks !== undefined
            ? { completedTasks: patch.completedTasks }
            : {}),
          ...(patch.isPaid !== undefined ? { isPaid: patch.isPaid } : {}),
          ...(patch.paymentVerificationStatus !== undefined
            ? { paymentVerificationStatus: patch.paymentVerificationStatus }
            : {}),
          ...(patch.paidAt !== undefined ? { paidAt: patch.paidAt } : {}),
          ...(patch.dualIntelligenceReport !== undefined
            ? { dualIntelligenceReport: patch.dualIntelligenceReport }
            : {}),
          ...(patch.careerDiagnosticBundle !== undefined
            ? { careerDiagnosticBundle: patch.careerDiagnosticBundle }
            : {}),
          ...(patch.reportStatus !== undefined
            ? { reportStatus: patch.reportStatus }
            : {}),
          ...(patch.reportJsonReady !== undefined
            ? { reportJsonReady: patch.reportJsonReady }
            : {}),
          ...(patch.reportApprovedEarly !== undefined
            ? { reportApprovedEarly: patch.reportApprovedEarly }
            : {}),
          ...(patch.reportAuditStartedAt !== undefined && !s.reportAuditStartedAt
            ? { reportAuditStartedAt: patch.reportAuditStartedAt }
            : {}),
          ...(patch.reportUnlockAt !== undefined && !s.reportUnlockAt
            ? { reportUnlockAt: patch.reportUnlockAt }
            : {}),
          updatedAt: new Date().toISOString(),
        };
        return updated;
      }

      const nextAnswers = patch.answers ?? s.answers;
      const nextIdeaAnswers = patch.ideaAnswers ?? s.ideaAnswers;
      const nextTitle =
        patch.title ??
        deriveReportTitle(s.mode, nextAnswers, nextIdeaAnswers, language);

      updated = {
        ...s,
        ...patch,
        answers: nextAnswers,
        ideaAnswers: nextIdeaAnswers,
        title: nextTitle,
        updatedAt: new Date().toISOString(),
      };
      return updated;
    });

    writeSessionsSync(next);
    emitVaultUpdated();
    return updated;
  },

  isTransactionIdUsed(rawTid: string): boolean {
    const normalized = normalizeTransactionId(rawTid);
    if (!normalized) return false;
    const permanentlyUsed = readStringArrayKey(USED_TIDS_KEY);
    if (permanentlyUsed.includes(normalized)) return true;
    const all = readSessionsSync();
    return all.some(
      (s) => s.transactionId && normalizeTransactionId(s.transactionId) === normalized
    );
  },

  recordUsedTid(rawTid: string): void {
    const normalized = normalizeTransactionId(rawTid);
    if (!normalized) return;
    appendUniqueStringKey(USED_TIDS_KEY, normalized);
  },

  isScreenshotHashUsed(rawHash: string): boolean {
    const normalized = String(rawHash || '').trim().toLowerCase();
    if (!normalized) return false;
    const permanentlyUsed = readStringArrayKey(USED_SCREENSHOT_HASHES_KEY);
    if (permanentlyUsed.includes(normalized)) return true;
    const all = readSessionsSync();
    return all.some(
      (s) => s.screenshotHash && s.screenshotHash.trim().toLowerCase() === normalized
    );
  },

  recordUsedScreenshotHash(rawHash: string): void {
    const normalized = String(rawHash || '').trim().toLowerCase();
    if (!normalized) return;
    appendUniqueStringKey(USED_SCREENSHOT_HASHES_KEY, normalized);
  },

  isReceiptSignatureUsed(fileName: string, fileSize: number): boolean {
    const sig = `${String(fileName || '').trim().toLowerCase()}__${Number(fileSize) || 0}`;
    if (!fileName || !fileSize) return false;
    return readStringArrayKey(USED_RECEIPT_SIGNATURES_KEY).includes(sig);
  },

  recordReceiptSignature(fileName: string, fileSize: number): void {
    const sig = `${String(fileName || '').trim().toLowerCase()}__${Number(fileSize) || 0}`;
    if (!fileName || !fileSize) return;
    appendUniqueStringKey(USED_RECEIPT_SIGNATURES_KEY, sig);
  },

  submitManualPaymentProof(params: {
    userId: string;
    sessionId: string;
    transactionId: string;
    method: PaymentMethod;
    walletName: string;
    senderAccountNameOrNumber: string;
    screenshotDataUrl: string;
    screenshotHash: string;
    amountPkr: number;
    screenshotFile?: File | null;
    language: Language;
  }):
    | { ok: true; session: UserReportSession }
    | { ok: false; message: string } {
    const cleanTid = normalizeTransactionId(params.transactionId);
    const cleanHash = String(params.screenshotHash || '').trim().toLowerCase();

    if (!/^[A-Z0-9]{10,14}$/.test(cleanTid)) {
      return {
        ok: false,
        message:
          params.language === 'roman'
            ? 'Sahih 10 se 14 digits/letters ka Transaction ID (TID) darj karein.'
            : 'Please enter a valid 10–14 character alphanumeric Transaction ID (TID).',
      };
    }

    if (this.isTransactionIdUsed(cleanTid)) {
      return {
        ok: false,
        message:
          'Yeh Transaction ID pehle hi istemal ho chuki hai — duplicate ya fake TID qabool nahi hai.',
      };
    }

    if (!cleanHash || this.isScreenshotHashUsed(cleanHash)) {
      return {
        ok: false,
        message:
          'Yeh Payment Screenshot pehle use ho chuka hai. Nayi payment ka asli screenshot upload karein.',
      };
    }

    const all = readSessionsSync();
    const target = all.find(
      (s) => s.id === params.sessionId && s.userId === params.userId
    );
    if (!target) {
      return {
        ok: false,
        message:
          params.language === 'roman'
            ? 'Session nahi mila — barah-e-karam dobara koshish karein.'
            : 'Report session not found — please try again.',
      };
    }

    // Permanently record TID & screenshot SHA-256 hash immediately upon submission
    this.recordUsedTid(cleanTid);
    this.recordUsedScreenshotHash(cleanHash);

    const now = new Date().toISOString();
    let updatedSession: UserReportSession = target;
    const next = all.map((s) => {
      if (s.id !== params.sessionId || s.userId !== params.userId) return s;
      updatedSession = {
        ...s,
        isPaid: false,
        amountPaidPkr: params.amountPkr,
        transactionId: cleanTid,
        paymentMethod: params.method,
        walletName: params.walletName,
        senderAccountNameOrNumber: params.senderAccountNameOrNumber.trim(),
        screenshotDataUrl: params.screenshotDataUrl,
        screenshotHash: cleanHash,
        paymentVerificationStatus: 'PENDING_MANUAL_REVIEW',
        paymentRejectionReason: null,
        paidAt: null,
        status: s.status === 'completed' ? 'completed' : 'in_progress_paid',
        updatedAt: now,
      };
      return updatedSession;
    });

    writeSessionsSync(next);
    emitVaultUpdated();
    return { ok: true, session: updatedSession };
  },

  verifyAndUnlockSession(params: {
    userId: string;
    sessionId: string;
    transactionId: string;
    method: PaymentMethod;
    amountPkr: number;
    screenshotFile?: File | null;
    language: Language;
  }):
    | { ok: true; session: UserReportSession }
    | { ok: false; message: string } {
    const cleanTid = normalizeTransactionId(params.transactionId);
    if (cleanTid.length < 5) {
      return {
        ok: false,
        message:
          params.language === 'roman'
            ? 'Barah-e-karam sahih Transaction ID (kam az kam 5 characters) darj karein.'
            : 'Please enter a valid Transaction ID (minimum 5 characters).',
      };
    }

    if (this.isTransactionIdUsed(cleanTid)) {
      return {
        ok: false,
        message:
          'Yeh Payment TID pehle use ho chuka hai. Barah-e-karam apna naya aur asli TID darj karein.',
      };
    }

    const all = readSessionsSync();
    const target = all.find(
      (s) => s.id === params.sessionId && s.userId === params.userId
    );
    if (!target) {
      return {
        ok: false,
        message:
          params.language === 'roman'
            ? 'Session nahi mila — barah-e-karam dobara koshish karein.'
            : 'Report session not found — please try again.',
      };
    }

    this.recordUsedTid(cleanTid);

    const now = new Date().toISOString();
    let unlockedSession: UserReportSession = target;
    const next = all.map((s) => {
      if (s.id !== params.sessionId || s.userId !== params.userId) return s;
      unlockedSession = {
        ...s,
        isPaid: true,
        amountPaidPkr: params.amountPkr,
        transactionId: cleanTid,
        paymentMethod: params.method,
        paymentVerificationStatus: 'APPROVED',
        paidAt: now,
        status: s.status === 'completed' ? 'completed' : 'in_progress_paid',
        updatedAt: now,
      };
      return unlockedSession;
    });

    writeSessionsSync(next);
    emitVaultUpdated();
    return { ok: true, session: unlockedSession };
  },

  generateUniqueTestTransactionId(): string {
    let candidate = '';
    do {
      const rand = Math.floor(100000 + Math.random() * 899999);
      candidate = `TID-SV-${rand}`;
    } while (this.isTransactionIdUsed(candidate));
    return candidate;
  },

  getAdminVaultOverview(): AdminVaultOverview {
    const users = readUsersSync().sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    const sessions = readSessionsSync().sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );

    const isSessionVerifiedPaid = (s: UserReportSession) =>
      s.isPaid &&
      s.paymentVerificationStatus !== 'PENDING_MANUAL_REVIEW' &&
      s.paymentVerificationStatus !== 'REJECTED';

    const userRows: AdminUserVaultRow[] = users.map((user) => {
      const userSessions = sessions.filter((s) => s.userId === user.id);
      const careerSessions = userSessions.filter((s) => s.mode === 'career');
      const ideaSessions = userSessions.filter((s) => s.mode === 'idea');
      const careerPaidCount = careerSessions.filter(isSessionVerifiedPaid).length;
      const ideaPaidCount = ideaSessions.filter(isSessionVerifiedPaid).length;
      const totalSpentPkr = userSessions.reduce(
        (sum, s) => sum + (isSessionVerifiedPaid(s) ? s.amountPaidPkr || 99 : 0),
        0
      );
      return {
        user,
        sessions: userSessions,
        careerTotalCount: careerSessions.length,
        careerPaidCount,
        ideaTotalCount: ideaSessions.length,
        ideaPaidCount,
        totalPaidCount: careerPaidCount + ideaPaidCount,
        totalSpentPkr,
      };
    });

    const paidSessions = sessions.filter(isSessionVerifiedPaid);
    const totalPaidCareer = paidSessions.filter((s) => s.mode === 'career').length;
    const totalPaidIdea = paidSessions.filter((s) => s.mode === 'idea').length;
    const totalRevenuePkr = paidSessions.reduce(
      (sum, s) => sum + (s.amountPaidPkr || 99),
      0
    );

    return {
      totalUsers: users.length,
      totalPaidCareer,
      totalPaidIdea,
      totalPaidReports: paidSessions.length,
      totalRevenuePkr,
      userRows,
      allSessions: sessions,
    };
  },

  getUserById(userId: string): UserAccount | null {
    return readUsersSync().find((u) => u.id === userId) || null;
  },

  findSessionById(sessionId: string): UserReportSession | null {
    return readSessionsSync().find((s) => s.id === sessionId) || null;
  },

  publishAdminReportToSession(params: {
    vaultSessionId?: string;
    vaultUserId?: string;
    transactionId?: string;
    mode: CounselorMode;
    content: string;
    viabilityScore?: number;
    customCoachingNotes?: string;
  }): UserReportSession | null {
    const all = readSessionsSync();
    const now = new Date().toISOString();
    let targetIndex = -1;

    if (params.vaultSessionId) {
      targetIndex = all.findIndex((s) => s.id === params.vaultSessionId);
    }
    if (targetIndex === -1 && params.transactionId) {
      const cleanTid = params.transactionId.trim().toUpperCase();
      targetIndex = all.findIndex(
        (s) => s.transactionId && s.transactionId.trim().toUpperCase() === cleanTid
      );
    }
    if (targetIndex === -1 && params.vaultUserId) {
      targetIndex = all.findIndex(
        (s) => s.userId === params.vaultUserId && s.mode === params.mode && !s.deletedByUser
      );
    }

    if (targetIndex === -1) return null;

    const existing = all[targetIndex];
    const updatedSession: UserReportSession = {
      ...existing,
      adminPublishedReport: {
        content: params.content,
        ...(params.viabilityScore !== undefined
          ? { viabilityScore: params.viabilityScore }
          : {}),
        ...(params.customCoachingNotes
          ? { customCoachingNotes: params.customCoachingNotes }
          : {}),
        publishedAt: existing.adminPublishedReport?.publishedAt || now,
        updatedAt: now,
        mode: existing.mode,
      },
      updatedAt: now,
    };

    const next = [...all];
    next[targetIndex] = updatedSession;
    writeSessionsSync(next);
    emitVaultUpdated();
    return updatedSession;
  },

  adminSetSessionPaymentState(params: {
    vaultSessionId?: string;
    vaultUserId?: string;
    transactionId?: string;
    mode?: CounselorMode;
    verified: boolean;
    method?: PaymentMethod;
    amountPkr?: number;
    verificationStatus?: ManualPaymentVerificationStatus;
    rejectionReason?: string;
  }): UserReportSession | null {
    const all = readSessionsSync();
    const now = new Date().toISOString();
    let targetIndex = -1;

    if (params.vaultSessionId) {
      targetIndex = all.findIndex((s) => s.id === params.vaultSessionId);
    }
    if (targetIndex === -1 && params.transactionId) {
      const cleanTid = normalizeTransactionId(params.transactionId);
      targetIndex = all.findIndex(
        (s) => s.transactionId && normalizeTransactionId(s.transactionId) === cleanTid
      );
    }
    if (targetIndex === -1 && params.vaultUserId) {
      targetIndex = all.findIndex(
        (s) =>
          s.userId === params.vaultUserId &&
          (!params.mode || s.mode === params.mode) &&
          !s.deletedByUser
      );
    }

    if (targetIndex === -1) return null;

    const existing = all[targetIndex];
    const updatedSession: UserReportSession = params.verified
      ? {
          ...existing,
          isPaid: true,
          amountPaidPkr: params.amountPkr || existing.amountPaidPkr || 99,
          paymentMethod: params.method || existing.paymentMethod || 'jazzcash',
          transactionId:
            existing.transactionId ||
            params.transactionId ||
            `ADM-VER-${Date.now().toString(36).toUpperCase()}`,
          paymentVerificationStatus: params.verificationStatus || 'APPROVED',
          approvedAt: now,
          reportApprovedEarly: false,
          paymentRejectionReason: null,
          paidAt: existing.paidAt || now,
          status:
            existing.status === 'completed' ? 'completed' : 'in_progress_paid',
          updatedAt: now,
        }
      : {
          ...existing,
          isPaid: false,
          amountPaidPkr: 0,
          paymentVerificationStatus: params.verificationStatus || 'REJECTED',
          paymentRejectionReason:
            params.rejectionReason ||
            'Payment proof rejected by Admin (Fake or Invalid TID/Screenshot).',
          status:
            existing.status === 'completed' ? 'completed' : 'free_preview',
          updatedAt: now,
        };

    const next = [...all];
    next[targetIndex] = updatedSession;
    writeSessionsSync(next);
    emitVaultUpdated();
    return updatedSession;
  },

  adminApproveAndReleaseSession(params: {
    vaultSessionId?: string;
    vaultUserId?: string;
    transactionId?: string;
    mode?: CounselorMode;
  }): UserReportSession | null {
    const all = readSessionsSync();
    const nowMs = Date.now();
    const nowIso = new Date(nowMs).toISOString();
    let targetIndex = -1;

    if (params.vaultSessionId) {
      targetIndex = all.findIndex((s) => s.id === params.vaultSessionId);
    }
    if (targetIndex === -1 && params.transactionId) {
      const cleanTid = params.transactionId.trim().toUpperCase();
      targetIndex = all.findIndex(
        (s) => s.transactionId && s.transactionId.trim().toUpperCase() === cleanTid
      );
    }
    if (targetIndex === -1 && params.vaultUserId) {
      targetIndex = all.findIndex(
        (s) =>
          s.userId === params.vaultUserId &&
          (!params.mode || s.mode === params.mode) &&
          !s.deletedByUser
      );
    }

    if (targetIndex === -1) return null;

    const existing = all[targetIndex];
    const updatedSession: UserReportSession = {
      ...existing,
      reportApprovedEarly: true,
      reportUnlockAt: nowMs,
      updatedAt: nowIso,
    };

    const next = [...all];
    next[targetIndex] = updatedSession;
    writeSessionsSync(next);
    emitVaultUpdated();
    return updatedSession;
  },
};


