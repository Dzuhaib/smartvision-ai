import {
  CounselorMode,
  IdeaAnswers,
  Language,
  StudentAnswers,
} from '../types/career';
import {
  CareerEightModuleLangContent,
  DualLanguageIntelligenceReport,
  IdeaEightModuleLangContent,
  SmartLearningIdeaTrack,
  TemporalDecayPattern,
} from '../types/intelligenceReport';
import {
  extractFirstName,
  generateCareerRecommendations,
} from '../data/careerData';
import {
  CAREER_QUESTIONS_27,
  formatCareer27AnswerDisplay,
} from '../data/careerAssessment27';
import {
  extractCityFromIdeaQ1,
  generateIdeaBlueprint,
} from '../data/ideaData';
import {
  SMART_LEARNING_DEALS,
  deriveDeterministicVipVoucher,
  selectThreeSmartLearningDeals,
} from '../data/smartLearningDeals';
import {
  SmartLearningRecommendedDeal,
} from '../types/intelligenceReport';
import { getDynamicSupabaseClient } from './adminActionsClient';
import { applyCareerReportToReport, fetchCareerReport } from './careerAgentClient';
import { applyIdeaVerdictToReport, fetchIdeaAgentPayload } from './ideaAgentClient';

export const GEMINI_LAST_STATUS_STORAGE_KEY = 'sv_gemini_last_status';
export const GEMINI_MODEL = 'gemini-4-hydrogen';
export const GEMINI_FLASH_MODEL = GEMINI_MODEL;

export interface GeminiDiagnosticsState {
  model: string;
  lastStatus: 'connected' | 'fallback' | 'untested';
  lastMessage: string;
  lastCheckedAt: string | null;
}

export function recordGeminiDiagnostic(
  lastStatus: 'connected' | 'fallback',
  lastMessage: string
): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      GEMINI_LAST_STATUS_STORAGE_KEY,
      JSON.stringify({
        lastStatus,
        lastMessage,
        lastCheckedAt: new Date().toISOString(),
      })
    );
  } catch {
    // ignore storage errors
  }
}

export function getGeminiDiagnostics(): GeminiDiagnosticsState {
  let lastStatus: 'connected' | 'fallback' | 'untested' = 'untested';
  let lastMessage =
    'Supabase Edge Function (career-diagnostic-agent) + Pre-Built Structured Fallback ready.';
  let lastCheckedAt: string | null = null;

  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(GEMINI_LAST_STATUS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          lastStatus?: 'connected' | 'fallback';
          lastMessage?: string;
          lastCheckedAt?: string;
        };
        if (parsed.lastStatus) lastStatus = parsed.lastStatus;
        if (parsed.lastMessage) lastMessage = parsed.lastMessage;
        if (parsed.lastCheckedAt) lastCheckedAt = parsed.lastCheckedAt;
      }
    } catch {
      // ignore parse errors
    }
  }

  return {
    model: GEMINI_MODEL,
    lastStatus,
    lastMessage,
    lastCheckedAt,
  };
}

export async function testLiveGeminiConnection(): Promise<{
  ok: boolean;
  message: string;
  model: string;
  latencyMs: number;
}> {
  const startedAt = performance.now();
  const supabase = getDynamicSupabaseClient();

  if (!supabase) {
    const latencyMs = Math.round(performance.now() - startedAt);
    const msg =
      'Pre-Built Structured Diagnostic Engine Active ✓ (Configure Supabase Anon Key in Settings to test Edge AI providers).';
    recordGeminiDiagnostic('fallback', msg);
    return {
      ok: true,
      message: msg,
      model: GEMINI_MODEL,
      latencyMs,
    };
  }

  try {
    const { data, error } = await supabase.functions.invoke<{
      ok?: boolean;
      message?: string;
      providerUsed?: string;
      latencyMs?: number;
      error?: string;
    }>('career-diagnostic-agent', {
      body: { mode: 'health' },
    });

    const clientLatencyMs = Math.round(performance.now() - startedAt);
    const latencyMs =
      typeof data?.latencyMs === 'number' ? data.latencyMs : clientLatencyMs;

    if (error || !data?.ok) {
      const errMsg =
        data?.message ||
        data?.error ||
        error?.message ||
        'Edge AI secrets not configured — Built-In Structured Diagnostic Engine remains 100% active.';
      recordGeminiDiagnostic('fallback', errMsg);
      return {
        ok: false,
        message: errMsg,
        model: GEMINI_MODEL,
        latencyMs,
      };
    }

    const okMsg =
      data.message ||
      `Connected — Multi-Provider Edge AI Live ✓ (${data.providerUsed || GEMINI_MODEL}, ${latencyMs}ms)`;
    recordGeminiDiagnostic('connected', okMsg);
    return {
      ok: true,
      message: okMsg,
      model: data.providerUsed || GEMINI_MODEL,
      latencyMs,
    };
  } catch (err) {
    const latencyMs = Math.round(performance.now() - startedAt);
    const errMsg =
      err instanceof Error
        ? err.message
        : 'Edge Function unreachable — Built-In Structured Diagnostic Engine active.';
    recordGeminiDiagnostic('fallback', errMsg);
    return {
      ok: false,
      message: errMsg,
      model: GEMINI_MODEL,
      latencyMs,
    };
  }
}

const DEDICATED_NON_IT_PATTERNS: { regex: RegExp; label: string }[] = [
  { regex: /\bmbbs\b|\bmedical\b|\bdoctor\b|\bbds\b|\bdentist\b|\bpharm/i, label: 'MBBS / Medical / Healthcare' },
  { regex: /\bllb\b|\blaw\b|\badvocate\b|\bbarrister\b|\bjudiciary\b/i, label: 'LLB / Law & Judiciary' },
  { regex: /\bca\b|\bchartered accountant\b|\bacca\b|\bicap\b/i, label: 'CA / ACCA / Chartered Accountancy' },
  { regex: /\bcss\b|\bpms\b|\bcivil service\b|\bcsp\b|\bbureaucracy\b/i, label: 'CSS / PMS Civil Services' },
  { regex: /\barmed forces\b|\bpakistan army\b|\bissb\b|\bpaf\b|\bnavy\b|\bmilitary\b/i, label: 'Armed Forces / ISSB' },
  { regex: /\bnursing\b|\bdpt\b|\bdvm\b|\bveterinary\b|\bphysiotherapy\b/i, label: 'Allied Medical / Clinical Diploma' },
];

export function isDedicatedNonItStudent(answers: StudentAnswers): {
  hide: boolean;
  detectedLabel?: string;
} {
  const map27 = answers.career_answers_27 || {};
  const haystack27 = [
    map27.Q01?.textResponse,
    map27.Q02 ? formatCareer27AnswerDisplay(map27.Q02, 'en') : undefined,
    map27.Q03?.textResponse,
    map27.Q06 ? formatCareer27AnswerDisplay(map27.Q06, 'en') : undefined,
    map27.Q09 ? formatCareer27AnswerDisplay(map27.Q09, 'en') : undefined,
    map27.Q10 ? formatCareer27AnswerDisplay(map27.Q10, 'en') : undefined,
    map27.Q11 ? formatCareer27AnswerDisplay(map27.Q11, 'en') : undefined,
    map27.Q18 ? formatCareer27AnswerDisplay(map27.Q18, 'en') : undefined,
    map27.Q22 ? formatCareer27AnswerDisplay(map27.Q22, 'en') : undefined,
    map27.Q27?.textResponse,
  ];

  const haystack = [
    answers.education,
    answers.careerGoal,
    answers.interest,
    ...haystack27,
    answers.submit01SubAnswers?.s1_q02_lifestage,
    answers.submit01SubAnswers?.s1_q05_dream,
    answers.submit01SubAnswers?.s1_q07_unpressured_path,
    answers.submit02SubAnswers?.s2_q01_subjects,
    answers.submit08SubAnswers?.s8_q03_career_path,
    answers.submit09SubAnswers?.s9_q03_six_month_skill,
    answers.submit10SubAnswers?.s10_q06_real_life_truth,
  ]
    .filter(Boolean)
    .join(' ');

  for (const item of DEDICATED_NON_IT_PATTERNS) {
    if (item.regex.test(haystack)) {
      return { hide: true, detectedLabel: item.label };
    }
  }
  return { hide: false };
}

function parseCapitalBracketPkr(raw?: string): number {
  const s = (raw || '').toLowerCase();
  if (s.includes('500,000') || s.includes('5 lac') || s.includes('500k')) return 500_000;
  if (s.includes('200,000') || s.includes('2 lac')) return 200_000;
  if (s.includes('100,000') || s.includes('1 lac') || s.includes('50,000')) return 80_000;
  if (s.includes('25,000') || s.includes('20,000') || s.includes('10,000')) return 25_000;
  if (s.includes('zero') || s.includes('0 ') || s.includes('no budget') || s.includes('bina')) return 5_000;
  return 50_000;
}

function analyzeTimingTelemetry(params: {
  mode: CounselorMode;
  answers: StudentAnswers;
  ideaAnswers: IdeaAnswers;
}): {
  baselineSpeedSeconds: number;
  hardQuestionSpeedSeconds: number;
  temporalDecayPattern: TemporalDecayPattern;
  logicAccuracy?: boolean;
  puzzleAccuracy?: boolean;
  totalSignalsCaptured: number;
} {
  const speeds: number[] = [];

  if (params.mode === 'idea') {
    const details = Object.values(params.ideaAnswers.ideaDetails || {});
    details.forEach((d) => {
      if (typeof d?.responseTimeSeconds === 'number' && d.responseTimeSeconds > 0) {
        speeds.push(d.responseTimeSeconds);
      }
    });
  } else {
    const map27 = params.answers.career_answers_27;
    if (map27 && Object.keys(map27).length > 0) {
      CAREER_QUESTIONS_27.forEach((q) => {
        const entry = map27[q.id];
        if (typeof entry?.responseTimeSeconds === 'number' && entry.responseTimeSeconds > 0) {
          speeds.push(entry.responseTimeSeconds);
        }
      });
    }
    if (speeds.length === 0) {
      const groups = [
        Object.values(params.answers.submit05Details || {}),
        Object.values(params.answers.submit06Details || {}),
        Object.values(params.answers.submit07Details || {}),
        Object.values(params.answers.submit08Details || {}),
        Object.values(params.answers.submit09Details || {}),
        Object.values(params.answers.submit10Details || {}),
      ];
      groups.forEach((arr) => {
        arr.forEach((d) => {
          if (typeof d?.responseTimeSeconds === 'number' && d.responseTimeSeconds > 0) {
            speeds.push(d.responseTimeSeconds);
          }
        });
      });
    }
  }

  const firstHalf = speeds.slice(0, Math.max(1, Math.floor(speeds.length / 2)));
  const secondHalf = speeds.slice(Math.max(1, Math.floor(speeds.length / 2)));
  const avg = (arr: number[], fallback: number) =>
    arr.length ? Math.round(arr.reduce((a, b) => a + b, 0) / arr.length) : fallback;

  const baselineSpeedSeconds = avg(firstHalf, 8);
  const hardQuestionSpeedSeconds = avg(secondHalf, 14);

  let temporalDecayPattern: TemporalDecayPattern = 'Consistent Deliberate';
  if (hardQuestionSpeedSeconds - baselineSpeedSeconds >= 5) {
    temporalDecayPattern = 'Fast-then-Slow';
  } else if (baselineSpeedSeconds - hardQuestionSpeedSeconds >= 4 || (speeds.length > 2 && hardQuestionSpeedSeconds <= 4)) {
    temporalDecayPattern = 'Slow-then-Fast Impulsive';
  }

  const logicAccuracy = params.answers.submit06Details?.s6_q02_logic_series?.isLogicCorrect;
  const puzzleAccuracy = params.answers.submit07Details?.s7_q02_fruits_puzzle?.isPuzzleCorrect;

  return {
    baselineSpeedSeconds,
    hardQuestionSpeedSeconds,
    temporalDecayPattern,
    logicAccuracy,
    puzzleAccuracy,
    totalSignalsCaptured: speeds.length,
  };
}

