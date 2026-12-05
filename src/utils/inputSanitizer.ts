// Strict XSS & HTML injection input sanitization utilities for user-supplied fields.

const SCRIPT_BLOCK_RE = /<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi;
const STYLE_BLOCK_RE = /<\s*style[^>]*>[\s\S]*?<\s*\/\s*style\s*>/gi;
const HTML_TAG_RE = /<[^>]*>/g;
const DANGEROUS_SCHEME_RE = /(?:javascript|vbscript)\s*:/gi;
const DATA_HTML_RE = /data\s*:\s*text\/html/gi;
const INLINE_HANDLER_RE = /\bon[a-z]+\s*=/gi;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeTextInput(raw: string, maxLength = 1200): string {
  const base = String(raw ?? '')
    .replace(CONTROL_CHARS_RE, '')
    .replace(SCRIPT_BLOCK_RE, ' ')
    .replace(STYLE_BLOCK_RE, ' ')
    .replace(HTML_TAG_RE, ' ')
    .replace(/[<>]/g, '')
    .replace(DANGEROUS_SCHEME_RE, '')
    .replace(DATA_HTML_RE, '')
    .replace(INLINE_HANDLER_RE, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  return base.length > maxLength ? base.slice(0, maxLength).trim() : base;
}

export function sanitizeNameInput(raw: string): string {
  return sanitizeTextInput(raw, 100);
}

export function sanitizeCityInput(raw: string): string {
  return sanitizeTextInput(raw, 80);
}

export function sanitizePhoneInput(raw: string): string {
  return sanitizeTextInput(raw, 24)
    .replace(/[^0-9+\-\s()]/g, '')
    .trim();
}

export function sanitizeTidInput(raw: string): string {
  return sanitizeTextInput(raw, 32)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
}

export function sanitizeEmailInput(raw: string): string {
  return sanitizeTextInput(raw, 120)
    .toLowerCase()
    .replace(/\s+/g, '');
}

export function sanitizeUsernameInput(raw: string): string {
  return sanitizeTextInput(raw, 32)
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

export function sanitizeSafeUrl(raw: string): string {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) return '#';
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' ||
      parsed.protocol === 'http:' ||
      parsed.protocol === 'mailto:' ||
      parsed.protocol === 'tel:'
    ) {
      return parsed.toString();
    }
  } catch {
    return '#';
  }
  return '#';
}
