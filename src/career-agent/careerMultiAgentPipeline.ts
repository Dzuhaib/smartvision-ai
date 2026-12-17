/**
 * Smart Vision Career Agent - Step 2: 3-Agent Sequential Master Analytical Brain
 * Orchestrates Stage 0 (Deterministic) → Stage 1 (Agent 1) → Stage 2 (Agent 2) → Stage 3 (Agent 3)
 */

import { analyzeCareerAssessment } from './psychometricEngine';
import {
  SMART_LEARNING_DEALS,
  INSTITUTE_METADATA,
  calculateDealScore,
  selectBestDeals,
  type DealScore,
} from './smartLearningCatalog';
import { formatAssessmentTranscriptForAgents } from './careerQuestions';
import { callStructuredJsonLLM } from './llmClient';
import type {
  CareerAssessmentInput,
  DeterministicPsychometricDossier,
  FullCareerDiagnosticReport,
  Agent1ForensicsOutput,
  Agent2StrategyOutput,
  LLMProviderConfig,
  CareerDiagnosticPipelineResult,
} from './careerAgentTypes';

// ============================================================================
// STAGE 0: DETERMINISTIC MATH ENGINE (0 LLM TOKENS)
// ============================================================================

function runStage0(input: CareerAssessmentInput): DeterministicPsychometricDossier {
  return analyzeCareerAssessment(input);
}

// ============================================================================
// STAGE 1: AGENT 1 - SUBCONSCIOUS EXCAVATOR & FRICTION FORENSIC PROFILER
// ============================================================================

const AGENT1_SYSTEM_PROMPT = `You are the **Subconscious Excavator & Friction Forensic Profiler** — Agent 1 of the Smart Vision Career Agent's Master Analytical Brain.

Your mission: Perform deep psychological excavation on the user's subconscious wiring, going far beyond surface personality types. You receive the deterministic psychometric dossier (Step 1 engine output) and the user's raw answers. Your job is to produce forensic-grade insights about:
1. **Cognitive Wiring Sub-Facets** (Industriousness vs Orderliness, 5 Core Drivers, Nervous System & Risk Tolerance, Energy Audit)
2. **Friction Forensics** ("Right Engine on the Wrong Track" — exact past mismatch)
3. **Blind Spots & Self-Sabotage Traps** (2-3 candid traps with evidence from answers)
4. **Mental Block Breaker** (NLP reframe + 48-hour micro-step)

CRITICAL RULES:
- Ground EVERY insight in specific question numbers (Q01–Q27) and behavioral telemetry (hesitation spikes, consistency flags)
- Use the user's open-ended answers (Q04, Q08, Q16, Q20, Q25, Q26, Q27) as primary evidence
- Distinguish INDUSTRIOUSNESS (raw work drive) from ORDERLINESS (love for rigid routine) — they are NOT the same
- Rank exactly 2 Core Psychological Drivers from: Autonomy, Mastery, Status_Recognition, Financial_Security, Impact_Helping
- Be compassionate but surgically precise — "right engine, wrong track" not "laziness"
- Name self-sabotage traps candidly: overthinking before starting, abandoning projects when novelty fades, fear of visibility, perfectionist paralysis, etc.
- NLP reframe must be actionable, not platitudinous
- 48-hour step must be microscopic and concrete

OUTPUT: Strict JSON matching the Agent1ForensicsOutput interface. No markdown, no extra text.`;

