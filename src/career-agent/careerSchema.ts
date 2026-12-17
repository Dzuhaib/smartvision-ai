/**
 * Smart Vision Career Agent - Unified Master JSON Schema
 * Step 1: Deterministic Psychometric & NLP Rule Engine Types
 * All interfaces strictly typed for zero-runtime-error guarantees
 */

// ============================================================================
// SECTION 1: INPUT ASSESSMENT PAYLOAD
// ============================================================================

export type QuestionId =
  | 'Q01' | 'Q02' | 'Q03' | 'Q04' | 'Q05' | 'Q06' | 'Q07' | 'Q08' | 'Q09'
  | 'Q10' | 'Q11' | 'Q12' | 'Q13' | 'Q14' | 'Q15' | 'Q16' | 'Q17' | 'Q18'
  | 'Q19' | 'Q20' | 'Q21' | 'Q22' | 'Q23' | 'Q24' | 'Q25' | 'Q26' | 'Q27';

export type MCQOption = 'A' | 'B' | 'C' | 'D' | 'E' | 'OTHER';
export type PreferredLanguage = 'roman_urdu' | 'urdu_script';

export interface QuestionAnswer {
  questionId: QuestionId;
  selectedOption?: MCQOption;
  textResponse?: string;
  responseTimeSeconds: number;
}

export interface CareerAssessmentInput {
  sessionId: string;
  userName: string;
  city: string;
  preferredLanguage: PreferredLanguage;
  answers: Record<QuestionId, QuestionAnswer>;
}

// ============================================================================
// SECTION 2: DETERMINISTIC PSYCHOMETRIC DOSSIER (Step 1 Engine Output)
// ============================================================================

export type MotivationDirection = 'Towards_Vision' | 'Away_From_Urgency' | 'Balanced';
export type ReferenceFrame = 'Internal_Self_Driven' | 'External_Validation_Needed' | 'Balanced';
export type ChunkSize = 'Big_Picture_Global' | 'Detail_Analytical' | 'Balanced';
export type DecisionStyle = 'Options_Explorer' | 'Procedures_Follower' | 'Balanced';

export interface MetaPrograms {
  motivationDirection: MotivationDirection;
  referenceFrame: ReferenceFrame;
  chunkSize: ChunkSize;
  decisionStyle: DecisionStyle;
}

export type VAKPrimaryChannel = 'Visual' | 'Auditory_Verbal' | 'Kinesthetic_Practical';

export interface VAKSensoryChannel {
  primary: VAKPrimaryChannel;
  scores: {
    visual: number;
    auditoryVerbal: number;
    kinestheticPractical: number;
  };
}

export interface RIASECProfile {
  scores: {
    Investigative: number;
    Artistic: number;
    Social: number;
    Enterprising: number;
    Conventional: number;
  };
  topTwoCode: string;
  mappedArchetypes: string[];
}

export type BigFiveLevel = 'High' | 'Moderate' | 'Low';

export interface BigFiveAndGrit {
  openness: BigFiveLevel;
  conscientiousness: BigFiveLevel;
  extraversion: BigFiveLevel;
  emotionalStability: BigFiveLevel;
  gritAndRecovery: BigFiveLevel;
  needsFourteenDayMicroWins: boolean;
}

export interface HesitationSpike {
  questionId: QuestionId;
  seconds: number;
  ratioToAverage: number;
  psychologicalTrigger: string;
}

export interface BehavioralTelemetry {
  averageResponseSeconds: number;
  hesitationSpikes: HesitationSpike[];
  passiveOrFearMarkersDetected: string[];
}

export interface ConsistencyFlag {
  rule: string;
  mcqClaim: string;
  openEndedEvidence: string;
  coachingDirective: string;
}

export interface ConsistencyAudit {
  contradictionsFound: boolean;
  flags: ConsistencyFlag[];
}

