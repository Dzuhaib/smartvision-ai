/**
 * Smart Vision Career Agent - Step 2: Multi-Agent Master Analytical Brain Types
 * Extends Step 1 deterministic engine with 3-Agent sequential deep psychological architecture
 */

import type {
  CareerAssessmentInput,
  DeterministicPsychometricDossier,
  MasterCareerReportJSON,
  PreferredLanguage,
  QuestionId,
  Page1PersonalityAndNLP,
  Page2PositiveStrengthsAndCognitiveDNA,
  Page3CareerFitVsMismatch,
  Page4SixMonthRoadmapAndEarning,
  TopCareer,
  WhatNotToDo,
  StrengthItem,
  CognitiveDNA,
  IKIGAIAndLearningStrategy,
  SmartLearningRecommendation,
  SixMonthActionPlan,
  MetaProgramsBreakdown,
  VAKSensoryProfile,
} from './careerSchema';

// Re-export Step 1 types for consumers of this module
// Note: MentalBlockBreaker is defined locally in this file (camelCase props), not re-exported from schema (snake_case props)
// Note: MasterRevelationPart3Item, MasterRevelationPart4Item, NinetyDayIgnitionRoadmap are defined locally (Step 2 types)
export type {
  CareerAssessmentInput,
  DeterministicPsychometricDossier,
  MasterCareerReportJSON,
  PreferredLanguage,
  QuestionId,
  Page1PersonalityAndNLP,
  Page2PositiveStrengthsAndCognitiveDNA,
  Page3CareerFitVsMismatch,
  Page4SixMonthRoadmapAndEarning,
  TopCareer,
  WhatNotToDo,
  StrengthItem,
  CognitiveDNA,
  IKIGAIAndLearningStrategy,
  SmartLearningRecommendation,
  SixMonthActionPlan,
  MetaProgramsBreakdown,
  VAKSensoryProfile
} from './careerSchema';

// ============================================================================
// AGENT 1: SUBCONSCIOUS EXCAVATION & FRICTION FORENSICS OUTPUT
// ============================================================================

export interface CognitiveWiringSubFacets {
  /** Separates raw work drive (industriousness) from love for rigid routine/rules (orderliness) */
  industriousnessVsOrderliness: string;
  /** Top 2 ranked core psychological drivers with evidence from Q01–Q27 */
  corePsychologicalDrivers: Array<'Autonomy' | 'Mastery' | 'Status_Recognition' | 'Financial_Security' | 'Impact_Helping'>;
  /** How they react to ambiguity, chaos, and daily rejection */
  nervousSystemAndRiskTolerance: string;
  /** Energy audit: what recharges vs drains them */
  energyAudit: {
    whatRechargesThem: string;
    whatDrainsThem: string;
  };
}

export interface FrictionForensics {
  /** Exact mismatch between internal wiring and past environment/role */
  pastStruggleRootCause: string;
  /** Compassionate proof that past struggle was wrong track, not laziness or low intelligence */
  rightEngineWrongTrackInsight: string;
}

export interface BlindSpotTrap {
  trapName: string;
  behavioralPattern: string;
  evidenceFromAnswers: string;
  managementAntidote: string;
}

export interface MentalBlockBreaker {
  identifiedFear: string;
  nlpReframe: string;
  firstSmallStep48h: string;
}

export interface Agent1ForensicsOutput {
  cognitiveWiringSubFacets: CognitiveWiringSubFacets;
  frictionForensics: FrictionForensics;
  blindSpotsAndSelfSabotage: BlindSpotTrap[];
  mentalBlockBreaker: MentalBlockBreaker;
}

// ============================================================================
// AGENT 2: PSYCHOLOGICAL PRICE TAG & PAKISTANI CAREER STRATEGIST OUTPUT
// ============================================================================

export interface PsychologicalPriceTagAnalysisItem {
  careerTitle: string;
  matchPercentage: string;
  dailyPsychologicalCost: string;
  whyNervousSystemThrives: string;
  earningTimeline: string;
  pakistaniMarketScope: string;
}

export interface AntiFitAndAvoidance {
  avoidJobsAndFields: string[];
  avoidDegreesAndColleges: string;
  whyTheyDrainYou: string;
}

export interface SmartLearningAlignment {
  recommendationType: 'Full Deal' | 'Single Individual Course';
  primaryDeal: string;
  specificCoursesToFocus: string[];
  secondaryDeal: string;
  whyThisMatchesYou: string;
  ikigaiMissingPiece: string;
  kolbDropOffRiskAndFix: string;
  potentialChallengesAndFix: string;
  recommendedNextStep: string;
}

