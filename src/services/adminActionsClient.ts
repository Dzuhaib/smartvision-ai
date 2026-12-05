import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SupabaseSyncConfig } from '../types/telemetry';

export const SUPABASE_CONFIG_STORAGE_KEY = 'sv_supabase_config_v1';
export const DEFAULT_SUPABASE_URL = 'https://zfiohcprylsjgmmkrtzw.supabase.co';

export type AdminEdgeAction =
  | 'verify_passcode'
  | 'update_payment_status'
  | 'approve_payment'
  | 'reject_payment'
  | 'update_settings'
  | 'update_support_query_status'
  | 'upsert_payment_account'
  | 'toggle_payment_account'
  | 'delete_payment_account'
  | 'list_activity_logs'
  | 'clear_activity_logs'
  | 'fetch_admin_sync_bundle'
  | 'approve_payment_and_unlock';

export interface AdminActionInvokeResult<T = Record<string, unknown>> {
  configured: boolean;
  ok: boolean;
  status?: number;
  requiresReauth?: boolean;
  locked?: boolean;
  lockedUntil?: number;
  data?: T;
  error?: string;
}

// Strict in-memory passcode holder: never persisted to localStorage or sessionStorage
let inMemoryAdminPasscode: string | null = null;
let cachedSupabaseClientKey = '';
let cachedSupabaseClient: SupabaseClient | null = null;

export function setVerifiedAdminPasscode(passcode: string): void {
  const cleaned = passcode.trim();
  inMemoryAdminPasscode = cleaned || null;
}

export function getVerifiedAdminPasscode(): string | null {
  return inMemoryAdminPasscode;
}

export function clearVerifiedAdminPasscode(): void {
  inMemoryAdminPasscode = null;
}

export function validateSupabaseOrigin(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

export async function hydratePublicSupabaseConfigFromServer(): Promise<void> {
  // Static Hostinger builds read directly from VITE_SUPABASE_* / localStorage / DEFAULT_SUPABASE_URL
  return Promise.resolve();
}

export function getEffectiveSupabaseCredentialsSync(): {
  baseUrl: string;
  anonKey: string;
} | null {
  let cfgUrl = '';
  let cfgKey = '';

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(SUPABASE_CONFIG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<SupabaseSyncConfig>;
        cfgUrl = (parsed.supabaseUrl || '').trim();
        cfgKey = (parsed.supabaseAnonKey || '').trim();
      }
    } catch {
      // Ignore malformed local config
    }
  }

  const env = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env;

  const rawUrl =
    (env?.VITE_SUPABASE_URL || '').trim() ||
    cfgUrl ||
    DEFAULT_SUPABASE_URL;
  const rawKey =
    (env?.VITE_SUPABASE_ANON_KEY || '').trim() ||
    cfgKey;

  if (!rawUrl || !rawKey) return null;
  const baseUrl = validateSupabaseOrigin(rawUrl);
  if (!baseUrl) return null;
  return { baseUrl, anonKey: rawKey };
}

export function getDynamicSupabaseClient(): SupabaseClient | null {
  const creds = getEffectiveSupabaseCredentialsSync();
  if (!creds) return null;
  const key = `${creds.baseUrl}|${creds.anonKey}`;
  if (cachedSupabaseClient && cachedSupabaseClientKey === key) {
    return cachedSupabaseClient;
  }
  cachedSupabaseClient = createClient(creds.baseUrl, creds.anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  cachedSupabaseClientKey = key;
  return cachedSupabaseClient;
}

async function parseFunctionsError(err: unknown): Promise<{
  status?: number;
  message: string;
}> {
  if (!err || typeof err !== 'object') {
    return { message: 'Failed to invoke admin-actions Edge Function.' };
  }
  const maybeErr = err as {
    message?: string;
    context?: Response;
  };
  let status: number | undefined;
  let extractedMessage = maybeErr.message || 'Edge Function invocation error.';

  if (maybeErr.context && typeof maybeErr.context.json === 'function') {
    status = maybeErr.context.status;
    try {
      const clone = maybeErr.context.clone();
      const body = (await clone.json()) as { error?: string; message?: string };
      if (body?.error) {
        extractedMessage = body.error;
      } else if (body?.message) {
        extractedMessage = body.message;
      }
    } catch {
      // Ignore non-JSON error body
    }
  }

  return { status, message: extractedMessage };
}

export async function verifyAdminPasscode(
  rawPasscode: string
): Promise<AdminActionInvokeResult<{ ok: true }>> {
  const passcode = rawPasscode.trim();
  if (!passcode) {
    return {
      configured: true,
      ok: false,
      status: 400,
      error: 'Admin passcode is required.',
    };
  }

  const supabase = getDynamicSupabaseClient();
  if (!supabase) {
    return {
      configured: false,
      ok: false,
      status: 400,
      error:
        'Supabase Anon Key not configured. Set VITE_SUPABASE_ANON_KEY or save Supabase credentials in Admin Settings.',
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke<{
      ok?: boolean;
      error?: string;
    }>('admin-actions', {
      body: {
        action: 'verify_passcode',
        passcode,
      },
    });

    if (error) {
      const parsed = await parseFunctionsError(error);
      return {
        configured: true,
        ok: false,
        status: parsed.status ?? 401,
        error: parsed.message,
      };
    }

    if (!data?.ok) {
      return {
        configured: true,
        ok: false,
        status: 401,
        error: data?.error || 'Unauthorized: invalid admin passcode.',
      };
    }

    setVerifiedAdminPasscode(passcode);
    return {
      configured: true,
      ok: true,
      status: 200,
      data: { ok: true },
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      status: 502,
      error:
        err instanceof Error
          ? err.message
          : 'Unable to reach Supabase admin-actions Edge Function.',
    };
  }
}

export async function invokeAdminAction<T = Record<string, unknown>>(
  action: Exclude<AdminEdgeAction, 'verify_passcode'>,
  payload: Record<string, unknown>
): Promise<AdminActionInvokeResult<T>> {
  const supabase = getDynamicSupabaseClient();
  if (!supabase) {
    return {
      configured: false,
      ok: false,
      error: 'Supabase is not configured.',
    };
  }

  const passcode = getVerifiedAdminPasscode();
  if (!passcode) {
    return {
      configured: true,
      ok: false,
      status: 401,
      requiresReauth: true,
      error:
        'Admin passcode session not in memory (page was reloaded). Re-enter Admin Passcode to sync with Supabase.',
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke<
      T & { ok?: boolean; error?: string }
    >('admin-actions', {
      body: {
        action,
        passcode,
        payload,
      },
    });

    if (error) {
      const parsed = await parseFunctionsError(error);
      if (parsed.status === 401) {
        clearVerifiedAdminPasscode();
      }
      return {
        configured: true,
        ok: false,
        status: parsed.status ?? 500,
        requiresReauth: parsed.status === 401,
        error: parsed.message,
      };
    }

    if (!data || data.ok === false) {
      return {
        configured: true,
        ok: false,
        status: 500,
        error: data?.error || 'admin-actions Edge Function returned failure.',
      };
    }

    return {
      configured: true,
      ok: true,
      status: 200,
      data,
    };
  } catch (err) {
    return {
      configured: true,
      ok: false,
      status: 502,
      error:
        err instanceof Error
          ? err.message
          : 'Network error calling admin-actions Edge Function.',
    };
  }
}