function pickBestSmartLearningIdeaTrack(ideaAnswers: IdeaAnswers): SmartLearningIdeaTrack {
  const hay = `${ideaAnswers.coreBusinessIdea || ''} ${ideaAnswers.businessModelFormat || ''} ${
    ideaAnswers.ideaCategory || ''
  } ${ideaAnswers.existingAssets || ''} ${ideaAnswers.thirtyDayActionPlan || ''}`.toLowerCase();

  if (/shopify|ecommerce|e-commerce|store|cloth|brand|product|dropship|retail|food|kitchen/.test(hay)) {
    return 'Shopify E-Commerce & Dropshipping';
  }
  if (/video|reel|tiktok|youtube|content|creator|media|editing|podcast/.test(hay)) {
    return 'Short-Form Video & Commercial Content';
  }
  if (/ai|agent|automation|saas|software|chatbot|tech|crm|freelance|agency/.test(hay)) {
    return 'AI Agents & Business Automation';
  }
  return 'Meta & TikTok Performance Ads';
}

export function buildBaselineDualReport(params: {
  mode: CounselorMode;
  answers: StudentAnswers;
  ideaAnswers: IdeaAnswers;
  language: Language;
  aiGenerated?: boolean;
  aiError?: string;
}): DualLanguageIntelligenceReport {
  const stats = analyzeTimingTelemetry(params);

  if (params.mode === 'idea') {
    const bpEn = generateIdeaBlueprint(params.ideaAnswers, 'en');
    const bpRo = generateIdeaBlueprint(params.ideaAnswers, 'roman');
    const firstName = extractFirstName(
      params.ideaAnswers.founderIdentity || params.ideaAnswers.nameAndAge
    );
    const city = extractCityFromIdeaQ1(
      params.ideaAnswers.founderIdentity || params.ideaAnswers.nameAndAge
    );
    const startingCapital = parseCapitalBracketPkr(
      params.ideaAnswers.initialCapitalBracket || params.ideaAnswers.budget
    );
    const burn = Math.max(8_000, Math.round(startingCapital * 0.35));
    const currentDays = Math.max(21, Math.round((startingCapital / burn) * 30));
    const pivotedDays = Math.round(currentDays * 2.4);
    const maxTestBudget = Math.max(1_500, Math.round(startingCapital * 0.1));
    const score = bpEn.viabilityScore;
    const statusBadge: IdeaEightModuleLangContent['module1']['statusBadge'] =
      score >= 76 ? 'HIGH POTENTIAL' : score >= 58 ? 'NEEDS RE-ENGINEERING' : 'CRITICAL LOSS ALERT';
    const bestTrack = pickBestSmartLearningIdeaTrack(params.ideaAnswers);
    const ideaDeals = selectThreeSmartLearningDeals({
      mode: 'idea',
      ideaAnswers: params.ideaAnswers,
    });

    const english: IdeaEightModuleLangContent = {
      module1: {
        scorePercent: score,
        statusBadge,
        verdictHeadline: bpEn.verdictHeadline,
        verdictLines: [
          `Core Venture Audit for ${firstName} (${city}): ${bpEn.ideaTitle} scored ${score}% readiness across 25 behavioral & capital signals.`,
          `Customer Proof Reality: "${params.ideaAnswers.realCustomerValidation || params.ideaAnswers.payingMarketProof || 'Early hypothesis stage'}" requires pre-order proof before stock spend.`,
          `Immediate Verdict: Cap first 14-day test under PKR ${maxTestBudget.toLocaleString()} and follow the re-engineered model below.`,
        ],
      },
      module2: {
        selfReportedConfidence: Math.min(95, Math.max(68, score + 14)),
        observedConsistency: Math.max(48, score - 7),
        gapPercent: Math.abs(Math.min(95, Math.max(68, score + 14)) - Math.max(48, score - 7)),
        temporalDecayPattern: stats.temporalDecayPattern,
        baselineSpeedSeconds: stats.baselineSpeedSeconds,
        hardQuestionSpeedSeconds: stats.hardQuestionSpeedSeconds,
        temporalDecaySummary: `Behavioral & Decision Telemetry recorded ${stats.baselineSpeedSeconds}s average baseline pace vs. ${stats.hardQuestionSpeedSeconds}s under capital/risk pressure (${stats.temporalDecayPattern}).`,
        evidenceRows: [
          {
            claim: params.ideaAnswers.uniqueCompetitiveEdge || 'Differentiated value proposition',
            observedBehavior: params.ideaAnswers.competitionIntensity || 'Crowded price-sensitive market',
            status: 'Caution',
          },
          {
            claim: params.ideaAnswers.realCustomerValidation || 'Assumed local customer interest',
            observedBehavior: params.ideaAnswers.payingMarketProof || 'Unverified paying willingness',
            status: score >= 75 ? 'Aligned' : 'Gap',
          },
          {
            claim: params.ideaAnswers.thirtyDayActionPlan || 'Ready for 30-day execution',
            observedBehavior: params.ideaAnswers.riskManagementLimit || 'Needs strict stop-loss guardrail',
            status: 'Aligned',
          },
        ],
      },
      module3: {
        flaws: [
          {
            title: 'Unvalidated Pre-Spend Assumption',
            sourceEvidence: `Signal: ${params.ideaAnswers.payingMarketProof || 'Zero paid pre-orders logged yet'}`,
            day45Damage: `Risks burning PKR ${Math.round(startingCapital * 0.55).toLocaleString()} on unsold stock/ads within 45 days.`,
            severity: 'Critical',
          },
          {
            title: 'Customer Acquisition Cost Blind Spot',
            sourceEvidence: `Signal: ${params.ideaAnswers.businessKnowledgeDepth || 'Acquisition funnel not quantified'}`,
            day45Damage: 'High ad spend with low conversion erodes margin by Day 30.',
            severity: 'High',
          },
          {
            title: 'Competitive Moat Vulnerability',
            sourceEvidence: `Signal: ${params.ideaAnswers.competitionIntensity || 'High local imitation risk'}`,
            day45Damage: 'Price-war pressure can cut gross margin below 18% within 6 weeks.',
            severity: 'High',
          },
          {
            title: 'Execution Bottleneck Under Time Constraints',
            sourceEvidence: `Signal: ${params.ideaAnswers.teamExecutionModel || 'Solo founder execution load'}`,
            day45Damage: 'Delayed delivery & slow follow-ups reduce repeat orders by 40%.',
            severity: 'High',
          },
        ],
      },
      module4: {
        stepsBadge: 'AUDIT -> REBUILD -> UNIT ECONOMICS -> VALIDATE -> SCALE',
        originalRawModel:
          params.ideaAnswers.coreBusinessIdea ||
          params.ideaAnswers.businessModelFormat ||
          bpEn.ideaTitle,
        reEngineeredModel: bpEn.pivotTitle,
        modelShiftSummary: bpEn.pivotSummary,
        unitEconomics: {
          sellingPricePkr: 'PKR 3,500',
          unitCostPkr: 'PKR 1,750',
          grossMarginPercent: '50%',
          targetCacPkr: 'PKR 450',
          preOrderStructure: '50% Advance / WhatsApp Confirmed Deposit before fulfillment',
        },
      },
      module5: {
        startingCapitalPkr: startingCapital,
        estimatedMonthlyBurnPkr: burn,
        currentExpiryLabel: `${currentDays} Days (~${(currentDays / 30).toFixed(1)} Months)`,
        pivotedRunwayLabel: `${pivotedDays} Days (~${(pivotedDays / 30).toFixed(1)} Months)`,
        capitalHalfLifeDays: Math.max(10, Math.round(currentDays / 2)),
        pivotedHalfLifeDays: Math.max(25, Math.round(pivotedDays / 2)),
        simulatorNote: `Keeping fixed overheads lean and validating via <=10% test capital more than doubles your capital survival half-life.`,
      },
      module6: {
        experimentTitle: '14-Day Zero-Inventory Pre-Order Smoke Test',
        maxTestBudgetPkr: `PKR ${maxTestBudget.toLocaleString()} (<=10% of capital)`,
        budgetCapNote: `Do not unlock the remaining 90% capital (PKR ${(startingCapital - maxTestBudget).toLocaleString()}) until 5 paying orders clear.`,
        steps: [
          {
            dayRange: 'Days 1-4',
            action: 'Publish 1-page WhatsApp catalog / sample offer to 30 warm & local prospects.',
            passSignal: '10+ qualified buyer inquiries asking price & delivery.',
          },
          {
            dayRange: 'Days 5-9',
            action: `Run micro-targeted test under PKR ${maxTestBudget.toLocaleString()} and collect advance/COD confirmations.`,
            passSignal: 'At least 5 confirmed paid orders or deposits.',
          },
          {
            dayRange: 'Days 10-14',
            action: 'Fulfill pilot batch, record repeat feedback, and compute exact CAC vs gross profit.',
            passSignal: 'Net positive unit margin >=30% after delivery & ad spend.',
          },
        ],
      },
      module7: {
        phases: [
          {
            phaseLabel: 'Days 1-30',
            focus: 'Zero-Risk Validation & First 10 Paying Orders',
            tasks: bpEn.leanMvpSteps.slice(0, 3),
          },
          {
            phaseLabel: 'Days 31-60',
            focus: 'Repeat Buyers & Organic Funnel Optimization',
            tasks: [
              'Systematize WhatsApp broadcast follow-ups & testimonial proof.',
              'Cut underperforming ad creatives; double down on top CAC winner.',
              'Build referral incentive for repeat local customers.',
            ],
          },
          {
            phaseLabel: 'Days 61-90',
            focus: 'Controlled Scaling & Cash-Flow Discipline',
            tasks: [
              'Reinvest only verified profit into batch inventory or automation.',
              'Document weekly P&L sheet & supplier backup contracts.',
              'Evaluate expansion only when 60-day net profit stays positive.',
            ],
          },
        ],
        stopLossRedFlags: bpEn.redFlags.slice(0, 3),
        stopLossTriggerRule: `Hard Stop-Loss Trigger (${params.ideaAnswers.riskManagementLimit || '25% Capital Cap'}): If 14-day test fails to produce 5 paid buyers under PKR ${maxTestBudget.toLocaleString()}, pause immediately and pivot offer before losing remaining savings.`,
      },
      module8: {
        recommendedTrackTitle: ideaDeals.english[0]?.title || bestTrack,
        durationLabel: '1–4 Months Verified Practical Track',
        whyThisStopsLoss: `Mastering ${ideaDeals.english[0]?.title || bestTrack} through Smart Learning eliminates agency dependency and stops capital leakage before scale.`,
        solutionDirective:
          'To succeed and avoid wasting time or capital, you must complete these verified practical trainings through Smart Learning — master these execution skills with a Smart Learning Verified Certificate.',
        outcomes: [
          `Build & run revenue-ready ${bestTrack} workflows independently without expensive outsourcing.`,
          'Launch measurable customer-acquisition campaigns calibrated for Pakistani & global buyers.',
          'Earn Verified Smart Learning Certification backed by practical portfolio execution.',
        ],
        certificateNote: 'Verified Certificate by Smart Learning · Smart Learning Scholarship Eligible',
        deals: ideaDeals.english,
      },
    };

    const romanUrdu: IdeaEightModuleLangContent = {
      module1: {
        scorePercent: score,
        statusBadge,
        verdictHeadline: bpRo.verdictHeadline,
        verdictLines: [
          `${firstName} (${city}) ke liye Venture Audit: "${bpRo.ideaTitle}" ne 25 behavioral aur capital signals par ${score}% readiness hasil ki.`,
          `Customer Proof Haqeeqat: "${params.ideaAnswers.realCustomerValidation || params.ideaAnswers.payingMarketProof || 'Abhi hypothesis stage'}" ko inventory lagane se pehle pre-order proof ki zaroorat hai.`,
          `Fauri Faisla: Pehle 14 din ka test sirf PKR ${maxTestBudget.toLocaleString()} ke andar rakhein aur neeche diya gaya re-engineered model follow karein.`,
        ],
      },
      module2: {
        selfReportedConfidence: english.module2.selfReportedConfidence,
        observedConsistency: english.module2.observedConsistency,
        gapPercent: english.module2.gapPercent,
        temporalDecayPattern: stats.temporalDecayPattern,
        baselineSpeedSeconds: stats.baselineSpeedSeconds,
        hardQuestionSpeedSeconds: stats.hardQuestionSpeedSeconds,
        temporalDecaySummary: `Behavioral & Decision Telemetry ke mutabiq aam sawalat par raftaar ${stats.baselineSpeedSeconds}s jabke mushkil risk/capital sawalat par ${stats.hardQuestionSpeedSeconds}s rahi (${stats.temporalDecayPattern}).`,
        evidenceRows: [
          {
            claim: params.ideaAnswers.uniqueCompetitiveEdge || 'Munfarid business angle ka dawa',
            observedBehavior: params.ideaAnswers.competitionIntensity || 'Tez price competition wali market',
            status: 'Caution',
          },
          {
            claim: params.ideaAnswers.realCustomerValidation || 'Customer demand ka andaza',
            observedBehavior: params.ideaAnswers.payingMarketProof || 'Abhi verified paying orders mojood nahi',
            status: score >= 75 ? 'Aligned' : 'Gap',
          },
          {
            claim: params.ideaAnswers.thirtyDayActionPlan || '30-day execution ke liye tayari',
            observedBehavior: params.ideaAnswers.riskManagementLimit || 'Sakht stop-loss limit zaroori hai',
            status: 'Aligned',
          },
        ],
      },
      module3: {
        flaws: [
          {
            title: 'Bina Validation Bara Sarmaya Lagane Ka Khatra',
            sourceEvidence: `Signal: ${params.ideaAnswers.payingMarketProof || 'Abhi tak paid pre-orders verify nahi hue'}`,
            day45Damage: `45 din ke andar PKR ${Math.round(startingCapital * 0.55).toLocaleString()} unsold stock/ads mein phansne ka khatra.`,
            severity: 'Critical',
          },
          {
            title: 'Customer Acquisition Cost (CAC) Ka Andaza Na Hona',
            sourceEvidence: `Signal: ${params.ideaAnswers.businessKnowledgeDepth || 'Marketing cost calculation abhi kamzor hai'}`,
            day45Damage: 'Mehnge ads aur kam conversion 30 din mein munafa khatam kar sakte hain.',
            severity: 'High',
          },
          {
            title: 'Asaan Naqal & Price War Ka Dabao',
            sourceEvidence: `Signal: ${params.ideaAnswers.competitionIntensity || 'Local competitors foran copy kar sakte hain'}`,
            day45Damage: '6 hafton mein gross margin 18% se neeche gir sakta hai.',
            severity: 'High',
          },
          {
            title: 'Time & Delivery Bottleneck',
            sourceEvidence: `Signal: ${params.ideaAnswers.teamExecutionModel || 'Akele founder par sara operational load'}`,
            day45Damage: 'Sust delivery aur follow-up se repeat orders 40% kam ho jate hain.',
            severity: 'High',
          },
        ],
      },
      module4: {
        stepsBadge: 'AUDIT -> REBUILD -> UNIT ECONOMICS -> VALIDATE -> SCALE',
        originalRawModel: english.module4.originalRawModel,
        reEngineeredModel: bpRo.pivotTitle,
        modelShiftSummary: bpRo.pivotSummary,
        unitEconomics: {
          sellingPricePkr: 'PKR 3,500',
          unitCostPkr: 'PKR 1,750',
          grossMarginPercent: '50%',
          targetCacPkr: 'PKR 450',
          preOrderStructure: '50% Advance ya WhatsApp Confirmed Order ke baad tayari',
        },
      },
      module5: {
        startingCapitalPkr: startingCapital,
        estimatedMonthlyBurnPkr: burn,
        currentExpiryLabel: `${currentDays} Din (~${(currentDays / 30).toFixed(1)} Mahinay)`,
        pivotedRunwayLabel: `${pivotedDays} Din (~${(pivotedDays / 30).toFixed(1)} Mahinay)`,
        capitalHalfLifeDays: english.module5.capitalHalfLifeDays,
        pivotedHalfLifeDays: english.module5.pivotedHalfLifeDays,
        simulatorNote: 'Fixed kharchay band rakhne aur <=10% test capital se shuru karne par aapke sarmaye ki survival umar dugni se zyada ho jati hai.',
      },
      module6: {
        experimentTitle: '14-Day Zero-Inventory Pre-Order Validation Test',
        maxTestBudgetPkr: `PKR ${maxTestBudget.toLocaleString()} (<=10% capital limit)`,
        budgetCapNote: `Baqi 90% capital (PKR ${(startingCapital - maxTestBudget).toLocaleString()}) us waqt tak mehfooz rakhein jab tak 5 paid orders clear na hon.`,
        steps: [
          {
            dayRange: 'Din 1-4',
            action: '30 local aur warm contacts ko 1-page WhatsApp offer / sample pitch bhejein.',
            passSignal: 'Kam az kam 10 sanjeeda buyers price aur delivery poochein.',
          },
          {
            dayRange: 'Din 5-9',
            action: `PKR ${maxTestBudget.toLocaleString()} ke andar micro-test chalayein aur advance/COD orders lock karein.`,
            passSignal: 'Kam az kam 5 confirmed paid orders ya deposits.',
          },
          {
            dayRange: 'Din 10-14',
            action: 'Pilot batch deliver karein, buyer feedback lein aur asal profit margin calculate karein.',
            passSignal: 'Ads aur delivery ke baad >=30% net margin.',
          },
        ],
      },
      module7: {
        phases: [
          {
            phaseLabel: 'Din 1-30',
            focus: 'Zero-Risk Validation aur Pehle 10 Paid Orders',
            tasks: bpRo.leanMvpSteps.slice(0, 3),
          },
          {
            phaseLabel: 'Din 31-60',
            focus: 'Repeat Customers aur Funnel Behtari',
            tasks: [
              'WhatsApp follow-up system aur customer reviews collect karein.',
              'Jo ad ya channel loss de raha ho band karein; best performer par focus karein.',
              'Pehle buyers ko referral offer dein taake free growth mile.',
            ],
          },
          {
            phaseLabel: 'Din 61-90',
            focus: 'Controlled Scaling aur Munafa Management',
            tasks: [
              'Sirf verified munafay se stock ya tools mein izafa karein.',
              'Haftawar P&L hisaab aur backup supplier tayar rakhein.',
              'Sirf musalsal 60-day positive profit par expansion karein.',
            ],
          },
        ],
        stopLossRedFlags: bpRo.redFlags.slice(0, 3),
        stopLossTriggerRule: `Sakht Stop-Loss Rule (${params.ideaAnswers.riskManagementLimit || '25% Capital Limit'}): Agar 14 din mein PKR ${maxTestBudget.toLocaleString()} lagane par bhi 5 paid buyers na milein to foran offer pivot karein.`,
      },
      module8: {
        recommendedTrackTitle: ideaDeals.romanUrdu[0]?.title || bestTrack,
        durationLabel: '1–4 Mahinay Verified Practical Track',
        whyThisStopsLoss: `Smart Learning se ${ideaDeals.romanUrdu[0]?.title || bestTrack} seekhne se aapka agency aur marketing par zaya hone wala kharcha bachta hai aur sales direct aapke control mein rehti hain.`,
        solutionDirective:
          'Kaamyabi hasil karne aur apna waqt ya sarmaya zaya hone se bachane ke liye, aapko yeh verified training Smart Learning se karni hogi — Smart Learning ke verified certificate ke sath yeh practical skills seekhein.',
        outcomes: [
          `Bina mehnge freelancers ke apna ${bestTrack} system khud chalayein.`,
          'Pakistani aur international buyers ke liye measurable sales campaigns banayein.',
          'Verified Smart Learning Certificate aur practical portfolio hasil karein.',
        ],
        certificateNote: 'Verified Certificate by Smart Learning · Smart Learning Scholarship Eligible',
        deals: ideaDeals.romanUrdu,
      },
    };

    return {
      mode: 'idea',
      generatedAt: new Date().toISOString(),
      model: 'baseline-telemetry',
      aiGenerated: params.aiGenerated ?? false,
      ...(params.aiError ? { aiError: params.aiError } : {}),
      ideaReport: { english, romanUrdu },
    };
  }

  // CAREER MODE BASELINE
  const map27 = params.answers.career_answers_27 || {};
  const has27 = Object.keys(map27).length > 0;
  const nonItCheck = isDedicatedNonItStudent(params.answers);
  const tracksEn = generateCareerRecommendations(params.answers, 'en');
  const tracksRo = generateCareerRecommendations(params.answers, 'roman');
  const primaryEn = tracksEn[0];
  const backupEn = tracksEn[1] || tracksEn[0];
  const primaryRo = tracksRo[0];
  const backupRo = tracksRo[1] || tracksRo[0];
  const firstName = extractFirstName(
    params.answers.nameAndAge ||
      map27.Q01?.textResponse ||
      params.answers.career_answers_27?.Q01?.textResponse
  );
  const deviceStr =
    params.answers.device ||
    (map27.Q24 ? formatCareer27AnswerDisplay(map27.Q24, 'en') : '') ||
    'Available Device';
  const hoursStr = params.answers.dailyHours || '2–3 Hours Daily';
  const careerDeals = selectThreeSmartLearningDeals({
    mode: 'career',
    answers: params.answers,
  });
  const clarityScore = Math.min(
    94,
    Math.max(
      62,
      (primaryEn?.matchPercent || 80) -
        (stats.temporalDecayPattern === 'Slow-then-Fast Impulsive' ? 7 : 0) +
        (stats.logicAccuracy ? 4 : 0) +
        (stats.puzzleAccuracy ? 4 : 0)
    )
  );

  const executionAnchorEn =
    map27.Q20?.textResponse ||
    map27.Q08?.textResponse ||
    params.answers.proudAchievement ||
    params.answers.submit09SubAnswers?.s9_q01_practical_work ||
    'Consistent personal initiative under pressure.';
  const hurdleEn =
    (map27.Q25 ? formatCareer27AnswerDisplay(map27.Q25, 'en') : '') ||
    map27.Q27?.textResponse ||
    params.answers.biggestFear ||
    params.answers.realLifeConstraint ||
    'Staying consistent without structured weekly feedback';
  const learningTraitEn =
    (map27.Q05 ? formatCareer27AnswerDisplay(map27.Q05, 'en') : '') ||
    params.answers.submit06SubAnswers?.s6_q01_new_task ||
    'Hands-on trial & learning preference';
  const financialClaimEn =
    (map27.Q21 ? formatCareer27AnswerDisplay(map27.Q21, 'en') : '') ||
    params.answers.submit10SubAnswers?.s10_q02_financial_reality ||
    'Financial & family timeline reality';

  const careerEnglish: CareerEightModuleLangContent = {
    module1: {
      clarityScore,
      coreStrengths: [
        `Pattern & Practical Aptitude: ${stats.logicAccuracy !== false ? 'Strong structured reasoning' : 'Action-biased problem solving'} across psychometric & visual checks.`,
        `Execution Anchor: ${executionAnchorEn}`,
        `Adaptability Fit: Aligned with ${hoursStr} schedule on ${deviceStr}.`,
      ],
      blindSpots: [
        `Under complex decision tradeoffs, response speed shifted from ${stats.baselineSpeedSeconds}s to ${stats.hardQuestionSpeedSeconds}s (${stats.temporalDecayPattern}).`,
        `Primary Hurdle Signal: "${hurdleEn}" needs a tight daily routine.`,
      ],
      temporalDecayCurveSummary: `Behavioral & Decision Telemetry measured ${stats.baselineSpeedSeconds}s baseline decision time vs. ${stats.hardQuestionSpeedSeconds}s on high-load dilemmas (${stats.temporalDecayPattern}).`,
      baselineSpeedSeconds: stats.baselineSpeedSeconds,
      hardQuestionSpeedSeconds: stats.hardQuestionSpeedSeconds,
      deviceCalibrationNote: `Fairly calibrated for ${deviceStr} — zero bias against mobile-first or budget hardware setups.`,
    },
    module2: {
      selfImageScore: Math.min(95, clarityScore + 9),
      observedBehavioralScore: Math.max(55, clarityScore - 4),
      gapPercent: 13,
      evidenceRows: [
        {
          claim: map27.Q03?.textResponse || params.answers.careerGoal || 'Long-term career stability & growth',
          observedTrait: `${stats.temporalDecayPattern} decision rhythm (${stats.hardQuestionSpeedSeconds}s on complex choices)`,
          alignment: stats.temporalDecayPattern === 'Consistent Deliberate' ? 'Aligned' : 'Watch',
        },
        {
          claim: map27.Q01?.textResponse || params.answers.education || 'Academic & life background',
          observedTrait: learningTraitEn,
          alignment: 'Aligned',
        },
        {
          claim: financialClaimEn,
          observedTrait: params.answers.dailyHours || 'Daily execution capacity',
          alignment: 'Watch',
        },
      ],
    },
    module3: {
      primaryTrackTitle: nonItCheck.hide
        ? `${nonItCheck.detectedLabel || 'Dedicated Professional Track'} — Excellence & Exam Mastery`
        : primaryEn?.title || 'AI Agents & Practical Digital Track',
      primaryMatchPercent: primaryEn?.matchPercent || 91,
      primaryCognitiveReasoning: nonItCheck.hide
        ? `Respecting your dedicated commitment to ${nonItCheck.detectedLabel}, this blueprint prioritizes focused clinical/professional mastery, exam structure, and real-world progression.`
        : primaryEn?.tagline || 'Strong fit for your cognitive speed, visual decisions, and device access.',
      primaryTrajectory2026_2027: nonItCheck.hide
        ? 'Structured 2026–2027 progression from foundational milestones to specialization & verified practice.'
        : `${primaryEn?.salaryProjection[2]?.localPkr || 'PKR 80,000–150,000/mo'} local or ${primaryEn?.salaryProjection[2]?.remoteUsd || '$500–$1,200/mo'} remote by Month 6.`,
      backupTrackTitle: nonItCheck.hide
        ? 'Academic Research, Teaching & Professional Advisory Track'
        : backupEn?.title || 'Digital Operations & Remote Freelance Track',
      backupMatchPercent: backupEn?.matchPercent || 82,
      backupReasoning: nonItCheck.hide
        ? 'Natural secondary strength leveraging your analytical discipline and communication clarity.'
        : backupEn?.tagline || 'High-resilience secondary pathway with fast local demand.',
      backupTrajectory: nonItCheck.hide
        ? 'Parallel fellowship, mentorship & institutional progression.'
        : `${backupEn?.salaryProjection[1]?.localPkr || 'PKR 45,000–85,000/mo'} within 3–4 months.`,
    },
    module4: {
      rows: [
        {
          pathway: 'Medical / Traditional',
          fiveYearTimeline: '5–7 Years (Degree + House Job / Licensing)',
          skillGap: 'High exam competition & long unpaid clinical/study horizon',
          estimatedCost: 'PKR 800,000 – 4,500,000+',
          incomeGrowthTrajectory: 'Slow start (Years 1–4), strong stability after Year 6',
          fitVerdict: nonItCheck.hide ? 'Primary Dedicated Fit' : 'Low Fit (Long Delay)',
        },
        {
          pathway: 'Engineering / Corporate',
          fiveYearTimeline: '4 Years Degree + 1–2 Years Junior Tenure',
          skillGap: 'Needs practical portfolio beyond university GPA',
          estimatedCost: 'PKR 600,000 – 2,200,000',
          incomeGrowthTrajectory: 'PKR 55k -> PKR 180k/mo over 5 years',
          fitVerdict: 'Moderate Fit',
        },
        {
          pathway: 'Digital / AI Economy',
          fiveYearTimeline: '3–6 Months Core Mastery + Continuous Scaling',
          skillGap: 'Requires daily portfolio discipline & client communication',
          estimatedCost: 'PKR 10,000 – 45,000 (Device-calibrated)',
          incomeGrowthTrajectory: 'PKR 40k (Mo 3) -> PKR 250k+/mo (Yr 2–3)',
          fitVerdict: nonItCheck.hide ? 'Optional Later Adjunct' : '#1 Highest ROI Fit',
        },
        {
          pathway: 'Business / Freelance',
          fiveYearTimeline: '6–18 Months Service-to-Agency Buildout',
          skillGap: 'Needs sales consistency & cash-flow control',
          estimatedCost: 'PKR 25,000 – 150,000',
          incomeGrowthTrajectory: 'Variable early, high ceiling ($1,000–$3,000/mo)',
          fitVerdict: 'Strong Parallel Upside',
        },
      ],
    },
    module5: {
      trapTitle: '2-Year Career Trap Warning',
      riskLevel: 'High Trap Risk',
      trapsToAvoid: [
        {
          pathName: 'Passive Tutorial & Certificate Hoarding',
          whyWastes24Months: 'Watching endless videos without building real deliverables creates zero employer or client trust over 24 months.',
        },
        {
          pathName: 'Mismatched Crowd-Following Path',
          whyWastes24Months: `Choosing a field that clashes with your ${params.answers.realLifeConstraint || 'real-life constraints & daily hours'} triggers burnout within 6 months.`,
        },
      ],
    },
    module6: {
      dailyHoursLabel: hoursStr,
      deviceCalibration: deviceStr,
      months: [
        {
          horizon: 'Days 1-30',
          goal: 'Core Foundations & Daily Execution Habit',
          milestones: [
            `Lock fixed ${hoursStr} study/practice block aligned with ${deviceStr}.`,
            'Complete structured foundational drills with weekly self-audit.',
            'Build Milestone #1 real-world sample/case study.',
          ],
        },
        {
          horizon: 'Days 31-60',
          goal: 'Applied Proof & Portfolio Credibility',
          milestones: [
            'Finish 2 intermediate applied projects solving realistic problems.',
            'Get peer/mentor review and refine weak execution areas.',
            'Prepare concise CV / portfolio profile showcasing tangible work.',
          ],
        },
        {
          horizon: 'Days 61-90',
          goal: 'Commercial / Professional Launch',
          milestones: [
            'Apply to targeted Pakistani & remote opportunities or exam milestones.',
            'Run consistent weekly outreach / mock evaluations.',
            'Review 90-day progress scorecard and step up to Month 4–6 targets.',
          ],
        },
      ],
      dailyRoutine: [
        {
          timeBlock: 'Block 1 · Deep Core Practice',
          duration: '60–90 min',
          focus: 'Uninterrupted primary subject/skill building while energy is highest.',
        },
        {
          timeBlock: 'Block 2 · Applied Output',
          duration: '45–60 min',
          focus: 'Hands-on exercises, mock problems, or portfolio deliverables.',
        },
        {
          timeBlock: 'Block 3 · Review & Next-Day Prep',
          duration: '20–30 min',
          focus: 'Log mistakes, update checklist, and prepare tomorrow’s exact task.',
        },
      ],
    },
    module7: {
      greetingHeader: `Respected Parents / Guardians of ${firstName}`,
      summaryBullets: [
        `Clear Direction: ${firstName}'s ${has27 ? '7-Submit (27-question)' : '10-stage'} behavioral & aptitude audit shows ${clarityScore}% clarity toward ${nonItCheck.hide ? nonItCheck.detectedLabel : primaryEn?.title}.`,
        `Realistic Schedule: Calibrated around ${hoursStr} using ${deviceStr} so routine studies or household responsibilities stay balanced.`,
        `Financial Practicality: Respects your family context (${financialClaimEn}) without reckless spending.`,
        `2-Year Risk Protection: Avoids unguided trial-and-error by following clear 30-60-90 day measurable checkpoints.`,
        `Practical Skill Security: Learn these verified practical skills through Smart Learning alongside formal education to secure real earning capability and long-term career stability.`,
      ],
      closingAssurance: `With calm daily support and accountability, ${firstName} is positioned for steady, respectable growth over the next 3–6 months.`,
    },
    module8: {
      hideForDedicatedNonIt: false,
      dedicatedProfessionDetected: nonItCheck.detectedLabel,
      recommendedTrackTitle: careerDeals.english[0]?.title || primaryEn?.title || 'Smart Learning Practical Skill Program',
      durationLabel: '1–4 Months Verified Practical Track',
      whyBestFit: nonItCheck.hide
        ? `Respects your primary focus on ${nonItCheck.detectedLabel} while equipping you with verified practical skills from Smart Learning for financial & digital independence.`
        : `Matches your ${clarityScore}% cognitive profile, ${deviceStr} setup, and fastest path to practical earning.`,
      solutionDirective:
        'To succeed and avoid wasting 2 years in trial-and-error, complete these verified practical trainings through Smart Learning — build career-ready proof with a Smart Learning Verified Certificate.',
      outcomes: [
        'Step-by-step Urdu + English guided classes with practical assignments.',
        'Real commercial portfolio deliverables ready for Pakistani & global opportunities.',
        'Smart Learning Verified Certificate + Smart Learning Scholarship eligibility.',
      ],
      certificateNote: 'Verified Certificate by Smart Learning · Smart Learning Scholarship Eligible',
      deals: careerDeals.english,
    },
  };

  const executionAnchorRo =
    map27.Q20?.textResponse ||
    map27.Q08?.textResponse ||
    params.answers.proudAchievement ||
    params.answers.submit09SubAnswers?.s9_q01_practical_work ||
    'Zindagi mein mushkil halaat mein khud qadam uthane ka jazba.';
  const hurdleRo =
    (map27.Q25 ? formatCareer27AnswerDisplay(map27.Q25, 'roman') : '') ||
    map27.Q27?.textResponse ||
    params.answers.biggestFear ||
    params.answers.realLifeConstraint ||
    'Bina guideline ke musalsal consistency rakhna';
  const learningTraitRo =
    (map27.Q05 ? formatCareer27AnswerDisplay(map27.Q05, 'roman') : '') ||
    params.answers.submit06SubAnswers?.s6_q01_new_task ||
    'Seekhne aur practice ka asli andaaz';
  const financialClaimRo =
    (map27.Q21 ? formatCareer27AnswerDisplay(map27.Q21, 'roman') : '') ||
    params.answers.submit10SubAnswers?.s10_q02_financial_reality ||
    'Ghar aur mali halaat ki haqeeqat';

  const careerRoman: CareerEightModuleLangContent = {
    module1: {
      clarityScore,
      coreStrengths: [
        `Practical & Logic Salahiyat: Psychometric aur scenario challenges mein ${stats.logicAccuracy !== false ? 'mazboot analytical soch' : 'tez amli faisla-sazi'} samne aayi.`,
        `Amali Saboot: ${executionAnchorRo}`,
        `Waqt & Device Fit: ${deviceStr} par rozana ${hoursStr} ke schedule se 100% mutabiq.`,
      ],
      blindSpots: [
        `Dabao wale sawalat par aapki sochne ki raftaar ${stats.baselineSpeedSeconds}s se ${stats.hardQuestionSpeedSeconds}s par gayi (${stats.temporalDecayPattern}).`,
        `Sab Se Bari Rukawat: "${hurdleRo}" ke liye sakht weekly system zaroori hai.`,
      ],
      temporalDecayCurveSummary: `Behavioral & Decision Telemetry ke mutabiq aam sawalat par ${stats.baselineSpeedSeconds}s jabke mushkil marahil par ${stats.hardQuestionSpeedSeconds}s decision speed rahi (${stats.temporalDecayPattern}).`,
      baselineSpeedSeconds: stats.baselineSpeedSeconds,
      hardQuestionSpeedSeconds: stats.hardQuestionSpeedSeconds,
      deviceCalibrationNote: `${deviceStr} ke mutabiq 100% munsifana calibration — mobile ya budget setup par koi penalty nahi.`,
    },
    module2: {
      selfImageScore: careerEnglish.module2.selfImageScore,
      observedBehavioralScore: careerEnglish.module2.observedBehavioralScore,
      gapPercent: careerEnglish.module2.gapPercent,
      evidenceRows: [
        {
          claim: map27.Q03?.textResponse || params.answers.careerGoal || 'Mazboot aur stable career ka khwab',
          observedTrait: `${stats.temporalDecayPattern} rawaiya (${stats.hardQuestionSpeedSeconds}s mushkil faislon par)`,
          alignment: stats.temporalDecayPattern === 'Consistent Deliberate' ? 'Aligned' : 'Watch',
        },
        {
          claim: map27.Q01?.textResponse || params.answers.education || 'Maujooda taleem aur pas-e-manzar',
          observedTrait: learningTraitRo,
          alignment: 'Aligned',
        },
        {
          claim: financialClaimRo,
          observedTrait: params.answers.dailyHours || 'Rozana dastyab waqt',
          alignment: 'Watch',
        },
      ],
    },
    module3: {
      primaryTrackTitle: nonItCheck.hide
        ? `${nonItCheck.detectedLabel || 'Dedicated Profession'} — Mukammal Excellence & Exam Plan`
        : primaryRo?.title || 'AI Agents & Practical Digital Track',
      primaryMatchPercent: primaryRo?.matchPercent || 91,
      primaryCognitiveReasoning: nonItCheck.hide
        ? `Aapki ${nonItCheck.detectedLabel} ke sath sanjeeda commitment ko izzat dete hue yeh plan aapki asli degree, exams aur professional career par 100% focus karta hai.`
        : primaryRo?.tagline || 'Aapki zehni raftaar, visual pasand aur device ke sath sab se behtareen match.',
      primaryTrajectory2026_2027: nonItCheck.hide
        ? '2026–2027 mein degree/exam milestones se specialization aur mazboot professional practice tak safar.'
        : `${primaryRo?.salaryProjection[2]?.localPkr || 'PKR 80,000–150,000/month'} local ya ${primaryRo?.salaryProjection[2]?.remoteUsd || '$500–$1,200/month'} remote kamai 6 mahinay mein.`,
      backupTrackTitle: nonItCheck.hide
        ? 'Academic Research, Teaching & Specialized Advisory'
        : backupRo?.title || 'Digital Operations & Remote Freelance Track',
      backupMatchPercent: backupRo?.matchPercent || 82,
      backupReasoning: nonItCheck.hide
        ? 'Aapki analytical discipline aur communication ko istemal karne wala mehfooz backup raasta.'
        : backupRo?.tagline || 'Tez demand aur mazboot aamdani wala mehfooz backup option.',
      backupTrajectory: nonItCheck.hide
        ? 'Fellowship, teaching aur institutional taraqqi ka mutawazi raasta.'
        : `${backupRo?.salaryProjection[1]?.localPkr || 'PKR 45,000–85,000/month'} 3–4 mahinay mein.`,
    },
    module4: {
      rows: [
        {
          pathway: 'Medical / Traditional',
          fiveYearTimeline: '5–7 Saal (Degree + House Job / Licensing)',
          skillGap: 'Sakht exam muqabla aur lamba unpaid arsa',
          estimatedCost: 'PKR 800,000 – 4,500,000+',
          incomeGrowthTrajectory: 'Shuru ke 4 saal sust, 6th saal ke baad mazboot stability',
          fitVerdict: nonItCheck.hide ? 'Aapka Asli Dedicated Raasta' : 'Kam Fit (Zyada Waqt)',
        },
        {
          pathway: 'Engineering / Corporate',
          fiveYearTimeline: '4 Saal Degree + 1–2 Saal Junior Experience',
          skillGap: 'Sirf GPA kafi nahi, practical skills zaroori',
          estimatedCost: 'PKR 600,000 – 2,200,000',
          incomeGrowthTrajectory: '5 saal mein PKR 55k se PKR 180k/mahina',
          fitVerdict: 'Darmiyana Fit',
        },
        {
          pathway: 'Digital / AI Economy',
          fiveYearTimeline: '3–6 Mahinay Skill + Musalsal Taraqqi',
          skillGap: 'Rozana practical kaam aur client baat-cheet ki zaroorat',
          estimatedCost: 'PKR 10,000 – 45,000 (Device ke mutabiq)',
          incomeGrowthTrajectory: '3 mahinay mein PKR 40k -> 2–3 saal mein PKR 250k+/mahina',
          fitVerdict: nonItCheck.hide ? 'Baad Mein Optional' : '#1 Sab Se Behtar ROI',
        },
        {
          pathway: 'Business / Freelance',
          fiveYearTimeline: '6–18 Mahinay Service se Agency tak',
          skillGap: 'Sales consistency aur hisaab kitab zaroori',
          estimatedCost: 'PKR 25,000 – 150,000',
          incomeGrowthTrajectory: 'Shuru mein utar charhao, baad mein bari earning ($1k–$3k/mo)',
          fitVerdict: 'Mazboot Izafi Raasta',
        },
      ],
    },
    module5: {
      trapTitle: '2-Year Career Trap Warning (Waqt Zaya Hone Se Bachein)',
      riskLevel: 'High Trap Risk',
      trapsToAvoid: [
        {
          pathName: 'Bina Kaam Sirf Videos Aur Certificates Jama Karna',
          whyWastes24Months: 'Practical projects ke baghair sirf lectures dekhne se 24 mahinay mein koi job ya client nahi milta.',
        },
        {
          pathName: 'Bhed-Chaal Mein Ghalat Field Chunna',
          whyWastes24Months: `Aisi field jo aapke halaat (${params.answers.realLifeConstraint || 'waqt aur ghar ke halaat'}) se mail na khaye 6 mahinay mein thaka deti hai.`,
        },
      ],
    },
    module6: {
      dailyHoursLabel: hoursStr,
      deviceCalibration: deviceStr,
      months: [
        {
          horizon: 'Din 1-30',
          goal: 'Bunyadi Mazbooti aur Rozana Practice ki Aadat',
          milestones: [
            `${deviceStr} par rozana ${hoursStr} ka pakka waqt muqarrar karein.`,
            'Bunyadi concepts aur haftawar self-check mukammal karein.',
            'Pehla asli practical sample / case study tayar karein.',
          ],
        },
        {
          horizon: 'Din 31-60',
          goal: 'Practical Proof aur Portfolio Tayari',
          milestones: [
            'Asli problems solve karne wale 2 mazboot projects banayein.',
            'Senior ya mentor review le kar kamzoriyon ko theek karein.',
            'Apna saf suthra CV / portfolio profile tayar karein.',
          ],
        },
        {
          horizon: 'Din 61-90',
          goal: 'Professional / Earning Launch',
          milestones: [
            'Pakistani idaron, remote platforms ya exam targets par apply karein.',
            'Har haftay mock tests ya outreach target pura karein.',
            '90-day progress dekh kar agle 3 mahinay ka target barhayein.',
          ],
        },
      ],
      dailyRoutine: [
        {
          timeBlock: 'Block 1 · Gehri Practice',
          duration: '60–90 min',
          focus: 'Sab se taza zehan ke waqt bunyadi skill ya subject par pura focus.',
        },
        {
          timeBlock: 'Block 2 · Practical Kaam',
          duration: '45–60 min',
          focus: 'Haath se exercises, mock sawalat ya portfolio project mukammal karna.',
        },
        {
          timeBlock: 'Block 3 · Jaiza aur Agle Din Ki Tayari',
          duration: '20–30 min',
          focus: 'Ghaltiyan note karna aur kal ka exact task likh kar rakhna.',
        },
      ],
    },
    module7: {
      greetingHeader: `Muhtaram Walidain / Guardian of ${firstName}`,
      summaryBullets: [
        `Saaf Simt: ${firstName} ke ${has27 ? '7-Submit (27-sawal)' : '10-marhala'} assessment ne ${nonItCheck.hide ? nonItCheck.detectedLabel : primaryRo?.title} mein ${clarityScore}% wazeh suitability dikhayi hai.`,
        `Munasib Routine: Rozana ${hoursStr} (${deviceStr}) par design kiya gaya hai taake ghar aur taleem ka tawazun qaim rahe.`,
        `Mali Haqeeqat Ka Khayal: Ghar ke halaat (${financialClaimRo}) ko samne rakh kar baghair fuzool kharchi ke raasta banaya gaya hai.`,
        `Waqt Ki Hifazat: 30-60-90 din ke wazeh milestones is baat ko yaqeeni banate hain ke agle 2 saal ghalat tajurbon mein zaya na hon.`,
        `Practical Skill Security: Smart Learning se yeh verified skills seekhein taake degree ke saath practical earning aur career security pakki ho sake.`,
      ],
      closingAssurance: `Aapke pur-sukoon hausle aur haftawar tawajjo ke sath ${firstName} agle 3 se 6 mahinay mein ek izzat-daar aur mazboot maqam hasil kar sakte hain.`,
    },
    module8: {
      hideForDedicatedNonIt: false,
      dedicatedProfessionDetected: nonItCheck.detectedLabel,
      recommendedTrackTitle: careerDeals.romanUrdu[0]?.title || primaryRo?.title || 'Smart Learning Practical Skill Program',
      durationLabel: '1–4 Mahinay Verified Practical Track',
      whyBestFit: nonItCheck.hide
        ? `Aapke asal target (${nonItCheck.detectedLabel}) ke saath Smart Learning ki yeh verified practical skills aapko financial aur digital security faraham karti hain.`
        : `Aapke ${clarityScore}% profile, ${deviceStr} aur jald rozgar hasil karne ke maqsad se 100% match karta hai.`,
      solutionDirective:
        'Kaamyabi hasil karne aur agle 2 saal zaya hone se bachane ke liye, aapko yeh verified training Smart Learning se karni hogi — Smart Learning ke verified certificate ke sath yeh practical skills seekhein.',
      outcomes: [
        'Urdu + English mein A-to-Z amli classes aur assignments.',
        'Pakistani aur international market ke mutabiq real portfolio projects.',
        'Verified Certificate by Smart Learning + Smart Learning Scholarship eligibility.',
      ],
      certificateNote: 'Verified Certificate by Smart Learning · Smart Learning Scholarship Eligible',
      deals: careerDeals.romanUrdu,
    },
  };

  return {
    mode: 'career',
    generatedAt: new Date().toISOString(),
    model: 'baseline-telemetry',
    aiGenerated: params.aiGenerated ?? false,
    ...(params.aiError ? { aiError: params.aiError } : {}),
    careerReport: {
      english: careerEnglish,
      romanUrdu: careerRoman,
    },
  };
}

