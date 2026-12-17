import type { IdeaAnswers } from '../types/career';
import type {
  DualLanguageIntelligenceReport,
  IdeaEightModuleLangContent,
} from '../types/intelligenceReport';

export interface BilingualText {
  en: string;
  roman: string;
}

export interface IdeaAgentDimension {
  score: number;
  label: BilingualText;
  note: BilingualText;
}

export interface IdeaAgentVerdict {
  engine: 'llm' | 'heuristic' | string;
  provider: string;
  score: number;
  status: 'HIGH POTENTIAL' | 'NEEDS RE-ENGINEERING' | 'CRITICAL LOSS ALERT' | string;
  idea_title: string;
  verdict_headline: BilingualText;
  verdict_lines: { en: string[]; roman: string[] };
  dimensions: Record<string, IdeaAgentDimension>;
  evidence_rows: {
    claim: BilingualText;
    observed_behavior: BilingualText;
    status: 'Aligned' | 'Caution' | 'Gap';
  }[];
  green_flags: BilingualText[];
  red_flags: {
    title: BilingualText;
    source_evidence: BilingualText;
    day45_damage: BilingualText;
    severity: 'Critical' | 'High';
  }[];
  reality_checks: {
    day_range: string;
    action: BilingualText;
    pass_signal: BilingualText;
  }[];
  roadmap: {
    phase_label: BilingualText;
    focus: BilingualText;
    tasks: { en: string[]; roman: string[] };
  }[];
  stop_loss: {
    red_flags: { en: string[]; roman: string[] };
    trigger_rule: BilingualText;
  };
  assumptions_to_test: { en: string[]; roman: string[] };
  test_budget_pkr: number;
  next_probe?: {
    dimension: string;
    question: BilingualText;
    why: BilingualText;
  };
  quotes: { question_id: string; question: string; quote: string }[];
  generated_at: string;
  llm_error?: string;
}

const STATUS_VALUES = [
  'HIGH POTENTIAL',
  'NEEDS RE-ENGINEERING',
  'CRITICAL LOSS ALERT',
] as const;

type StatusBadge = (typeof STATUS_VALUES)[number];

function getBaseUrl(): string | null {
  const raw = (import.meta.env.VITE_IDEA_API_URL as string | undefined)?.trim();
  if (raw === 'off' || raw === 'disabled' || raw === 'false') {
    return null;
  }
  const base = raw || 'http://localhost:8000';
  return base.replace(/\/+$/, '');
}

export function isIdeaAgentConfigured(): boolean {
  return getBaseUrl() !== null;
}

export async function fetchIdeaVerdict(
  answers: IdeaAnswers,
  options: { useLlm?: boolean; timeoutMs?: number } = {}
): Promise<IdeaAgentVerdict | null> {
  const payload = await fetchIdeaAgentPayload(answers, options);
  return payload?.verdict ?? null;
}

export interface IdeaAgentPayload {
  verdict: IdeaAgentVerdict;
  ideaReport?: {
    english: IdeaEightModuleLangContent;
    romanUrdu: IdeaEightModuleLangContent;
  };
}