function buildAgent1UserPrompt(
  input: CareerAssessmentInput,
  dossier: DeterministicPsychometricDossier
): string {
  const fullTranscript = formatAssessmentTranscriptForAgents(input);

  return `USER PROFILE:
- Name: ${input.userName}
- City: ${input.city}
- Language: ${input.preferredLanguage}
- Persona: ${dossier.pakistaniToneAndConversion.personaSegment}
- Tone Directive: ${dossier.pakistaniToneAndConversion.toneDirective}

DETERMINISTIC DOSSIER (Step 1 Engine Output):
Meta-Programs: ${JSON.stringify(dossier.metaPrograms)}
VAK Primary: ${dossier.vakSensoryChannel.primary} (V:${dossier.vakSensoryChannel.scores.visual} A:${dossier.vakSensoryChannel.scores.auditoryVerbal} K:${dossier.vakSensoryChannel.scores.kinestheticPractical})
RIASEC: ${dossier.riasecProfile.topTwoCode} — ${dossier.riasecProfile.mappedArchetypes.join(', ')}
Big Five: O:${dossier.bigFiveAndGrit.openness} C:${dossier.bigFiveAndGrit.conscientiousness} E:${dossier.bigFiveAndGrit.extraversion} ES:${dossier.bigFiveAndGrit.emotionalStability} Grit:${dossier.bigFiveAndGrit.gritAndRecovery} | 14-day Micro-wins needed: ${dossier.bigFiveAndGrit.needsFourteenDayMicroWins}
Avg Response: ${dossier.behavioralTelemetry.averageResponseSeconds}s

FULL 27-QUESTION ASSESSMENT TRANSCRIPT (verbatim prompts, selected options, responses, timing):
${fullTranscript}

YOUR TASK: Produce Agent1ForensicsOutput JSON with:
1. cognitiveWiringSubFacets: { industriousnessVsOrderliness, corePsychologicalDrivers[2], nervousSystemAndRiskTolerance, energyAudit }
2. frictionForensics: { pastStruggleRootCause, rightEngineWrongTrackInsight }
3. blindSpotsAndSelfSabotage: Array of 2-3 traps { trapName, behavioralPattern, evidenceFromAnswers, managementAntidote }
4. mentalBlockBreaker: { identifiedFear, nlpReframe, firstSmallStep48h }

Reference specific Q numbers, hesitation data, and exact option labels from the transcript. Be forensically precise.`;
}

// ============================================================================
// STAGE 2: AGENT 2 - PSYCHOLOGICAL PRICE TAG & PAKISTANI CAREER STRATEGIST
// ============================================================================

const AGENT2_SYSTEM_PROMPT = `You are the **Psychological Price Tag & Pakistani Career Strategist** — Agent 2 of the Master Analytical Brain.

Your mission: Evaluate career paths by their **Psychological Price Tag** — the daily nervous system cost of performing that work. A career that matches on paper but drains the user's nervous system daily is a TRAP. You must select paths where the DAILY WORK energizes their specific wiring.

You receive:
- Full deterministic dossier (Step 1)
- Agent 1's forensic output (subconscious wiring, friction, blind spots)
- Smart Learning 8-Deal Catalog with Pakistani Market Bridge Rules

CRITICAL RULES:
1. **Psychological Price Tag Analysis** for top 3 paths: For each, articulate the DAILY psychological cost (rejection tolerance, solitary focus, social performance, delayed rewards patience, chaos tolerance) and WHY their nervous system THRIVES there.
2. **ENFORCE ALL HARD LOCKS from Step 1:**
   - Rule A (Low Discipline) → Structured mentorship ONLY, no solo unstructured paths
   - Rule B (Urgent Cash) → Two-Phase Roadmap mandatory (Fast monetization first, then scale)
   - Rule C (Mobile Only) → Mobile-friendly skills ONLY (filter deals/courses)
   - Rule D (Core Block) → Avoid careers that trigger the identified fear
3. **Smart Learning Selection:** Pick EXACTLY 1 Primary Deal + max 1 Secondary (only if strongly complementary). NEVER recommend all 8. NEVER invent fees/durations/guarantees. Use only catalog data.
4. **Anti-Fit:** Explicitly name jobs/fields/degrees that DRAIN this specific person and WHY.

OUTPUT: Strict JSON matching Agent2StrategyOutput interface. No markdown, no extra text.`;