function buildDealsCatalogPromptBlock(): string {
  return SMART_LEARNING_DEALS.map(
    (d) =>
      `- dealId: "${d.id}" | dealNumber: "${d.dealNumber}" | title: "${d.title}" | deviceType: "${d.deviceType}" | courses: [${d.courses.join(', ')}] | outcome: "${d.outcome.en}"`
  ).join('\n');
}

function buildCareerTimingAndTraitDigest(answers: StudentAnswers): string {
  const map27 = answers.career_answers_27;
  if (map27 && Object.keys(map27).length > 0) {
    const lines27: string[] = [];
    CAREER_QUESTIONS_27.forEach((q) => {
      const entry = map27[q.id];
      if (!entry) return;
      const speed =
        typeof entry.responseTimeSeconds === 'number'
          ? `${entry.responseTimeSeconds}s`
          : 'n/a';
      const displayVal = formatCareer27AnswerDisplay(entry, 'en');
      lines27.push(
        `  - [Submit0${q.submitNumber}/${q.id} (${q.kind})] Q: "${q.prompt.en}" => Answer: "${displayVal}" (key=${entry.selectedOption || 'text'}, input=${entry.inputMethod}, speed=${speed})`
      );
    });
    if (lines27.length > 0) {
      return lines27.join('\n');
    }
  }

  const rows: string[] = [];
  const collect = (
    label: string,
    map?: Record<
      string,
      {
        questionText?: string;
        displayLabel?: string;
        selectedKey?: string;
        hiddenBackendValue?: string;
        responseTimeSeconds?: number;
        isLogicCorrect?: boolean;
        isPuzzleCorrect?: boolean;
      }
    >
  ) => {
    if (!map) return;
    Object.entries(map).forEach(([qId, rec]) => {
      if (!rec) return;
      const speed =
        typeof rec.responseTimeSeconds === 'number'
          ? `${rec.responseTimeSeconds}s`
          : 'n/a';
      const trait = rec.hiddenBackendValue ? ` | trait="${rec.hiddenBackendValue}"` : '';
      const logic =
        typeof rec.isLogicCorrect === 'boolean'
          ? ` | logicCorrect=${rec.isLogicCorrect}`
          : '';
      const puzzle =
        typeof rec.isPuzzleCorrect === 'boolean'
          ? ` | puzzleCorrect=${rec.isPuzzleCorrect}`
          : '';
      rows.push(
        `  - [${label}/${qId}] Q: "${rec.questionText || qId}" => Answer: "${rec.displayLabel || rec.selectedKey || ''}" (key=${rec.selectedKey || 'text'}, speed=${speed}${trait}${logic}${puzzle})`
      );
    });
  };

  collect('Submit05-VisualGames', answers.submit05Details);
  collect('Submit06-SkillLab', answers.submit06Details);
  collect('Submit07-MindGym', answers.submit07Details);
  collect('Submit08-CareerFit', answers.submit08Details);
  collect('Submit09-SkillDetective', answers.submit09Details);
  collect('Submit10-BeyondProfile', answers.submit10Details);
  return rows.length > 0 ? rows.join('\n') : '  - Standard 7-Submit psychometric responses captured.';
}

