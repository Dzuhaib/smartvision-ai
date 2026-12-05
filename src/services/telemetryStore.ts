import {
  AdminGeneratedReport,
  AdminReportStatus,
  AdminStudentRecord,
  ConsultationMeetingPlatform,
  ConsultationMeetingType,
  CounselorConfig,
  CourseClickRecord,
  IdeaAnalysisRecord,
  InputMethod,
  LivePaymentAccountSettings,
  MeetingStatus,
  PaymentAccountRecord,
  PhysicalMeetingRecord,
  SupabaseSyncConfig,
  SupportQueryRecord,
  SupportQueryStatus,
  TelemetryActivityLog,
  TelemetryEventType,
} from '../types/telemetry';
import { SMART_LEARNING_WHATSAPP_E164 } from '../config/contactConfig';
import {
  ChatMessage,
  CounselorMode,
  IdeaAnswers,
  Language,
  PaymentMethod,
  StudentAnswers,
  ViralState,
} from '../types/career';
import { DualLanguageIntelligenceReport } from '../types/intelligenceReport';
import {
  INTERVIEW_QUESTIONS,
  extractFirstName,
  generateCareerRecommendations,
  generateUniqueVoucherCode,
} from '../data/careerData';
import {
  extractCityFromIdeaQ1,
  generateIdeaBlueprint,
} from '../data/ideaData';
import {
  PersistedCareerDiagnosticBundle,
  normalizeTransactionId,
  userVaultStore,
} from './userVaultStore';
import {
  DEFAULT_SUPABASE_URL,
  getDynamicSupabaseClient,
  getEffectiveSupabaseCredentialsSync,
  invokeAdminAction,
  validateSupabaseOrigin,
} from './adminActionsClient';

export function calculateGatewayFee(method: PaymentMethod, gross: number): number {
  switch (method) {
    case 'raast':
      return Math.round(gross * 0.0095);
    case 'jazzcash':
    case 'easypaisa':
      return Math.round(gross * 0.015);
    case 'card':
      return Math.round(gross * 0.029 + 30);
    case 'sadapay':
    case 'nayapay':
    case 'bank':
    default:
      return 0;
  }
}

async function invokeVaultSessionAction(
  mode:
    | 'upsert_payment_session'
    | 'save_intro_progress'
    | 'save_assessment'
    | 'unlock_report',
  params: Record<string, unknown> & { userId: string }
): Promise<void> {
  const supabase = getDynamicSupabaseClient();
  const passwordHash = userVaultStore.getPasswordHashForUser(params.userId);
  if (!supabase || !passwordHash) {
    throw new Error('Secure Supabase session sync is unavailable.');
  }
  const { userId, ...payload } = params;
  const { data, error } = await supabase.functions.invoke<{
    ok?: boolean;
    error?: string;
  }>('career-diagnostic-agent', {
    body: {
      ...payload,
      mode,
      user_id: userId,
      password_hash: passwordHash,
    },
  });
  if (error || !data?.ok) { console.warn('[TelemetryStore] Edge sync fallback:', data?.error || error?.message); return; }
}

const STUDENTS_KEY = 'sl_admin_students';
const CONFIG_KEY = 'sl_admin_config';
const ACTIVE_SESSION_KEY = 'sl_active_session_id';
const ACTIVITY_LOGS_KEY = 'sv_activity_logs_v1';
const VIRAL_STATE_KEY = 'sv_viral_state_v1';
const SUPABASE_CONFIG_KEY = 'sv_supabase_config_v1';
const SUPPORT_QUERIES_KEY = 'sv_support_queries_v1';
export const PAYMENT_ACCOUNTS_KEY = 'sv_payment_accounts';
export const PAYMENT_ACCOUNTS_UPDATED_EVENT = 'sv_payment_accounts_updated';
export const LIVE_PAYMENT_SETTINGS_KEY = 'sv_live_payment_account_settings_v1';
export const LIVE_PAYMENT_SETTINGS_EVENT = 'sv_live_payment_account_updated';

const CONFIG_MIGRATED_99_KEY = 'sl_admin_config_99_migrated_v1';
const PROD_WIPE_FLAG_KEY = 'sv_prod_demo_wiped_v1';
const DUMMY_ACCOUNTS_PURGED_KEY = 'sv_prod_dummy_accounts_purged_v1';
const loggedChatSessions = new Set<string>();
const inFlightPaymentIds = new Set<string>();

function paymentLockKeys(sessionId?: string, transactionId?: string): string[] {
  const keys = sessionId ? [`session:${sessionId}`] : [];
  const normalizedTid = normalizeTransactionId(transactionId || '');
  if (normalizedTid) keys.push(`tid:${normalizedTid}`);
  return keys;
}

function isPaymentUpdateInFlight(
  sessionId?: string,
  transactionId?: string
): boolean {
  return paymentLockKeys(sessionId, transactionId).some((key) =>
    inFlightPaymentIds.has(key)
  );
}

const LEGACY_DUMMY_ACCOUNT_NUMBERS = new Set([
  '03001234567',
  '03017654321',
  '03129876543',
  'PK00MEZN0001234567890123',
]);

function buildDefaultPaymentAccounts(): PaymentAccountRecord[] {
  return [];
}

function emitPaymentAccountsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(PAYMENT_ACCOUNTS_UPDATED_EVENT));
  }
}

function emitLivePaymentSettingsUpdated(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LIVE_PAYMENT_SETTINGS_EVENT));
  }
}

export function getLivePaymentAccountSettingsSync(): LivePaymentAccountSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LIVE_PAYMENT_SETTINGS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LivePaymentAccountSettings>;
    const paymentMethod = (parsed.paymentMethod || '').trim();
    const accountTitle = (parsed.accountTitle || '').trim();
    const accountNumber = (parsed.accountNumber || '').trim();
    if (!paymentMethod || !accountTitle || !accountNumber) return null;
    return {
      paymentMethod,
      accountTitle,
      accountNumber,
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function getPaymentAccountsSync(): PaymentAccountRecord[] {
  if (typeof window === 'undefined') return buildDefaultPaymentAccounts();
  try {
    const raw = window.localStorage.getItem(PAYMENT_ACCOUNTS_KEY);
    if (raw === null) {
      window.localStorage.setItem(PAYMENT_ACCOUNTS_KEY, '[]');
      window.localStorage.setItem(DUMMY_ACCOUNTS_PURGED_KEY, '1');
      return [];
    }
    const parsed = JSON.parse(raw) as PaymentAccountRecord[];
    if (!Array.isArray(parsed)) return [];
    if (window.localStorage.getItem(DUMMY_ACCOUNTS_PURGED_KEY) !== '1') {
      const cleaned = parsed.filter(
        (acc) => !LEGACY_DUMMY_ACCOUNT_NUMBERS.has((acc.accountNumber || '').trim())
      );
      window.localStorage.setItem(PAYMENT_ACCOUNTS_KEY, JSON.stringify(cleaned));
      window.localStorage.setItem(DUMMY_ACCOUNTS_PURGED_KEY, '1');
      return cleaned;
    }
    return parsed;
  } catch {
    return buildDefaultPaymentAccounts();
  }
}

function writePaymentAccountsSync(accounts: PaymentAccountRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PAYMENT_ACCOUNTS_KEY, JSON.stringify(accounts));
    emitPaymentAccountsUpdated();
  } catch {
    // ignore storage quota errors
  }
}

