// Supabase Edge Function: admin-actions
// Validates caller against ADMIN_PASSCODE in Deno secrets and executes
// privileged writes to public.payments and public.app_settings using SUPABASE_SERVICE_ROLE_KEY.

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

type AdminActionType =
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

interface AdminActionRequestBody {
  action?: unknown;
  passcode?: unknown;
  payload?: unknown;
}

function resolveAllowedOrigin(req: Request): string | null {
  const origin = (req.headers.get('origin') || '').trim();
  if (!origin) return null;

  const configuredList = [
    'https://smartvisionai.site',
    'http://localhost:5173',
    'http://localhost:4173',
    ...(Deno.env.get('ADMIN_ALLOWED_ORIGINS') || '').split(','),
    Deno.env.get('APP_URL') || '',
  ]
    .map((item) => item.trim())
    .filter(Boolean);

  try {
    const parsed = new URL(origin);
    if (configuredList.length > 0) {
      const allowedOrigins = configuredList
        .map((entry) => {
          try {
            return new URL(entry).origin;
          } catch {
            return '';
          }
        })
        .filter(Boolean);
      if (allowedOrigins.includes(parsed.origin)) {
        return parsed.origin;
      }
      // Always allow local development origins during preview/testing
      if (
        parsed.protocol === 'http:' &&
        (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
      ) {
        return parsed.origin;
      }
      return '*';
    }

    if (parsed.protocol === 'https:') {
      return parsed.origin;
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return parsed.origin;
    }
    return '*';
  } catch {
    return null;
  }
}

function buildCorsHeaders(req: Request): Record<string, string> {
  const allowedOrigin = resolveAllowedOrigin(req);
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (allowedOrigin) {
    headers['Access-Control-Allow-Origin'] = allowedOrigin;
  }
  return headers;
}

function jsonResponse(
  req: Request,
  status: number,
  body: Record<string, unknown>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      'Content-Type': 'application/json',
    },
  });
}