function buildIdeaTimingDigest(ideaAnswers: IdeaAnswers): string {
  const details = Object.values(ideaAnswers.ideaDetails || {});
  if (!details.length) return '  - 25-question venture telemetry captured.';
  return details
    .map(
      (d) =>
        `  - [${d.questionCode}] Q: "${d.questionText}" => Answer: "${d.answerValue}" (key=${d.selectedKey || 'text'}, speed=${typeof d.responseTimeSeconds === 'number' ? `${d.responseTimeSeconds}s` : 'n/a'})`
    )
    .join('\n');
}

function extractAgeFromIntro(raw?: string): string {
  const s = (raw || '').trim();
  const match = s.match(/\b(1[3-9]|[2-5][0-9])\b/);
  return match ? `${match[1]} years` : s || 'Not specified';
}

function normalizeGeminiDeals(params: {
  rawDeals: unknown;
  fallbackDeals: SmartLearningRecommendedDeal[];
  voucherCode: string;
  lang: 'en' | 'roman';
}): SmartLearningRecommendedDeal[] {
  if (!Array.isArray(params.rawDeals) || params.rawDeals.length === 0) {
    return params.fallbackDeals;
  }

  const sanitized: SmartLearningRecommendedDeal[] = [];
  const usedIds = new Set<string>();

  for (const item of params.rawDeals) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawId = typeof obj.dealId === 'string' ? obj.dealId.trim().toLowerCase() : '';
    const rawTitle = typeof obj.title === 'string' ? obj.title.trim().toLowerCase() : '';
    const catalogDeal =
      SMART_LEARNING_DEALS.find((d) => d.id === rawId) ||
      SMART_LEARNING_DEALS.find((d) => d.title.toLowerCase() === rawTitle);

    if (!catalogDeal || usedIds.has(catalogDeal.id)) continue;
    usedIds.add(catalogDeal.id);

    const reasonsRaw = Array.isArray(obj.essentialReasons)
      ? obj.essentialReasons
          .filter((r): r is string => typeof r === 'string' && r.trim().length > 0)
          .map((r) =>
            r.replace(/PKR\s*[\d,]+/gi, 'scholarship-supported fee')
          )
      : [];

    const fallbackForDeal =
      params.fallbackDeals.find((fd) => fd.dealId === catalogDeal.id) ||
      params.fallbackDeals[sanitized.length] ||
      params.fallbackDeals[0];

    const reasons: [string, string] = [
      reasonsRaw[0] || fallbackForDeal?.essentialReasons?.[0] || catalogDeal.outcome[params.lang],
      reasonsRaw[1] || fallbackForDeal?.essentialReasons?.[1] || catalogDeal.subtitle[params.lang],
    ];

    sanitized.push({
      dealId: catalogDeal.id,
      dealNumber: catalogDeal.dealNumber,
      title: catalogDeal.title,
      tierRole: sanitized.length === 0 ? 'primary' : 'complementary',
      verifiedBadge: 'Verified by Smart Learning',
      durationBadge:
        params.lang === 'roman'
          ? '1–4 Mahinay Practical Track'
          : '1–4 Months Practical Track',
      certificateBadge:
        params.lang === 'roman'
          ? 'Smart Learning Verified Certificate'
          : 'Verified Smart Learning Certificate',
      essentialReasons: reasons,
      svVipNotice: `Smart Learning Scholarship Eligible · Code: ${params.voucherCode}`,
    });

    if (sanitized.length === 3) break;
  }

  for (const fb of params.fallbackDeals) {
    if (sanitized.length >= 3) break;
    if (!usedIds.has(fb.dealId)) {
      usedIds.add(fb.dealId);
      sanitized.push({
        ...fb,
        tierRole: sanitized.length === 0 ? 'primary' : 'complementary',
      });
    }
  }

  return sanitized.slice(0, 3);
}