export interface HardConflictConstraints {
  ruleA_lowDiscipline: boolean;
  ruleB_urgentCashTwoPhaseRequired: boolean;
  ruleC_mobileOnlyFilter: boolean;
  ruleD_corePsychologicalBlock: {
    sourceQuestions: QuestionId[];
    rawFearSignal: string;
    requiredReframeAngle: string;
  };
  blockedCareerCategories: string[];
}

export type PersonaSegment =
  | 'Unemployed_Confused_Youth'
  | 'Financially_Pressured_Breadwinner'
  | 'Homemaker_Mobility_Restricted'
  | 'Ambitious_Builder';

export type ConversionTrigger = 'Loss_Aversion_Urgency' | 'Aspiration_Freedom';

export interface PakistaniToneAndConversion {
  personaSegment: PersonaSegment;
  toneDirective: string;
  conversionTrigger: ConversionTrigger;
}

export type RecommendationType = 'Full_Deal' | 'Single_Individual_Course';

export interface SmartLearningPreMatch {
  recommendationType: RecommendationType;
  primaryDealId: string;
  primaryDealName: string;
  recommendedCourses: string[];
  secondaryDealName: string | 'None';
  ikigaiMissingPiece: string;
  kolbDropOffRiskAndFix: string;
}

export interface DeterministicPsychometricDossier {
  metaPrograms: MetaPrograms;
  vakSensoryChannel: VAKSensoryChannel;
  riasecProfile: RIASECProfile;
  bigFiveAndGrit: BigFiveAndGrit;
  behavioralTelemetry: BehavioralTelemetry;
  consistencyAudit: ConsistencyAudit;
  hardConflictConstraints: HardConflictConstraints;
  pakistaniToneAndConversion: PakistaniToneAndConversion;
  smartLearningPreMatch: SmartLearningPreMatch;
}

// ============================================================================
// SECTION 3: UNIFIED MASTER REPORT JSON SCHEMA (Final Output - All 4 Pages)
// ============================================================================

export interface MetaProgramsBreakdown {
  motivation: string;
  reference: string;
  focus: string;
  style: string;
}

export interface VAKSensoryProfile {
  dominant_channel: string;
  learning_and_work_implication: string;
}

export interface Page1PersonalityAndNLP {
  motivational_banner: string;
  nlp_personality_type: string;
  archetype_three_line_summary: string;
  deep_temperament_analysis: string;
  meta_programs_breakdown: MetaProgramsBreakdown;
  vak_sensory_profile: VAKSensoryProfile;
}

export interface StrengthItem {
  strength_title: string;
  proof_from_answers: string;
}

export interface CognitiveDNA {
  thinking_style: string;
  discipline_score_and_audit: string;
  emotional_resilience_and_grit: string;
}

export interface Page2PositiveStrengthsAndCognitiveDNA {
  zero_negativity_framing_note: string;
  what_you_are_made_for: StrengthItem[];
  cognitive_dna: CognitiveDNA;
}

export interface TopCareer {
  rank: 1 | 2 | 3;
  career_title: string;
  match_percentage: string;
  why_it_fits_your_soul: string;
  earning_timeline: string;
  pakistani_market_scope: string;
  score_breakdown?: Record<string, number>;
  confidence?: string;
  market_note?: string;
  service_focus?: string;
  service_selected?: string;
  service_selection_basis?: string;
  platform_note?: string;
  earning_milestones?: string[];
  device_feasibility?: string;
  device_feasibility_note?: string;
  alignment_score_label?: string;
  evidence_supporting?: string[];
  evidence_contradictory?: string[];
  evidence_missing?: string[];
  evidence_ids?: string[];
}

export interface WhatNotToDo {
  avoid_jobs_and_fields: string[];
  avoid_degrees_and_colleges: string;
  why_they_drain_you: string;
}

export interface CareerToReconsider {
  career_title?: string;
  why_not_now?: string;
  when_viable?: string;
  [key: string]: unknown;
}

