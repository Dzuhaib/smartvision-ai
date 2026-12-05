/**
 * Smart Vision Career Agent - Universal Frontend-to-Agent Adapter
 * Step 4: Clean integration bridge for any frontend (web, mobile, SSR) to run the Career Diagnostic Agent
 */

import type {
  CareerAssessmentInput,
  QuestionId,
  PreferredLanguage,
  DeterministicPsychometricDossier,
  FullCareerDiagnosticReport,
  LLMProviderConfig,
  CareerDiagnosticPipelineResult,
  EdgeFunctionSuccessResponse,
  EdgeFunctionErrorResponse,
  EdgeFunctionResponse,
} from './careerAgentTypes';

import type { MCQOption } from './careerSchema';

import { runCareerDiagnosticPipeline } from './careerMultiAgentPipeline';
import { CAREER_QUESTIONS_27 } from './careerQuestions';
import { renderCareerReportHtml } from './careerReportHtmlRenderer';
import { isValidMCQOption, isValidPreferredLanguage } from './careerSchema';

// ============================================================================
// SECTION 1: RAW ANSWER NORMALIZER
// ============================================================================

export interface RawUserAnswer {
  selectedOption?: string;
  textResponse?: string;
  responseTimeSeconds?: number;
}

export interface NormalizeCareerAssessmentInput {
  sessionId: string;
  userName: string;
  city: string;
  preferredLanguage?: PreferredLanguage;
  rawAnswers: Partial<Record<QuestionId, RawUserAnswer>>;
}

/**
 * Normalizes raw user answers from any frontend into a valid CareerAssessmentInput.
 * Fills safe defaults for all 27 questions (Q01-Q27) and validates selectedOption against MCQOption.
 */
export function buildCareerAssessmentInput(
  input: NormalizeCareerAssessmentInput
): CareerAssessmentInput {
  const {
    sessionId,
    userName,
    city,
    preferredLanguage = 'roman_urdu',
    rawAnswers = {},
  } = input;

  // Validate required fields
  if (!sessionId || typeof sessionId !== 'string') {
    throw new Error('sessionId is required and must be a string');
  }
  if (!userName || typeof userName !== 'string') {
    throw new Error('userName is required and must be a string');
  }
  if (!city || typeof city !== 'string') {
    throw new Error('city is required and must be a string');
  }
  if (!isValidPreferredLanguage(preferredLanguage)) {
    throw new Error('preferredLanguage must be "roman_urdu" or "urdu_script"');
  }

  // All 27 question IDs
  const allQuestionIds: QuestionId[] = [
    'Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'Q09',
    'Q10', 'Q11', 'Q12', 'Q13', 'Q14', 'Q15', 'Q16', 'Q17', 'Q18',
    'Q19', 'Q20', 'Q21', 'Q22', 'Q23', 'Q24', 'Q25', 'Q26', 'Q27',
  ];

  // Build answers record with safe defaults
  const answers: Record<QuestionId, {
    questionId: QuestionId;
    selectedOption?: MCQOption;
    textResponse: string;
    responseTimeSeconds: number;
  }> = {} as Record<QuestionId, any>;

  for (const qId of allQuestionIds) {
    const raw = rawAnswers[qId] ?? {};
    const validOption = raw.selectedOption && isValidMCQOption(raw.selectedOption)
      ? raw.selectedOption
      : undefined;
    const textResponse = typeof raw.textResponse === 'string' ? raw.textResponse : '';
    const responseTimeSeconds = typeof raw.responseTimeSeconds === 'number' && raw.responseTimeSeconds >= 0
      ? raw.responseTimeSeconds
      : 8; // safe default

    const answerEntry: {
      questionId: QuestionId;
      selectedOption?: MCQOption;
      textResponse: string;
      responseTimeSeconds: number;
    } = {
      questionId: qId,
      textResponse,
      responseTimeSeconds,
    };
    if (validOption !== undefined) {
      answerEntry.selectedOption = validOption;
    }
    answers[qId] = answerEntry;
  }

  return {
    sessionId,
    userName,
    city,
    preferredLanguage,
    answers,
  };
}

// ============================================================================
// SECTION 2: DUAL-MODE EXECUTION ORCHESTRATOR
// ============================================================================

export type ExecutionMode = 'edge_function' | 'direct_pipeline';

export interface ExecuteSmartVisionCareerDiagnosticOptions {
  mode: ExecutionMode;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  edgeFunctionName?: string; // default: 'career-diagnostic-agent'
  directLlmConfig?: LLMProviderConfig;
}