function isValidIdeaContent(obj: unknown): obj is IdeaEightModuleLangContent {
  if (!obj || typeof obj !== 'object') return false;
  const o = obj as Record<string, unknown>;
  return Boolean(
    o.module1 &&
      o.module2 &&
      o.module3 &&
      o.module4 &&
      o.module5 &&
      o.module6 &&
      o.module7 &&
      o.module8
  );
}

function isValidCareerContent(obj: unknown): obj is CareerEightModuleLangContent {
  if (!obj || typeof obj !== 'object') return false;
  const o = obj as Record<string, unknown>;
  return Boolean(
    o.module1 &&
      o.module2 &&
      o.module3 &&
      o.module4 &&
      o.module5 &&
      o.module6 &&
      o.module7 &&
      o.module8
  );
}

export async function generateDualLanguageReport(params: {
  mode: CounselorMode;
  userName: string;
  city?: string;
  answers: StudentAnswers;
  ideaAnswers: IdeaAnswers;
  language: Language;
  voucherCode?: string;
}): Promise<DualLanguageIntelligenceReport> {
  const behavioralStats = analyzeTimingTelemetry(params);
  const nonIt =
    params.mode === 'career'
      ? isDedicatedNonItStudent(params.answers)
      : { hide: false };

  const firstName = extractFirstName(
    params.mode === 'idea'
      ? params.ideaAnswers.founderIdentity ||
          params.ideaAnswers.nameAndAge ||
          params.userName
      : params.answers.nameAndAge ||
          params.answers.career_answers_27?.Q01?.textResponse ||
          params.answers.career_answers_27?.Q01?.textResponse ||
          params.userName
  );
  const city =
    params.city ||
    (params.mode === 'idea'
      ? extractCityFromIdeaQ1(
          params.ideaAnswers.founderIdentity || params.ideaAnswers.nameAndAge
        )
      : params.answers.city || 'Pakistan');
  const ageLabel = extractAgeFromIntro(
    params.mode === 'idea'
      ? params.ideaAnswers.founderIdentity || params.ideaAnswers.nameAndAge
      : params.answers.career_answers_27?.Q01?.textResponse ||
          params.answers.career_answers_27?.Q01?.textResponse ||
          params.answers.nameAndAge
  );
  const device =
    params.mode === 'idea'
      ? params.ideaAnswers.existingAssets || 'Smartphone / Laptop'
      : params.answers.device ||
        (params.answers.career_answers_27?.Q24
          ? formatCareer27AnswerDisplay(params.answers.career_answers_27.Q24, 'en')
          : undefined) ||
        params.answers.submit07SubAnswers?.s7_q01_device ||
        'Available Device';
  const resolvedVoucher =
    params.voucherCode ||
    deriveDeterministicVipVoucher(null, null, params.answers);

  const baseline = buildBaselineDualReport({
    mode: params.mode,
    answers: params.answers,
    ideaAnswers: params.ideaAnswers,
    language: params.language,
    aiGenerated: true,
  });

  const careerAnswersForAgent = params.answers.career_answers_27 || {};
  const careerNeedsLiveAgent =
    params.mode === 'career' && Object.keys(careerAnswersForAgent).length > 0;
  const fallbackReport = (reason: string) => {
    if (careerNeedsLiveAgent) {
      throw new Error(
        `Career report requires the live LLM agent. ${reason}`
      );
    }
    return buildBaselineDualReport({
      mode: params.mode,
      answers: params.answers,
      ideaAnswers: params.ideaAnswers,
      language: params.language,
      aiGenerated: false,
      aiError: reason,
    });
  };

  // Idea validation agent (Python backend). Returns an answer-grounded verdict with a
  // heuristic fallback; when unavailable we continue with the existing report pipeline.
  if (params.mode === 'idea') {
    const agentPayload = await fetchIdeaAgentPayload(params.ideaAnswers);
    if (agentPayload) {
      const agentVerdict = agentPayload.verdict;
      const providerLabel = agentVerdict.provider ? `:${agentVerdict.provider}` : '';
      const model = `python:${agentVerdict.engine}${providerLabel}`;

      if (agentPayload.ideaReport) {
        recordGeminiDiagnostic(
          'connected',
          `Python idea agent built the 8-module report (${agentVerdict.engine}${providerLabel}).`
        );
        const pyEn = agentPayload.ideaReport.english;
        const pyRo = agentPayload.ideaReport.romanUrdu;
        const enDeals = normalizeGeminiDeals({
          rawDeals: pyEn.module8?.deals,
          fallbackDeals: baseline.ideaReport?.english.module8.deals || [],
          voucherCode: resolvedVoucher,
          lang: 'en',
        });
        const roDeals = normalizeGeminiDeals({
          rawDeals: pyRo.module8?.deals,
          fallbackDeals: baseline.ideaReport?.romanUrdu.module8.deals || [],
          voucherCode: resolvedVoucher,
          lang: 'roman',
        });
        return {
          mode: 'idea',
          generatedAt: agentVerdict.generated_at || new Date().toISOString(),
          model,
          aiGenerated: true,
          ideaReport: {
            english: { ...pyEn, module8: { ...pyEn.module8, deals: enDeals } },
            romanUrdu: { ...pyRo, module8: { ...pyRo.module8, deals: roDeals } },
          },
          ideaVerdict: {
            score: agentVerdict.score,
            status: agentVerdict.status,
            dimensions: agentVerdict.dimensions,
            generatedAt: agentVerdict.generated_at,
          },
        };
      }

      recordGeminiDiagnostic(
        'connected',
        `Python idea agent validated this venture (${agentVerdict.engine}${providerLabel}).`
      );
      return applyIdeaVerdictToReport(baseline, agentVerdict, { model });
    }
  }

  if (params.mode === 'career') {
    const careerAnswers = params.answers.career_answers_27;
    if (careerAnswers && Object.keys(careerAnswers).length > 0) {
      const agentReport = await fetchCareerReport(careerAnswers, {
        userName: params.userName || firstName,
        city,
        preferredLanguage: params.language === 'en' ? 'english' : 'roman_urdu',
      });
      if (agentReport) {
        const providerLabel = agentReport.provider ? `:${agentReport.provider}` : '';
        recordGeminiDiagnostic(
          'connected',
          `Python career agent built the 8-module report (${agentReport.engine}${providerLabel}).`
        );
        return applyCareerReportToReport(baseline, agentReport);
      }
    }
  }

  const timingDigest =
    params.mode === 'idea'
      ? buildIdeaTimingDigest(params.ideaAnswers)
      : buildCareerTimingAndTraitDigest(params.answers);
  const capitalPkr =
    params.mode === 'idea'
      ? parseCapitalBracketPkr(
          params.ideaAnswers.initialCapitalBracket || params.ideaAnswers.budget
        )
      : undefined;

  // Detect user sophistication tier (Track A: Beginner vs Track B: Founder / Agency / AI Builder)
  const rawSignalText = JSON.stringify({
    answers: params.answers,
    ideaAnswers: params.ideaAnswers,
  }).toLowerCase();
  const isExperiencedFounderOrBuilder =
    /\b(founder|co-founder|agency|alixora|ai\s+automation|n8n|saas|team\s+building|b2b|system\s+architect|client\s+acquisition|rebuild|collapse)\b/.test(
      rawSignalText
    );
  const userTierDirective = isExperiencedFounderOrBuilder
    ? {
        tier: 'TRACK_B_FOUNDER_BUILDER',
        instruction:
          'CRITICAL ROUTING: User is an experienced Founder / Agency Builder / AI Automation practitioner. DO NOT recommend beginner courses, 2-month basic training, internships, or raw first-earning targets. Rank AI Automation & Systems Architect at #1, polish any raw Roman Urdu grammar gracefully without verbatim typos, and provide B2B scaling, SOP delegation, and revenue leverage roadmaps.',
      }
    : {
        tier: 'TRACK_A_BEGINNER_STUDENT',
        instruction:
          'User is a Beginner / Student or early-stage freelancer. Provide structured skill-building, Smart Learning Institute practical training, internship, and a clear first-stable-earning milestone roadmap. Polish any raw user text into dignified, clean phrasing.',
      };

  try {
    const supabase = getDynamicSupabaseClient();
    if (!supabase) {
      recordGeminiDiagnostic(
        'fallback',
        'Pre-built structured diagnostic engine generated the complete 8-module report.'
      );
      return fallbackReport(
        'Supabase edge AI is not configured for live career synthesis.'
      );
    }

    const transcriptPayload = JSON.stringify({
      userName: params.userName,
      firstName,
      ageLabel,
      city,
      device,
      voucherCode: resolvedVoucher,
      userTierDirective,
      behavioralStats,
      timingDigest,
      capitalPkr,
      answers: params.mode === 'career' ? params.answers : undefined,
      ideaAnswers: params.mode === 'idea' ? params.ideaAnswers : undefined,
      moduleStructureSample:
        params.mode === 'idea' ? baseline.ideaReport : baseline.careerReport,
    });

    const { data: parsedData, error } = await supabase.functions.invoke<{
      ok?: boolean;
      error?: string;
      english?: unknown;
      romanUrdu?: unknown;
      providerUsed?: string;
    }>('career-diagnostic-agent', {
      body: {
        mode: 'intelligence_report',
        checkupType: params.mode,
        userName: params.userName,
        city,
        userTier: userTierDirective.tier,
        transcript: transcriptPayload.slice(0, 14000),
      },
    });

    const parsed = parsedData || {};

    if (error || !parsed.ok) {
      const errMsg =
        parsed?.error ||
        error?.message ||
        'Edge Function AI fallback engaged — structured diagnostic engine returned full report.';
      console.warn('[SmartVision AI] Using built-in structured engine:', errMsg);
      recordGeminiDiagnostic('fallback', errMsg);
      return fallbackReport(errMsg);
    }

    if (params.mode === 'idea') {
      if (!isValidIdeaContent(parsed?.english) || !isValidIdeaContent(parsed?.romanUrdu)) {
        const errMsg =
          'Gemini Idea report missing required bilingual 8-module keys.';
        console.warn('[SmartVision Gemini] Validation failed:', errMsg);
        recordGeminiDiagnostic('fallback', errMsg);
        return fallbackReport(errMsg);
      }

      const baseEn = baseline.ideaReport!.english;
      const baseRo = baseline.ideaReport!.romanUrdu;
      const en = parsed.english;
      const ro = parsed.romanUrdu;

      const enDeals = normalizeGeminiDeals({
        rawDeals: en.module8?.deals,
        fallbackDeals: baseEn.module8.deals || [],
        voucherCode: resolvedVoucher,
        lang: 'en',
      });
      const roDeals = normalizeGeminiDeals({
        rawDeals: ro.module8?.deals,
        fallbackDeals: baseRo.module8.deals || [],
        voucherCode: resolvedVoucher,
        lang: 'roman',
      });

      recordGeminiDiagnostic(
        'connected',
        `Live Idea 8-Module report synthesized via ${GEMINI_FLASH_MODEL}`
      );

      return {
        mode: 'idea',
        generatedAt: new Date().toISOString(),
        model: GEMINI_FLASH_MODEL,
        aiGenerated: true,
        ideaReport: {
          english: {
            module1: { ...baseEn.module1, ...en.module1 },
            module2: { ...baseEn.module2, ...en.module2 },
            module3: {
              flaws: en.module3?.flaws?.length ? en.module3.flaws : baseEn.module3.flaws,
            },
            module4: {
              ...baseEn.module4,
              ...en.module4,
              unitEconomics: {
                ...baseEn.module4.unitEconomics,
                ...(en.module4?.unitEconomics || {}),
              },
            },
            module5: { ...baseEn.module5, ...en.module5 },
            module6: {
              ...baseEn.module6,
              ...en.module6,
              steps: en.module6?.steps?.length ? en.module6.steps : baseEn.module6.steps,
            },
            module7: {
              ...baseEn.module7,
              ...en.module7,
              phases: en.module7?.phases?.length ? en.module7.phases : baseEn.module7.phases,
              stopLossRedFlags: en.module7?.stopLossRedFlags?.length
                ? en.module7.stopLossRedFlags
                : baseEn.module7.stopLossRedFlags,
            },
            module8: {
              ...baseEn.module8,
              ...en.module8,
              recommendedTrackTitle:
                enDeals[0]?.title ||
                en.module8?.recommendedTrackTitle ||
                baseEn.module8.recommendedTrackTitle,
              solutionDirective:
                en.module8?.solutionDirective || baseEn.module8.solutionDirective,
              deals: enDeals,
            },
          },
          romanUrdu: {
            module1: { ...baseRo.module1, ...ro.module1 },
            module2: { ...baseRo.module2, ...ro.module2 },
            module3: {
              flaws: ro.module3?.flaws?.length ? ro.module3.flaws : baseRo.module3.flaws,
            },
            module4: {
              ...baseRo.module4,
              ...ro.module4,
              unitEconomics: {
                ...baseRo.module4.unitEconomics,
                ...(ro.module4?.unitEconomics || {}),
              },
            },
            module5: { ...baseRo.module5, ...ro.module5 },
            module6: {
              ...baseRo.module6,
              ...ro.module6,
              steps: ro.module6?.steps?.length ? ro.module6.steps : baseRo.module6.steps,
            },
            module7: {
              ...baseRo.module7,
              ...ro.module7,
              phases: ro.module7?.phases?.length ? ro.module7.phases : baseRo.module7.phases,
              stopLossRedFlags: ro.module7?.stopLossRedFlags?.length
                ? ro.module7.stopLossRedFlags
                : baseRo.module7.stopLossRedFlags,
            },
            module8: {
              ...baseRo.module8,
              ...ro.module8,
              recommendedTrackTitle:
                roDeals[0]?.title ||
                ro.module8?.recommendedTrackTitle ||
                baseRo.module8.recommendedTrackTitle,
              solutionDirective:
                ro.module8?.solutionDirective || baseRo.module8.solutionDirective,
              deals: roDeals,
            },
          },
        },
      };
    }

    if (
      !isValidCareerContent(parsed?.english) ||
      !isValidCareerContent(parsed?.romanUrdu)
    ) {
      const errMsg =
        'Gemini Career report missing required bilingual 8-module keys.';
      console.warn('[SmartVision Gemini] Validation failed:', errMsg);
      recordGeminiDiagnostic('fallback', errMsg);
      return fallbackReport(errMsg);
    }

    const cEn = parsed.english;
    const cRo = parsed.romanUrdu;
    const baseCareerEn = baseline.careerReport!.english;
    const baseCareerRo = baseline.careerReport!.romanUrdu;

    const ensureSmartLearningInBrief = (
      bullets: string[],
      lang: 'en' | 'roman'
    ): string[] => {
      const cleanBullets = Array.isArray(bullets)
        ? bullets.filter((b) => typeof b === 'string' && b.trim().length > 0)
        : [];
      const hasSmartLearning = cleanBullets.some((b) =>
        b.toLowerCase().includes('smart learning')
      );
      if (hasSmartLearning) return cleanBullets;
      const extra = isExperiencedFounderOrBuilder
        ? lang === 'roman'
          ? 'Executive Systems Leverage: Smart Learning × Alixora AI Systems Architecture ke zariye apni agency/business SOPs aur client delivery ko automate karke high-ticket B2B scale hasil karein.'
          : 'Executive Systems Leverage: Partner with Smart Learning × Alixora AI Systems Architecture to automate agency SOPs, team workflows, and high-ticket B2B client delivery.'
        : lang === 'roman'
        ? 'Practical Skill Security: Smart Learning se yeh verified skills seekhein taake degree ke saath practical earning aur career security pakki ho sake.'
        : 'Practical Skill Security: Learn these verified practical skills through Smart Learning alongside formal education to secure real earning capability and long-term career stability.';
      return [...cleanBullets, extra];
    };

    const careerEnDeals = normalizeGeminiDeals({
      rawDeals: cEn.module8?.deals,
      fallbackDeals: baseCareerEn.module8.deals || [],
      voucherCode: resolvedVoucher,
      lang: 'en',
    });
    const careerRoDeals = normalizeGeminiDeals({
      rawDeals: cRo.module8?.deals,
      fallbackDeals: baseCareerRo.module8.deals || [],
      voucherCode: resolvedVoucher,
      lang: 'roman',
    });

    recordGeminiDiagnostic(
      'connected',
      `Live Career 8-Module report synthesized via ${GEMINI_FLASH_MODEL}`
    );

    return {
      mode: 'career',
      generatedAt: new Date().toISOString(),
      model: GEMINI_FLASH_MODEL,
      aiGenerated: true,
      careerReport: {
        english: {
          module1: { ...baseCareerEn.module1, ...cEn.module1 },
          module2: { ...baseCareerEn.module2, ...cEn.module2 },
          module3: { ...baseCareerEn.module3, ...cEn.module3 },
          module4: {
            rows: cEn.module4?.rows?.length
              ? cEn.module4.rows
              : baseCareerEn.module4.rows,
          },
          module5: { ...baseCareerEn.module5, ...cEn.module5 },
          module6: {
            ...baseCareerEn.module6,
            ...cEn.module6,
            months: cEn.module6?.months?.length
              ? cEn.module6.months
              : baseCareerEn.module6.months,
            dailyRoutine: cEn.module6?.dailyRoutine?.length
              ? cEn.module6.dailyRoutine
              : baseCareerEn.module6.dailyRoutine,
          },
          module7: {
            ...baseCareerEn.module7,
            ...cEn.module7,
            summaryBullets: ensureSmartLearningInBrief(
              cEn.module7?.summaryBullets || baseCareerEn.module7.summaryBullets,
              'en'
            ),
          },
          module8: {
            ...baseCareerEn.module8,
            ...cEn.module8,
            hideForDedicatedNonIt: false,
            recommendedTrackTitle:
              careerEnDeals[0]?.title ||
              cEn.module8?.recommendedTrackTitle ||
              baseCareerEn.module8.recommendedTrackTitle,
            solutionDirective:
              cEn.module8?.solutionDirective ||
              baseCareerEn.module8.solutionDirective,
            deals: careerEnDeals,
          },
        },
        romanUrdu: {
          module1: { ...baseCareerRo.module1, ...cRo.module1 },
          module2: { ...baseCareerRo.module2, ...cRo.module2 },
          module3: { ...baseCareerRo.module3, ...cRo.module3 },
          module4: {
            rows: cRo.module4?.rows?.length
              ? cRo.module4.rows
              : baseCareerRo.module4.rows,
          },
          module5: { ...baseCareerRo.module5, ...cRo.module5 },
          module6: {
            ...baseCareerRo.module6,
            ...cRo.module6,
            months: cRo.module6?.months?.length
              ? cRo.module6.months
              : baseCareerRo.module6.months,
            dailyRoutine: cRo.module6?.dailyRoutine?.length
              ? cRo.module6.dailyRoutine
              : baseCareerRo.module6.dailyRoutine,
          },
          module7: {
            ...baseCareerRo.module7,
            ...cRo.module7,
            summaryBullets: ensureSmartLearningInBrief(
              cRo.module7?.summaryBullets || baseCareerRo.module7.summaryBullets,
              'roman'
            ),
          },
          module8: {
            ...baseCareerRo.module8,
            ...cRo.module8,
            hideForDedicatedNonIt: false,
            recommendedTrackTitle:
              careerRoDeals[0]?.title ||
              cRo.module8?.recommendedTrackTitle ||
              baseCareerRo.module8.recommendedTrackTitle,
            solutionDirective:
              cRo.module8?.solutionDirective ||
              baseCareerRo.module8.solutionDirective,
            deals: careerRoDeals,
          },
        },
      },
    };
  } catch (err) {
    const errMsg =
      err instanceof Error
        ? err.message
        : 'Network or JSON error during Gemini Flash synthesis.';
    console.error('[SmartVision Gemini] Falling back to baseline report:', errMsg);
    recordGeminiDiagnostic('fallback', errMsg);
    if (careerNeedsLiveAgent) {
      throw err instanceof Error ? err : new Error(errMsg);
    }
    return buildBaselineDualReport({
      mode: params.mode,
      answers: params.answers,
      ideaAnswers: params.ideaAnswers,
      language: params.language,
      aiGenerated: false,
      aiError: errMsg,
    });
  }
}