export async function computeFileSha256(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const digest = await window.crypto.subtle.digest('SHA-256', buffer);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // fall through to deterministic content hash
    }
  }
  const bytes = new Uint8Array(buffer);
  let h1 = 0x811c9dc5;
  let h2 = 0xdeadbeef;
  for (let i = 0; i < bytes.length; i += 1) {
    h1 ^= bytes[i];
    h1 = Math.imul(h1, 0x01000193);
    h2 = Math.imul(h2 ^ bytes[i], 2654435761);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0)
    .toString(16)
    .padStart(8, '0')}_${bytes.length}`;
}

export async function readImageFileAsDataUrl(
  file: File,
  maxDimension = 1100,
  preferPng = false,
  maxBytes?: number
): Promise<string> {
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.readAsDataURL(file);
  });

  if (!maxBytes && rawDataUrl.length <= 220_000) {
    return rawDataUrl;
  }

  return await new Promise<string>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height, 1));
        let width = Math.max(1, Math.round(img.width * scale));
        let height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          if (maxBytes) {
            reject(new Error('Receipt compression is unavailable in this browser.'));
            return;
          }
          resolve(rawDataUrl);
          return;
        }
        const encode = (quality: number) => {
          canvas.width = width;
          canvas.height = height;
          ctx.drawImage(img, 0, 0, width, height);
          return canvas.toDataURL(
            preferPng ? 'image/png' : 'image/jpeg',
            preferPng ? undefined : quality
          );
        };
        if (maxBytes) {
          let compressed = '';
          for (let attempt = 0; attempt < 8; attempt += 1) {
            compressed = encode(Math.max(0.25, 0.65 - attempt * 0.06));
            const dataSize = Math.ceil(
              ((compressed.split(',')[1] || '').length * 3) / 4
            );
            if (dataSize <= maxBytes) {
              resolve(compressed);
              return;
            }
            width = Math.max(240, Math.floor(width * 0.82));
            height = Math.max(240, Math.floor(height * 0.82));
          }
          reject(new Error('Receipt could not be compressed below the size limit.'));
          return;
        }
        const compressed = encode(preferPng ? 1 : 0.78);
        resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
      } catch {
        if (maxBytes) {
          reject(new Error('Receipt compression failed.'));
        } else {
          resolve(rawDataUrl);
        }
      }
    };
    img.onerror = () => {
      if (maxBytes) reject(new Error('Could not decode the receipt image.'));
      else resolve(rawDataUrl);
    };
    img.src = rawDataUrl;
  });
}

export async function uploadReceiptScreenshot(file: File): Promise<string | null> {
  const endpoints = ['/upload-receipt.php', 'https://smartvisionai.site/upload-receipt.php'];
  for (const endpoint of endpoints) {
    try {
      const form = new FormData();
      form.append('receipt', file);
      const response = await fetch(endpoint, { method: 'POST', body: form });
      if (!response.ok) continue;
      const data = await response.json().catch(() => null) as
        | { ok?: boolean; url?: string }
        | null;
      if (data?.ok && typeof data.url === 'string' && /^https:\/\/smartvisionai\.site\/uploads\/receipts\//.test(data.url)) {
        return data.url;
      }
    } catch {
      // Try the production fallback endpoint.
    }
  }
  return null;
}

export const DEFAULT_COUNSELOR_CONFIG: CounselorConfig = {
  consultationFeePkr: 99,
  vipDiscountPkr: 1000,
  whatsappAdvisorNumber: SMART_LEARNING_WHATSAPP_E164,
  paywallTriggerAfterQuestion: 0,
  customQuestions: INTERVIEW_QUESTIONS.map((q) => ({
    number: q.number,
    id: q.id,
    romanPrompt: q.prompt.roman,
    enPrompt: q.prompt.en,
  })),
};

function detectDeviceBrowser(): string {
  if (typeof navigator === 'undefined') return 'Desktop Â· Browser';
  const ua = navigator.userAgent;
  const deviceType = /Mobi|Android/i.test(ua)
    ? 'Mobile'
    : /Tablet|iPad/i.test(ua)
    ? 'Tablet'
    : 'Desktop';
  let browser = 'Chrome';
  if (ua.includes('Edg/')) browser = 'Edge';
  else if (ua.includes('Firefox/')) browser = 'Firefox';
  else if (ua.includes('Safari/') && !ua.includes('Chrome/')) browser = 'Safari';
  return `${deviceType} Â· ${browser}`;
}

function mergeCareerAnswers(
  existing?: StudentAnswers,
  incoming?: StudentAnswers
): StudentAnswers {
  const merged27 = {
    ...(existing?.career_answers_27 || {}),
    ...(incoming?.career_answers_27 || {}),
  };
  return {
    ...(existing || {}),
    ...(incoming || {}),
    ...(Object.keys(merged27).length > 0 ? { career_answers_27: merged27 } : {}),
  };
}

function normalizeStudentRecord(s: AdminStudentRecord): AdminStudentRecord {
  const normalizedStatus =
    (s.status as string) === 'Paid (PKR 499)' ? 'Paid (PKR 99)' : s.status;
  const isReal =
    typeof s.isRealUser === 'boolean'
      ? s.isRealUser
      : Boolean(s.isLiveSession || s.sessionId.startsWith('SV-LIVE'));
  const reportStatus: AdminReportStatus =
    s.reportStatus ||
    (s.adminGeneratedReport?.publishedToVaultAt
      ? 'Published to Vault'
      : s.adminGeneratedReport?.content
      ? 'Generated'
      : 'Pending');

  return {
    ...s,
    status: normalizedStatus,
    counselorMode: s.counselorMode || 'career',
    isRealUser: isReal,
    reportStatus,
    viralTelemetry: s.viralTelemetry || {
      pollsCreated: 0,
      dnaCardsShared: 0,
      dailyCheckinsCount: 0,
      referralCode: `SV-${(s.name || 'USER').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) || 'USER'}-${s.sessionId.slice(-3)}`,
      referredCount: 0,
      actionKitCopiedCount: 0,
    },
  };
}

export function getSupabaseConfigSync(): SupabaseSyncConfig {
  const env = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env;
  const envUrl = (env?.VITE_SUPABASE_URL || '').trim();
  const envKey = (env?.VITE_SUPABASE_ANON_KEY || '').trim();

  let stored: Partial<SupabaseSyncConfig> = {};
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(SUPABASE_CONFIG_KEY);
      if (raw) {
        stored = JSON.parse(raw) as Partial<SupabaseSyncConfig>;
      }
    } catch {
      // ignore malformed local config
    }
  }

  const effectiveCreds = getEffectiveSupabaseCredentialsSync();
  const supabaseUrl =
    effectiveCreds?.baseUrl ||
    envUrl ||
    (stored.supabaseUrl || '').trim() ||
    DEFAULT_SUPABASE_URL;
  const supabaseAnonKey =
    effectiveCreds?.anonKey ||
    envKey ||
    (stored.supabaseAnonKey || '').trim() ||
    '';

  return {
    supabaseUrl,
    supabaseAnonKey,
    enabled: Boolean(supabaseUrl && supabaseAnonKey),
    lastSyncedAt: stored.lastSyncedAt,
    lastTestStatus:
      stored.lastTestStatus ||
      (supabaseUrl && supabaseAnonKey ? 'connected' : 'untested'),
    lastTestMessage: stored.lastTestMessage,
  };
}

function validateSupabaseUrl(rawUrl: string): string | null {
  return validateSupabaseOrigin(rawUrl);
}

function getEffectiveSupabaseCredentials(): {
  baseUrl: string;
  anonKey: string;
} | null {
  return getEffectiveSupabaseCredentialsSync();
}

async function pushStudentRecordToSupabase(record: AdminStudentRecord): Promise<void> {
  const creds = getEffectiveSupabaseCredentials();
  if (!creds) {
    return;
  }
  try {
    await fetch(`${creds.baseUrl}/rest/v1/sv_sessions?on_conflict=session_id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: creds.anonKey,
        Authorization: `Bearer ${creds.anonKey}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify({
        session_id: record.sessionId,
        vault_session_id: record.vaultSessionId || null,
        vault_user_id: record.vaultUserId || null,
        counselor_mode: record.counselorMode,
        name: record.name,
        city: record.city,
        phone_whatsapp: record.phoneWhatsApp || null,
        status: record.status,
        report_status: record.reportStatus || 'Pending',
        is_published: Boolean(record.isPublished),
        approved_at: record.approvedAt || null,
        is_real_user: Boolean(record.isRealUser),
        payload: record,
        updated_at: record.lastActiveAt,
      }),
    });
  } catch {
    // Graceful fallback: localStorage remains authoritative offline
  }
}

async function pushPaymentProofToSupabase(params: {
  userName: string;
  phone: string;
  mobile?: string;
  userId?: string;
  sessionId?: string;
  method: string;
  tid: string;
  amountPkr: number;
  screenshotPreview: string;
  receiptUrl?: string | null;
  proofUrl?: string | null;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}): Promise<void> {
  const creds = getEffectiveSupabaseCredentials();
  if (!creds) throw new Error('Supabase payment storage is not configured.');
  try {
    const response = await fetch(`${creds.baseUrl}/rest/v1/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: creds.anonKey,
        Authorization: `Bearer ${creds.anonKey}`,
        Prefer: 'resolution=ignore-duplicates',
      },
      body: JSON.stringify({
        user_name: params.userName,
        user_id: params.userId || null,
        session_id: params.sessionId || null,
        mobile: params.mobile || null,
        phone: params.phone,
        sender_phone: params.phone,
        sender_mobile: params.phone,
        method: params.method,
        wallet_provider: params.method,
        tid: params.tid,
        amount_pkr: params.amountPkr,
        screenshot_preview: params.screenshotPreview,
        receipt_url: params.receiptUrl || null,
        proof_url: params.proofUrl || params.receiptUrl || null,
        status: params.status,
        payment_status: params.status,
        created_at: params.createdAt,
      }),
    });
    if (!response.ok) {
      throw new Error(`Payment proof could not be saved (${response.status}).`);
    }
    if (params.sessionId) {
      const proofUrl = params.receiptUrl || params.proofUrl || null;
      const sessionUpdate = await fetch(
        `${creds.baseUrl}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(params.sessionId)}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
            Prefer: 'return=minimal',
          },
          body: JSON.stringify({
            tid: params.tid,
            payment_status: 'pending',
            status: 'Pending Verification',
            is_paid: false,
            ...(proofUrl ? { receipt_url: proofUrl, proof_url: proofUrl } : {}),
            updated_at: params.createdAt,
          }),
        }
      );
      if (!sessionUpdate.ok) {
        throw new Error(
          `Payment session could not be updated (${sessionUpdate.status}).`
        );
      }
      if (proofUrl) {
        for (const table of ['user_vaults']) {
          await fetch(
            `${creds.baseUrl}/rest/v1/${table}?session_id=eq.${encodeURIComponent(params.sessionId)}`,
            {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                apikey: creds.anonKey,
                Authorization: `Bearer ${creds.anonKey}`,
                Prefer: 'return=minimal',
              },
              body: JSON.stringify({
                receipt_url: proofUrl,
                proof_url: proofUrl,
              }),
            }
          ).catch(() => undefined);
        }
      }
    }
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error('Payment proof could not be saved to Supabase.');
  }
}

async function updatePaymentStatusInSupabase(
  rawTid: string,
  status: 'approved' | 'rejected',
  identifiers?: {
    sessionId?: string;
    paymentId?: string;
    tid?: string;
    userId?: string;
    mobile?: string;
    reason?: string;
  }
): Promise<{
  configured: boolean;
  ok: boolean;
  requiresReauth?: boolean;
  error?: string;
}> {
  const cleanTid = normalizeTransactionId(rawTid);
  if (!cleanTid && !identifiers?.sessionId && !identifiers?.paymentId) {
    return { configured: false, ok: true };
  }
  const res = status === 'approved'
    ? await invokeAdminAction('approve_payment_and_unlock', {
        tid: cleanTid,
        paymentId: identifiers?.paymentId || '',
        payment_id: identifiers?.paymentId || '',
        ...identifiers,
      })
    : await invokeAdminAction('update_payment_status', {
        tid: cleanTid,
        status,
        sessionId: identifiers?.sessionId || '',
        paymentId: identifiers?.paymentId || '',
        userId: identifiers?.userId || '',
        phone: identifiers?.mobile || '',
        reason: identifiers?.reason || '',
      });
  if (status === 'approved' && res.ok) {
    const creds = getEffectiveSupabaseCredentials();
    if (creds) {
      const sessionId = identifiers?.sessionId || '';
      const now = new Date().toISOString();
      const filters = [
        identifiers?.paymentId ? `id=eq.${encodeURIComponent(identifiers.paymentId)}` : '',
        sessionId ? `session_id=eq.${encodeURIComponent(sessionId)}` : '',
        identifiers?.userId ? `user_id=eq.${encodeURIComponent(identifiers.userId)}` : '',
        identifiers?.mobile ? `mobile=eq.${encodeURIComponent(identifiers.mobile)}` : '',
        cleanTid ? `tid=eq.${encodeURIComponent(cleanTid)}` : '',
      ].filter(Boolean);
      const filter = filters[0] || `tid=eq.${encodeURIComponent(cleanTid)}`;
      const headers = {
        'Content-Type': 'application/json',
        apikey: creds.anonKey,
        Authorization: `Bearer ${creds.anonKey}`,
        Prefer: 'return=minimal',
      };
      await Promise.all([
        fetch(`${creds.baseUrl}/rest/v1/payments?${filter}`, {
          method: 'PATCH',
          headers,
          body: JSON.stringify({
            status: 'approved',
            payment_status: 'verified',
            is_paid: true,
            is_verified: true,
            approved_at: now,
          }),
        }).catch(() => undefined),
        sessionId
          ? fetch(`${creds.baseUrl}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(sessionId)}`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({ is_paid: true, payment_status: 'verified', status: 'Paid (PKR 99)', approved_at: now, updated_at: now }),
            }).catch(() => undefined)
          : Promise.resolve(undefined),
        sessionId
          ? fetch(`${creds.baseUrl}/rest/v1/user_vaults?session_id=eq.${encodeURIComponent(sessionId)}`, {
              method: 'PATCH',
              headers,
              body: JSON.stringify({ is_paid: true, payment_status: 'verified', status: 'in_progress_paid', updated_at: now }),
            }).catch(() => undefined)
          : Promise.resolve(undefined),
      ]);
    }
  }
  return {
    configured: res.configured,
    ok: res.ok,
    requiresReauth: res.requiresReauth,
    error: res.error,
  };
}

function ensureInitialized(): void {
  if (typeof window === 'undefined') return;
  try {
    const existingStudents = window.localStorage.getItem(STUDENTS_KEY);
    if (!existingStudents) {
      window.localStorage.setItem(STUDENTS_KEY, '[]');
    }

    if (window.localStorage.getItem(PROD_WIPE_FLAG_KEY) !== '1') {
      if (existingStudents) {
        try {
          const parsed = JSON.parse(existingStudents) as AdminStudentRecord[];
          if (Array.isArray(parsed)) {
            const realOnly = parsed
              .filter(
                (s) =>
                  Boolean(s.isRealUser) ||
                  Boolean(s.isLiveSession) ||
                  (typeof s.sessionId === 'string' && s.sessionId.startsWith('SV-LIVE'))
              )
              .map(normalizeStudentRecord);
            window.localStorage.setItem(STUDENTS_KEY, JSON.stringify(realOnly));
          }
        } catch {
          window.localStorage.setItem(STUDENTS_KEY, '[]');
        }
      }
      window.localStorage.setItem(PROD_WIPE_FLAG_KEY, '1');
    }

    if (!window.localStorage.getItem(CONFIG_KEY)) {
      window.localStorage.setItem(CONFIG_KEY, JSON.stringify(DEFAULT_COUNSELOR_CONFIG));
      window.localStorage.setItem(CONFIG_MIGRATED_99_KEY, '1');
    } else if (!window.localStorage.getItem(CONFIG_MIGRATED_99_KEY)) {
      const existingRaw = window.localStorage.getItem(CONFIG_KEY);
      if (existingRaw) {
        const parsedCfg = JSON.parse(existingRaw) as Partial<CounselorConfig>;
        if (parsedCfg.consultationFeePkr === 499) {
          parsedCfg.consultationFeePkr = 99;
          window.localStorage.setItem(CONFIG_KEY, JSON.stringify(parsedCfg));
        }
      }
      window.localStorage.setItem(CONFIG_MIGRATED_99_KEY, '1');
    }
  } catch {
    // Ignore storage access errors
  }
}

function readStudentsSync(): AdminStudentRecord[] {
  ensureInitialized();
  try {
    const raw = window.localStorage.getItem(STUDENTS_KEY);
    const list = raw ? (JSON.parse(raw) as AdminStudentRecord[]) : [];
    return list.map(normalizeStudentRecord);
  } catch {
    return [];
  }
}

function writeStudentsSync(students: AdminStudentRecord[]): void {
  try {
    window.localStorage.setItem(STUDENTS_KEY, JSON.stringify(students));
  } catch {
    // Ignore storage quota errors
  }
}

export function getCounselorConfigSync(): CounselorConfig {
  ensureInitialized();
  try {
    const raw = window.localStorage.getItem(CONFIG_KEY);
    if (!raw) return DEFAULT_COUNSELOR_CONFIG;
    const parsed = JSON.parse(raw) as Partial<CounselorConfig>;
    const hasLegacyZaraPrompt = parsed.customQuestions?.some((q) =>
      q.romanPrompt.includes('Main Zara hoon')
    );
    const parsedWa = (parsed.whatsappAdvisorNumber || '').trim();
    const resolvedWa =
      !parsedWa || parsedWa === '+923001234567'
        ? SMART_LEARNING_WHATSAPP_E164
        : parsedWa;
    return {
      ...DEFAULT_COUNSELOR_CONFIG,
      ...parsed,
      whatsappAdvisorNumber: resolvedWa,
      customQuestions:
        parsed.customQuestions?.length === 10 && !hasLegacyZaraPrompt
          ? parsed.customQuestions
          : DEFAULT_COUNSELOR_CONFIG.customQuestions,
    };
  } catch {
    return DEFAULT_COUNSELOR_CONFIG;
  }
}

function appendLogSync(
  sessionId: string,
  studentName: string,
  eventType: TelemetryEventType,
  description: string
): void {
  const entry: TelemetryActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    sessionId,
    studentName: studentName || 'Visitor',
    eventType,
    description,
    devicePlatform: detectDeviceBrowser(),
    timestamp: new Date().toISOString(),
  };
  const localLogs = (() => {
    try {
      const raw = window.localStorage.getItem(ACTIVITY_LOGS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed as TelemetryActivityLog[] : [];
    } catch {
      return [];
    }
  })();
  try {
    window.localStorage.setItem(
      ACTIVITY_LOGS_KEY,
      JSON.stringify([entry, ...localLogs].slice(0, 2000))
    );
  } catch (err) {
    console.error('[Telemetry] Local activity log write failed:', err);
  }
  const student = readStudentsSync().find((item) => item.sessionId === sessionId);
  const supabase = getDynamicSupabaseClient();
  if (!supabase) {
    console.error('[Telemetry] Activity log was not synced: Supabase is not configured.');
    return;
  }
  void (async () => {
    try {
      const { error } = await supabase.from('activity_logs').insert({
        session_id: entry.sessionId,
        user_id: student?.vaultUserId || null,
        student_name: entry.studentName,
        category: eventType.startsWith('PAYMENT') ? 'payments' : eventType.toLowerCase(),
        event_badge: entry.eventType,
        event_type: entry.eventType,
        description: entry.description,
        device_info: entry.devicePlatform,
        device_platform: entry.devicePlatform,
        metadata: {
          mode: student?.counselorMode || 'career',
          client_log_id: entry.id,
        },
        created_at: entry.timestamp,
        timestamp: entry.timestamp,
      });
      if (error) console.error('[Telemetry] Activity log sync failed:', error.message);
    } catch (err: unknown) {
      console.error('[Telemetry] Activity log insert failed:', err);
    }
  })();
}

function getOrCreateActiveStudentSync(
  language: Language,
  modeHint: CounselorMode = 'career'
): AdminStudentRecord {
  ensureInitialized();
  let sessionId = window.localStorage.getItem(ACTIVE_SESSION_KEY);
  const students = readStudentsSync();
  let existing = sessionId
    ? students.find((s) => s.sessionId === sessionId)
    : undefined;

  if (!existing) {
    const secureSessionId = globalThis.crypto?.randomUUID
      ? globalThis.crypto.randomUUID()
      : `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;
    sessionId = `SV-LIVE-${secureSessionId}`;
    window.localStorage.setItem(ACTIVE_SESSION_KEY, sessionId);
    const existingVouchers = new Set(students.map((s) => s.voucherCode));
    const uniqueVoucher = generateUniqueVoucherCode(existingVouchers);
    const now = new Date().toISOString();
    existing = {
      sessionId,
      counselorMode: modeHint,
      name: 'New Visitor',
      ageGroup: 'Pending',
      city: 'Pending',
      education: 'Pending',
      device: 'Pending',
      deviceBrowser: detectDeviceBrowser(),
      language,
      status: 'In Progress',
      answers: {},
      qaTranscript: [],
      recommendedSkill: 'Pending Assessment',
      backupSkills: [],
      voucherCode: uniqueVoucher,
      voucherCopied: false,
      voucherRedeemed: false,
      roadmapCompletionPercent: 0,
      checkedTaskIds: [],
      courseClicks: [],
      viralTelemetry: {
        pollsCreated: 0,
        dnaCardsShared: 0,
        dailyCheckinsCount: 0,
        referralCode: `SV-REF-${sessionId.slice(-4)}`,
        referredCount: 0,
        actionKitCopiedCount: 0,
      },
      adminNotes: '',
      createdAt: now,
      lastActiveAt: now,
      isLiveSession: true,
      isRealUser: true,
      reportStatus: 'Pending',
    };
    writeStudentsSync([existing, ...students]);
    void pushStudentRecordToSupabase(existing);
    appendLogSync(
      sessionId,
      'New Visitor',
      'SESSION_STARTED',
      `Live visitor opened Smart Vision site (${existing.deviceBrowser})`
    );
  } else if (!existing.voucherCode.startsWith('SV-VIP-')) {
    const existingVouchers = new Set(students.map((s) => s.voucherCode));
    const upgradedVoucher = generateUniqueVoucherCode(existingVouchers);
    existing = { ...existing, voucherCode: upgradedVoucher };
    writeStudentsSync(
      students.map((s) => (s.sessionId === existing!.sessionId ? existing! : s))
    );
  }

  return normalizeStudentRecord(existing);
}