export interface SmartVisionDiagnosticResult {
  dossier: DeterministicPsychometricDossier;
  report: FullCareerDiagnosticReport;
  printableHtml: string;
}

/**
 * Executes the Career Diagnostic Pipeline in either edge function mode or direct pipeline mode.
 * Returns the dossier, full report, and printable HTML for immediate rendering.
 */
export async function executeSmartVisionCareerDiagnostic(
  input: CareerAssessmentInput,
  options: ExecuteSmartVisionCareerDiagnosticOptions
): Promise<SmartVisionDiagnosticResult> {
  const { mode, supabaseUrl, supabaseAnonKey, edgeFunctionName = 'career-diagnostic-agent', directLlmConfig } = options;

  let dossier: DeterministicPsychometricDossier;
  let report: FullCareerDiagnosticReport;

  if (mode === 'edge_function') {
    // Edge Function Mode: POST to Supabase Edge Function
    if (!supabaseUrl || !supabaseAnonKey) {
      throw new Error('supabaseUrl and supabaseAnonKey are required for edge_function mode');
    }

    const url = `${supabaseUrl.replace(/\/$/, '')}/functions/v1/${edgeFunctionName}`;
    const humanReadableAnswers = CAREER_QUESTIONS_27.map((question) => {
      const answer = input.answers[question.questionId] || { textResponse: '' };
      const selectedOption = answer.selectedOption
        ? question.options?.find((option) => option.key === answer.selectedOption)
        : undefined;
      const selectedOptionText =
        answer.textResponse?.trim() &&
        (answer.selectedOption === 'OTHER' || selectedOption?.isOtherCustomInput)
          ? answer.textResponse.trim()
          : selectedOption?.label || answer.textResponse?.trim() || 'No answer provided';
      return {
        questionNumber: Number(question.questionId.slice(1)),
        questionText: question.promptText,
        selectedOptionText,
      };
    });
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': supabaseAnonKey,
        'Authorization': `Bearer ${supabaseAnonKey}`,
      },
      body: JSON.stringify({ assessment: input, humanReadableAnswers }),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Edge function request failed (${response.status}): ${errorText}`);
    }

    const data = (await response.json()) as EdgeFunctionResponse;

    if (!data.ok) {
      throw new Error(`Edge function returned error: ${data.error} (code: ${data.code})`);
    }

    dossier = data.dossier;
    report = data.report;
  } else if (mode === 'direct_pipeline') {
    // Direct Pipeline Mode: Run pipeline locally
    if (!directLlmConfig) {
      throw new Error('directLlmConfig is required for direct_pipeline mode');
    }

    const result = await runCareerDiagnosticPipeline(input, directLlmConfig);
    dossier = result.dossier;
    report = result.report;
  } else {
    throw new Error(`Invalid execution mode: ${mode}. Must be 'edge_function' or 'direct_pipeline'`);
  }

  // Generate printable HTML
  const printableHtml = renderCareerReportHtml(report, {
    userName: input.userName,
    city: input.city,
    sessionId: input.sessionId,
  });

  return { dossier, report, printableHtml };
}

// ============================================================================
// SECTION 3: LEGACY 8-MODULE UI COMPATIBILITY MAPPER
// ============================================================================

export interface WebsiteModuleSummary {
  headlineArchetype: string;
  executiveSummary: string;
  strengthsList: Array<{ strengthTitle: string; proofFromAnswers: string }>;
  careerMatches: Array<{
    rank: 1 | 2 | 3;
    careerTitle: string;
    matchPercentage: string;
    whyItFitsYourSoul: string;
    earningTimeline: string;
    pakistaniMarketScope: string;
  }>;
  avoidanceWarnings: {
    avoidJobsAndFields: string[];
    avoidDegreesAndColleges: string;
    whyTheyDrainYou: string;
  };
  smartLearningPrescription: {
    recommendationType: 'Full Deal' | 'Single Individual Course';
    primaryDeal: string;
    specificCoursesToFocus: string[];
    secondaryDeal: string;
    whyThisMatchesYou: string;
    potentialChallengesAndFix: string;
    recommendedNextStep: string;
  };
  sixMonthPlan: {
    months1To2Learning: string;
    month3Internship: string;
    months4To6Launch: string;
  };
  ninetyDayIgnition: {
    days1To30Foundation: string;
    days31To60RealWorldProof: string;
    days61To90PositioningMomentum: string;
  };
  sevenEarningChannels: string[];
  counselingCta: {
    title: string;
    address: string;
    buttonText: string;
  };
}

/**
 * Maps the FullCareerDiagnosticReport + DeterministicPsychometricDossier into a clean
 * structured summary object that the host website UI can render directly without schema mismatch.
 * This provides legacy 8-module compatibility for the existing Smart Vision website UI.
 */
export function mapReportToWebsiteModules(
  report: FullCareerDiagnosticReport,
  dossier: DeterministicPsychometricDossier
): WebsiteModuleSummary {
  // Module 1: Headline Archetype (from Page 1)
  const headlineArchetype = report.page_1_personality_and_nlp.nlp_personality_type;

  // Module 2: Executive Summary (from Page 1 - archetype summary + motivational banner)
  const executiveSummary = `${report.page_1_personality_and_nlp.motivational_banner}\n\n${report.page_1_personality_and_nlp.archetype_three_line_summary}`;

  // Module 3: Strengths List (from Page 2)
  const strengthsList = report.page_2_positive_strengths_and_cognitive_dna.what_you_are_made_for.map(s => ({
    strengthTitle: s.strength_title,
    proofFromAnswers: s.proof_from_answers,
  }));

  // Module 4: Career Matches (from Page 3)
  const careerMatches = report.page_3_career_fit_vs_mismatch.top_3_careers.map(c => ({
    rank: c.rank,
    careerTitle: c.career_title,
    matchPercentage: c.match_percentage,
    whyItFitsYourSoul: c.why_it_fits_your_soul,
    earningTimeline: c.earning_timeline,
    pakistaniMarketScope: c.pakistani_market_scope,
  }));

  // Module 5: Avoidance Warnings (from Page 3)
  const avoidanceWarnings = {
    avoidJobsAndFields: report.page_3_career_fit_vs_mismatch.what_not_to_do.avoid_jobs_and_fields,
    avoidDegreesAndColleges: report.page_3_career_fit_vs_mismatch.what_not_to_do.avoid_degrees_and_colleges,
    whyTheyDrainYou: report.page_3_career_fit_vs_mismatch.what_not_to_do.why_they_drain_you,
  };

  // Module 6: Smart Learning Prescription (from Page 4)
  const sl = report.page_4_six_month_roadmap_and_earning.smart_learning_recommendation;
  const smartLearningPrescription = {
    recommendationType: sl.recommendation_type,
    primaryDeal: sl.primary_deal,
    specificCoursesToFocus: sl.specific_courses_to_focus,
    secondaryDeal: sl.secondary_deal,
    whyThisMatchesYou: sl.why_this_matches_you,
    potentialChallengesAndFix: sl.potential_challenges_and_fix,
    recommendedNextStep: sl.recommended_next_step,
  };

  // Module 7: Six Month Plan (from Page 4)
  const ap = report.page_4_six_month_roadmap_and_earning.six_month_action_plan;
  const sixMonthPlan = {
    months1To2Learning: ap.months_1_to_2_learning,
    month3Internship: ap.month_3_internship,
    months4To6Launch: ap.months_4_to_6_launch,
  };

  // Module 8: 90-Day Ignition (from Master Revelation Part 5)
  const ignition = report.master_revelation_five_parts.part_5_ninety_day_ignition_roadmap;
  const ninetyDayIgnition = {
    days1To30Foundation: ignition.days_1_to_30_foundation,
    days31To60RealWorldProof: ignition.days_31_to_60_real_world_proof,
    days61To90PositioningMomentum: ignition.days_61_to_90_positioning_momentum,
  };

  // Additional: 7 Earning Channels (from Page 4)
  const sevenEarningChannels = [...report.page_4_six_month_roadmap_and_earning.seven_earning_channels];

  // Additional: Counseling CTA (from Page 4)
  const counselingCta = {
    title: 'Book Your Physical Counseling Session',
    address: 'Smart Learning Institute, Wah Cantt, Barrier No. 3, Ahmad Nagar Stop',
    buttonText: 'Schedule Visit',
  };

  return {
    headlineArchetype,
    executiveSummary,
    strengthsList,
    careerMatches,
    avoidanceWarnings,
    smartLearningPrescription,
    sixMonthPlan,
    ninetyDayIgnition,
    sevenEarningChannels,
    counselingCta,
  };
}

// ============================================================================
// SECTION 4: CONVENIENCE EXPORTS
// ============================================================================

// Re-export types for consumers
export type {
  CareerAssessmentInput,
  DeterministicPsychometricDossier,
  FullCareerDiagnosticReport,
  LLMProviderConfig,
  CareerDiagnosticPipelineResult,
  EdgeFunctionResponse,
  EdgeFunctionSuccessResponse,
  EdgeFunctionErrorResponse,
  QuestionId,
  MCQOption,
  PreferredLanguage,
};