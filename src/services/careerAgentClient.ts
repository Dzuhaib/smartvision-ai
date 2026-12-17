import type { FullCareerDiagnosticReport } from '../career-agent/careerAgentTypes';
import type {
  CareerEightModuleLangContent,
  DualLanguageIntelligenceReport,
} from '../types/intelligenceReport';

export interface CareerAgentReportPayload {
  engine: string;
  provider: string;
  report: {
    english: CareerEightModuleLangContent;
    romanUrdu: CareerEightModuleLangContent;
  };
  fullReport?: FullCareerDiagnosticReport;
  fullReportEnglish?: FullCareerDiagnosticReport;
  fullReportRomanUrdu?: FullCareerDiagnosticReport;
  generatedAt?: string;
  knowledgeEdition?: string;
  sources?: string[];
  dossier?: unknown;
  category?: unknown;
  degreeAbroad?: unknown;
  hardLocks?: string[];
  antiFit?: string[];
  feasibility?: string;
}

export interface CareerFullReportBundle {
  dossier: unknown;
  fullReport: FullCareerDiagnosticReport;
  fullReportEnglish: FullCareerDiagnosticReport;
  fullReportRomanUrdu: FullCareerDiagnosticReport;
  modulesEnglish?: CareerEightModuleLangContent;
  modulesRomanUrdu?: CareerEightModuleLangContent;
  engine?: string;
  provider?: string;
  generatedAt?: string;
}

export function extractCareerFullReportBundle(
  payload: CareerAgentReportPayload | null,
  preferEnglish: boolean
): CareerFullReportBundle | null {
  if (!payload) return null;
  const fullReportEnglish = payload.fullReportEnglish ?? payload.fullReport;
  const fullReportRomanUrdu = payload.fullReportRomanUrdu ?? payload.fullReport;
  if (!fullReportEnglish || !fullReportRomanUrdu) return null;
  return {
    dossier: payload.dossier,
    fullReport: preferEnglish ? fullReportEnglish : fullReportRomanUrdu,
    fullReportEnglish,
    fullReportRomanUrdu,
    modulesEnglish: payload.report?.english,
    modulesRomanUrdu: payload.report?.romanUrdu,
    engine: payload.engine,
    provider: payload.provider,
    generatedAt: payload.generatedAt,
  };
}

export interface CareerAgentRequestOptions {
  userName: string;
  city?: string;
  sessionId?: string;
  preferredLanguage?: 'english' | 'roman_urdu' | 'urdu_script';
  useLlm?: boolean;
  timeoutMs?: number;
}

function getBaseUrl(): string | null {
  const raw =
    (import.meta.env.VITE_CAREER_API_URL as string | undefined)?.trim() ||
    (import.meta.env.VITE_IDEA_API_URL as string | undefined)?.trim();
  if (raw === 'off' || raw === 'disabled' || raw === 'false') {
    return null;
  }
  return (raw || 'http://localhost:8000').replace(/\/+$/, '');
}

export function isCareerAgentConfigured(): boolean {
  return getBaseUrl() !== null;
}

function hasCareerReport(value: unknown): value is CareerAgentReportPayload {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;
  if (!candidate.report || typeof candidate.report !== 'object') return false;
  const report = candidate.report as Record<string, unknown>;
  const english = report.english as Record<string, unknown> | undefined;
  const romanUrdu = report.romanUrdu as Record<string, unknown> | undefined;
  return Boolean(
    english &&
      romanUrdu &&
      english.module1 &&
      english.module8 &&
      romanUrdu.module1 &&
      romanUrdu.module8
  );
}

export async function fetchCareerReport(
  answers: unknown,
  options: CareerAgentRequestOptions
): Promise<CareerAgentReportPayload | null> {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? 180000
  );
  try {
    const response = await fetch(`${baseUrl}/api/career/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userName: options.userName,
        city: options.city,
        sessionId: options.sessionId,
        preferredLanguage: options.preferredLanguage ?? 'roman_urdu',
        answers: answers ?? {},
        use_llm: options.useLlm ?? true,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      return null;
    }
    const payload = (await response.json()) as unknown;
    return hasCareerReport(payload) ? payload : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export function applyCareerReportToReport(
  report: DualLanguageIntelligenceReport,
  payload: CareerAgentReportPayload
): DualLanguageIntelligenceReport {
  const providerLabel = payload.provider ? `:${payload.provider}` : '';
  return {
    ...report,
    aiGenerated: true,
    generatedAt: payload.generatedAt || new Date().toISOString(),
    model: `python:${payload.engine || 'career'}${providerLabel}`,
    careerReport: {
      english: payload.report.english,
      romanUrdu: payload.report.romanUrdu,
    },
  };
}