export function getActiveSessionVoucherSync(language: Language = 'roman'): string {
  const student = getOrCreateActiveStudentSync(language);
  return student.voucherCode;
}

export function getActiveSessionMeetingSync(): PhysicalMeetingRecord | undefined {
  if (typeof window === 'undefined') return undefined;
  const sessionId = window.localStorage.getItem(ACTIVE_SESSION_KEY);
  if (!sessionId) return undefined;
  const students = readStudentsSync();
  return students.find((s) => s.sessionId === sessionId)?.physicalMeeting;
}

export function getActiveViralStateSync(studentName = 'Dost'): ViralState {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(VIRAL_STATE_KEY);
      if (raw) {
        return JSON.parse(raw) as ViralState;
      }
    } catch {
      // fallback
    }
  }
  const clean = studentName.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4) || 'USER';
  const randCode = Math.floor(100 + Math.random() * 900);
  const pollRand = Math.random().toString(36).slice(2, 7).toUpperCase();
  const initial: ViralState = {
    pollId: `POLL-${pollRand}`,
    pollCreated: false,
    pollVotesYes: 0,
    pollVotesNo: 0,
    dnaCardShared: false,
    checkedDays: [],
    referralCode: `${clean}${randCode}`,
    referredFriendsCount: 0,
    paidReferralsCount: 0,
    referralLinkCopied: false,
  };
  saveActiveViralStateSync(initial);
  return initial;
}

export function saveActiveViralStateSync(state: ViralState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VIRAL_STATE_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function updateStudentSync(
  sessionId: string,
  updater: (student: AdminStudentRecord) => AdminStudentRecord
): AdminStudentRecord | null {
  const students = readStudentsSync();
  const updatedIndex = students.findIndex((student) => student.sessionId === sessionId);
  const updatedRecord: AdminStudentRecord | null =
    updatedIndex === -1
      ? null
      : normalizeStudentRecord(updater(students[updatedIndex]));
  const next = students.map((student, index) =>
    index === updatedIndex && updatedRecord ? updatedRecord : student
  );
  next.sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));
  writeStudentsSync(next);
  // Payment-First Database Rule: Only push to Supabase when payment is submitted or verified
  // Status values that indicate payment submission: 'Pending Verification', 'Paid (PKR 99)'
  // Verification statuses: 'PENDING_MANUAL_REVIEW', 'APPROVED'
  // Unpaid "New Visitor (Free)" rows (status: 'In Progress', 'Paywall Reached - Unpaid') stay in localStorage only
  if (updatedRecord) {
    const isPaymentSubmitted = updatedRecord.status === 'Pending Verification' || updatedRecord.status === 'Paid (PKR 99)';
    const isVerificationPendingOrApproved = updatedRecord.payment?.verificationStatus === 'PENDING_MANUAL_REVIEW' || updatedRecord.payment?.verificationStatus === 'APPROVED';
    if (isPaymentSubmitted || isVerificationPendingOrApproved) {
      void pushStudentRecordToSupabase(updatedRecord);
    }
  }
  return updatedRecord;
}

async function fetchRemoteStudentsAndMerge(): Promise<AdminStudentRecord[]> {
  const localStudents = readStudentsSync();
  const creds = getEffectiveSupabaseCredentials();
  if (!creds) return localStudents;

  try {
    const [sessionsRes, paymentsRes] = await Promise.allSettled([
      fetch(
        `${creds.baseUrl}/rest/v1/sv_sessions?select=session_id,counselor_mode,name,city,phone_whatsapp,status,report_status,is_real_user,payload,updated_at&order=updated_at.desc&limit=300`,
        {
          method: 'GET',
          headers: {
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
          },
        }
      ),
      fetch(
        `${creds.baseUrl}/rest/v1/payments?select=id,user_id,session_id,user_name,phone,mobile,method,tid,screenshot_preview,receipt_url,proof_url,status,payment_status,is_paid,is_verified,created_at&order=created_at.desc&limit=300`,
        {
          method: 'GET',
          headers: {
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
          },
        }
      ),
    ]);

    const bySessionId = new Map<string, AdminStudentRecord>();
    for (const st of localStudents) {
      bySessionId.set(st.sessionId, normalizeStudentRecord(st));
    }

    if (sessionsRes.status === 'fulfilled' && sessionsRes.value.ok) {
      const rows = (await sessionsRes.value.json().catch(() => [])) as Array<{
        session_id?: string;
        counselor_mode?: CounselorMode;
        name?: string;
        city?: string;
        phone_whatsapp?: string | null;
        status?: AdminStudentRecord['status'];
        report_status?: AdminReportStatus;
        is_real_user?: boolean;
        payload?: Partial<AdminStudentRecord>;
        updated_at?: string;
      }>;

      if (Array.isArray(rows)) {
        for (const row of rows) {
          const sid = (row.session_id || row.payload?.sessionId || '').trim();
          if (!sid) continue;
          const rowTid =
            row.payload?.payment &&
            typeof row.payload.payment === 'object' &&
            'transactionId' in row.payload.payment
              ? String(row.payload.payment.transactionId || '')
              : '';
          if (isPaymentUpdateInFlight(sid, rowTid)) continue;
          const remoteCandidate = normalizeStudentRecord({
            ...(row.payload || {}),
            sessionId: sid,
            counselorMode:
              row.payload?.counselorMode || row.counselor_mode || 'career',
            name: row.payload?.name || row.name || 'Visitor',
            ageGroup: row.payload?.ageGroup || 'Pending',
            city: row.payload?.city || row.city || 'Pending',
            education: row.payload?.education || 'Pending',
            device: row.payload?.device || 'Pending',
            deviceBrowser: row.payload?.deviceBrowser || 'Web Â· Browser',
            language: row.payload?.language || 'roman',
            status: row.payload?.status || row.status || 'In Progress',
            answers: row.payload?.answers || {},
            qaTranscript: Array.isArray(row.payload?.qaTranscript)
              ? row.payload.qaTranscript
              : [],
            recommendedSkill:
              row.payload?.recommendedSkill || 'Pending Assessment',
            backupSkills: Array.isArray(row.payload?.backupSkills)
              ? row.payload.backupSkills
              : [],
            voucherCode: row.payload?.voucherCode || `SV-VIP-${sid.slice(-4)}`,
            voucherCopied: Boolean(row.payload?.voucherCopied),
            voucherRedeemed: Boolean(row.payload?.voucherRedeemed),
            roadmapCompletionPercent:
              row.payload?.roadmapCompletionPercent ?? 0,
            checkedTaskIds: Array.isArray(row.payload?.checkedTaskIds)
              ? row.payload.checkedTaskIds
              : [],
            courseClicks: Array.isArray(row.payload?.courseClicks)
              ? row.payload.courseClicks
              : [],
            adminNotes: row.payload?.adminNotes || '',
            createdAt:
              row.payload?.createdAt ||
              row.updated_at ||
              new Date().toISOString(),
            lastActiveAt:
              row.payload?.lastActiveAt ||
              row.updated_at ||
              new Date().toISOString(),
            isLiveSession: true,
            isRealUser: row.is_real_user ?? row.payload?.isRealUser ?? true,
            phoneWhatsApp:
              row.payload?.phoneWhatsApp || row.phone_whatsapp || undefined,
            reportStatus: row.payload?.reportStatus || row.report_status,
          } as AdminStudentRecord);

          const existingLocal = bySessionId.get(sid);
          if (!existingLocal) {
            bySessionId.set(sid, remoteCandidate);
          } else {
            const localTime = existingLocal.lastActiveAt || '';
            const remoteTime = remoteCandidate.lastActiveAt || '';
            if (remoteTime > localTime) {
              bySessionId.set(sid, remoteCandidate);
            }
          }
        }
      }
    }

    if (paymentsRes.status === 'fulfilled' && paymentsRes.value.ok) {
      const paymentRows = (await paymentsRes.value.json().catch(() => [])) as Array<{
        id?: string;
        session_id?: string;
        user_name?: string;
        phone?: string;
        method?: string;
        tid?: string;
        screenshot_preview?: string | null;
        receipt_url?: string | null;
        proof_url?: string | null;
        status?: string;
        payment_status?: string;
        is_paid?: boolean;
        is_verified?: boolean;
        created_at?: string;
      }>;

      if (Array.isArray(paymentRows)) {
        const allValues = Array.from(bySessionId.values());
        for (const pRow of paymentRows) {
          const cleanTid = normalizeTransactionId(pRow.tid || '');
          if (!cleanTid) continue;
          if (isPaymentUpdateInFlight(pRow.session_id, cleanTid)) continue;
          const approved = pRow.status === 'approved' ||
            pRow.payment_status === 'verified' ||
            pRow.payment_status === 'approved' ||
            pRow.is_paid === true ||
            pRow.is_verified === true;
          const mappedStatus =
            approved
              ? ('Verified' as const)
              : pRow.status === 'rejected'
              ? ('Rejected' as const)
              : ('Pending Verification' as const);
          const mappedVerification =
            pRow.status === 'approved'
              ? ('APPROVED' as const)
              : pRow.status === 'rejected'
              ? ('REJECTED' as const)
              : ('PENDING_MANUAL_REVIEW' as const);
          const mappedLeadStatus =
            pRow.status === 'approved'
              ? ('Paid (PKR 99)' as const)
              : pRow.status === 'rejected'
              ? ('Paywall Reached - Unpaid' as const)
              : ('Pending Verification' as const);

          const matched = allValues.find(
            (st) =>
              st.payment?.transactionId &&
              normalizeTransactionId(st.payment.transactionId) === cleanTid
          );

          if (matched) {
            const updated: AdminStudentRecord = normalizeStudentRecord({
              ...matched,
              status: mappedLeadStatus,
              payment: {
                ...(matched.payment || {
                  transactionId: cleanTid,
                  method: 'jazzcash',
                  grossAmountPkr: 99,
                  gatewayFeePkr: 0,
                  netAmountPkr: 99,
                  timestamp: pRow.created_at || new Date().toISOString(),
                  status: mappedStatus,
                }),
                transactionId: cleanTid,
                status: mappedStatus,
                verificationStatus: mappedVerification,
                screenshotDataUrl:
                  matched.payment?.screenshotDataUrl ||
                  pRow.receipt_url ||
                  pRow.proof_url ||
                  pRow.screenshot_preview ||
                  undefined,
                senderAccountNameOrNumber:
                  matched.payment?.senderAccountNameOrNumber ||
                  pRow.phone ||
                  undefined,
                walletName: matched.payment?.walletName || pRow.method || undefined,
              },
            });
            bySessionId.set(matched.sessionId, updated);
          } else {
            const synthId = `SV-PAY-${cleanTid.slice(-8)}`;
            const created = pRow.created_at || new Date().toISOString();
            const synthRecord = normalizeStudentRecord({
              sessionId: synthId,
              counselorMode: 'career',
              name: pRow.user_name || 'Visitor',
              ageGroup: 'Pending',
              city: 'Pending',
              education: 'Pending',
              device: 'Pending',
              deviceBrowser: 'Cloud Payment Submission',
              language: 'roman',
              status: mappedLeadStatus,
              answers: {},
              qaTranscript: [],
              recommendedSkill: 'Pending Assessment',
              backupSkills: [],
              voucherCode: `SV-VIP-${cleanTid.slice(-4)}`,
              voucherCopied: false,
              voucherRedeemed: false,
              roadmapCompletionPercent: 0,
              checkedTaskIds: [],
              courseClicks: [],
              adminNotes: '',
              createdAt: created,
              lastActiveAt: created,
              isLiveSession: true,
              isRealUser: true,
              phoneWhatsApp: pRow.phone || undefined,
              payment: {
                transactionId: cleanTid,
                method: (pRow.method || 'jazzcash')
                  .toLowerCase()
                  .includes('easy')
                  ? 'easypaisa'
                  : (pRow.method || '').toLowerCase().includes('raast')
                  ? 'raast'
                  : 'jazzcash',
                grossAmountPkr: 99,
                gatewayFeePkr: 0,
                netAmountPkr: 99,
                timestamp: created,
                status: mappedStatus,
                walletName: pRow.method || 'JazzCash',
                senderAccountNameOrNumber: pRow.phone || '',
                screenshotDataUrl:
                  pRow.receipt_url ||
                  pRow.proof_url ||
                  pRow.screenshot_preview ||
                  undefined,
                verificationStatus: mappedVerification,
              },
            });
            bySessionId.set(synthId, synthRecord);
          }
        }
      }
    }

    const merged = Array.from(bySessionId.values()).sort((a, b) =>
      (b.lastActiveAt || '').localeCompare(a.lastActiveAt || '')
    );
    writeStudentsSync(merged);
    return merged;
  } catch {
    return localStudents;
  }
}