async function verifyPasscodeConstantTime(
  submitted: string,
  expected: string
): Promise<boolean> {
  if (!submitted || !expected) return false;
  const encoder = new TextEncoder();
  const [submittedDigest, expectedDigest] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(submitted)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const a = new Uint8Array(submittedDigest);
  const b = new Uint8Array(expectedDigest);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizePhoneVariants(phone: string): string[] {
  const digits = phone.replace(/[^0-9]/g, '');
  if (!digits) return [];
  const variants = new Set<string>([phone.trim(), digits]);
  if (digits.startsWith('92') && digits.length >= 11) {
    variants.add(`0${digits.slice(2)}`);
    variants.add(`+${digits}`);
  } else if (digits.startsWith('0') && digits.length >= 10) {
    variants.add(`92${digits.slice(1)}`);
    variants.add(`+92${digits.slice(1)}`);
  } else if (digits.startsWith('3') && digits.length === 10) {
    variants.add(`0${digits}`);
    variants.add(`92${digits}`);
    variants.add(`+92${digits}`);
  }
  return Array.from(variants).filter(Boolean);
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: buildCorsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return jsonResponse(req, 405, {
      ok: false,
      error: 'Method not allowed. Use POST.',
    });
  }

  let body: AdminActionRequestBody;
  try {
    body = (await req.json()) as AdminActionRequestBody;
  } catch {
    return jsonResponse(req, 400, {
      ok: false,
      error: 'Invalid JSON request body.',
    });
  }

  const expectedPasscode = (Deno.env.get('ADMIN_PASSCODE') || '').trim();
  if (!expectedPasscode) {
    return jsonResponse(req, 500, {
      ok: false,
      error: 'Server secret ADMIN_PASSCODE is not configured.',
    });
  }

  const submittedPasscode =
    typeof body.passcode === 'string' ? body.passcode.trim() : '';
  const authorized = await verifyPasscodeConstantTime(
    submittedPasscode,
    expectedPasscode
  );
  if (!authorized) {
    return jsonResponse(req, 401, {
      ok: false,
      error: 'Unauthorized: invalid admin passcode.',
    });
  }

  const action =
    typeof body.action === 'string'
      ? (body.action.trim() as AdminActionType)
      : '';

  if (action === 'verify_passcode') {
    return jsonResponse(req, 200, { ok: true });
  }

  const supabaseUrl = (Deno.env.get('SUPABASE_URL') || '')
    .trim()
    .replace(/\/+$/, '');
  const serviceRoleKey = (
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || ''
  ).trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(req, 500, {
      ok: false,
      error:
        'Supabase service role environment variables are unavailable in Edge Function.',
    });
  }

  const serviceHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };

  if (action === 'fetch_admin_sync_bundle') {
    const tables = [
      ['registered_users', 'created_at', 'id,full_name,username,mobile,email,session_id,career_checks_count,idea_checks_count,total_paid_pkr,created_at,updated_at', 100],
      ['user_vaults', 'updated_at', 'session_id,user_id,mobile,student_name,mode,payment_status,is_paid,tid,report_status,report_json,updated_at,report_unlock_at,report_audit_started_at,report_approved_early', 100],
      ['sessions', 'created_at', 'session_id,user_id,mobile,student_name,mode,status,is_paid,payment_status,tid,receipt_url,proof_url,report_status,report_json,city,created_at,updated_at,report_unlock_at,report_audit_started_at,report_approved_early', 100],
      ['sv_sessions', 'updated_at', 'session_id,vault_user_id,mobile,student_name,counselor_mode,status,payment_status,is_paid,tid,receipt_url,proof_url,report_status,dual_intelligence_report,payload,updated_at,created_at', 100],
      ['payments', 'created_at', 'id,user_id,session_id,user_name,phone,mobile,method,tid,status,payment_status,is_paid,is_verified,receipt_url,proof_url,screenshot_preview,amount_pkr,created_at,approved_at', 100],
      ['activity_logs', 'created_at', 'id,session_id,user_id,student_name,category,event_badge,event_type,description,device_platform,created_at,timestamp', 50],
      ['payment_accounts', 'updated_at', '*', 100],
      ['meetings', 'created_at', '*', 100],
    ] as const;
    try {
      const results = await Promise.all(
        tables.map(async ([table, orderBy, columns, limit]) => {
          const response = await fetch(
            `${supabaseUrl}/rest/v1/${table}?select=${columns}&order=${orderBy}.desc&limit=${limit}`,
            { headers: serviceHeaders }
          );
          if (!response.ok) {
            const detail = await response.text().catch(() => '');
            if (table === 'payment_accounts' || table === 'meetings') {
              console.warn(`[admin-actions] Optional ${table} sync unavailable (HTTP ${response.status}).`);
              return [];
            }
            throw new Error(
              `${table} query failed (HTTP ${response.status})${detail ? `: ${detail.slice(0, 160)}` : ''}`
            );
          }
          return await response.json();
        })
      );
      return jsonResponse(req, 200, {
        ok: true,
        registered_users: results[0],
        user_vaults: results[1],
        sessions: results[2],
        sv_sessions: results[3],
        payments: results[4],
        activity_logs: results[5],
        payment_accounts: results[6],
        meetings: results[7],
      });
    } catch (err) {
      console.error('[admin-actions] Admin sync bundle failed:', err);
      return jsonResponse(req, 502, {
        ok: false,
        error: err instanceof Error ? err.message : 'Failed to load Admin sync bundle.',
      });
    }
  }

  if (action === 'approve_payment_and_unlock') {
    if (!isPlainObject(body.payload)) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid payload for approve_payment_and_unlock.',
      });
    }
    let sessionId =
      typeof body.payload.sessionId === 'string'
        ? body.payload.sessionId.trim().slice(0, 160)
        : '';
    let userId =
      typeof body.payload.userId === 'string'
        ? body.payload.userId.trim().slice(0, 160)
        : '';
    let mobile =
      typeof body.payload.mobile === 'string'
        ? body.payload.mobile.trim().slice(0, 40)
        : typeof body.payload.phone === 'string'
          ? body.payload.phone.trim().slice(0, 40)
          : '';
    let tid =
      typeof body.payload.tid === 'string'
        ? body.payload.tid.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 80)
        : '';
    const paymentId =
      typeof body.payload.payment_id === 'string'
        ? body.payload.payment_id.trim()
        : typeof body.payload.paymentId === 'string'
          ? body.payload.paymentId.trim()
          : '';
    if (!sessionId && !userId && !mobile && !tid && paymentId) {
      try {
        const paymentResponse = await fetch(
          `${supabaseUrl}/rest/v1/payments?id=eq.${encodeURIComponent(paymentId)}&select=session_id,user_id,mobile,phone,tid&limit=1`,
          { headers: serviceHeaders }
        );
        if (paymentResponse.ok) {
          const paymentRows = await paymentResponse.json() as Array<Record<string, unknown>>;
          const payment = paymentRows[0];
          sessionId = typeof payment?.session_id === 'string' ? payment.session_id : '';
          userId = typeof payment?.user_id === 'string' ? payment.user_id : '';
          mobile = typeof payment?.mobile === 'string'
            ? payment.mobile
            : typeof payment?.phone === 'string' ? payment.phone : '';
          tid = typeof payment?.tid === 'string' ? payment.tid : '';
        }
      } catch (err) {
        console.error('[admin-actions] Payment lookup failed:', err);
      }
    }
    if (!sessionId && tid) {
      try {
        const paymentResponse = await fetch(
          `${supabaseUrl}/rest/v1/payments?tid=eq.${encodeURIComponent(tid)}&select=session_id,user_id,mobile,phone,tid&limit=1`,
          { headers: serviceHeaders }
        );
        if (paymentResponse.ok) {
          const paymentRows = await paymentResponse.json() as Array<Record<string, unknown>>;
          const payment = paymentRows[0];
          sessionId = typeof payment?.session_id === 'string' ? payment.session_id : '';
          userId = userId || (typeof payment?.user_id === 'string' ? payment.user_id : '');
          mobile = mobile || (
            typeof payment?.mobile === 'string'
              ? payment.mobile
              : typeof payment?.phone === 'string' ? payment.phone : ''
          );
        }
      } catch (err) {
        console.error('[admin-actions] TID payment lookup failed:', err);
      }
    }
    if (!sessionId && !userId && !mobile && !tid) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'A session, user, mobile, or TID identifier is required.',
      });
    }

    try {
      let sessionRow: Record<string, unknown> = {};
      if (sessionId) {
        const sessionResponse = await fetch(
          `${supabaseUrl}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(sessionId)}&select=*&limit=1`,
          { headers: serviceHeaders }
        );
        if (sessionResponse.ok) {
          const rows = await sessionResponse.json() as Array<Record<string, unknown>>;
          sessionRow = rows[0] || {};
        }
        if (!Object.keys(sessionRow).length) {
          const legacySessionResponse = await fetch(
            `${supabaseUrl}/rest/v1/sessions?session_id=eq.${encodeURIComponent(sessionId)}&select=*&limit=1`,
            { headers: serviceHeaders }
          );
          if (legacySessionResponse.ok) {
            const rows = await legacySessionResponse.json() as Array<Record<string, unknown>>;
            sessionRow = rows[0] || {};
          }
        }
      }
      const now = new Date().toISOString();
      const matchFilters = [
        paymentId ? `id.eq.${encodeURIComponent(paymentId)}` : '',
        sessionId ? `session_id.eq.${sessionId}` : '',
        userId ? `user_id.eq.${userId}` : '',
        mobile ? `mobile.eq.${mobile}` : '',
        tid ? `tid.eq.${tid}` : '',
      ].filter(Boolean);
      const matchQuery = `or=${encodeURIComponent(`(${matchFilters.join(',')})`)}`;
      const sessionQuery = `session_id=eq.${encodeURIComponent(sessionId)}&limit=1`;

      const paymentPatch: Record<string, unknown> = {
        status: 'approved',
        payment_status: 'verified',
        is_paid: true,
        is_verified: true,
        approved_at: now,
      };
      const currentStatus = String(sessionRow.status || '').toLowerCase();
      const sessionStatus =
        currentStatus === 'assessment_submitted' || currentStatus === 'completed'
          ? currentStatus
          : 'Paid (PKR 99)';
      const tablePatches: Array<[string, Record<string, unknown>, string]> = [
        [
          'payments',
          paymentPatch,
          paymentId
            ? `id=eq.${encodeURIComponent(paymentId)}`
            : sessionId
              ? sessionQuery
              : matchQuery,
        ],
      ];
      if (sessionId) {
        tablePatches.push(
          [
            'sessions',
            { is_paid: true, payment_status: 'verified', status: sessionStatus, approved_at: now, updated_at: now },
            sessionQuery,
          ],
          [
            'sv_sessions',
            {
              is_paid: true,
              payment_status: 'verified',
              status: 'Paid (PKR 99)',
              approved_at: now,
              updated_at: now,
            },
            sessionQuery,
          ],
        );
      }
      for (const [table, patch, filter] of tablePatches) {
        const response = await fetch(
          `${supabaseUrl}/rest/v1/${table}?${filter}`,
          {
            method: 'PATCH',
            headers: { ...serviceHeaders, Prefer: 'return=minimal' },
            body: JSON.stringify(patch),
          }
        );
        if (!response.ok) {
          const detail = await response.text().catch(() => '');
          if (table === 'payments') {
            console.warn(
              `[admin-actions] Payment row update skipped (HTTP ${response.status})${detail ? `: ${detail.slice(0, 160)}` : ''}`
            );
            continue;
          }
          if (table === 'sessions') {
            console.warn(
              `[admin-actions] Legacy sessions update skipped (HTTP ${response.status})${detail ? `: ${detail.slice(0, 160)}` : ''}`
            );
            continue;
          }
          throw new Error(
            `${table} approval update failed (HTTP ${response.status})${detail ? `: ${detail.slice(0, 160)}` : ''}`
          );
        }
      }

      if (sessionId) {
        const registeredUserFilters = [
          userId ? `id.eq.${encodeURIComponent(userId)}` : '',
          `session_id.eq.${encodeURIComponent(sessionId)}`,
          mobile ? `mobile.eq.${encodeURIComponent(mobile)}` : '',
        ].filter(Boolean);
        const registeredUsers = await fetch(
          `${supabaseUrl}/rest/v1/registered_users?or=${encodeURIComponent(`(${registeredUserFilters.join(',')})`)}`,
          {
            method: 'PATCH',
            headers: { ...serviceHeaders, Prefer: 'return=minimal' },
            body: JSON.stringify({
              is_paid: true,
              payment_status: 'approved',
              approved_at: now,
              updated_at: now,
            }),
          }
        );
        if (!registeredUsers.ok) {
          const detail = await registeredUsers.text().catch(() => '');
          throw new Error(
            `registered_users approval update failed (HTTP ${registeredUsers.status})${detail ? `: ${detail.slice(0, 160)}` : ''}`
          );
        }

        const vaultPayload: Record<string, unknown> = {
          session_id: sessionId,
          user_id: userId || sessionRow.vault_user_id || null,
          vault_user_id: userId || sessionRow.vault_user_id || null,
          mobile: mobile || sessionRow.mobile || null,
          student_name: sessionRow.student_name || sessionRow.name || 'Student',
          mode:
            sessionRow.mode === 'idea' || sessionRow.counselor_mode === 'idea'
              ? 'idea'
              : 'career',
          is_paid: true,
          payment_status: 'verified',
          status: 'Paid (PKR 99)',
          approved_at: now,
          updated_at: now,
        };
        if (tid) vaultPayload.tid = tid;
        const vaultUpdate = await fetch(
          `${supabaseUrl}/rest/v1/user_vaults?on_conflict=session_id`,
          {
            method: 'POST',
            headers: {
              ...serviceHeaders,
              Prefer: 'resolution=merge-duplicates,return=minimal',
            },
            body: JSON.stringify(vaultPayload),
          }
        );
        if (!vaultUpdate.ok) {
          const detail = await vaultUpdate.text().catch(() => '');
          throw new Error(
            `user_vaults approval upsert failed (HTTP ${vaultUpdate.status})${detail ? `: ${detail.slice(0, 160)}` : ''}`
          );
        }
      }
      return jsonResponse(req, 200, {
        ok: true,
        status: 'approved',
        report_status: String(sessionRow.report_status || 'pending'),
      });
    } catch (err) {
      console.error('[admin-actions] Payment approval failed:', err);
      return jsonResponse(req, 502, {
        ok: false,
        error: err instanceof Error ? err.message : 'Payment approval failed.',
      });
    }
  }

  if (action === 'list_activity_logs') {
    try {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/activity_logs?select=id,session_id,user_id,student_name,category,event_badge,event_type,description,device_info,device_platform,metadata,created_at,timestamp&order=created_at.desc&limit=50`,
        { headers: serviceHeaders }
      );
      if (!response.ok) {
        return jsonResponse(req, 502, {
          ok: false,
          error: `Activity log query failed (HTTP ${response.status}).`,
        });
      }
      const rows = await response.json() as Array<Record<string, unknown>>;
      return jsonResponse(req, 200, {
        ok: true,
        logs: rows.map((row) => ({
          ...row,
          event_badge: row.event_badge || row.event_type,
          device_info: row.device_info || row.device_platform,
          created_at: row.created_at || row.timestamp,
        })),
      });
    } catch {
      return jsonResponse(req, 502, {
        ok: false,
        error: 'Failed to load activity logs.',
      });
    }
  }

  if (action === 'clear_activity_logs') {
    try {
      const response = await fetch(
        `${supabaseUrl}/rest/v1/activity_logs?id=not.is.null`,
        { method: 'DELETE', headers: serviceHeaders }
      );
      if (!response.ok) {
        return jsonResponse(req, 502, {
          ok: false,
          error: `Activity log cleanup failed (HTTP ${response.status}).`,
        });
      }
      return jsonResponse(req, 200, { ok: true });
    } catch {
      return jsonResponse(req, 502, {
        ok: false,
        error: 'Failed to clear activity logs.',
      });
    }
  }

  if (
    action === 'update_payment_status' ||
    action === 'approve_payment' ||
    action === 'reject_payment'
  ) {
    if (!isPlainObject(body.payload)) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid payload for update_payment_status.',
      });
    }

    const nextStatus =
      action === 'approve_payment'
        ? 'approved'
        : action === 'reject_payment'
          ? 'rejected'
          : body.payload.status === 'approved' || body.payload.status === 'rejected'
            ? body.payload.status
            : null;
    if (!nextStatus) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid payment status. Expected "approved" or "rejected".',
      });
    }

    const cleanTid =
      typeof body.payload.tid === 'string'
        ? body.payload.tid
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9_-]/g, '')
            .slice(0, 80)
        : '';
    const cleanId =
      typeof body.payload.id === 'string'
        ? body.payload.id.trim()
        : typeof body.payload.paymentId === 'string'
          ? body.payload.paymentId.trim()
          : typeof body.payload.payment_id === 'string'
            ? body.payload.payment_id.trim()
            : '';
    const validUuid = UUID_REGEX.test(cleanId) ? cleanId : '';
    const cleanSessionId =
      typeof body.payload.sessionId === 'string'
        ? body.payload.sessionId.trim().slice(0, 120)
        : '';
    const cleanVaultSessionId =
      typeof body.payload.vaultSessionId === 'string'
        ? body.payload.vaultSessionId.trim().slice(0, 120)
        : '';
    const rawPhone =
      typeof body.payload.phoneWhatsapp === 'string'
        ? body.payload.phoneWhatsapp.trim().slice(0, 60)
        : typeof body.payload.phone === 'string'
        ? body.payload.phone.trim().slice(0, 60)
        : '';
    const rejectionReason =
      typeof body.payload.reason === 'string'
        ? body.payload.reason.trim().slice(0, 240)
        : '';

    if (!cleanTid && !validUuid && !cleanSessionId && !cleanVaultSessionId) {
      return jsonResponse(req, 400, {
        ok: false,
        error:
          'A valid payment TID, payment UUID, or sessionId is required.',
      });
    }

    try {
      let updatedPayments: Array<Record<string, unknown>> = [];
      let resolvedTid = cleanTid;
      let resolvedPhone = rawPhone;

      if (cleanTid || validUuid) {
        const queryFilter = cleanTid
          ? `tid=eq.${encodeURIComponent(cleanTid)}`
          : `id=eq.${encodeURIComponent(validUuid)}`;

        const patchRes = await fetch(
          `${supabaseUrl}/rest/v1/payments?${queryFilter}`,
          {
            method: 'PATCH',
            headers: {
              ...serviceHeaders,
              Prefer: 'return=representation',
            },
            body: JSON.stringify({
              status: nextStatus,
              payment_status:
                nextStatus === 'approved' ? 'verified' : 'rejected',
              is_paid: nextStatus === 'approved',
              is_verified: nextStatus === 'approved',
              ...(nextStatus === 'approved'
                ? { approved_at: new Date().toISOString() }
                : {}),
            }),
          }
        );

        if (!patchRes.ok) {
          const errText = await patchRes.text().catch(() => '');
          console.warn(
            `[admin-actions] Payment row update skipped (HTTP ${patchRes.status})${errText ? `: ${errText.slice(0, 180)}` : ''}`
          );
        } else {
          const parsedRows = (await patchRes.json().catch(() => [])) as Array<
            Record<string, unknown>
          >;
          updatedPayments = Array.isArray(parsedRows) ? parsedRows : [];
        }
        if (updatedPayments[0]) {
          if (!resolvedTid && typeof updatedPayments[0].tid === 'string') {
            resolvedTid = updatedPayments[0].tid;
          }
          if (!resolvedPhone && typeof updatedPayments[0].phone === 'string') {
            resolvedPhone = updatedPayments[0].phone;
          }
        }
      }

      // Atomically locate and update matching public.sv_sessions rows
      const candidateSessions = new Map<string, Record<string, unknown>>();
      const fetchSessions = async (filter: string) => {
        try {
          const res = await fetch(
            `${supabaseUrl}/rest/v1/sv_sessions?select=*&${filter}&limit=25`,
            { method: 'GET', headers: serviceHeaders }
          );
          if (!res.ok) return;
          const rows = (await res.json().catch(() => [])) as Array<
            Record<string, unknown>
          >;
          if (Array.isArray(rows)) {
            for (const row of rows) {
              if (typeof row.session_id === 'string' && row.session_id) {
                candidateSessions.set(row.session_id, row);
              }
            }
          }
        } catch {
          // best-effort query
        }
      };

      const lookupPromises: Promise<void>[] = [];
      if (cleanSessionId) {
        lookupPromises.push(
          fetchSessions(`session_id=eq.${encodeURIComponent(cleanSessionId)}`)
        );
      }
      if (cleanVaultSessionId) {
        lookupPromises.push(
          fetchSessions(
            `vault_session_id=eq.${encodeURIComponent(cleanVaultSessionId)}`
          )
        );
      }
      if (resolvedTid) {
        lookupPromises.push(
          fetchSessions(`payload->payment->>transactionId=eq.${encodeURIComponent(resolvedTid)}`)
        );
        lookupPromises.push(
          fetchSessions(`tid=eq.${encodeURIComponent(resolvedTid)}`)
        );
      }
      const phoneVariants = normalizePhoneVariants(resolvedPhone);
      for (const pv of phoneVariants.slice(0, 4)) {
        lookupPromises.push(
          fetchSessions(`phone_whatsapp=eq.${encodeURIComponent(pv)}`)
        );
      }
      await Promise.all(lookupPromises);

      const nowIso = new Date().toISOString();
      let updatedSessionsCount = 0;
      const isApproved = nextStatus === 'approved';

      for (const [sessId, row] of candidateSessions.entries()) {
        const existingPayload = isPlainObject(row.payload)
          ? { ...row.payload }
          : {};
        const existingPayment = isPlainObject(existingPayload.payment)
          ? { ...existingPayload.payment }
          : {};

        // If matched only by phone, verify TID doesn't belong to another unrelated TID unless session had no TID or same TID
        const existingTid =
          typeof existingPayment.transactionId === 'string'
            ? existingPayment.transactionId.trim().toUpperCase()
            : '';
        const matchedDirect =
          sessId === cleanSessionId ||
          (cleanVaultSessionId &&
            row.vault_session_id === cleanVaultSessionId) ||
          (resolvedTid && existingTid === resolvedTid);

        if (!matchedDirect && existingTid && resolvedTid && existingTid !== resolvedTid) {
          continue;
        }

        const nextSessionStatus = isApproved
          ? 'Paid (PKR 99)'
          : 'Paywall Reached - Unpaid';
        const nextVerificationStatus = isApproved ? 'APPROVED' : 'REJECTED';
        const mergedPayload: Record<string, unknown> = {
          ...existingPayload,
          status: nextSessionStatus,
          lastActiveAt: nowIso,
          payment: {
            ...existingPayment,
            status: isApproved ? 'Paid' : 'Pending',
            amountPkr:
              typeof existingPayment.amountPkr === 'number'
                ? existingPayment.amountPkr
                : 99,
            transactionId: resolvedTid || existingTid || undefined,
            verificationStatus: nextVerificationStatus,
            rejectionReason: isApproved
              ? undefined
              : rejectionReason || 'TID could not be matched. Please re-check and resubmit.',
            verifiedAt: isApproved ? nowIso : undefined,
          },
        };

        const fullPatchBody: Record<string, unknown> = {
          status: nextSessionStatus,
          is_paid: isApproved,
          payment_status: isApproved ? 'verified' : nextStatus,
          ...(resolvedTid ? { tid: resolvedTid } : {}),
          ...(isApproved
            ? {
                approved_at: nowIso,
              }
            : {}),
          payload: mergedPayload,
          updated_at: nowIso,
        };

        let sessPatchRes = await fetch(
          `${supabaseUrl}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(sessId)}`,
          {
            method: 'PATCH',
            headers: {
              ...serviceHeaders,
              Prefer: 'return=minimal',
            },
            body: JSON.stringify(fullPatchBody),
          }
        );

        // Fallback if optional columns (is_paid, tid, payment_status) are not yet migrated
        if (!sessPatchRes.ok && sessPatchRes.status === 400) {
          sessPatchRes = await fetch(
            `${supabaseUrl}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(sessId)}`,
            {
              method: 'PATCH',
              headers: {
                ...serviceHeaders,
                Prefer: 'return=minimal',
              },
              body: JSON.stringify({
                status: nextSessionStatus,
                ...(isApproved ? { approved_at: nowIso } : {}),
                payload: mergedPayload,
                updated_at: nowIso,
              }),
            }
          );
        }

        if (sessPatchRes.ok) {
          updatedSessionsCount += 1;
          if (isApproved) {
            const userId =
              typeof row.vault_user_id === 'string'
                ? row.vault_user_id
                : typeof row.user_id === 'string'
                  ? row.user_id
                  : null;
            const userFilters = [
              userId ? `id.eq.${encodeURIComponent(userId)}` : '',
              `session_id.eq.${encodeURIComponent(sessId)}`,
              ...normalizePhoneVariants(resolvedPhone).slice(0, 2).map(
                (phone) => `mobile.eq.${encodeURIComponent(phone)}`
              ),
            ].filter(Boolean);
            if (userFilters.length) {
              const registeredUsers = await fetch(
                `${supabaseUrl}/rest/v1/registered_users?or=${encodeURIComponent(`(${userFilters.join(',')})`)}`,
                {
                  method: 'PATCH',
                  headers: { ...serviceHeaders, Prefer: 'return=minimal' },
                  body: JSON.stringify({
                    is_paid: true,
                    payment_status: 'approved',
                    approved_at: nowIso,
                    updated_at: nowIso,
                  }),
                }
              );
              if (!registeredUsers.ok) {
                const errorText = await registeredUsers.text().catch(() => '');
                return jsonResponse(req, 502, {
                  ok: false,
                  error: `Registered user payment update failed (HTTP ${registeredUsers.status})${errorText ? `: ${errorText.slice(0, 180)}` : ''}`,
                });
              }
            }
            const vaultUpdate = await fetch(
              `${supabaseUrl}/rest/v1/user_vaults?on_conflict=session_id`,
              {
                method: 'POST',
                headers: {
                  ...serviceHeaders,
                  Prefer: 'resolution=merge-duplicates,return=minimal',
                },
                body: JSON.stringify({
                  session_id: sessId,
                  user_id: userId,
                  vault_user_id: userId,
                  mobile: resolvedPhone || row.mobile || null,
                  student_name: row.name || row.student_name || 'Student',
                  mode:
                    existingPayload.counselorMode === 'idea' ||
                    row.counselor_mode === 'idea'
                      ? 'idea'
                      : 'career',
                  status: nextSessionStatus,
                  is_paid: true,
                  payment_status: 'verified',
                  ...(resolvedTid ? { tid: resolvedTid } : {}),
                  approved_at: nowIso,
                  updated_at: nowIso,
                }),
              }
            );
            if (!vaultUpdate.ok) {
              const errorText = await vaultUpdate.text().catch(() => '');
              return jsonResponse(req, 502, {
                ok: false,
                error: `Vault publication failed (HTTP ${vaultUpdate.status})${
                  errorText ? `: ${errorText.slice(0, 180)}` : ''
                }`,
              });
            }
          }
        }
      }

      return jsonResponse(req, 200, {
        ok: true,
        status: nextStatus,
        updatedCount: updatedPayments.length,
        updatedSessionsCount,
      });
    } catch {
      return jsonResponse(req, 502, {
        ok: false,
        error: 'Failed to reach database service for payment status update.',
      });
    }
  }

  if (action === 'update_settings') {
    if (!isPlainObject(body.payload)) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid payload for update_settings.',
      });
    }

    const paymentMethod =
      typeof body.payload.paymentMethod === 'string'
        ? body.payload.paymentMethod.trim().slice(0, 120)
        : '';
    const accountTitle =
      typeof body.payload.accountTitle === 'string'
        ? body.payload.accountTitle.trim().slice(0, 120)
        : '';
    const accountNumber =
      typeof body.payload.accountNumber === 'string'
        ? body.payload.accountNumber.trim().slice(0, 120)
        : '';

    if (!paymentMethod || !accountTitle || !accountNumber) {
      return jsonResponse(req, 400, {
        ok: false,
        error:
          'paymentMethod, accountTitle, and accountNumber are all required.',
      });
    }

    const now = new Date().toISOString();
    const settingsPayload = {
      paymentMethod,
      accountTitle,
      accountNumber,
      updatedAt: now,
    };

    try {
      const upsertRes = await fetch(`${supabaseUrl}/rest/v1/app_settings`, {
        method: 'POST',
        headers: {
          ...serviceHeaders,
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify({
          id: 'live_payment_account',
          payment_method: paymentMethod,
          account_title: accountTitle,
          account_number: accountNumber,
          payload: settingsPayload,
          updated_at: now,
        }),
      });

      if (!upsertRes.ok) {
        const errText = await upsertRes.text().catch(() => '');
        return jsonResponse(req, 502, {
          ok: false,
          error: `Database settings update failed (HTTP ${upsertRes.status})${
            errText ? `: ${errText.slice(0, 180)}` : ''
          }`,
        });
      }

      // Mirror primary live account into public.payment_accounts (best-effort)
      try {
        await fetch(`${supabaseUrl}/rest/v1/payment_accounts`, {
          method: 'POST',
          headers: {
            ...serviceHeaders,
            Prefer: 'resolution=merge-duplicates,return=minimal',
          },
          body: JSON.stringify({
            id: 'acc_live_primary',
            wallet_name: paymentMethod,
            account_title: accountTitle,
            account_number: accountNumber,
            is_active: true,
            updated_at: now,
          }),
        });
      } catch {
        // optional if payment_accounts table is not yet created
      }

      return jsonResponse(req, 200, {
        ok: true,
        settings: settingsPayload,
      });
    } catch {
      return jsonResponse(req, 502, {
        ok: false,
        error: 'Failed to reach database service for settings update.',
      });
    }
  }

  if (action === 'upsert_payment_account') {
    if (!isPlainObject(body.payload)) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid payload for upsert_payment_account.',
      });
    }

    const id =
      typeof body.payload.id === 'string' && body.payload.id.trim()
        ? body.payload.id.trim().slice(0, 80)
        : `acc_${Date.now()}`;
    const walletName =
      typeof body.payload.walletName === 'string'
        ? body.payload.walletName.trim().slice(0, 120)
        : '';
    const accountTitle =
      typeof body.payload.accountTitle === 'string'
        ? body.payload.accountTitle.trim().slice(0, 120)
        : '';
    const accountNumber =
      typeof body.payload.accountNumber === 'string'
        ? body.payload.accountNumber.trim().slice(0, 120)
        : '';
    const qrCodeDataUrl =
      typeof body.payload.qrCodeDataUrl === 'string'
        ? body.payload.qrCodeDataUrl.trim().slice(0, 500000)
        : null;
    const isActive =
      typeof body.payload.isActive === 'boolean' ? body.payload.isActive : true;

    if (!walletName || !accountTitle || !accountNumber) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'walletName, accountTitle, and accountNumber are required.',
      });
    }

    const now = new Date().toISOString();
    try {
      const res = await fetch(`${supabaseUrl}/rest/v1/payment_accounts`, {
        method: 'POST',
        headers: {
          ...serviceHeaders,
          Prefer: 'resolution=merge-duplicates,return=representation',
        },
        body: JSON.stringify({
          id,
          wallet_name: walletName,
          account_title: accountTitle,
          account_number: accountNumber,
          qr_code_data_url: qrCodeDataUrl,
          is_active: isActive,
          updated_at: now,
        }),
      });
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return jsonResponse(req, 502, {
          ok: false,
          error: `Payment account upsert failed (HTTP ${res.status})${
            errText ? `: ${errText.slice(0, 180)}` : ''
          }`,
        });
      }
      const rows = (await res.json().catch(() => [])) as unknown[];
      return jsonResponse(req, 200, {
        ok: true,
        account: Array.isArray(rows) ? rows[0] : null,
      });
    } catch {
      return jsonResponse(req, 502, {
        ok: false,
        error: 'Failed to reach database service for payment account upsert.',
      });
    }
  }

  if (action === 'toggle_payment_account') {
    if (!isPlainObject(body.payload)) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid payload for toggle_payment_account.',
      });
    }
    const id =
      typeof body.payload.id === 'string' ? body.payload.id.trim() : '';
    const isActive =
      typeof body.payload.isActive === 'boolean' ? body.payload.isActive : null;
    if (!id || isActive === null) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'id and boolean isActive are required.',
      });
    }
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/payment_accounts?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'PATCH',
          headers: {
            ...serviceHeaders,
            Prefer: 'return=representation',
          },
          body: JSON.stringify({
            is_active: isActive,
            updated_at: new Date().toISOString(),
          }),
        }
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return jsonResponse(req, 502, {
          ok: false,
          error: `Toggle payment account failed (HTTP ${res.status})${
            errText ? `: ${errText.slice(0, 180)}` : ''
          }`,
        });
      }
      return jsonResponse(req, 200, { ok: true, id, isActive });
    } catch {
      return jsonResponse(req, 502, {
        ok: false,
        error: 'Failed to reach database service to toggle payment account.',
      });
    }
  }

  if (action === 'delete_payment_account') {
    if (!isPlainObject(body.payload)) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid payload for delete_payment_account.',
      });
    }
    const id =
      typeof body.payload.id === 'string' ? body.payload.id.trim() : '';
    if (!id) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Payment account id is required.',
      });
    }
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/payment_accounts?id=eq.${encodeURIComponent(id)}`,
        {
          method: 'DELETE',
          headers: serviceHeaders,
        }
      );
      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return jsonResponse(req, 502, {
          ok: false,
          error: `Delete payment account failed (HTTP ${res.status})${
            errText ? `: ${errText.slice(0, 180)}` : ''
          }`,
        });
      }
      return jsonResponse(req, 200, { ok: true, id });
    } catch {
      return jsonResponse(req, 502, {
        ok: false,
        error: 'Failed to reach database service to delete payment account.',
      });
    }
  }

  if (action === 'update_support_query_status') {
    if (!isPlainObject(body.payload)) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid payload for update_support_query_status.',
      });
    }

    const nextStatus =
      body.payload.status === 'resolved' || body.payload.status === 'new'
        ? body.payload.status
        : null;
    if (!nextStatus) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'Invalid support query status. Expected "new" or "resolved".',
      });
    }

    const cleanId =
      typeof body.payload.id === 'string' ? body.payload.id.trim() : '';
    const isValidId =
      UUID_REGEX.test(cleanId) || /^[a-zA-Z0-9_-]{4,80}$/.test(cleanId);
    if (!isValidId) {
      return jsonResponse(req, 400, {
        ok: false,
        error: 'A valid support query id is required.',
      });
    }

    try {
      const patchRes = await fetch(
        `${supabaseUrl}/rest/v1/support_queries?id=eq.${encodeURIComponent(cleanId)}`,
        {
          method: 'PATCH',
          headers: {
            ...serviceHeaders,
            Prefer: 'return=representation',
          },
          body: JSON.stringify({ status: nextStatus }),
        }
      );

      if (!patchRes.ok) {
        const errText = await patchRes.text().catch(() => '');
        return jsonResponse(req, 502, {
          ok: false,
          error: `Database support query update failed (HTTP ${patchRes.status})${
            errText ? `: ${errText.slice(0, 180)}` : ''
          }`,
        });
      }

      const updatedRows = (await patchRes.json().catch(() => [])) as unknown[];
      return jsonResponse(req, 200, {
        ok: true,
        status: nextStatus,
        updatedCount: Array.isArray(updatedRows) ? updatedRows.length : 0,
      });
    } catch {
      return jsonResponse(req, 502, {
        ok: false,
        error: 'Failed to reach database service for support query status update.',
      });
    }
  }

  return jsonResponse(req, 400, {
    ok: false,
    error:
      'Unsupported action.',
  });
});