export interface Page3CareerFitVsMismatch {
  top_3_careers: TopCareer[];
  what_not_to_do: WhatNotToDo;
  careers_to_reconsider?: CareerToReconsider[];
  answer_audit?: Record<string, unknown>;
}

export interface IKIGAIAndLearningStrategy {
  missing_ikigai_piece: string;
  drop_off_risk_and_fix: string;
  skill_gap?: Record<string, unknown>;
}

export interface MentalBlockBreaker {
  identified_fear: string;
  nlp_reframe: string;
  first_small_step_48h: string;
}

export interface MasterRevelationPart3Item {
  trap_title: string;
  honest_diagnosis: string;
  how_to_break_it: string;
}

export interface MasterRevelationPart4Item {
  path_title: string;
  match_score: string;
  psychological_price_tag: string;
  why_you_will_outperform: string;
}

export interface NinetyDayIgnitionRoadmap {
  days_1_to_30_foundation: string;
  days_31_to_60_real_world_proof: string;
  days_61_to_90_positioning_momentum: string;
}

export interface SmartLearningRecommendation {
  recommendation_type: 'Full Deal' | 'Single Individual Course';
  primary_deal: string;
  specific_courses_to_focus: string[];
  secondary_deal: string;
  why_this_matches_you: string;
  potential_challenges_and_fix: string;
  recommended_next_step: string;
  course_status?: string;
  provisional_label?: string;
}

export interface SixMonthActionPlan {
  months_1_to_2_learning: string;
  month_3_internship: string;
  months_4_to_6_launch: string;
}

export const SEVEN_EARNING_CHANNELS = [
  '1. International Freelancing (Fiverr / Upwork)',
  '2. LinkedIn Direct High-Ticket Clients',
  '3. Running Meta (Facebook/Instagram) Ads for daily local/global leads',
  '4. Starting your own Micro-Agency / Service Company',
  '5. Remote or Local Corporate Job',
  '6. Consulting & Project-Based Contracts',
  '7. Digital Assets / E-Commerce / Content Monetization'
] as const;

export interface Page4SixMonthRoadmapAndEarning {
  ai_and_skill_reality_note: string;
  ikigai_and_learning_strategy: IKIGAIAndLearningStrategy;
  mental_block_breaker: MentalBlockBreaker;
  smart_learning_recommendation: SmartLearningRecommendation;
  six_month_action_plan: SixMonthActionPlan;
  seven_earning_channels: readonly typeof SEVEN_EARNING_CHANNELS[number][];
  earning_milestone_timeline: string;
  physical_visit_cta: string;
}

export interface MasterCareerReportJSON {
  language: PreferredLanguage;
  page_1_personality_and_nlp: Page1PersonalityAndNLP;
  page_2_positive_strengths_and_cognitive_dna: Page2PositiveStrengthsAndCognitiveDNA;
  page_3_career_fit_vs_mismatch: Page3CareerFitVsMismatch;
  page_4_six_month_roadmap_and_earning: Page4SixMonthRoadmapAndEarning;
}

// ============================================================================
// SECTION 4: TYPE GUARDS & UTILITIES
// ============================================================================

export function isValidQuestionId(id: string): id is QuestionId {
  const validIds: QuestionId[] = [
    'Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'Q09',
    'Q10', 'Q11', 'Q12', 'Q13', 'Q14', 'Q15', 'Q16', 'Q17', 'Q18',
    'Q19', 'Q20', 'Q21', 'Q22', 'Q23', 'Q24', 'Q25', 'Q26', 'Q27'
  ];
  return validIds.includes(id as QuestionId);
}

export function isValidMCQOption(opt: string): opt is MCQOption {
  return ['A', 'B', 'C', 'D', 'E', 'OTHER'].includes(opt);
}

export function isValidPreferredLanguage(lang: string): lang is PreferredLanguage {
  return ['roman_urdu', 'urdu_script'].includes(lang);
}