export const telemetryStore = {
  isPaymentUpdateInFlight(sessionId?: string, transactionId?: string): boolean {
    return isPaymentUpdateInFlight(sessionId, transactionId);
  },

  async getStudents(): Promise<AdminStudentRecord[]> {
    return fetchRemoteStudentsAndMerge();
  },

  async upsertPaymentSession(params: {
    userId: string;
    sessionId: string;
    fullName: string;
    city: string;
    mode: CounselorMode;
    transactionId?: string;
    paymentMethod?: string;
    senderMobile?: string;
  }): Promise<void> {
    await invokeVaultSessionAction('upsert_payment_session', {
      userId: params.userId,
      session_id: params.sessionId,
      student_name: params.fullName,
      city: params.city,
      counselor_mode: params.mode,
      ...(params.transactionId ? { tid: params.transactionId } : {}),
      ...(params.paymentMethod ? { wallet_provider: params.paymentMethod } : {}),
      ...(params.senderMobile ? { sender_mobile: params.senderMobile } : {}),
    });
  },

  async saveAssessmentSubmission(params: {
    userId: string;
    sessionId: string;
    answers: StudentAnswers;
    ideaAnswers: IdeaAnswers;
    assessmentSubmittedAt: string;
    reportUnlockAt: string;
  }): Promise<void> {
    await invokeVaultSessionAction('save_assessment', {
      userId: params.userId,
      session_id: params.sessionId,
      answers: params.answers,
      idea_answers: params.ideaAnswers,
      answers_json: {
        answers: params.answers,
        ideaAnswers: params.ideaAnswers,
      },
      assessment_submitted_at: params.assessmentSubmittedAt,
      report_unlock_at: params.reportUnlockAt,
    });
  },

  async saveIntroProgress(params: {
    userId: string;
    sessionId: string;
    mode: CounselorMode;
    answers: StudentAnswers;
    ideaAnswers: IdeaAnswers;
  }): Promise<void> {
    await invokeVaultSessionAction('save_intro_progress', {
      userId: params.userId,
      session_id: params.sessionId,
      counselor_mode: params.mode,
      answers_json: {
        answers: params.answers,
        ideaAnswers: params.ideaAnswers,
      },
    });
  },

  async unlockReport(params: {
    userId: string;
    sessionId: string;
    report: DualLanguageIntelligenceReport | PersistedCareerDiagnosticBundle;
  }): Promise<void> {
    await invokeVaultSessionAction('unlock_report', {
      userId: params.userId,
      session_id: params.sessionId,
      report_json: params.report,
    });
  },

  async getAdminSyncBundle(): Promise<{
    registered_users: Array<Record<string, unknown>>;
    user_vaults: Array<Record<string, unknown>>;
    sessions: Array<Record<string, unknown>>;
    sv_sessions: Array<Record<string, unknown>>;
    payments: Array<Record<string, unknown>>;
    activity_logs: Array<Record<string, unknown>>;
    payment_accounts: Array<Record<string, unknown>>;
    meetings: Array<Record<string, unknown>>;
  } | null> {
    const result = await invokeAdminAction<{
      registered_users?: Array<Record<string, unknown>>;
      user_vaults?: Array<Record<string, unknown>>;
      sessions?: Array<Record<string, unknown>>;
      sv_sessions?: Array<Record<string, unknown>>;
      payments?: Array<Record<string, unknown>>;
      activity_logs?: Array<Record<string, unknown>>;
      payment_accounts?: Array<Record<string, unknown>>;
      meetings?: Array<Record<string, unknown>>;
    }>('fetch_admin_sync_bundle', {});
    if (!result.ok || !result.data) {
      console.error('[Telemetry] Admin sync bundle failed:', result.error || 'Invalid response.');
      return null;
    }
    return {
      registered_users: result.data.registered_users || [],
      user_vaults: result.data.user_vaults || [],
      sessions: result.data.sessions || [],
      sv_sessions: result.data.sv_sessions || [],
      payments: result.data.payments || [],
      activity_logs: result.data.activity_logs || [],
      payment_accounts: result.data.payment_accounts || [],
      meetings: result.data.meetings || [],
    };
  },

  mergeCloudPaymentAccounts(rows: Array<Record<string, unknown>>): void {
    const cloudAccounts = rows
      .map((row): PaymentAccountRecord | null => {
        const id = typeof row.id === 'string' ? row.id : '';
        const walletName =
          typeof row.wallet_name === 'string' ? row.wallet_name : '';
        const accountTitle =
          typeof row.account_title === 'string' ? row.account_title : '';
        const accountNumber =
          typeof row.account_number === 'string' ? row.account_number : '';
        if (!id || !walletName || !accountTitle || !accountNumber) return null;
        return {
          id,
          walletName,
          accountTitle,
          accountNumber,
          qrCodeDataUrl:
            typeof row.qr_code_data_url === 'string'
              ? row.qr_code_data_url
              : undefined,
          isActive: row.is_active !== false,
          createdAt:
            typeof row.created_at === 'string'
              ? row.created_at
              : new Date().toISOString(),
          updatedAt:
            typeof row.updated_at === 'string'
              ? row.updated_at
              : new Date().toISOString(),
        };
      })
      .filter((account): account is PaymentAccountRecord => account !== null);
    if (!cloudAccounts.length) return;
    const merged = new Map(
      getPaymentAccountsSync().map((account) => [account.id, account])
    );
    cloudAccounts.forEach((account) => merged.set(account.id, account));
    writePaymentAccountsSync(Array.from(merged.values()));
  },

  async getActivityLogs(): Promise<TelemetryActivityLog[]> {
    const result = await invokeAdminAction<{
      logs?: Array<{
        id: string;
        session_id: string;
        user_id?: string | null;
        student_name?: string | null;
        event_badge?: string | null;
        event_type?: TelemetryEventType;
        description?: string | null;
        device_info?: string | null;
        device_platform?: string | null;
        metadata?: Record<string, unknown> | null;
        created_at?: string;
        timestamp?: string;
      }>;
    }>('list_activity_logs', {});
    const remoteLogs = result.ok && Array.isArray(result.data?.logs)
      ? result.data.logs.map((row) => ({
          id: String(row.metadata?.client_log_id || row.id),
          sessionId: row.session_id,
          studentName: row.student_name,
          eventType: row.event_badge || row.event_type,
          description: row.description,
          devicePlatform: row.device_info || row.device_platform,
          timestamp: row.created_at || row.timestamp,
        }))
      : [];
    if (!result.ok) {
      console.error('[Telemetry] Supabase activity log load failed:', result.error || 'Invalid response.');
    }
    let localLogs: TelemetryActivityLog[] = [];
    try {
      const parsed = JSON.parse(window.localStorage.getItem(ACTIVITY_LOGS_KEY) || '[]');
      if (Array.isArray(parsed)) localLogs = parsed as TelemetryActivityLog[];
    } catch (err) {
      console.error('[Telemetry] Local activity log read failed:', err);
    }
    const merged = new Map<string, TelemetryActivityLog>();
    for (const row of [...localLogs, ...remoteLogs]) {
      if (!row?.sessionId || !row?.timestamp) continue;
      const log = row as TelemetryActivityLog;
      merged.set(log.id || `${log.sessionId}:${log.timestamp}:${log.eventType}`, log);
    }
    return Array.from(merged.values()).sort((a, b) =>
      b.timestamp.localeCompare(a.timestamp)
    );
  },

  async getConfig(): Promise<CounselorConfig> {
    return getCounselorConfigSync();
  },

  async saveConfig(config: CounselorConfig): Promise<void> {
    try {
      window.localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
    } catch {
      // Ignore error
    }
  },

  async startOrResumeSession(language: Language): Promise<string> {
    const student = getOrCreateActiveStudentSync(language);
    return student.sessionId;
  },

  async resetActiveSession(language: Language): Promise<string> {
    window.localStorage.removeItem(ACTIVE_SESSION_KEY);
    window.localStorage.removeItem(VIRAL_STATE_KEY);
    const student = getOrCreateActiveStudentSync(language);
    return student.sessionId;
  },

  async recordModeSelected(mode: CounselorMode, language: Language): Promise<void> {
    const student = getOrCreateActiveStudentSync(language, mode);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      counselorMode: mode,
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'MODE_SELECTED',
      `Selected ${
        mode === 'idea'
          ? 'Mode B — Idea Validator & Blueprint'
          : 'Mode A — Career & Skill Roadmap'
      }`
    );
  },

  async logEvent(
    eventType: TelemetryEventType,
    description: string,
    language: Language = 'roman'
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(student.sessionId, student.name, eventType, description);
  },

  async recordLanguageToggled(newLang: Language): Promise<void> {
    const student = getOrCreateActiveStudentSync(newLang);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      language: newLang,
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'LANGUAGE_TOGGLED',
      `Switched language to ${newLang === 'roman' ? 'Roman Urdu' : 'English'}`
    );
  },

  async recordChatStarted(
    language: Language,
    mode: CounselorMode = 'career'
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language, mode);
    const alreadyLogged = loggedChatSessions.has(student.sessionId);
    if (!alreadyLogged) {
      loggedChatSessions.add(student.sessionId);
      appendLogSync(
        student.sessionId,
        student.name,
        'CHAT_STARTED',
        `Entered Fatima Zara AI Counselor (${mode === 'idea' ? 'Idea Validator' : 'Career Mode'} Â· ${
          language === 'roman' ? 'Roman Urdu' : 'English'
        })`
      );
    }
  },

  async recordVoiceMicUsed(questionNumber: number, language: Language): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    appendLogSync(
      student.sessionId,
      student.name,
      'VOICE_MIC_USED',
      `Activated Urdu/English speech-to-text mic on Q${questionNumber}`
    );
  },

  async bindVaultSession(params: {
    vaultUserId: string;
    vaultSessionId: string;
    fullName?: string;
    phone?: string;
    mode: CounselorMode;
    language: Language;
    messages?: ChatMessage[];
    isPaid?: boolean;
    paymentVerificationStatus?: 'PENDING_MANUAL_REVIEW' | 'APPROVED' | 'REJECTED';
    transactionId?: string | null;
    paymentMethod?: PaymentMethod | null;
    answers?: StudentAnswers;
    ideaAnswers?: IdeaAnswers;
  }): Promise<string> {
    ensureInitialized();
    const students = readStudentsSync();
    let matched = students.find((s) => s.vaultSessionId === params.vaultSessionId);

    // If current active browser session has no vaultSessionId yet & matches mode, claim it cleanly
    if (!matched) {
      const activeId = window.localStorage.getItem(ACTIVE_SESSION_KEY);
      const activeRec = activeId
        ? students.find(
            (s) =>
              s.sessionId === activeId &&
              !s.vaultSessionId &&
              s.qaTranscript.length === 0
          )
        : undefined;
      if (activeRec) {
        matched = activeRec;
      }
    }

    const now = new Date().toISOString();
    const resolvedName =
      params.fullName?.trim() ||
      (params.mode === 'idea' ? 'Guest Founder' : 'Guest Student');

    if (matched) {
      window.localStorage.setItem(ACTIVE_SESSION_KEY, matched.sessionId);
      updateStudentSync(matched.sessionId, (s) => ({
        ...s,
        counselorMode: params.mode,
        name:
          s.name === 'New Visitor' || s.name === 'Guest Founder' || s.name === 'Guest Student'
            ? resolvedName
            : s.name,
        vaultUserId: params.vaultUserId,
        vaultSessionId: params.vaultSessionId,
        phoneWhatsApp: params.phone || s.phoneWhatsApp,
        language: params.language,
        isLiveSession: true,
        isRealUser: true,
        ...(params.messages?.length ? { chatTranscript: params.messages } : {}),
        ...(params.answers && Object.keys(params.answers).length
          ? { answers: mergeCareerAnswers(s.answers, params.answers) }
          : {}),
        ...(params.ideaAnswers && Object.keys(params.ideaAnswers).length
          ? { ideaAnswers: params.ideaAnswers }
          : {}),
        ...(params.paymentVerificationStatus === 'PENDING_MANUAL_REVIEW'
          ? { status: 'Pending Verification' as const }
          : params.paymentVerificationStatus === 'REJECTED'
          ? { status: 'Paywall Reached - Unpaid' as const }
          : params.isPaid && s.payment?.verificationStatus !== 'PENDING_MANUAL_REVIEW'
          ? { status: 'Paid (PKR 99)' as const }
          : {}),
        lastActiveAt: now,
      }));
      return matched.sessionId;
    }

    const newSessionId = `SV-LIVE-${Math.floor(1000 + Math.random() * 9000)}-${Date.now()
      .toString(36)
      .slice(-3)
      .toUpperCase()}`;
    window.localStorage.setItem(ACTIVE_SESSION_KEY, newSessionId);
    const existingVouchers = new Set(students.map((s) => s.voucherCode));
    const uniqueVoucher = generateUniqueVoucherCode(existingVouchers);

    const initialStatus =
      params.paymentVerificationStatus === 'PENDING_MANUAL_REVIEW'
        ? 'Pending Verification'
        : params.paymentVerificationStatus === 'REJECTED'
        ? 'Paywall Reached - Unpaid'
        : params.isPaid
        ? 'Paid (PKR 99)'
        : 'In Progress';

    const created: AdminStudentRecord = normalizeStudentRecord({
      sessionId: newSessionId,
      counselorMode: params.mode,
      name: resolvedName,
      ageGroup: 'Pending',
      city: 'Pending',
      education: 'Pending',
      device: 'Pending',
      deviceBrowser: detectDeviceBrowser(),
      language: params.language,
      status: initialStatus,
      answers: params.answers || {},
      ...(params.ideaAnswers ? { ideaAnswers: params.ideaAnswers } : {}),
      qaTranscript: [],
      chatTranscript: params.messages || [],
      recommendedSkill: 'Pending Assessment',
      backupSkills: [],
      voucherCode: uniqueVoucher,
      voucherCopied: false,
      voucherRedeemed: false,
      roadmapCompletionPercent: 0,
      checkedTaskIds: [],
      courseClicks: [],
      viralTelemetry: {
        pollsCreated: 0,
        dnaCardsShared: 0,
        dailyCheckinsCount: 0,
        referralCode: `SV-REF-${newSessionId.slice(-4)}`,
        referredCount: 0,
        actionKitCopiedCount: 0,
      },
      adminNotes: '',
      createdAt: now,
      lastActiveAt: now,
      isLiveSession: true,
      isRealUser: true,
      vaultUserId: params.vaultUserId,
      vaultSessionId: params.vaultSessionId,
      phoneWhatsApp: params.phone,
      reportStatus: 'Pending',
    });

    writeStudentsSync([created, ...students]);
    void pushStudentRecordToSupabase(created);
    appendLogSync(
      newSessionId,
      resolvedName,
      'SESSION_STARTED',
      `Live ${params.mode === 'idea' ? 'Founder' : 'Student'} session linked (${resolvedName})`
    );
    return newSessionId;
  },

  async syncChatSnapshot(params: {
    messages: ChatMessage[];
    mode: CounselorMode;
    language: Language;
  }): Promise<void> {
    const student = getOrCreateActiveStudentSync(params.language, params.mode);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      counselorMode: params.mode,
      chatTranscript: params.messages,
      isRealUser: true,
      lastActiveAt: new Date().toISOString(),
    }));
  },

  async recordQuestionAnswer(params: {
    questionNumber: number;
    questionId: keyof StudentAnswers;
    questionCode?: string;
    subQuestionId?: string;
    questionText: string;
    answerText: string;
    selectedKey?: string;
    hiddenBackendValue?: string;
    inputMethod: InputMethod;
    responseTimeSeconds?: number;
    updatedAnswers: StudentAnswers;
    language: Language;
    chatTranscript?: ChatMessage[];
    vaultUserId?: string;
    vaultSessionId?: string;
    userName?: string;
    userPhone?: string;
  }): Promise<void> {
    const student = getOrCreateActiveStudentSync(params.language, 'career');
    const now = new Date().toISOString();
    const rawIntro =
      params.updatedAnswers.nameAndAge ||
      params.updatedAnswers.career_answers_27?.Q01?.textResponse ||
      params.updatedAnswers.career_answers_27?.Q01?.textResponse;
    const firstName = rawIntro
      ? extractFirstName(rawIntro)
      : params.userName || student.name;
    const ageGroup =
      rawIntro?.split(',')[1]?.trim() || student.ageGroup;
    const voucherCode = student.voucherCode;
    const newItemKey =
      params.subQuestionId || params.questionCode || `q-${params.questionNumber}`;

    updateStudentSync(student.sessionId, (s) => {
      const filtered = s.qaTranscript.filter((item) => {
        const existingKey =
          item.subQuestionId || item.questionCode || `q-${item.questionNumber}`;
        return existingKey !== newItemKey;
      });
      const nextTranscript = [
        ...filtered,
        {
          questionNumber: params.questionNumber,
          questionId: params.questionId,
          ...(params.questionCode ? { questionCode: params.questionCode } : {}),
          ...(params.subQuestionId ? { subQuestionId: params.subQuestionId } : {}),
          questionText: params.questionText,
          answerText: params.answerText,
          ...(params.selectedKey ? { selectedKey: params.selectedKey } : {}),
          ...(params.hiddenBackendValue
            ? { hiddenBackendValue: params.hiddenBackendValue }
            : {}),
          inputMethod: params.inputMethod,
          ...(params.responseTimeSeconds !== undefined
            ? { responseTimeSeconds: params.responseTimeSeconds }
            : {}),
          timestamp: now,
        },
      ].sort((a, b) =>
        a.questionNumber !== b.questionNumber
          ? a.questionNumber - b.questionNumber
          : a.timestamp.localeCompare(b.timestamp)
      );

      return {
        ...s,
        counselorMode: 'career',
        name: firstName,
        ageGroup,
        city: params.updatedAnswers.city || s.city,
        education: params.updatedAnswers.education || s.education,
        device: params.updatedAnswers.device || s.device,
        language: params.language,
        answers: mergeCareerAnswers(s.answers, params.updatedAnswers),
        qaTranscript: nextTranscript,
        ...(params.chatTranscript ? { chatTranscript: params.chatTranscript } : {}),
        ...(params.vaultUserId ? { vaultUserId: params.vaultUserId } : {}),
        ...(params.vaultSessionId ? { vaultSessionId: params.vaultSessionId } : {}),
        ...(params.userPhone ? { phoneWhatsApp: params.userPhone } : {}),
        isRealUser: true,
        voucherCode,
        lastActiveAt: now,
      };
    });

    const speedNote =
      params.responseTimeSeconds !== undefined
        ? ` Â· ${params.responseTimeSeconds}s`
        : '';

    appendLogSync(
      student.sessionId,
      firstName,
      'QUESTION_ANSWERED',
      `Answered ${params.questionCode || `Q${params.questionNumber}`} (${params.questionId}): "${params.answerText}" [${params.inputMethod}${speedNote}]`
    );
  },

  async recordIdeaQuestionAnswer(params: {
    questionNumber: number;
    questionId: keyof IdeaAnswers;
    questionCode?: string;
    questionText: string;
    answerText: string;
    selectedKey?: string;
    inputMethod: InputMethod;
    updatedIdeaAnswers: IdeaAnswers;
    language: Language;
    responseTimeSeconds?: number;
    chatTranscript?: ChatMessage[];
    vaultUserId?: string;
    vaultSessionId?: string;
    userName?: string;
    userPhone?: string;
  }): Promise<void> {
    const student = getOrCreateActiveStudentSync(params.language, 'idea');
    const now = new Date().toISOString();
    const rawIdentity =
      params.updatedIdeaAnswers.founderIdentity || params.updatedIdeaAnswers.nameAndAge;
    const firstName = rawIdentity
      ? extractFirstName(rawIdentity)
      : params.userName || student.name;
    const parts = (rawIdentity || '').split(',').map((p) => p.trim());
    const ageGroup = parts[1] || student.ageGroup;
    const city = extractCityFromIdeaQ1(rawIdentity);

    const bp =
      params.updatedIdeaAnswers.ideaSummary ||
      params.updatedIdeaAnswers.coreBusinessIdea ||
      params.updatedIdeaAnswers.ideaCategory
        ? generateIdeaBlueprint(params.updatedIdeaAnswers, params.language)
        : null;

    const ideaAnalysis: IdeaAnalysisRecord | undefined = bp
      ? {
          ideaTitle: bp.ideaTitle,
          ideaCategory: bp.ideaCategory,
          ideaDescription:
            params.updatedIdeaAnswers.coreBusinessIdea ||
            params.updatedIdeaAnswers.ideaSummary ||
            bp.ideaTitle,
          budgetTier: bp.budgetTier,
          viabilityScore: bp.viabilityScore,
          pivotNeeded: bp.pivotNeeded,
          pivotSummary: bp.pivotSummary,
        }
      : student.ideaAnalysis;

    const newItemKey = params.questionCode || `q-${params.questionNumber}`;

    updateStudentSync(student.sessionId, (s) => {
      const filtered = s.qaTranscript.filter((item) => {
        const existingKey = item.questionCode || `q-${item.questionNumber}`;
        return existingKey !== newItemKey && item.questionNumber !== params.questionNumber;
      });
      const nextTranscript = [
        ...filtered,
        {
          questionNumber: params.questionNumber,
          questionId: params.questionId,
          ...(params.questionCode ? { questionCode: params.questionCode } : {}),
          questionText: params.questionText,
          answerText: params.answerText,
          ...(params.selectedKey ? { selectedKey: params.selectedKey } : {}),
          inputMethod: params.inputMethod,
          timestamp: now,
          ...(params.responseTimeSeconds !== undefined
            ? { responseTimeSeconds: params.responseTimeSeconds }
            : {}),
        },
      ].sort((a, b) => a.questionNumber - b.questionNumber);

      return {
        ...s,
        counselorMode: 'idea',
        name: firstName,
        ageGroup,
        city: city !== 'Pakistan' ? city : s.city,
        device: bp ? bp.matchedTrack.title : s.device,
        language: params.language,
        ideaAnswers: params.updatedIdeaAnswers,
        ideaAnalysis,
        recommendedSkill: bp ? bp.matchedTrack.title : s.recommendedSkill,
        qaTranscript: nextTranscript,
        ...(params.chatTranscript ? { chatTranscript: params.chatTranscript } : {}),
        ...(params.vaultUserId ? { vaultUserId: params.vaultUserId } : {}),
        ...(params.vaultSessionId ? { vaultSessionId: params.vaultSessionId } : {}),
        ...(params.userPhone ? { phoneWhatsApp: params.userPhone } : {}),
        isRealUser: true,
        lastActiveAt: now,
      };
    });

    const speedNote =
      params.responseTimeSeconds !== undefined
        ? ` Â· ${params.responseTimeSeconds}s`
        : '';

    appendLogSync(
      student.sessionId,
      firstName,
      'QUESTION_ANSWERED',
      `Answered Idea ${params.questionCode || `Q${params.questionNumber}`} (${String(params.questionId)}): "${params.answerText}" [${params.inputMethod}${speedNote}]`
    );

    if (
      (params.questionId === 'coreBusinessIdea' || params.questionId === 'ideaCategory') &&
      ideaAnalysis
    ) {
      appendLogSync(
        student.sessionId,
        firstName,
        'IDEA_SUBMITTED',
        `Submitted Idea (${ideaAnalysis.ideaCategory}): "${ideaAnalysis.ideaTitle}"`
      );
    }
  },

  async recordPaywallReached(
    answers: StudentAnswers,
    language: Language,
    mode: CounselorMode = 'career',
    ideaAnswers?: IdeaAnswers
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language, mode);
    const config = getCounselorConfigSync();

    if (mode === 'idea' && ideaAnswers) {
      const bp = generateIdeaBlueprint(ideaAnswers, language);
      const rawIdentity = ideaAnswers.founderIdentity || ideaAnswers.nameAndAge;
      const firstName = rawIdentity
        ? extractFirstName(rawIdentity)
        : student.name;

      updateStudentSync(student.sessionId, (s) => ({
        ...s,
        counselorMode: 'idea',
        name: firstName,
        status: s.status === 'Paid (PKR 99)' ? 'Paid (PKR 99)' : 'Paywall Reached - Unpaid',
        isRealUser: true,
        recommendedSkill: bp.matchedTrack.title,
        ideaAnswers,
        ideaAnalysis: {
          ideaTitle: bp.ideaTitle,
          ideaCategory: bp.ideaCategory,
          ideaDescription: ideaAnswers.coreBusinessIdea || ideaAnswers.ideaSummary || bp.ideaTitle,
          budgetTier: bp.budgetTier,
          viabilityScore: bp.viabilityScore,
          pivotNeeded: bp.pivotNeeded,
          pivotSummary: bp.pivotSummary,
        },
        lastActiveAt: new Date().toISOString(),
      }));

      appendLogSync(
        student.sessionId,
        firstName,
        'PAYWALL_REACHED',
        `Idea Mode reached PKR ${config.consultationFeePkr} Paywall after Q${config.paywallTriggerAfterQuestion} (${ideaAnswers.initialCapitalBracket || ideaAnswers.budget || 'Budget Pending'})`
      );
      return;
    }

    const tracks = generateCareerRecommendations(answers, language);
    const rawCareerIntro =
      answers.nameAndAge || answers.career_answers_27?.Q01?.textResponse;
    const firstName = rawCareerIntro
      ? extractFirstName(rawCareerIntro)
      : student.name;

    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      name: firstName,
      status: s.status === 'Paid (PKR 99)' ? 'Paid (PKR 99)' : 'Paywall Reached - Unpaid',
      isRealUser: true,
      answers: mergeCareerAnswers(s.answers, answers),
      recommendedSkill: tracks[0]?.title || s.recommendedSkill,
      backupSkills: tracks.slice(1).map((t) => t.title),
      lastActiveAt: new Date().toISOString(),
    }));

    appendLogSync(
      student.sessionId,
      firstName,
      'PAYWALL_REACHED',
      `Reached PKR ${config.consultationFeePkr} Paywall after Q${config.paywallTriggerAfterQuestion} (${answers.device || 'Device Pending'})`
    );
  },

  async recordPaymentMethodSelected(
    method: PaymentMethod,
    language: Language
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      isRealUser: true,
      lastPaymentMethodSelected: method,
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'PAYMENT_METHOD_SELECTED',
      `Selected ${method.toUpperCase()} payment method in Paywall Modal`
    );
  },

  getLivePaymentAccountSettingsSync(): LivePaymentAccountSettings | null {
    return getLivePaymentAccountSettingsSync();
  },

  async fetchLivePaymentAccountSettings(): Promise<LivePaymentAccountSettings | null> {
    const local = getLivePaymentAccountSettingsSync();
    const creds = getEffectiveSupabaseCredentials();
    if (!creds) return local;
    try {
      const res = await fetch(
        `${creds.baseUrl}/rest/v1/app_settings?select=payment_method,account_title,account_number,payload,updated_at&id=eq.live_payment_account&limit=1`,
        {
          method: 'GET',
          headers: {
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
          },
        }
      );
      if (!res.ok) return local;
      const rows = (await res.json()) as Array<{
        payment_method?: string;
        account_title?: string;
        account_number?: string;
        payload?: Partial<LivePaymentAccountSettings>;
        updated_at?: string;
      }>;
      const row = Array.isArray(rows) ? rows[0] : undefined;
      if (!row) return local;
      const paymentMethod = (
        row.payment_method ||
        row.payload?.paymentMethod ||
        ''
      ).trim();
      const accountTitle = (
        row.account_title ||
        row.payload?.accountTitle ||
        ''
      ).trim();
      const accountNumber = (
        row.account_number ||
        row.payload?.accountNumber ||
        ''
      ).trim();
      if (!paymentMethod || !accountTitle || !accountNumber) return local;
      const remote: LivePaymentAccountSettings = {
        paymentMethod,
        accountTitle,
        accountNumber,
        updatedAt:
          row.updated_at || row.payload?.updatedAt || new Date().toISOString(),
      };
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(
          LIVE_PAYMENT_SETTINGS_KEY,
          JSON.stringify(remote)
        );
        emitLivePaymentSettingsUpdated();
      }
      return remote;
    } catch {
      return local;
    }
  },

  async saveLivePaymentAccountSettings(input: {
    paymentMethod: string;
    accountTitle: string;
    accountNumber: string;
  }): Promise<{
    ok: boolean;
    saved: LivePaymentAccountSettings;
    syncedToSupabase: boolean;
    requiresReauth?: boolean;
    message: string;
  }> {
    const now = new Date().toISOString();
    const saved: LivePaymentAccountSettings = {
      paymentMethod: input.paymentMethod.trim(),
      accountTitle: input.accountTitle.trim(),
      accountNumber: input.accountNumber.trim(),
      updatedAt: now,
    };

    const applyLocalPaymentAccountSettings = () => {
      if (typeof window === 'undefined') return;
      window.localStorage.setItem(
        LIVE_PAYMENT_SETTINGS_KEY,
        JSON.stringify(saved)
      );
      // Also mirror as primary active account in sv_payment_accounts so multi-account UI stays aligned
      const currentAccounts = getPaymentAccountsSync();
      const primaryIndex = currentAccounts.findIndex(
        (a) => a.id === 'acc_live_primary'
      );
      const primaryRecord: PaymentAccountRecord = {
        id: 'acc_live_primary',
        walletName: saved.paymentMethod,
        accountTitle: saved.accountTitle,
        accountNumber: saved.accountNumber,
        isActive: true,
        createdAt:
          primaryIndex >= 0 ? currentAccounts[primaryIndex].createdAt : now,
        updatedAt: now,
      };
      const nextAccounts =
        primaryIndex >= 0
          ? currentAccounts.map((a) =>
              a.id === 'acc_live_primary' ? primaryRecord : a
            )
          : [primaryRecord, ...currentAccounts];
      writePaymentAccountsSync(nextAccounts);
      emitLivePaymentSettingsUpdated();
    };

    const creds = getEffectiveSupabaseCredentials();
    if (!creds) {
      applyLocalPaymentAccountSettings();
      return {
        ok: true,
        saved,
        syncedToSupabase: false,
        message: 'Saved locally & active immediately in PKR 99 Payment Modal.',
      };
    }

    const remoteRes = await invokeAdminAction('update_settings', {
      paymentMethod: saved.paymentMethod,
      accountTitle: saved.accountTitle,
      accountNumber: saved.accountNumber,
    });

    if (!remoteRes.ok) {
      return {
        ok: false,
        saved,
        syncedToSupabase: false,
        requiresReauth: remoteRes.requiresReauth,
        message:
          remoteRes.error ||
          'Failed to save payment account settings via admin-actions Edge Function.',
      };
    }

    applyLocalPaymentAccountSettings();
    return {
      ok: true,
      saved,
      syncedToSupabase: true,
      message:
        'Verified & saved securely via admin-actions to Supabase (app_settings) — live now in PKR 99 Modal!',
    };
  },

  getPaymentAccountsSync(): PaymentAccountRecord[] {
    return getPaymentAccountsSync();
  },

  getActivePaymentAccountsSync(): PaymentAccountRecord[] {
    return getPaymentAccountsSync().filter((a) => a.isActive);
  },

  addPaymentAccount(input: {
    walletName: string;
    accountTitle: string;
    accountNumber: string;
    qrCodeDataUrl?: string;
    isActive?: boolean;
  }): PaymentAccountRecord[] {
    const accounts = getPaymentAccountsSync();
    const now = new Date().toISOString();
    const created: PaymentAccountRecord = {
      id: `acc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      walletName: input.walletName.trim(),
      accountTitle: input.accountTitle.trim(),
      accountNumber: input.accountNumber.trim(),
      ...(input.qrCodeDataUrl ? { qrCodeDataUrl: input.qrCodeDataUrl } : {}),
      isActive: input.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    };
    const next = [...accounts, created];
    writePaymentAccountsSync(next);
    return next;
  },

  updatePaymentAccount(
    id: string,
    patch: Partial<
      Pick<
        PaymentAccountRecord,
        'walletName' | 'accountTitle' | 'accountNumber' | 'qrCodeDataUrl' | 'isActive'
      >
    >
  ): PaymentAccountRecord[] {
    const accounts = getPaymentAccountsSync();
    const now = new Date().toISOString();
    const next = accounts.map((acc) => {
      if (acc.id !== id) return acc;
      const nextQr =
        patch.qrCodeDataUrl === ''
          ? undefined
          : patch.qrCodeDataUrl !== undefined
          ? patch.qrCodeDataUrl
          : acc.qrCodeDataUrl;
      return {
        ...acc,
        ...(patch.walletName !== undefined ? { walletName: patch.walletName.trim() } : {}),
        ...(patch.accountTitle !== undefined
          ? { accountTitle: patch.accountTitle.trim() }
          : {}),
        ...(patch.accountNumber !== undefined
          ? { accountNumber: patch.accountNumber.trim() }
          : {}),
        ...(patch.isActive !== undefined ? { isActive: patch.isActive } : {}),
        qrCodeDataUrl: nextQr,
        updatedAt: now,
      };
    });
    writePaymentAccountsSync(next);
    return next;
  },

  togglePaymentAccountActive(id: string): PaymentAccountRecord[] {
    const accounts = getPaymentAccountsSync();
    const now = new Date().toISOString();
    const next = accounts.map((acc) =>
      acc.id === id ? { ...acc, isActive: !acc.isActive, updatedAt: now } : acc
    );
    writePaymentAccountsSync(next);
    return next;
  },

  deletePaymentAccount(id: string): PaymentAccountRecord[] {
    const accounts = getPaymentAccountsSync();
    const next = accounts.filter((acc) => acc.id !== id);
    writePaymentAccountsSync(next);
    return next;
  },

  isTidUsed(rawTid: string): boolean {
    const clean = normalizeTransactionId(rawTid);
    if (!clean) return false;
    if (userVaultStore.isTransactionIdUsed(clean)) return true;
    const students = readStudentsSync();
    return students.some(
      (s) =>
        s.payment?.transactionId &&
        normalizeTransactionId(s.payment.transactionId) === clean
    );
  },

  async checkDuplicateTidInSupabase(rawTid: string): Promise<boolean> {
    const cleanTid = normalizeTransactionId(rawTid);
    if (!cleanTid) return false;
    const creds = getEffectiveSupabaseCredentials();
    if (!creds) return false;
    try {
      const res = await fetch(
        `${creds.baseUrl}/rest/v1/payments?select=tid&tid=eq.${encodeURIComponent(cleanTid)}&limit=1`,
        {
          method: 'GET',
          headers: {
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
          },
        }
      );
      if (!res.ok) return false;
      const rows = (await res.json()) as Array<{ tid?: string }>;
      return Array.isArray(rows) && rows.length > 0;
    } catch {
      return false;
    }
  },

  isScreenshotHashUsed(rawHash: string): boolean {
    const clean = String(rawHash || '').trim().toLowerCase();
    if (!clean) return false;
    if (userVaultStore.isScreenshotHashUsed(clean)) return true;
    const students = readStudentsSync();
    return students.some(
      (s) =>
        s.payment?.screenshotHash &&
        s.payment.screenshotHash.trim().toLowerCase() === clean
    );
  },

  isReceiptSignatureUsed(fileName: string, fileSize: number): boolean {
    return userVaultStore.isReceiptSignatureUsed(fileName, fileSize);
  },

  recordReceiptSignature(fileName: string, fileSize: number): void {
    userVaultStore.recordReceiptSignature(fileName, fileSize);
  },

  async recordManualPaymentSubmitted(params: {
    method: PaymentMethod;
    accountId: string;
    walletName: string;
    accountTitle: string;
    recipientNumber: string;
    senderAccountNameOrNumber: string;
    transactionId: string;
    screenshotDataUrl: string;
    screenshotHash: string;
    screenshotFile?: File;
    answers: StudentAnswers;
    language: Language;
    sessionId?: string;
    userId?: string;
    userName?: string;
    mode?: CounselorMode;
    ideaAnswers?: IdeaAnswers;
  }): Promise<void> {
    const mode = params.mode || 'career';
    const student = getOrCreateActiveStudentSync(params.language, mode);
    const config = getCounselorConfigSync();
    const gross = config.consultationFeePkr;
    const fee = calculateGatewayFee(params.method, gross);
    const net = gross - fee;
    const txnId = normalizeTransactionId(params.transactionId);
    const cleanHash = params.screenshotHash.trim().toLowerCase();
    const now = new Date().toISOString();
    const rawName =
      mode === 'idea'
        ? params.ideaAnswers?.founderIdentity || params.ideaAnswers?.nameAndAge
        : params.answers.nameAndAge || params.answers.career_answers_27?.Q01?.textResponse;
    const firstName =
      params.userName?.trim() ||
      (rawName ? extractFirstName(rawName) : student.name);

    // Ensure anti-fraud permanent blacklists also record this TID & SHA-256 hash
    userVaultStore.recordUsedTid(txnId);
    userVaultStore.recordUsedScreenshotHash(cleanHash);

    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      counselorMode: mode,
      name: firstName,
      status: 'Pending Verification',
      isRealUser: true,
      lastPaymentMethodSelected: params.method,
      payment: {
        transactionId: txnId,
        method: params.method,
        grossAmountPkr: gross,
        gatewayFeePkr: fee,
        netAmountPkr: net,
        timestamp: now,
        status: 'Pending Verification',
        accountId: params.accountId,
        walletName: params.walletName,
        accountTitle: params.accountTitle,
        recipientNumber: params.recipientNumber,
        senderAccountNameOrNumber: params.senderAccountNameOrNumber.trim(),
        screenshotDataUrl: params.screenshotDataUrl,
        screenshotHash: cleanHash,
        verificationStatus: 'PENDING_MANUAL_REVIEW',
      },
      lastActiveAt: now,
    }));

    const receiptUrl = params.screenshotFile
      ? await uploadReceiptScreenshot(params.screenshotFile)
      : null;
    const proofUrl = receiptUrl || params.screenshotDataUrl;
    if (receiptUrl) {
      updateStudentSync(student.sessionId, (s) => ({
        ...s,
        payment: s.payment
          ? { ...s.payment, screenshotDataUrl: receiptUrl }
          : s.payment,
        lastActiveAt: now,
      }));
    }

    await pushPaymentProofToSupabase({
      userName: firstName,
      phone: params.senderAccountNameOrNumber.trim(),
      mobile: student.phoneWhatsApp || params.senderAccountNameOrNumber.trim(),
      userId: params.userId || student.vaultUserId,
      sessionId: params.sessionId || student.vaultSessionId || student.sessionId,
      method: params.walletName,
      tid: txnId,
      amountPkr: gross,
      screenshotPreview: proofUrl,
      receiptUrl,
      proofUrl,
      status: 'pending',
      createdAt: now,
    });

    appendLogSync(
      student.sessionId,
      firstName,
      'PAYMENT_SUBMITTED',
      `Submitted PKR ${gross} manual proof via ${params.walletName} (TID: ${txnId} Â· Sender: ${params.senderAccountNameOrNumber.trim()}) — awaiting Admin review`
    );
  },

  async recordPaymentVerified(
    method: PaymentMethod,
    answers: StudentAnswers,
    language: Language,
    mode: CounselorMode = 'career',
    ideaAnswers?: IdeaAnswers,
    providedTransactionId?: string
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language, mode);
    const config = getCounselorConfigSync();
    const gross = config.consultationFeePkr;
    const fee = calculateGatewayFee(method, gross);
    const net = gross - fee;
    const txnId =
      normalizeTransactionId(providedTransactionId || '') ||
      `TXN-PK-${Math.floor(850000 + Math.random() * 149000)}`;
    const now = new Date().toISOString();
    const rawName =
      mode === 'idea'
        ? ideaAnswers?.founderIdentity || ideaAnswers?.nameAndAge
        : answers.nameAndAge || answers.career_answers_27?.Q01?.textResponse;
    const firstName = rawName ? extractFirstName(rawName) : student.name;

    userVaultStore.recordUsedTid(txnId);

    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      counselorMode: mode,
      name: firstName,
      status: 'Paid (PKR 99)',
      isRealUser: true,
      payment: {
        transactionId: txnId,
        method,
        grossAmountPkr: gross,
        gatewayFeePkr: fee,
        netAmountPkr: net,
        timestamp: now,
        status: 'Verified',
        verificationStatus: 'APPROVED',
        reviewedAt: now,
      },
      lastActiveAt: now,
    }));

    appendLogSync(
      student.sessionId,
      firstName,
      'PAYMENT_VERIFIED',
      `Verified PKR ${gross} via ${method.toUpperCase()} (${txnId}) Â· Net PKR ${net}`
    );
  },

  async recordRoadmapGenerated(
    answers: StudentAnswers,
    language: Language,
    mode: CounselorMode = 'career',
    ideaAnswers?: IdeaAnswers
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language, mode);
    const voucherCode = student.voucherCode;

    if (mode === 'idea' && ideaAnswers) {
      const bp = generateIdeaBlueprint(ideaAnswers, language);
      const rawIdentity = ideaAnswers.founderIdentity || ideaAnswers.nameAndAge;
      const firstName = rawIdentity
        ? extractFirstName(rawIdentity)
        : student.name;
      const ideaAnalysis: IdeaAnalysisRecord = {
        ideaTitle: bp.ideaTitle,
        ideaCategory: bp.ideaCategory,
        ideaDescription:
          ideaAnswers.coreBusinessIdea || ideaAnswers.ideaSummary || bp.ideaTitle,
        budgetTier: bp.budgetTier,
        viabilityScore: bp.viabilityScore,
        pivotNeeded: bp.pivotNeeded,
        pivotSummary: bp.pivotSummary,
      };

      updateStudentSync(student.sessionId, (s) => ({
        ...s,
        counselorMode: 'idea',
        name: firstName,
        isRealUser: true,
        ideaAnswers,
        ideaAnalysis,
        recommendedSkill: bp.matchedTrack.title,
        backupSkills: [],
        voucherCode,
        lastActiveAt: new Date().toISOString(),
      }));

      appendLogSync(
        student.sessionId,
        firstName,
        'ROADMAP_GENERATED',
        `Generated Idea Blueprint (${bp.viabilityScore}% Viability): "${bp.ideaTitle}" Â· Voucher ${voucherCode}`
      );
      return;
    }

    const tracks = generateCareerRecommendations(answers, language);
    const rawCareerIntro =
      answers.nameAndAge || answers.career_answers_27?.Q01?.textResponse;
    const firstName = rawCareerIntro
      ? extractFirstName(rawCareerIntro)
      : student.name;

    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      name: firstName,
      isRealUser: true,
      answers: mergeCareerAnswers(s.answers, answers),
      recommendedSkill: tracks[0]?.title || s.recommendedSkill,
      backupSkills: tracks.slice(1).map((t) => t.title),
      voucherCode,
      lastActiveAt: new Date().toISOString(),
    }));

    appendLogSync(
      student.sessionId,
      firstName,
      'ROADMAP_GENERATED',
      `Generated 6-month roadmap: #1 "${tracks[0]?.title}" Â· Voucher ${voucherCode}`
    );
  },

  async recordTaskToggled(params: {
    taskId: string;
    taskTitle: string;
    checked: boolean;
    totalTasksInTrack: number;
    completedTasksMap: Record<string, boolean>;
    language: Language;
  }): Promise<void> {
    const student = getOrCreateActiveStudentSync(params.language);
    const checkedIds = Object.entries(params.completedTasksMap)
      .filter(([, val]) => val)
      .map(([id]) => id);
    const pct =
      params.totalTasksInTrack > 0
        ? Math.min(100, Math.round((checkedIds.length / params.totalTasksInTrack) * 100))
        : 0;

    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      checkedTaskIds: checkedIds,
      roadmapCompletionPercent: pct,
      lastActiveAt: new Date().toISOString(),
    }));

    appendLogSync(
      student.sessionId,
      student.name,
      'ROADMAP_TASK_CHECKED',
      `${params.checked ? 'Ticked' : 'Unticked'} task: "${params.taskTitle}" (${pct}% complete)`
    );
  },

  async recordVoucherCopied(voucherCode: string, language: Language): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      voucherCopied: true,
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'VOUCHER_COPIED',
      `Copied VIP Smart Learning voucher ${voucherCode}`
    );
  },

  async recordCourseFunnelClick(
    action: CourseClickRecord['action'],
    courseName: string,
    language: Language
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    const now = new Date().toISOString();
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      courseClicks: [...s.courseClicks, { action, courseName, timestamp: now }],
      lastActiveAt: now,
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'COURSE_FUNNEL_CLICKED',
      `${action}: "${courseName}"`
    );
  },

  async recordReportExported(
    exportKind:
      | 'PDF Report Print'
      | 'Parents Brief Copied'
      | 'WhatsApp Summary Shared'
      | '4-Page Career Blueprint PDF'
      | 'Offline Career HTML Report',
    language: Language
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    appendLogSync(
      student.sessionId,
      student.name,
      'REPORT_EXPORTED',
      `Exported blueprint: ${exportKind}`
    );
  },

  async recordPhysicalMeeting(params: {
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
    language: Language;
  }): Promise<PhysicalMeetingRecord> {
    const student = getOrCreateActiveStudentSync(params.language);
    const bookingId = `MTG-${Math.floor(4100 + Math.random() * 5800)}`;
    const now = new Date().toISOString();
    const meetingType: ConsultationMeetingType = params.meetingType || 'physical';
    const meetingPlatform: ConsultationMeetingPlatform =
      meetingType === 'online'
        ? params.meetingPlatform === 'zoom'
          ? 'zoom'
          : 'google_meet'
        : 'in_person';
    const record: PhysicalMeetingRecord = {
      bookingId,
      studentName: params.studentName || student.name,
      ...(params.email?.trim() ? { email: params.email.trim() } : {}),
      phoneWhatsApp: params.phoneWhatsApp,
      ...(params.city?.trim() ? { city: params.city.trim() } : {}),
      meetingType,
      meetingPlatform,
      date: params.date,
      timeSlot: params.timeSlot,
      campus: params.campus,
      bringingParents: params.bringingParents,
      recommendedSkill: params.recommendedSkill,
      status: 'Pending',
      bookedAt: now,
    };

    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      name: params.studentName || s.name,
      city: params.city?.trim() || s.city,
      phoneWhatsApp: params.phoneWhatsApp || s.phoneWhatsApp,
      physicalMeeting: record,
      lastActiveAt: now,
    }));

    const modeLabel =
      meetingType === 'online'
        ? meetingPlatform === 'zoom'
          ? 'Online (Zoom)'
          : 'Online (Google Meet)'
        : 'Physical Meeting';

    appendLogSync(
      student.sessionId,
      record.studentName,
      'MEETING_BOOKED',
      `Booked ${modeLabel} (${bookingId}) on ${params.date} at ${params.timeSlot}${
        record.city ? ` Â· City: ${record.city}` : ''
      }`
    );

    return record;
  },

  async recordPollCreated(pollId: string, title: string, language: Language): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      viralTelemetry: {
        ...(s.viralTelemetry || {
          pollsCreated: 0,
          dnaCardsShared: 0,
          dailyCheckinsCount: 0,
          referralCode: `SV-${student.name.slice(0, 4).toUpperCase()}`,
          referredCount: 0,
          actionKitCopiedCount: 0,
        }),
        pollsCreated: (s.viralTelemetry?.pollsCreated || 0) + 1,
      },
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'POLL_CREATED',
      `Created Anonymous Friend Poll (${pollId}) for "${title.slice(0, 48)}"`
    );
  },

  async recordDnaCardShared(title: string, language: Language): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      viralTelemetry: {
        ...(s.viralTelemetry || {
          pollsCreated: 0,
          dnaCardsShared: 0,
          dailyCheckinsCount: 0,
          referralCode: `SV-${student.name.slice(0, 4).toUpperCase()}`,
          referredCount: 0,
          actionKitCopiedCount: 0,
        }),
        dnaCardsShared: (s.viralTelemetry?.dnaCardsShared || 0) + 1,
      },
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'DNA_CARD_SHARED',
      `Shared Verified DNA Card for "${title.slice(0, 48)}"`
    );
  },

  async recordDailyCheckin(dayNumber: number, language: Language): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      viralTelemetry: {
        ...(s.viralTelemetry || {
          pollsCreated: 0,
          dnaCardsShared: 0,
          dailyCheckinsCount: 0,
          referralCode: `SV-${student.name.slice(0, 4).toUpperCase()}`,
          referredCount: 0,
          actionKitCopiedCount: 0,
        }),
        dailyCheckinsCount: Math.max(s.viralTelemetry?.dailyCheckinsCount || 0, dayNumber),
      },
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'DAILY_CHECKIN_COMPLETED',
      `Completed Day ${dayNumber} Accountability Check-In`
    );
  },

  async recordReferralLinkCopied(
    referralCode: string,
    referredCount: number,
    language: Language
  ): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      viralTelemetry: {
        ...(s.viralTelemetry || {
          pollsCreated: 0,
          dnaCardsShared: 0,
          dailyCheckinsCount: 0,
          referralCode,
          referredCount,
          actionKitCopiedCount: 0,
        }),
        referralCode,
        referredCount,
      },
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'REFERRAL_LINK_COPIED',
      `Copied Referral Link (smartvision.pk/?ref=${referralCode}) Â· ${referredCount} friends joined`
    );
  },

  async recordActionKitCopied(tabLabel: string, language: Language): Promise<void> {
    const student = getOrCreateActiveStudentSync(language);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      viralTelemetry: {
        ...(s.viralTelemetry || {
          pollsCreated: 0,
          dnaCardsShared: 0,
          dailyCheckinsCount: 0,
          referralCode: `SV-${student.name.slice(0, 4).toUpperCase()}`,
          referredCount: 0,
          actionKitCopiedCount: 0,
        }),
        actionKitCopiedCount: (s.viralTelemetry?.actionKitCopiedCount || 0) + 1,
      },
      lastActiveAt: new Date().toISOString(),
    }));
    appendLogSync(
      student.sessionId,
      student.name,
      'ACTION_KIT_COPIED',
      `Copied Day-1 Action Kit asset: ${tabLabel}`
    );
  },

  async updateMeetingStatus(
    sessionId: string,
    status: MeetingStatus
  ): Promise<AdminStudentRecord[]> {
    updateStudentSync(sessionId, (s) =>
      s.physicalMeeting
        ? {
            ...s,
            physicalMeeting: {
              ...s.physicalMeeting,
              status,
            },
          }
        : s
    );
    return readStudentsSync();
  },

  async toggleVoucherRedeemed(sessionId: string): Promise<AdminStudentRecord[]> {
    updateStudentSync(sessionId, (s) => ({
      ...s,
      voucherRedeemed: !s.voucherRedeemed,
    }));
    return readStudentsSync();
  },

  async addAdminNote(sessionId: string, note: string): Promise<AdminStudentRecord[]> {
    updateStudentSync(sessionId, (s) => ({
      ...s,
      adminNotes: note,
    }));
    return readStudentsSync();
  },

  async deleteStudentRecord(sessionId: string): Promise<AdminStudentRecord[]> {
    const next = readStudentsSync().filter((s) => s.sessionId !== sessionId);
    writeStudentsSync(next);
    return next;
  },

  async adminVerifyPayment(
    sessionId: string,
    identifiers?: {
      paymentId?: string;
      tid?: string;
      userId?: string;
      mobile?: string;
    }
  ): Promise<{
    students: AdminStudentRecord[];
    ok: boolean;
    requiresReauth?: boolean;
    error?: string;
  }> {
    const config = getCounselorConfigSync();
    const now = new Date().toISOString();
    const target = readStudentsSync().find((s) => s.sessionId === sessionId);
    const lockKeys = paymentLockKeys(
      sessionId,
      identifiers?.tid || target?.payment?.transactionId
    );
    lockKeys.forEach((key) => inFlightPaymentIds.add(key));
    try {
    if (!target) {
      const remote = await invokeAdminAction('approve_payment_and_unlock', {
        sessionId,
        paymentId: identifiers?.paymentId || '',
        payment_id: identifiers?.paymentId || '',
        tid: identifiers?.tid || '',
        userId: identifiers?.userId || '',
        mobile: identifiers?.mobile || '',
      });
      return {
        students: readStudentsSync(),
        ok: remote.ok,
        requiresReauth: remote.requiresReauth,
        error: remote.error,
      };
    }

    const method: PaymentMethod =
      target.payment?.method || target.lastPaymentMethodSelected || 'jazzcash';
    const gross = config.consultationFeePkr;
    const fee = calculateGatewayFee(method, gross);
    const net = gross - fee;
    const txnId =
      identifiers?.tid ||
      target.payment?.transactionId ||
      `ADM-VER-${Math.floor(100000 + Math.random() * 899999)}`;

    const remoteRes = await updatePaymentStatusInSupabase(txnId, 'approved', {
      sessionId: target.vaultSessionId || target.sessionId,
      paymentId: identifiers?.paymentId,
      tid: txnId,
      userId: identifiers?.userId || target.vaultUserId,
      mobile: identifiers?.mobile || target.phoneWhatsApp || target.payment?.senderAccountNameOrNumber,
    });
    if (!remoteRes.ok) {
      return {
        students: readStudentsSync(),
        ok: false,
        requiresReauth: remoteRes.requiresReauth,
        error:
          remoteRes.error ||
          'Failed to approve payment via server-side admin-actions Edge Function.',
      };
    }

    userVaultStore.recordUsedTid(txnId);
    if (target.payment?.screenshotHash) {
      userVaultStore.recordUsedScreenshotHash(target.payment.screenshotHash);
    }

    updateStudentSync(sessionId, (s) => ({
      ...s,
      status: 'Paid (PKR 99)',
      approvedAt: now,
      payment: {
        ...(s.payment || {}),
        transactionId: txnId,
        method,
        grossAmountPkr: gross,
        gatewayFeePkr: fee,
        netAmountPkr: net,
        timestamp: s.payment?.timestamp || now,
        status: 'Verified',
        verificationStatus: 'APPROVED',
        reviewedAt: now,
        rejectionReason: undefined,
      },
      lastActiveAt: now,
    }));

    userVaultStore.adminSetSessionPaymentState({
      vaultSessionId: target.vaultSessionId,
      vaultUserId: target.vaultUserId,
      transactionId: txnId,
      mode: target.counselorMode,
      verified: true,
      verificationStatus: 'APPROVED',
      method,
      amountPkr: gross,
    });

    appendLogSync(
      sessionId,
      target.name,
      'PAYMENT_VERIFIED',
      `Admin approved PKR ${gross} payment proof (${txnId}) via ${
        target.payment?.walletName || method
      }`
    );

    return { students: readStudentsSync(), ok: true };
    } finally {
      lockKeys.forEach((key) => inFlightPaymentIds.delete(key));
    }
  },

  async adminRejectPayment(
    sessionId: string,
    rejectionReason?: string
  ): Promise<{
    students: AdminStudentRecord[];
    ok: boolean;
    requiresReauth?: boolean;
    error?: string;
  }> {
    const now = new Date().toISOString();
    const target = readStudentsSync().find((s) => s.sessionId === sessionId);
    const lockKeys = paymentLockKeys(
      sessionId,
      target?.payment?.transactionId
    );
    lockKeys.forEach((key) => inFlightPaymentIds.add(key));
    try {
    if (!target) {
      const remote = await invokeAdminAction('reject_payment', {
        sessionId,
        status: 'rejected',
        reason: rejectionReason || '',
      });
      return {
        students: readStudentsSync(),
        ok: remote.ok,
        requiresReauth: remote.requiresReauth,
        error: remote.error,
      };
    }

    if (!target.payment) {
      const remote = await invokeAdminAction('reject_payment', {
        sessionId,
        status: 'rejected',
        reason: rejectionReason || '',
      });
      if (!remote.ok) {
        return {
          students: readStudentsSync(),
          ok: false,
          requiresReauth: remote.requiresReauth,
          error: remote.error,
        };
      }
    }

    if (target.payment) {
      const remoteRes = await updatePaymentStatusInSupabase(
        target.payment.transactionId || '',
        'rejected',
        {
          sessionId: target.vaultSessionId || target.sessionId,
          userId: target.vaultUserId,
          mobile: target.phoneWhatsApp || target.payment.senderAccountNameOrNumber,
          reason: rejectionReason || '',
        }
      );
      if (!remoteRes.ok) {
        return {
          students: readStudentsSync(),
          ok: false,
          requiresReauth: remoteRes.requiresReauth,
          error:
            remoteRes.error ||
            'Failed to reject payment via server-side admin-actions Edge Function.',
        };
      }
      userVaultStore.recordUsedTid(target.payment.transactionId);
    }
    if (target.payment?.screenshotHash) {
      userVaultStore.recordUsedScreenshotHash(target.payment.screenshotHash);
    }

    const reason =
      rejectionReason?.trim() ||
      'Payment proof rejected by Admin (Fake or Invalid TID/Screenshot).';

    updateStudentSync(sessionId, (s) => ({
      ...s,
      status: 'Paywall Reached - Unpaid',
      ...(s.payment
        ? {
            payment: {
              ...s.payment,
              status: 'Rejected' as const,
              verificationStatus: 'REJECTED' as const,
              reviewedAt: now,
              rejectionReason: reason,
            },
          }
        : {}),
      lastActiveAt: now,
    }));

    userVaultStore.adminSetSessionPaymentState({
      vaultSessionId: target.vaultSessionId,
      vaultUserId: target.vaultUserId,
      transactionId: target.payment?.transactionId,
      mode: target.counselorMode,
      verified: false,
      verificationStatus: 'REJECTED',
      rejectionReason: reason,
    });

    appendLogSync(
      sessionId,
      target.name,
      'PAYMENT_REJECTED',
      `Admin rejected payment proof${
        target.payment?.transactionId ? ` (${target.payment.transactionId})` : ''
      } — blacklisted TID & screenshot hash`
    );

    return { students: readStudentsSync(), ok: true };
    } finally {
      lockKeys.forEach((key) => inFlightPaymentIds.delete(key));
    }
  },

  async saveAdminReportDraft(
    sessionId: string,
    params: {
      content: string;
      viabilityScore?: number;
      customCoachingNotes?: string;
      generatedByAi?: boolean;
    }
  ): Promise<AdminStudentRecord[]> {
    const now = new Date().toISOString();
    updateStudentSync(sessionId, (s) => {
      const nextReport: AdminGeneratedReport = {
        content: params.content,
        ...(params.viabilityScore !== undefined
          ? { viabilityScore: params.viabilityScore }
          : s.adminGeneratedReport?.viabilityScore !== undefined
          ? { viabilityScore: s.adminGeneratedReport.viabilityScore }
          : {}),
        ...(params.customCoachingNotes !== undefined
          ? { customCoachingNotes: params.customCoachingNotes }
          : s.adminGeneratedReport?.customCoachingNotes !== undefined
          ? { customCoachingNotes: s.adminGeneratedReport.customCoachingNotes }
          : {}),
        generatedByAi:
          params.generatedByAi ?? s.adminGeneratedReport?.generatedByAi ?? false,
        generatedAt:
          s.adminGeneratedReport?.generatedAt ||
          (params.generatedByAi ? now : undefined),
        ...(s.adminGeneratedReport?.publishedToVaultAt
          ? { publishedToVaultAt: s.adminGeneratedReport.publishedToVaultAt }
          : {}),
        updatedAt: now,
      };
      return {
        ...s,
        adminGeneratedReport: nextReport,
        reportStatus:
          s.reportStatus === 'Published to Vault'
            ? 'Published to Vault'
            : 'Generated',
        lastActiveAt: now,
      };
    });
    return readStudentsSync();
  },

  async publishAdminReportToVault(
    sessionId: string,
    params: {
      content: string;
      viabilityScore?: number;
      customCoachingNotes?: string;
      generatedByAi?: boolean;
    }
  ): Promise<{ students: AdminStudentRecord[]; vaultLinked: boolean }> {
    const now = new Date().toISOString();
    const target = readStudentsSync().find((s) => s.sessionId === sessionId);
    if (!target) return { students: readStudentsSync(), vaultLinked: false };

    const vaultSession = userVaultStore.publishAdminReportToSession({
      vaultSessionId: target.vaultSessionId,
      vaultUserId: target.vaultUserId,
      transactionId: target.payment?.transactionId,
      mode: target.counselorMode,
      content: params.content,
      viabilityScore: params.viabilityScore,
      customCoachingNotes: params.customCoachingNotes,
    });

    updateStudentSync(sessionId, (s) => ({
      ...s,
      adminGeneratedReport: {
        content: params.content,
        ...(params.viabilityScore !== undefined
          ? { viabilityScore: params.viabilityScore }
          : {}),
        ...(params.customCoachingNotes !== undefined
          ? { customCoachingNotes: params.customCoachingNotes }
          : {}),
        generatedByAi:
          params.generatedByAi ?? s.adminGeneratedReport?.generatedByAi ?? false,
        generatedAt: s.adminGeneratedReport?.generatedAt || now,
        publishedToVaultAt: now,
        updatedAt: now,
      },
      reportStatus: 'Published to Vault',
      lastActiveAt: now,
    }));

    appendLogSync(
      sessionId,
      target.name,
      'REPORT_EXPORTED',
      `Admin published personalized ${
        target.counselorMode === 'idea' ? 'Venture' : 'Career'
      } Report to User's My Vault`
    );

    return {
      students: readStudentsSync(),
      vaultLinked: Boolean(vaultSession),
    };
  },

  async syncAuditState(params: {
    language: Language;
    mode: CounselorMode;
    reportAuditStartedAt?: number | null;
    reportUnlockAt?: number | null;
    reportApprovedEarly?: boolean;
    dualIntelligenceReport?: DualLanguageIntelligenceReport | null;
  }): Promise<void> {
    const student = getOrCreateActiveStudentSync(params.language, params.mode);
    updateStudentSync(student.sessionId, (s) => ({
      ...s,
      counselorMode: params.mode,
      isRealUser: true,
      ...(params.reportAuditStartedAt !== undefined
        ? { reportAuditStartedAt: params.reportAuditStartedAt }
        : {}),
      ...(params.reportUnlockAt !== undefined
        ? { reportUnlockAt: params.reportUnlockAt }
        : {}),
      ...(params.reportApprovedEarly !== undefined
        ? { reportApprovedEarly: params.reportApprovedEarly }
        : {}),
      ...(params.dualIntelligenceReport !== undefined
        ? { dualIntelligenceReport: params.dualIntelligenceReport }
        : {}),
      lastActiveAt: new Date().toISOString(),
    }));
  },

  async approveAndReleaseReportNow(
    sessionId: string
  ): Promise<{ students: AdminStudentRecord[]; vaultLinked: boolean }> {
    const nowMs = Date.now();
    const target = readStudentsSync().find((s) => s.sessionId === sessionId);
    if (!target) return { students: readStudentsSync(), vaultLinked: false };

    const vaultSession = userVaultStore.adminApproveAndReleaseSession({
      vaultSessionId: target.vaultSessionId,
      vaultUserId: target.vaultUserId,
      transactionId: target.payment?.transactionId,
      mode: target.counselorMode,
    });

    updateStudentSync(sessionId, (s) => ({
      ...s,
      reportApprovedEarly: true,
      reportUnlockAt: nowMs,
      lastActiveAt: new Date(nowMs).toISOString(),
    }));

    appendLogSync(
      sessionId,
      target.name,
      'REPORT_EXPORTED',
      `Admin bypassed 10-minute audit lock (Approve & Release Now) for ${target.counselorMode.toUpperCase()} Report`
    );

    return {
      students: readStudentsSync(),
      vaultLinked: Boolean(vaultSession),
    };
  },

  getSupabaseConfig(): SupabaseSyncConfig {
    return getSupabaseConfigSync();
  },

  async saveAndTestSupabaseSync(
    supabaseUrl: string,
    supabaseAnonKey: string,
    enabled: boolean
  ): Promise<SupabaseSyncConfig> {
    const cleanUrl = supabaseUrl.trim().replace(/\/+$/, '');
    const cleanKey = supabaseAnonKey.trim();
    const now = new Date().toISOString();

    if (!cleanUrl || !cleanKey) {
      const nextCfg: SupabaseSyncConfig = {
        supabaseUrl: cleanUrl,
        supabaseAnonKey: cleanKey,
        enabled: false,
        lastTestStatus: 'untested',
        lastTestMessage:
          'Cloud sync disabled — using local browser storage fallback.',
      };
      window.localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(nextCfg));
      return nextCfg;
    }

    const validOrigin = validateSupabaseUrl(cleanUrl);
    if (!validOrigin) {
      const errCfg: SupabaseSyncConfig = {
        supabaseUrl: cleanUrl,
        supabaseAnonKey: cleanKey,
        enabled: false,
        lastTestStatus: 'error',
        lastTestMessage: 'Invalid Supabase Project URL (must start with https://).',
      };
      window.localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(errCfg));
      return errCfg;
    }

    try {
      const res = await fetch(
        `${validOrigin}/rest/v1/sv_sessions?select=session_id&limit=1`,
        {
          method: 'GET',
          headers: {
            apikey: cleanKey,
            Authorization: `Bearer ${cleanKey}`,
          },
        }
      );

      if (!res.ok) {
        const bodyText = await res.text().catch(() => '');
        const msg =
          res.status === 404 || bodyText.includes('does not exist')
            ? 'Connected to Supabase, but table "sv_sessions" was not found. Create it using the SQL snippet below.'
            : `Supabase returned HTTP ${res.status}. Verify Project URL and Anon Key.`;
        const errCfg: SupabaseSyncConfig = {
          supabaseUrl: validOrigin,
          supabaseAnonKey: cleanKey,
          enabled: false,
          lastTestStatus: 'error',
          lastTestMessage: msg,
        };
        window.localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(errCfg));
        return errCfg;
      }

      const okCfg: SupabaseSyncConfig = {
        supabaseUrl: validOrigin,
        supabaseAnonKey: cleanKey,
        enabled,
        lastSyncedAt: now,
        lastTestStatus: 'connected',
        lastTestMessage: 'Connected & syncing sessions to Supabase sv_sessions!',
      };
      window.localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(okCfg));

      if (enabled) {
        const realStudents = readStudentsSync().filter((s) => s.isRealUser);
        await Promise.allSettled(
          realStudents.map((s) => pushStudentRecordToSupabase(s))
        );
      }

      return okCfg;
    } catch (err) {
      const errCfg: SupabaseSyncConfig = {
        supabaseUrl: validOrigin,
        supabaseAnonKey: cleanKey,
        enabled: false,
        lastTestStatus: 'error',
        lastTestMessage:
          err instanceof Error
            ? `Network error: ${err.message}. Falling back to localStorage.`
            : 'Could not reach Supabase. Falling back to localStorage.',
      };
      window.localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(errCfg));
      return errCfg;
    }
  },

  async submitSupportQuery(params: {
    fullName: string;
    phone: string;
    email: string;
    message: string;
  }): Promise<SupportQueryRecord> {
    const now = new Date().toISOString();
    const localRecord: SupportQueryRecord = {
      id: `sq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      fullName: params.fullName.trim(),
      phone: params.phone.trim(),
      email: params.email.trim(),
      message: params.message.trim(),
      status: 'new',
      createdAt: now,
    };

    const creds = getEffectiveSupabaseCredentials();
    let finalRecord = localRecord;

    if (creds) {
      try {
        const res = await fetch(`${creds.baseUrl}/rest/v1/support_queries`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
            Prefer: 'return=representation',
          },
          body: JSON.stringify({
            full_name: localRecord.fullName,
            phone: localRecord.phone,
            email: localRecord.email,
            message: localRecord.message,
            status: 'new',
            created_at: now,
          }),
        });
        if (res.ok) {
          const rows = (await res.json().catch(() => [])) as Array<{
            id?: string;
            full_name?: string;
            phone?: string;
            email?: string;
            message?: string;
            status?: SupportQueryStatus;
            created_at?: string;
          }>;
          const inserted = Array.isArray(rows) ? rows[0] : undefined;
          if (inserted?.id) {
            finalRecord = {
              id: inserted.id,
              fullName: inserted.full_name || localRecord.fullName,
              phone: inserted.phone || localRecord.phone,
              email: inserted.email || localRecord.email,
              message: inserted.message || localRecord.message,
              status: inserted.status === 'resolved' ? 'resolved' : 'new',
              createdAt: inserted.created_at || now,
            };
          }
        }
      } catch {
        // Fallback to localStorage below
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(SUPPORT_QUERIES_KEY);
        const prev = raw ? (JSON.parse(raw) as SupportQueryRecord[]) : [];
        const next = [
          finalRecord,
          ...(Array.isArray(prev) ? prev.filter((q) => q.id !== finalRecord.id) : []),
        ];
        window.localStorage.setItem(SUPPORT_QUERIES_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
    }

    return finalRecord;
  },

  async getSupportQueries(): Promise<SupportQueryRecord[]> {
    let localList: SupportQueryRecord[] = [];
    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(SUPPORT_QUERIES_KEY);
        const parsed = raw ? (JSON.parse(raw) as SupportQueryRecord[]) : [];
        if (Array.isArray(parsed)) {
          localList = parsed;
        }
      } catch {
        localList = [];
      }
    }

    const creds = getEffectiveSupabaseCredentials();
    if (!creds) {
      return localList.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }

    try {
      const res = await fetch(
        `${creds.baseUrl}/rest/v1/support_queries?select=id,full_name,phone,email,message,status,created_at&order=created_at.desc&limit=300`,
        {
          method: 'GET',
          headers: {
            apikey: creds.anonKey,
            Authorization: `Bearer ${creds.anonKey}`,
          },
        }
      );
      if (!res.ok) {
        return localList.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }
      const rows = (await res.json().catch(() => [])) as Array<{
        id?: string;
        full_name?: string;
        phone?: string;
        email?: string;
        message?: string;
        status?: string;
        created_at?: string;
      }>;
      if (!Array.isArray(rows)) {
        return localList.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }

      const byId = new Map<string, SupportQueryRecord>();
      for (const r of rows) {
        if (!r.id) continue;
        byId.set(r.id, {
          id: r.id,
          fullName: r.full_name || 'Visitor',
          phone: r.phone || '',
          email: r.email || '',
          message: r.message || '',
          status: r.status === 'resolved' ? 'resolved' : 'new',
          createdAt: r.created_at || new Date().toISOString(),
        });
      }
      // Preserve offline-only local entries (sq_...)
      for (const l of localList) {
        if (l.id.startsWith('sq_') && !byId.has(l.id)) {
          byId.set(l.id, l);
        }
      }
      const merged = Array.from(byId.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(SUPPORT_QUERIES_KEY, JSON.stringify(merged));
        } catch {
          // ignore
        }
      }
      return merged;
    } catch {
      return localList.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    }
  },

  async resolveSupportQuery(
    id: string,
    status: SupportQueryStatus = 'resolved'
  ): Promise<{
    ok: boolean;
    requiresReauth?: boolean;
    error?: string;
    queries: SupportQueryRecord[];
  }> {
    const isRemoteUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      id
    );
    if (isRemoteUuid) {
      const remoteRes = await invokeAdminAction('update_support_query_status', {
        id,
        status,
      });
      if (remoteRes.configured && !remoteRes.ok) {
        return {
          ok: false,
          requiresReauth: remoteRes.requiresReauth,
          error:
            remoteRes.error ||
            'Failed to update support query via admin-actions Edge Function.',
          queries: await telemetryStore.getSupportQueries(),
        };
      }
    }

    if (typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(SUPPORT_QUERIES_KEY);
        const list = raw ? (JSON.parse(raw) as SupportQueryRecord[]) : [];
        if (Array.isArray(list)) {
          const next = list.map((q) => (q.id === id ? { ...q, status } : q));
          window.localStorage.setItem(SUPPORT_QUERIES_KEY, JSON.stringify(next));
          return { ok: true, queries: next };
        }
      } catch {
        // ignore
      }
    }

    return { ok: true, queries: await telemetryStore.getSupportQueries() };
  },

  async clearActivityLogs(): Promise<TelemetryActivityLog[]> {
    const result = await invokeAdminAction('clear_activity_logs', {});
    if (!result.ok) {
      throw new Error(result.error || 'Could not clear Supabase activity logs.');
    }
    return [];
  },

  async resetToSeedData(): Promise<{
    students: AdminStudentRecord[];
    logs: TelemetryActivityLog[];
  }> {
    writeStudentsSync([]);
    await telemetryStore.clearActivityLogs();
    window.localStorage.removeItem(ACTIVE_SESSION_KEY);
    window.localStorage.removeItem(VIRAL_STATE_KEY);
    return { students: [], logs: [] };
  },
};

export function downloadCsvFile(filename: string, rows: string[][]): void {
  const escapeCell = (val: string) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = rows.map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