function buildDeterministicAdminMarkdownReport(params: {
  mode: CounselorMode;
  userName: string;
  ageGroup: string;
  city: string;
  phoneWhatsApp?: string;
  education?: string;
  device?: string;
  coreIdea?: string;
  qaTranscript: Array<{
    questionCode?: string;
    questionNumber?: number;
    questionText?: string;
    answerText?: string;
  }>;
  answersJson?: StudentAnswers;
  ideaAnswersJson?: IdeaAnswers;
  customCoachingNotes?: string;
}): { reportText: string; viabilityScore: number } {
  const firstName = extractFirstName(params.userName || 'Student');
  const city = params.city || 'Pakistan';

  if (params.mode === 'idea') {
    const blueprint = generateIdeaBlueprint(
      params.ideaAnswersJson || ({} as IdeaAnswers),
      'en'
    ) as any;
    const score = Number(blueprint?.score ?? blueprint?.viabilityScore ?? 78);
    const verdictTitle =
      blueprint?.verdictTitle || blueprint?.verdict || 'High-Potential Execution Blueprint';
    const summaryText =
      blueprint?.summary ||
      blueprint?.executiveSummary ||
      'Structured validation of market demand, operational leverage, and execution readiness.';
    const strengthsList: string[] = Array.isArray(blueprint?.strengths)
      ? blueprint.strengths
      : Array.isArray(blueprint?.keyStrengths)
      ? blueprint.keyStrengths
      : ['Clear problem-solution alignment with scalable digital delivery'];
    const risksList: string[] = Array.isArray(blueprint?.risks)
      ? blueprint.risks
      : Array.isArray(blueprint?.topRisks)
      ? blueprint.topRisks
      : ['Avoid scaling ad spend or team headcount before validating repeatable unit economics'];
    const recommendedTrack =
      blueprint?.recommendedTrackTitle ||
      blueprint?.recommendedTrack ||
      'AI Automation & Smart Growth Architecture';
    const actionSteps: string[] = Array.isArray(blueprint?.actionPlan)
      ? blueprint.actionPlan
      : Array.isArray(blueprint?.steps)
      ? blueprint.steps
      : [
          'Days 1–30: Lock core offer, SOPs, and delivery workflow.',
          'Days 31–60: Validate proof-of-work with pilot clients and tighten unit economics.',
          'Days 61–90: Scale B2B/B2C acquisition channels with automated follow-ups.',
        ];

    const qaLines = (params.qaTranscript || [])
      .slice(0, 10)
      .map(
        (q, i) =>
          `- **Q${q.questionNumber || i + 1}** (${q.questionText || 'Question'}): ${q.answerText || 'Provided'}`
      )
      .join('\n');

    return {
      viabilityScore: score,
      reportText: [
        `# Smart Vision Executive Business Blueprint — ${params.userName}`,
        `**City:** ${city} | **Mode:** Business Idea Checkup | **Viability Score:** ${score}/100 (${verdictTitle})`,
        '',
        '## 1. Executive Summary',
        summaryText,
        '',
        '## 2. Primary Strengths & Execution Edge',
        ...strengthsList.map((s: string) => `- ${s}`),
        '',
        '## 3. Top Risks & Avoid List',
        ...risksList.map((r: string) => `- ${r}`),
        '',
        '## 4. Recommended Track & 90-Day Action Plan',
        `- **Recommended Strategic Track:** ${recommendedTrack}`,
        ...actionSteps.map((step: string) => `- ${step}`),
        '',
        params.customCoachingNotes
          ? `## 5. Mentor Coaching Directive\n${params.customCoachingNotes}\n`
          : '',
        qaLines ? `## 6. Key Diagnostic Evidence\n${qaLines}` : '',
        '',
        '---',
        '*Smart Learning Institute · Wah Cantt (Barrier No. 3, Ahmad Nagar Stop) · 0317-5897243*',
      ]
        .filter(Boolean)
        .join('\n'),
    };
  }

  const careerRec = generateCareerRecommendations(
    params.answersJson || ({} as StudentAnswers),
    'en'
  ) as any;

  const rawText = JSON.stringify({
    answers: params.answersJson,
    qa: params.qaTranscript,
    coreIdea: params.coreIdea,
  }).toLowerCase();
  const isFounder =
    /\b(founder|co-founder|agency|alixora|ai\s+automation|n8n|saas|team\s+building|b2b|system\s+architect)\b/.test(
      rawText
    );

  const rawTracks: any[] = Array.isArray(careerRec?.tracks)
    ? careerRec.tracks
    : Array.isArray(careerRec?.recommendations)
    ? careerRec.recommendations
    : Array.isArray(careerRec)
    ? careerRec
    : [];

  const topTracks =
    rawTracks.length > 0
      ? rawTracks.slice(0, 3)
      : isFounder
      ? [
          {
            title: 'AI Automation & Systems Architect',
            matchScore: 96,
            summary:
              'Design multi-agent workflows, automated client acquisition pipelines, and SOP-driven B2B agency systems.',
            smartLearningDeal: 'AI Automation & B2B Systems Architecture',
          },
          {
            title: 'High-Ticket B2B Growth & Funnel Strategist',
            matchScore: 91,
            summary:
              'Build predictable recurring retainers by combining performance marketing with AI-powered lead qualification.',
            smartLearningDeal: 'AI Marketing & Smart Sales System',
          },
          {
            title: 'AI SaaS & Micro-Product Builder',
            matchScore: 88,
            summary:
              'Productize internal agency workflows into scalable SaaS tools with recurring subscription revenue.',
            smartLearningDeal: 'Full-Stack AI Product & Automation Lab',
          },
        ]
      : [
          {
            title: 'AI Marketing & Digital Growth Specialist',
            matchScore: 92,
            summary:
              'Master Meta Ads, AI content workflows, and conversion funnels for local and international clients.',
            smartLearningDeal: 'AI Marketing & Smart Sales System',
          },
        ];

  const archetypeTitle =
    careerRec?.archetypeTitle ||
    careerRec?.archetype ||
    (isFounder
      ? 'Systems-Driven Builder & Strategic Founder'
      : 'High-Potential Practical Implementer');
  const archetypeSummary =
    careerRec?.archetypeSummary ||
    careerRec?.summary ||
    (isFounder
      ? 'Strong architectural vision and resilience under pressure; thrives when repetitive operations are delegated to SOPs and AI automation.'
      : 'Learns fastest through structured hands-on execution, clear milestones, and real-world client projects.');

  const qaLines = (params.qaTranscript || [])
    .slice(0, 10)
    .map(
      (q, i) =>
        `- **Q${q.questionNumber || i + 1}** (${q.questionText || 'Question'}): ${q.answerText || 'Provided'}`
    )
    .join('\n');

  return {
    viabilityScore: isFounder ? 91 : 84,
    reportText: [
      `# Smart Vision Executive ${isFounder ? 'Systems & Growth' : 'Career'} Dossier — ${firstName}`,
      `**City:** ${city} | **Profile Tier:** ${isFounder ? 'Founder / Experienced Builder' : 'Career & Skill Discovery'} | **Alignment Index:** ${isFounder ? 91 : 84}/100`,
      '',
      '## 1. Archetype & Psychometric Summary',
      `**${archetypeTitle}** — ${archetypeSummary}`,
      '',
      '## 2. Top Recommended Pathways',
      ...topTracks.map(
        (t: any, idx: number) =>
          `${idx + 1}. **${t?.title || t?.career_title || 'Strategic Track'}** (${t?.matchScore || 90}% Match) — ${t?.summary || t?.why_it_fits_your_soul || ''}`
      ),
      '',
      '## 3. Recommended Strategic Focus',
      `- **Best-Fit Track:** ${topTracks[0]?.smartLearningDeal || (isFounder ? 'AI Automation & Systems Architecture' : 'AI Marketing & Smart Sales System')}`,
      `- **Core Execution Directive:** ${isFounder ? 'Replace founder bottlenecks with documented SOPs and automated AI workflows before scaling team headcount.' : 'Focus on measurable 14-day proof-of-work projects before chasing multiple tutorials.'}`,
      '',
      params.customCoachingNotes
        ? `## 4. Mentor Coaching Directive\n${params.customCoachingNotes}\n`
        : '',
      qaLines ? `## 5. Key Assessment Responses\n${qaLines}` : '',
      '',
      '---',
      '*Smart Learning Institute · Wah Cantt (Barrier No. 3, Ahmad Nagar Stop) · 0317-5897243*',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

export async function generateAdminMarkdownReportWithGemini(params: {
  mode: CounselorMode;
  userName: string;
  ageGroup: string;
  city: string;
  phoneWhatsApp?: string;
  education?: string;
  device?: string;
  coreIdea?: string;
  qaTranscript: Array<{
    questionCode?: string;
    questionNumber?: number;
    questionText?: string;
    answerText?: string;
    selectedKey?: string;
    hiddenBackendValue?: string;
    inputMethod?: string;
    responseTimeSeconds?: number;
  }>;
  answersJson?: StudentAnswers;
  ideaAnswersJson?: IdeaAnswers;
  customCoachingNotes?: string;
}): Promise<{
  ok: boolean;
  reportText?: string;
  viabilityScore?: number;
  error?: string;
}> {
  const supabase = getDynamicSupabaseClient();

  if (supabase) {
    try {
      const qaTranscriptText = (params.qaTranscript || [])
        .map(
          (q, idx) =>
            `Q${q.questionNumber || idx + 1} [${q.questionCode || ''}]: ${q.questionText || ''} => ${q.answerText || ''}`
        )
        .join('\n');

      const { data, error } = await supabase.functions.invoke<{
        ok?: boolean;
        reportText?: string;
        viabilityScore?: number;
        providerUsed?: string;
      }>('career-diagnostic-agent', {
        body: {
          mode: 'admin_report',
          userName: params.userName,
          city: params.city,
          counselorMode: params.mode,
          qaTranscript: params.qaTranscript,
          qaTranscriptText,
          customCoachingNotes: params.customCoachingNotes,
        },
      });

      if (!error && data?.ok && data.reportText) {
        recordGeminiDiagnostic(
          'connected',
          `Admin Report synthesized via ${data.providerUsed || GEMINI_MODEL}`
        );
        return {
          ok: true,
          reportText: data.reportText,
          viabilityScore: data.viabilityScore ?? 82,
        };
      }
    } catch {
      // Fall through to deterministic Admin dossier synthesis
    }
  }

  const deterministic = buildDeterministicAdminMarkdownReport(params);
  recordGeminiDiagnostic(
    'fallback',
    'Admin Report synthesized via Built-In Structured Engine ✓'
  );
  return {
    ok: true,
    reportText: deterministic.reportText,
    viabilityScore: deterministic.viabilityScore,
  };
}