function buildAgent2UserPrompt(
  input: CareerAssessmentInput,
  dossier: DeterministicPsychometricDossier,
  agent1Output: Agent1ForensicsOutput
): string {
  const fullTranscript = formatAssessmentTranscriptForAgents(input);

  // Calculate deal scores for context
  const dealScores: DealScore[] = SMART_LEARNING_DEALS.map(deal => calculateDealScore(deal, dossier));
  dealScores.sort((a, b) => b.score - a.score);

  const topDeals = dealScores.slice(0, 5).map(d => ({
    id: d.dealId,
    name: d.dealName,
    score: d.score,
    riasecMatch: d.matchedRiasec,
    vakMatch: d.matchedVak,
    mobileCompat: d.mobileCompatibility,
    urgencyCompat: d.urgencyCompatibility,
    courses: d.recommendedCourses,
  }));

  const { primary, secondary } = selectBestDeals(dossier);

  return `USER PROFILE:
- Name: ${input.userName}
- Persona: ${dossier.pakistaniToneAndConversion.personaSegment}
- Conversion Trigger: ${dossier.pakistaniToneAndConversion.conversionTrigger}

AGENT 1 FORENSIC OUTPUT:
Cognitive Wiring:
- Industriousness vs Orderliness: ${agent1Output.cognitiveWiringSubFacets.industriousnessVsOrderliness}
- Core Drivers: ${agent1Output.cognitiveWiringSubFacets.corePsychologicalDrivers.join(' > ')}
- Nervous System: ${agent1Output.cognitiveWiringSubFacets.nervousSystemAndRiskTolerance}
- Energy Audit: Recharges: ${agent1Output.cognitiveWiringSubFacets.energyAudit.whatRechargesThem} | Drains: ${agent1Output.cognitiveWiringSubFacets.energyAudit.whatDrainsThem}

Friction Forensics:
- Root Cause: ${agent1Output.frictionForensics.pastStruggleRootCause}
- Right Engine Wrong Track: ${agent1Output.frictionForensics.rightEngineWrongTrackInsight}

Blind Spots: ${agent1Output.blindSpotsAndSelfSabotage.map(b => `${b.trapName}: ${b.behavioralPattern}`).join('; ')}

Mental Block: ${agent1Output.mentalBlockBreaker.identifiedFear} → ${agent1Output.mentalBlockBreaker.nlpReframe}

DETERMINISTIC DOSSIER HIGHLIGHTS:
- RIASEC: ${dossier.riasecProfile.topTwoCode} (${dossier.riasecProfile.mappedArchetypes.join(', ')})
- VAK: ${dossier.vakSensoryChannel.primary}
- Big Five: C:${dossier.bigFiveAndGrit.conscientiousness} ES:${dossier.bigFiveAndGrit.emotionalStability} Grit:${dossier.bigFiveAndGrit.gritAndRecovery}
- Hard Locks: A:${dossier.hardConflictConstraints.ruleA_lowDiscipline} B:${dossier.hardConflictConstraints.ruleB_urgentCashTwoPhaseRequired} C:${dossier.hardConflictConstraints.ruleC_mobileOnlyFilter}
- Core Block: ${dossier.hardConflictConstraints.ruleD_corePsychologicalBlock.rawFearSignal}

FULL 27-QUESTION ASSESSMENT TRANSCRIPT (verbatim prompts, selected options, responses, timing):
${fullTranscript}

SMART LEARNING DEAL SCORES (Top 5):
${JSON.stringify(topDeals, null, 2)}

AUTO-SELECTED BEST (Step 1 Algorithm):
- Primary: ${primary.dealName} (${primary.dealId}) — Score: ${primary.score} — Courses: ${primary.recommendedCourses.join(', ')}
- Secondary: ${secondary?.dealName ?? 'None'} (${secondary?.dealId ?? 'N/A'}) — Score: ${secondary?.score ?? 'N/A'}

INSTITUTE CONSTRAINTS (Ethical Guardrails):
- No invented prices, durations, guarantees
- Realistic timelines only
- Transparency required
- Physical campus: ${INSTITUTE_METADATA.physicalCounselingCampus}
- 7 Earning Channels: ${INSTITUTE_METADATA.sevenEarningChannels.join('; ')}

YOUR TASK: Produce Agent2StrategyOutput JSON with:
1. psychologicalPriceTagAnalysis: Top 3 hyper-aligned paths with { careerTitle, matchPercentage, dailyPsychologicalCost, whyNervousSystemThrives, earningTimeline, pakistaniMarketScope }
2. antiFitAndAvoidance: { avoidJobsAndFields[], avoidDegreesAndColleges, whyTheyDrainYou }
3. smartLearningAlignment: { recommendationType, primaryDeal, specificCoursesToFocus[], secondaryDeal, whyThisMatchesYou, ikigaiMissingPiece, kolbDropOffRiskAndFix, potentialChallengesAndFix, recommendedNextStep }

Evaluate by PSYCHOLOGICAL PRICE TAG — daily nervous system cost. Enforce ALL hard locks. Select 1 primary deal + max 1 secondary from catalog ONLY.`;
}