export interface Agent2StrategyOutput {
  psychologicalPriceTagAnalysis: PsychologicalPriceTagAnalysisItem[];
  antiFitAndAvoidance: AntiFitAndAvoidance;
  smartLearningAlignment: SmartLearningAlignment;
}

// ============================================================================
// AGENT 3: MASTER BILINGUAL MENTOR & REPORT ARCHITECT - FULL DIAGNOSTIC REPORT
// ============================================================================

export interface MasterRevelationPart3Item {
  trap_title: string;
  honest_diagnosis: string;
  how_to_break_it: string;
}

export interface MasterRevelationPart3 {
  /** آپ کی کمزوریاں اور اندھے گوشے */
  part_3_blind_spots_and_self_sabotage: MasterRevelationPart3Item[];
}

export interface MasterRevelationPart4Item {
  path_title: string;
  match_score: string;
  psychological_price_tag: string;
  why_you_will_outperform: string;
}

export interface MasterRevelationPart4 {
  /** آپ کے لیے بہترین اور ہم آہنگ راستے */
  part_4_hyper_aligned_paths: MasterRevelationPart4Item[];
}

export interface NinetyDayIgnitionRoadmap {
  days_1_to_30_foundation: string;
  days_31_to_60_real_world_proof: string;
  days_61_to_90_positioning_momentum: string;
}

export interface MasterRevelationPart5 {
  /** اگلے 90 دن کا عملی نقشہ */
  part_5_ninety_day_ignition_roadmap: NinetyDayIgnitionRoadmap;
}

export type MasterRevelationFiveParts = MasterRevelationPart1 &
  MasterRevelationPart2 &
  MasterRevelationPart3 &
  MasterRevelationPart4 &
  MasterRevelationPart5;

/**
 * Full Career Diagnostic Report - Extends MasterCareerReportJSON cleanly
 * Adds the 5-Part Master Revelation without altering Step 1 schema
 */
export interface FullCareerDiagnosticReport extends MasterCareerReportJSON {
  master_revelation_five_parts: MasterRevelationFiveParts;
}

export interface MasterRevelationPart1 {
  /** آپ کی اصل شخصیت کا آئینہ — cognitive wiring, industriousness vs orderliness, core drivers, energy audit, hidden superpowers */
  part_1_deep_psychological_mirror: string;
}

export interface MasterRevelationPart2 {
  /** ماضی کی جدوجہد اور رکاوٹ کی اصل وجہ — exact past mismatch + "right engine on the wrong track" */
  part_2_friction_forensics: string;
}

// ============================================================================
// LLM PROVIDER CONFIGURATION
// ============================================================================

export interface LLMProviderConfig {
  /** Groq API key for fast primary JSON inference */
  groqApiKey?: string;
  /** Groq primary model name (default: 'llama-3.3-70b-versatile') */
  groqModel?: string;
  /** Google Gemini API key (AIza... or AQ. tokens) */
  geminiApiKey?: string;
  /** Gemini model name (default: 'gemini-2.5-flash') */
  geminiModel?: string;
  /** OpenRouter API key for third-tier failover */
  openRouterApiKey?: string;
  /** OpenRouter model name (default: 'google/gemma-3-27b-it:free') */
  openRouterModel?: string;
  /** Anthropic API key for optional fallback */
  anthropicApiKey?: string;
  /** Anthropic model name (default: 'claude-sonnet-4-20250514') */
  anthropicModel?: string;
  /** Request timeout in milliseconds (default: 45000) */
  timeoutMs?: number;
}

// ============================================================================
// PIPELINE INPUT/OUTPUT TYPES
// ============================================================================

export interface PipelineStage0Output {
  dossier: DeterministicPsychometricDossier;
}

export interface PipelineStage1Output {
  agent1Output: Agent1ForensicsOutput;
}

export interface PipelineStage2Output {
  agent2Output: Agent2StrategyOutput;
}

export interface PipelineStage3Output {
  report: FullCareerDiagnosticReport;
}

export interface CareerDiagnosticPipelineResult {
  dossier: DeterministicPsychometricDossier;
  report: FullCareerDiagnosticReport;
}

// ============================================================================
// SUPABASE EDGE FUNCTION TYPES
// ============================================================================

export interface EdgeFunctionRequest {
  assessment: CareerAssessmentInput;
}

export interface EdgeFunctionSuccessResponse {
  ok: true;
  dossier: DeterministicPsychometricDossier;
  report: FullCareerDiagnosticReport;
}

export interface EdgeFunctionErrorResponse {
  ok: false;
  error: string;
  code: 'VALIDATION_ERROR' | 'LLM_ERROR' | 'PIPELINE_ERROR' | 'INTERNAL_ERROR';
}

export type EdgeFunctionResponse = EdgeFunctionSuccessResponse | EdgeFunctionErrorResponse;