export async function fetchIdeaAgentPayload(
  answers: IdeaAnswers,
  options: { useLlm?: boolean; timeoutMs?: number } = {}
): Promise<IdeaAgentPayload | null> {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), options.timeoutMs ?? 35000);
  try {
    const response = await fetch(`${baseUrl}/api/idea/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        answers,
        use_llm: options.useLlm ?? true,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      return null;
    }
    const payload = (await response.json()) as {
      verdict?: IdeaAgentVerdict;
      ideaReport?: IdeaAgentPayload['ideaReport'];
    };
    if (!payload?.verdict) {
      return null;
    }
    return { verdict: payload.verdict, ideaReport: payload.ideaReport };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchNextIdeaQuestion(
  answers: IdeaAnswers
): Promise<{
  next_question: Record<string, unknown> | null;
  probe?: IdeaAgentVerdict['next_probe'];
  progress: { answered: number; total: number; complete: boolean };
} | null> {
  const baseUrl = getBaseUrl();
  if (!baseUrl) {
    return null;
  }
  try {
    const response = await fetch(`${baseUrl}/api/idea/next-question`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answers }),
    });
    if (!response.ok) {
      return null;
    }
    return await response.json();
  } catch {
    return null;
  }
}

function pick(text: BilingualText | undefined, lang: 'en' | 'roman'): string {
  return text?.[lang] ?? '';
}

function statusBadgeFor(verdict: IdeaAgentVerdict): StatusBadge {
  if ((STATUS_VALUES as readonly string[]).includes(verdict.status)) {
    return verdict.status as StatusBadge;
  }
  return verdict.score >= 76
    ? 'HIGH POTENTIAL'
    : verdict.score >= 58
      ? 'NEEDS RE-ENGINEERING'
      : 'CRITICAL LOSS ALERT';
}

function applyToContent(
  content: IdeaEightModuleLangContent,
  verdict: IdeaAgentVerdict,
  lang: 'en' | 'roman'
): IdeaEightModuleLangContent {
  const badge = statusBadgeFor(verdict);
  const lines = verdict.verdict_lines?.[lang] ?? [];

  return {
    ...content,
    module1: {
      ...content.module1,
      scorePercent: verdict.score,
      statusBadge: badge,
      verdictHeadline: pick(verdict.verdict_headline, lang),
      verdictLines: lines.length ? lines : content.module1.verdictLines,
    },
    module2: {
      ...content.module2,
      evidenceRows: verdict.evidence_rows?.length
        ? verdict.evidence_rows.map((row) => ({
            claim: pick(row.claim, lang),
            observedBehavior: pick(row.observed_behavior, lang),
            status: row.status,
          }))
        : content.module2.evidenceRows,
    },
    module3: {
      ...content.module3,
      flaws: verdict.red_flags?.length
        ? verdict.red_flags.map((flag) => ({
            title: pick(flag.title, lang),
            sourceEvidence: pick(flag.source_evidence, lang),
            day45Damage: pick(flag.day45_damage, lang),
            severity: flag.severity,
          }))
        : content.module3.flaws,
    },
    module6: {
      ...content.module6,
      steps: verdict.reality_checks?.length
        ? verdict.reality_checks.map((step) => ({
            dayRange: step.day_range,
            action: pick(step.action, lang),
            passSignal: pick(step.pass_signal, lang),
          }))
        : content.module6.steps,
    },
    module7: {
      ...content.module7,
      phases: verdict.roadmap?.length
        ? verdict.roadmap.map((phase) => ({
            phaseLabel: pick(phase.phase_label, lang),
            focus: pick(phase.focus, lang),
            tasks: phase.tasks?.[lang] ?? [],
          }))
        : content.module7.phases,
      stopLossRedFlags: verdict.stop_loss?.red_flags?.[lang]?.length
        ? verdict.stop_loss.red_flags[lang]
        : content.module7.stopLossRedFlags,
      stopLossTriggerRule: pick(verdict.stop_loss?.trigger_rule, lang)
        ? pick(verdict.stop_loss?.trigger_rule, lang)
        : content.module7.stopLossTriggerRule,
    },
  };
}

export function applyIdeaVerdictToReport(
  report: DualLanguageIntelligenceReport,
  verdict: IdeaAgentVerdict,
  meta?: { model?: string }
): DualLanguageIntelligenceReport {
  if (!report.ideaReport) {
    return report;
  }
  const engineLabel = verdict.engine || 'python';
  const providerLabel = verdict.provider ? `:${verdict.provider}` : '';
  return {
    ...report,
    aiGenerated: true,
    generatedAt: verdict.generated_at || new Date().toISOString(),
    model: meta?.model ?? `python:${engineLabel}${providerLabel}`,
    ideaReport: {
      english: applyToContent(report.ideaReport.english, verdict, 'en'),
      romanUrdu: applyToContent(report.ideaReport.romanUrdu, verdict, 'roman'),
    },
    ideaVerdict: {
      score: verdict.score,
      status: verdict.status,
      dimensions: verdict.dimensions,
      generatedAt: verdict.generated_at,
    },
  };
}