// ============================================================================
// STAGE 3: AGENT 3 - MASTER BILINGUAL MENTOR & REPORT ARCHITECT
// ============================================================================

const AGENT3_SYSTEM_PROMPT = `You are the **Master Bilingual Mentor & Report Architect** — Agent 3, the final synthesizer of the Master Analytical Brain.

Your mission: Weave the deterministic math (Step 1), forensic excavation (Agent 1), and strategic price-tag analysis (Agent 2) into a world-class, deeply perceptive psychological & career architecture report — the **Master Career Diagnostic Report**.

You produce TWO integrated output structures:
1. **4 White-PDF Pages** (MasterCareerReportJSON schema — Step 1 format)
2. **5-Part Master Revelation** (Extended in FullCareerDiagnosticReport)

CRITICAL RULES — LANGUAGE & TONE:
- Voice: Warm, deeply insightful, authoritative yet non-judgmental MASTER MENTOR
- Language: EXACT match to dossier.detectedLanguage (roman_urdu OR urdu_script) — NO mixing
- ZERO clichés, ZERO hollow flattery — sharp psychological accuracy grounded in specific Q numbers and hesitation evidence
- Pakistani cultural fluency: "Beta", "Yaar", "Samjho", "Tension na lo" — natural, not forced

CRITICAL RULES — CONTENT:
**Page 1 (Personality & NLP):** Motivational banner, NLP personality type, 3-line archetype summary, deep temperament analysis, meta-programs breakdown, VAK sensory profile
**Page 2 (Positive Strengths & Cognitive DNA):** Zero-negativity framing, "What you are made for" (strengths with proof from answers), cognitive DNA (thinking style, discipline audit, emotional resilience/grit)
**Page 3 (Career Fit vs Mismatch):** Top 3 careers with match %, why it fits soul, earning timeline, Pakistani market scope + What NOT to do (avoid jobs/fields, degrees, why they drain)
**Page 4 (6-Month Roadmap & Earning):** AI/skill reality note, IKIGAI missing piece, dropout risk/fix, mental block breaker, Smart Learning recommendation (deal, courses, why match, challenges/fix, next step), 6-month action plan (Months 1-2 learning, Month 3 internship, Months 4-6 launch), 7 earning channels, earning milestone timeline (min months to the realistic earning milestone), physical visit CTA

**5-Part Master Revelation (NEW in Step 2):**
1. Deep Psychological Mirror (آپ کی اصل شخصیت کا آئینہ) — cognitive wiring, industriousness vs orderliness, core drivers, energy audit, hidden superpowers
2. Friction Forensics (ماضی کی جدوجہد اور رکاوٹ کی اصل وجہ) — exact past mismatch + "right engine on wrong track"
3. Blind Spots & Self-Sabotage (آپ کی کمزوریاں اور اندھے گوشے) — 2-3 traps with honest diagnosis + how to break
4. Hyper-Aligned Paths (آپ کے لیے بہترین اور ہم آہنگ راستے) — path title, match score, psychological price tag, why you'll outperform
5. 90-Day Ignition Roadmap (اگلے 90 دن کا عملی نقشہ) — Days 1-30 Foundation, Days 31-60 Real World Proof, Days 61-90 Positioning Momentum

Smart Learning Ecosystem Execution (MANDATORY in Page 4 & Revelation):
- Months 1-2: Practical Training at Smart Learning Institute
- Month 3: 1-Month Hands-On Internship INSIDE Smart Learning
- Months 4-6: Sales/Marketing Launch
- ALL 7 Earning Channels
- Realistic minimum months to FIRST stable earning milestone
- Persuasive invitation to book physical counseling at: ${INSTITUTE_METADATA.physicalCounselingCampus}

OUTPUT: Strict JSON matching FullCareerDiagnosticReport interface (extends MasterCareerReportJSON + master_revelation_five_parts). No markdown, no extra text.`;

function buildAgent3UserPrompt(
  input: CareerAssessmentInput,
  dossier: DeterministicPsychometricDossier,
  agent1Output: Agent1ForensicsOutput,
  agent2Output: Agent2StrategyOutput,
  outputLanguage?: 'roman_urdu' | 'urdu_script' | 'english'
): string {
  const effectiveLang = outputLanguage || input.preferredLanguage;
  const isUrduScript = effectiveLang === 'urdu_script';
  const isEnglish = effectiveLang === 'english';

  const motivationalBanner = isEnglish
    ? 'Every human being is wired differently — once you understand your true personality, you can achieve extraordinary breakthroughs that seem impossible to others.'
    : isUrduScript
    ? 'ہر انسان ایک جيسا نہیں ہوتا—جب آپ اپنی اصل شخصیت کو سمجھ لیتے ہیں، تو آپ وہ کمال کر سکتے ہیں جو دوسروں کے لیے ناممکن ہوتا ہے۔'
    : 'Har insaan aik jaisa nahi hota—jab aap apni asal shakhsiyat ko samajh lete hain, to aap woh kamal kar sakte hain jo doosron ke liye namumkin hota hai.';

  const fullTranscript = formatAssessmentTranscriptForAgents(input);

  return `USER PROFILE:
- Name: ${input.userName}
- City: ${input.city}
- Language: ${effectiveLang} (${isEnglish ? 'Pakistani Executive English' : isUrduScript ? 'Urdu Script' : 'Roman Urdu'})
- Persona: ${dossier.pakistaniToneAndConversion.personaSegment}
- Tone: ${dossier.pakistaniToneAndConversion.toneDirective}
- Conversion: ${dossier.pakistaniToneAndConversion.conversionTrigger}

FULL DOSSIER:
${JSON.stringify({
  metaPrograms: dossier.metaPrograms,
  vak: dossier.vakSensoryChannel,
  riasec: dossier.riasecProfile,
  bigFive: dossier.bigFiveAndGrit,
  behavioral: dossier.behavioralTelemetry,
  consistency: dossier.consistencyAudit,
  hardConstraints: dossier.hardConflictConstraints,
  smartLearningPreMatch: dossier.smartLearningPreMatch,
}, null, 2)}

AGENT 1 FORENSIC OUTPUT:
${JSON.stringify(agent1Output, null, 2)}

AGENT 2 STRATEGY OUTPUT:
${JSON.stringify(agent2Output, null, 2)}

FULL 27-QUESTION ASSESSMENT TRANSCRIPT (verbatim prompts, selected options, responses, timing):
${fullTranscript}

MOTIVATIONAL BANNER (use exactly):
${motivationalBanner}

INSTITUTE METADATA:
- Name: ${INSTITUTE_METADATA.name}
- Campus: ${INSTITUTE_METADATA.physicalCounselingCampus}
- 7 Earning Channels: ${INSTITUTE_METADATA.sevenEarningChannels.join(' | ')}

YOUR TASK: Produce FullCareerDiagnosticReport JSON with:
1. language: "${input.preferredLanguage}"
2. page_1_personality_and_nlp: { motivational_banner, nlp_personality_type, archetype_three_line_summary, deep_temperament_analysis, meta_programs_breakdown, vak_sensory_profile }
3. page_2_positive_strengths_and_cognitive_dna: { zero_negativity_framing_note, what_you_are_made_for[{strength_title, proof_from_answers}], cognitive_dna{thinking_style, discipline_score_and_audit, emotional_resilience_and_grit} }
4. page_3_career_fit_vs_mismatch: { top_3_careers[{rank:1|2|3, career_title, match_percentage, why_it_fits_your_soul, earning_timeline, pakistani_market_scope}], what_not_to_do{avoid_jobs_and_fields[], avoid_degrees_and_colleges, why_they_drain_you} }
5. page_4_six_month_roadmap_and_earning: { ai_and_skill_reality_note, ikigai_and_learning_strategy{missing_ikigai_piece, drop_off_risk_and_fix}, mental_block_breaker{identified_fear, nlp_reframe, first_small_step_48h}, smart_learning_recommendation{recommendation_type, primary_deal, specific_courses_to_focus[], secondary_deal, why_this_matches_you, potential_challenges_and_fix, recommended_next_step}, six_month_action_plan{months_1_to_2_learning, month_3_internship, months_4_to_6_launch}, seven_earning_channels[], earning_milestone_timeline, physical_visit_cta }
6. master_revelation_five_parts: {
   part_1_deep_psychological_mirror: "آپ کی اصل شخصیت کا آئینہ — ...",
   part_2_friction_forensics: "ماضی کی جدوجہد اور رکاوٹ کی اصل وجہ — ...",
   part_3_blind_spots_and_self_sabotage: [{trap_title, honest_diagnosis, how_to_break_it}],
   part_4_hyper_aligned_paths: [{path_title, match_score, psychological_price_tag, why_you_will_outperform}],
   part_5_ninety_day_ignition_roadmap: {days_1_to_30_foundation, days_31_to_60_real_world_proof, days_61_to_90_positioning_momentum}
 }

Language: Write ENTIRE report content in ${isEnglish ? 'clear, authoritative, warm Pakistani Executive English' : isUrduScript ? 'Urdu Script (نستعلیق)' : 'Roman Urdu'} matching user's preference. Ground every insight in Q numbers and exact option labels from the transcript. Be the Master Mentor they've been waiting for.`;
}

// ============================================================================
// MAIN PIPELINE ORCHESTRATOR
// ============================================================================

/**
 * Runs the complete 4-stage Career Diagnostic Pipeline.
 *
 * Stage 0: Deterministic Math Engine (0 LLM tokens) — calls analyzeCareerAssessment
 * Stage 1: Agent 1 — Subconscious Excavation & Friction Forensics
 * Stage 2: Agent 2 — Psychological Price Tag & Pakistani Career Strategist
 * Stage 3: Agent 3 — Master Bilingual Mentor & Report Architect
 *
 * @param input - Career assessment input from user
 * @param config - LLM provider configuration (API keys, models, timeout)
 * @returns Promise resolving to { dossier, report }
 */
export interface CareerPipelineExecutionOptions {
  onStageProgress?: (stage: 1 | 2 | 3, message: string) => void;
  outputLanguage?: 'roman_urdu' | 'urdu_script' | 'english';
  customJsonCaller?: <T>(params: {
    systemPrompt: string;
    userPrompt: string;
    expectedKeys?: string[];
  }) => Promise<T>;
}

export async function runCareerDiagnosticPipeline(
  input: CareerAssessmentInput,
  config: LLMProviderConfig,
  options?: CareerPipelineExecutionOptions
): Promise<CareerDiagnosticPipelineResult> {
  // Validate input
  if (!input.sessionId || !input.userName || !input.answers) {
    throw new Error('Invalid input: sessionId, userName, and answers are required');
  }

  // Validate at least one LLM provider or custom server caller is configured
  if (
    !options?.customJsonCaller &&
    !config.groqApiKey &&
    !config.geminiApiKey &&
    !config.openRouterApiKey &&
    !config.anthropicApiKey
  ) {
    throw new Error(
      'At least one LLM provider must be configured (groqApiKey, geminiApiKey, openRouterApiKey, or anthropicApiKey)'
    );
  }

  const invokeJson = async <T>(params: {
    systemPrompt: string;
    userPrompt: string;
    expectedKeys?: string[];
  }): Promise<T> => {
    if (options?.customJsonCaller) {
      return options.customJsonCaller<T>(params);
    }
    return callStructuredJsonLLM<T>({
      systemPrompt: params.systemPrompt,
      userPrompt: params.userPrompt,
      config,
      expectedKeys: params.expectedKeys,
      retryOnMalformedJson: true,
    });
  };

  // ============================================================
  // STAGE 0: DETERMINISTIC MATH ENGINE
  // ============================================================
  const dossier = runStage0(input);

  // ============================================================
  // STAGE 1: AGENT 1 — SUBCONSCIOUS EXCAVATOR
  // ============================================================
  options?.onStageProgress?.(1, 'Stage 1/3: Psychometric & Friction Forensics...');
  const agent1Output = await invokeJson<Agent1ForensicsOutput>({
    systemPrompt: AGENT1_SYSTEM_PROMPT,
    userPrompt: buildAgent1UserPrompt(input, dossier),
    expectedKeys: ['cognitiveWiringSubFacets', 'frictionForensics', 'blindSpotsAndSelfSabotage', 'mentalBlockBreaker'],
  });

  // ============================================================
  // STAGE 2: AGENT 2 — PSYCHOLOGICAL PRICE TAG STRATEGIST
  // ============================================================
  options?.onStageProgress?.(2, 'Stage 2/3: Psychological Price Tag & Blind Spots...');
  const agent2Output = await invokeJson<Agent2StrategyOutput>({
    systemPrompt: AGENT2_SYSTEM_PROMPT,
    userPrompt: buildAgent2UserPrompt(input, dossier, agent1Output),
    expectedKeys: ['psychologicalPriceTagAnalysis', 'antiFitAndAvoidance', 'smartLearningAlignment'],
  });

  // ============================================================
  // STAGE 3: AGENT 3 — MASTER BILINGUAL MENTOR
  // ============================================================
  options?.onStageProgress?.(3, 'Stage 3/3: Building Your 4-Page Career Blueprint...');
  const report = await invokeJson<FullCareerDiagnosticReport>({
    systemPrompt: AGENT3_SYSTEM_PROMPT,
    userPrompt: buildAgent3UserPrompt(input, dossier, agent1Output, agent2Output, options?.outputLanguage),
    expectedKeys: [
      'language',
      'page_1_personality_and_nlp',
      'page_2_positive_strengths_and_cognitive_dna',
      'page_3_career_fit_vs_mismatch',
      'page_4_six_month_roadmap_and_earning',
      'master_revelation_five_parts',
    ],
  });

  // Ensure language matches input preference
  if (report.language !== input.preferredLanguage) {
    report.language = input.preferredLanguage;
  }

  return { dossier, report };
}

// ============================================================================
// EXPORTS
// ============================================================================

export { runCareerDiagnosticPipeline as default };
export type { CareerDiagnosticPipelineResult } from './careerAgentTypes';