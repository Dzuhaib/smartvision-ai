/**
 * Smart Vision Career Agent - Deterministic Psychometric & NLP Rule Engine
 * Step 1: Pure TypeScript engine with zero dependencies, 100% deterministic logic
 */

import type {
  CareerAssessmentInput,
  DeterministicPsychometricDossier,
  QuestionId,
  QuestionAnswer,
  MCQOption,
  PreferredLanguage,
  VAKPrimaryChannel,
  BigFiveLevel,
  MotivationDirection,
  ReferenceFrame,
  ChunkSize,
  DecisionStyle,
  PersonaSegment,
  ConversionTrigger,
  RecommendationType,
  MetaPrograms,
  VAKSensoryChannel,
  RIASECProfile,
  BigFiveAndGrit,
  BehavioralTelemetry,
  HesitationSpike,
  ConsistencyAudit,
  ConsistencyFlag,
  HardConflictConstraints,
  PakistaniToneAndConversion,
  SmartLearningPreMatch
} from './careerSchema';

import {
  PERSONA_TONE_MAPPINGS,
  selectBestDeals,
} from './smartLearningCatalog';

import { isValidPreferredLanguage } from './careerSchema';

// ============================================================================
// CONSTANTS & CONFIGURATION
// ============================================================================

const ALL_QUESTION_IDS: QuestionId[] = [
  'Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'Q09',
  'Q10', 'Q11', 'Q12', 'Q13', 'Q14', 'Q15', 'Q16', 'Q17', 'Q18',
  'Q19', 'Q20', 'Q21', 'Q22', 'Q23', 'Q24', 'Q25', 'Q26', 'Q27'
];

const OPEN_ENDED_QUESTIONS: QuestionId[] = ['Q08', 'Q16', 'Q20', 'Q25', 'Q26', 'Q27'];
const HESITATION_CRITICAL_QUESTIONS: QuestionId[] = ['Q04', 'Q21', 'Q25', 'Q27'];

const URDU_SCRIPT_REGEX = /[؀-ۿ]/;

// RIASEC scoring weights per question option (partial - only questions with RIASEC weights)
// Includes 'E' and 'OTHER' support for questions that have 5th option
const RIASEC_WEIGHTS: Partial<Record<QuestionId, Record<MCQOption, Partial<RIASECProfile['scores']>>>> = {
  Q02: {
    A: { Investigative: 20 },
    B: { Artistic: 20 },
    C: { Enterprising: 20 },
    D: { Social: 20 },
    E: { Investigative: 10, Artistic: 10 },
    OTHER: { Investigative: 10, Artistic: 10 }
  },
  Q04: {
    A: { Enterprising: 15, Investigative: 10 },
    B: { Social: 15, Conventional: 10 },
    C: { Artistic: 10, Social: 5 },
    D: {},
    E: {},
    OTHER: { Investigative: 10, Social: 5 }
  },
  Q06: {
    A: { Investigative: 15 },
    B: { Enterprising: 15 },
    C: { Enterprising: 10, Social: 5 },
    D: { Conventional: 15 },
    E: { Investigative: 10, Social: 5 },
    OTHER: { Investigative: 10, Social: 5 }
  },
  Q07: {
    A: { Conventional: 15 },
    B: { Investigative: 10, Enterprising: 5 },
    C: { Enterprising: 15, Social: 5 },
    D: {},
    E: {},
    OTHER: { Enterprising: 10, Artistic: 5 }
  },
  Q09: {
    A: { Artistic: 15 },
    B: { Social: 15, Enterprising: 10 },
    C: { Investigative: 15 },
    D: { Conventional: 15 },
    E: { Artistic: 10, Investigative: 10 },
    OTHER: { Artistic: 10, Investigative: 10 }
  },
  Q10: {
    A: { Social: 20 },
    B: { Investigative: 15, Artistic: 5 },
    C: { Enterprising: 20 },
    D: {},
    E: {},
    OTHER: { Enterprising: 10, Social: 10 }
  },
  Q11: {
    A: { Artistic: 25 },
    B: { Artistic: 25 },
    C: { Conventional: 15 },
    D: {},
    E: {},
    OTHER: { Artistic: 15, Enterprising: 10 }
  },
  Q13: {
    A: { Conventional: 20 },
    B: { Enterprising: 10 },
    C: { Artistic: 10 },
    D: {},
    E: {},
    OTHER: { Social: 10, Investigative: 5 }
  },
  Q15: {
    A: { Enterprising: 15, Social: 10 },
    B: { Investigative: 15, Conventional: 10 },
    C: { Artistic: 10, Social: 5 },
    D: {},
    E: {},
    OTHER: { Social: 10, Investigative: 5 }
  },
  Q18: {
    A: { Social: 15 },
    B: { Investigative: 15 },
    C: { Enterprising: 20 },
    D: {},
    E: {},
    OTHER: { Enterprising: 10, Social: 10 }
  }
} as const;

// VAK scoring weights (partial - only questions with VAK weights)
// Includes 'E' and 'OTHER' support for questions that have 5th option
const VAK_WEIGHTS: Partial<Record<QuestionId, Record<MCQOption, Partial<VAKSensoryChannel['scores']>>>> = {
  Q05: {
    A: { visual: 20 },
    B: { auditoryVerbal: 20 },
    C: { kinestheticPractical: 20 },
    D: { visual: 10, auditoryVerbal: 10 },
    E: {},
    OTHER: { visual: 10, kinestheticPractical: 10 }
  },
  Q09: {
    A: { visual: 15 },
    B: { auditoryVerbal: 15 },
    C: { visual: 10, kinestheticPractical: 10 },
    D: { auditoryVerbal: 10, kinestheticPractical: 10 },
    E: { visual: 10, auditoryVerbal: 10 },
    OTHER: { visual: 10, auditoryVerbal: 10 }
  },
  Q11: {
    A: { visual: 20 },
    B: { auditoryVerbal: 20 },
    C: { kinestheticPractical: 20 },
    D: {},
    E: {},
    OTHER: { visual: 10, kinestheticPractical: 10 }
  },
  Q19: {
    A: { visual: 20 },
    B: { auditoryVerbal: 20 },
    C: { kinestheticPractical: 20 },
    D: {},
    E: {},
    OTHER: { visual: 10, kinestheticPractical: 10 }
  }
} as const;

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function getAnswer(input: CareerAssessmentInput, questionId: QuestionId): QuestionAnswer | undefined {
  return input.answers[questionId];
}

function getMCQAnswer(input: CareerAssessmentInput, questionId: QuestionId): MCQOption | undefined {
  const answer = getAnswer(input, questionId);
  return answer?.selectedOption;
}

function getTextAnswer(input: CareerAssessmentInput, questionId: QuestionId): string {
  const answer = getAnswer(input, questionId);
  return answer?.textResponse?.trim() || '';
}

function getResponseTime(input: CareerAssessmentInput, questionId: QuestionId): number {
  const answer = getAnswer(input, questionId);
  return answer?.responseTimeSeconds || 0;
}

function detectLanguage(input: CareerAssessmentInput): PreferredLanguage {
  // Check explicit preference first
  if (isValidPreferredLanguage(input.preferredLanguage)) {
    return input.preferredLanguage;
  }
  // Auto-detect from open-ended answers
  for (const qId of OPEN_ENDED_QUESTIONS) {
    const text = getTextAnswer(input, qId);
    if (URDU_SCRIPT_REGEX.test(text)) {
      return 'urdu_script';
    }
  }
  return 'roman_urdu';
}

function calculateAverageResponseTime(input: CareerAssessmentInput): number {
  let total = 0;
  let count = 0;
  for (const qId of ALL_QUESTION_IDS) {
    const time = getResponseTime(input, qId);
    if (time > 0) {
      total += time;
      count++;
    }
  }
  return count > 0 ? total / count : 15; // Default 15s if no data
}

function detectHesitationSpikes(
  input: CareerAssessmentInput,
  averageTime: number
): HesitationSpike[] {
  const spikes: HesitationSpike[] = [];
  const threshold = Math.max(20, averageTime * 1.75);

  for (const qId of ALL_QUESTION_IDS) {
    const time = getResponseTime(input, qId);
    if (time >= threshold) {
      let trigger = 'General hesitation';
      if (['Q04', 'Q27'].includes(qId)) trigger = 'Family & Social Pressure';
      else if (qId === 'Q21') trigger = 'Financial Survival Anxiety';
      else if (qId === 'Q25') trigger = 'Core Fear / Self-Doubt';
      else if (qId === 'Q16') trigger = 'Past Failure / Trauma Recall';

      spikes.push({
        questionId: qId,
        seconds: time,
        ratioToAverage: Number((time / averageTime).toFixed(2)),
        psychologicalTrigger: trigger
      });
    }
  }
  return spikes;
}

function detectPassiveOrFearMarkers(input: CareerAssessmentInput): string[] {
  const markers: string[] = [];
  const q25Text = getTextAnswer(input, 'Q25').toLowerCase();
  const q27Text = getTextAnswer(input, 'Q27').toLowerCase();
  const q16Text = getTextAnswer(input, 'Q16').toLowerCase();

  const fearKeywords = ['dar', 'fear', 'scared', 'afraid', 'worried', 'pareshan', 'ghabrahat', 'anxiety'];
  const passiveKeywords = ['passive', 'wait', 'intezar', 'depend', 'mujhe nahi pata', 'kuch nahi', 'nothing', 'shayad'];

  for (const kw of fearKeywords) {
    if (q25Text.includes(kw) || q27Text.includes(kw) || q16Text.includes(kw)) {
      markers.push(`Fear signal detected: "${kw}"`);
      break;
    }
  }
  for (const kw of passiveKeywords) {
    if (q25Text.includes(kw) || q27Text.includes(kw) || q16Text.includes(kw)) {
      markers.push(`Passive language detected: "${kw}"`);
      break;
    }
  }
  return markers;
}

// ============================================================================
// META-PROGRAMS COMPUTATION
// ============================================================================

function computeMetaPrograms(input: CareerAssessmentInput): MetaPrograms {
  // Motivation Direction: Towards (Q03) vs Away-From (Q21, Q25)
  const q03 = getMCQAnswer(input, 'Q03');
  const q21 = getMCQAnswer(input, 'Q21');
  const q25Text = getTextAnswer(input, 'Q25').toLowerCase();

  let motivationDirection: MotivationDirection = 'Balanced';
  if (q03 === 'A' || q03 === 'B') motivationDirection = 'Towards_Vision';
  else if (q21 === 'A' || q25Text.includes('dar') || q25Text.includes('fear') || q25Text.includes('worried')) {
    motivationDirection = 'Away_From_Urgency';
  }

  // Reference Frame: Internal (Q04, Q15) vs External
  const q04 = getMCQAnswer(input, 'Q04');
  const q15 = getMCQAnswer(input, 'Q15');
  let referenceFrame: ReferenceFrame = 'Balanced';
  if (q04 === 'A' || q15 === 'A') referenceFrame = 'Internal_Self_Driven';
  else if (q04 === 'B' || q04 === 'C' || q15 === 'B' || q15 === 'C') referenceFrame = 'External_Validation_Needed';

  // Chunk Size: Big Picture (Q05, Q17) vs Details
  const q05 = getMCQAnswer(input, 'Q05');
  const q17 = getMCQAnswer(input, 'Q17');
  let chunkSize: ChunkSize = 'Balanced';
  if (q05 === 'A' || q05 === 'D' || q17 === 'A') chunkSize = 'Big_Picture_Global';
  else if (q05 === 'B' || q05 === 'C' || q17 === 'B' || q17 === 'C') chunkSize = 'Detail_Analytical';

  // Decision Style: Options (Q07, Q13) vs Procedures
  const q07 = getMCQAnswer(input, 'Q07');
  const q13 = getMCQAnswer(input, 'Q13');
  let decisionStyle: DecisionStyle = 'Balanced';
  if (q07 === 'B' || q07 === 'C' || q13 === 'B') decisionStyle = 'Options_Explorer';
  else if (q07 === 'A' || q13 === 'A' || q13 === 'D') decisionStyle = 'Procedures_Follower';

  return { motivationDirection, referenceFrame, chunkSize, decisionStyle };
}

// ============================================================================
// VAK SENSORY CHANNEL SCORING
// ============================================================================

function computeVAKSensoryChannel(input: CareerAssessmentInput): VAKSensoryChannel {
  const scores = { visual: 0, auditoryVerbal: 0, kinestheticPractical: 0 };

  for (const [qId, weights] of Object.entries(VAK_WEIGHTS)) {
    const option = getMCQAnswer(input, qId as QuestionId);
    if (option && weights[option]) {
      const w = weights[option];
      if (w.visual) scores.visual += w.visual;
      if (w.auditoryVerbal) scores.auditoryVerbal += w.auditoryVerbal;
      if (w.kinestheticPractical) scores.kinestheticPractical += w.kinestheticPractical;
    }
  }

  // Determine primary
  let primary: VAKPrimaryChannel = 'Visual';
  if (scores.auditoryVerbal > scores.visual && scores.auditoryVerbal > scores.kinestheticPractical) {
    primary = 'Auditory_Verbal';
  } else if (scores.kinestheticPractical > scores.visual && scores.kinestheticPractical > scores.auditoryVerbal) {
    primary = 'Kinesthetic_Practical';
  }

  return { primary, scores };
}

// ============================================================================
// RIASEC PROFILE SCORING
// ============================================================================

function computeRIASECProfile(input: CareerAssessmentInput): RIASECProfile {
  const scores = { Investigative: 0, Artistic: 0, Social: 0, Enterprising: 0, Conventional: 0 };

  for (const [qId, weights] of Object.entries(RIASEC_WEIGHTS)) {
    const option = getMCQAnswer(input, qId as QuestionId);
    if (option && weights[option]) {
      const w = weights[option];
      // Handle the weight object properly
      if ('Investigative' in w) scores.Investigative += w.Investigative || 0;
      if ('Artistic' in w) scores.Artistic += w.Artistic || 0;
      if ('Social' in w) scores.Social += w.Social || 0;
      if ('Enterprising' in w) scores.Enterprising += w.Enterprising || 0;
      if ('Conventional' in w) scores.Conventional += w.Conventional || 0;
    }
  }

  // Normalize to 0-100 (max possible ~120)
  const maxScore = Math.max(...Object.values(scores));
  const normalized: RIASECProfile['scores'] = {
    Investigative: Math.round((scores.Investigative / Math.max(maxScore, 1)) * 100),
    Artistic: Math.round((scores.Artistic / Math.max(maxScore, 1)) * 100),
    Social: Math.round((scores.Social / Math.max(maxScore, 1)) * 100),
    Enterprising: Math.round((scores.Enterprising / Math.max(maxScore, 1)) * 100),
    Conventional: Math.round((scores.Conventional / Math.max(maxScore, 1)) * 100)
  };

  // Top 2 codes
  const sorted = Object.entries(normalized).sort((a, b) => b[1] - a[1]);
  const topTwoCode = sorted.slice(0, 2).map(([k]) => k[0]).join('');

  // Mapped archetypes
  const archetypeMap: Record<string, string[]> = {
    'EI': ['Strategic Entrepreneur', 'Tech Founder', 'Growth Hacker'],
    'ES': ['People-First Leader', 'Sales Director', 'Community Builder'],
    'EC': ['Operations Leader', 'Project Manager', 'Business Analyst'],
    'EA': ['Creative Entrepreneur', 'Brand Builder', 'Content Creator'],
    'IE': ['Technical Founder', 'R&D Lead', 'Product Manager'],
    'IS': ['Research Scientist', 'UX Researcher', 'Data Analyst'],
    'IC': ['Systems Architect', 'QA Lead', 'DevOps Engineer'],
    'IA': ['Creative Technologist', 'Game Designer', 'AR/VR Developer'],
    'SE': ['Social Entrepreneur', 'Sales Trainer', 'Customer Success Lead'],
    'SI': ['Counselor', 'Teacher', 'Therapist'],
    'SC': ['HR Manager', 'Admin Lead', 'Compliance Officer'],
    'SA': ['Art Therapist', 'Creative Coach', 'Community Arts Director'],
    'CE': ['Business Analyst', 'Project Coordinator', 'Operations Manager'],
    'CI': ['Data Scientist', 'Research Analyst', 'Lab Manager'],
    'CS': ['HR Specialist', 'Training Coordinator', 'Admin Manager'],
    'CA': ['UX Writer', 'Technical Writer', 'Content Strategist'],
    'AE': ['Creative Director', 'Brand Strategist', 'Marketing Creative'],
    'AI': ['Design Researcher', 'Creative Technologist', 'Innovation Designer'],
    'AS': ['Art Teacher', 'Community Artist', 'Creative Facilitator'],
    'AC': ['Production Designer', 'Creative Operations', 'Design Systems Manager']
  };

  const mappedArchetypes = archetypeMap[topTwoCode] || ['Multi-Potentialite', 'Generalist', 'Explorer'];

  return { scores: normalized, topTwoCode, mappedArchetypes };
}

// ============================================================================
// BIG FIVE & GRIT SCORING
// ============================================================================

function computeBigFiveAndGrit(input: CareerAssessmentInput): BigFiveAndGrit {
  // Openness: Q02-B (Artistic), Q07-B (Options explorer)
  let opennessScore = 0;
  if (getMCQAnswer(input, 'Q02') === 'B') opennessScore += 50;
  if (getMCQAnswer(input, 'Q07') === 'B') opennessScore += 30;
  if (getMCQAnswer(input, 'Q09') === 'A') opennessScore += 20;

  // Conscientiousness: Q13-A (Procedures/Discipline), Q17-A (Big picture but structured)
  let conscientiousnessScore = 0;
  if (getMCQAnswer(input, 'Q13') === 'A') conscientiousnessScore += 60;
  if (getMCQAnswer(input, 'Q17') === 'A') conscientiousnessScore += 20;
  if (getMCQAnswer(input, 'Q07') === 'A') conscientiousnessScore += 20;

  // Extraversion: Q07-C (Social/Enterprising), Q09-B (Social)
  let extraversionScore = 0;
  if (getMCQAnswer(input, 'Q07') === 'C') extraversionScore += 50;
  if (getMCQAnswer(input, 'Q09') === 'B') extraversionScore += 30;
  if (getMCQAnswer(input, 'Q18') === 'C') extraversionScore += 20;

  // Emotional Stability: Q14, Q15, Q16
  let emotionalStabilityScore = 0;
  const q14 = getMCQAnswer(input, 'Q14');
  const q15 = getMCQAnswer(input, 'Q15');
  if (q14 === 'A') emotionalStabilityScore += 40;
  else if (q14 === 'B') emotionalStabilityScore += 20;
  if (q15 === 'A') emotionalStabilityScore += 30;
  else if (q15 === 'B') emotionalStabilityScore += 15;
  // Q16 text analysis
  const q16Text = getTextAnswer(input, 'Q16').toLowerCase();
  if (q16Text.length > 50 && !q16Text.includes('panic') && !q16Text.includes('freeze')) {
    emotionalStabilityScore += 30;
  }

  // Grit & Recovery: Q14, Q15, Q16 combined
  let gritScore = 0;
  if (q14 === 'A') gritScore += 40;
  if (q15 === 'A') gritScore += 30;
  if (q16Text.length > 30 && (q16Text.includes('learn') || q16Text.includes('improve') || q16Text.includes('try again') || q16Text.includes('seek help'))) {
    gritScore += 30;
  }

  function level(score: number): BigFiveLevel {
    if (score >= 70) return 'High';
    if (score >= 40) return 'Moderate';
    return 'Low';
  }

  const needsFourteenDayMicroWins = level(gritScore) === 'Low' || level(emotionalStabilityScore) === 'Low';

  return {
    openness: level(opennessScore),
    conscientiousness: level(conscientiousnessScore),
    extraversion: level(extraversionScore),
    emotionalStability: level(emotionalStabilityScore),
    gritAndRecovery: level(gritScore),
    needsFourteenDayMicroWins
  };
}

// ============================================================================
// CONSISTENCY AUDIT (MCQ vs Open-Ended)
// ============================================================================

function computeConsistencyAudit(input: CareerAssessmentInput): ConsistencyAudit {
  const flags: ConsistencyFlag[] = [];
  let contradictionsFound = false;

  // Check Q13-A (High Discipline claim) vs Q08, Q16, Q20
  const q13 = getMCQAnswer(input, 'Q13');
  if (q13 === 'A') {
    const q08Text = getTextAnswer(input, 'Q08');
    const q16Text = getTextAnswer(input, 'Q16');
    const q20Text = getTextAnswer(input, 'Q20');

    const evidence = [q08Text, q16Text, q20Text].filter(t => t.length > 0).join(' | ');
    const evidenceLower = evidence.toLowerCase();

    // Check for POSITIVE discipline indicators (not negated)
    const positiveIndicators = [
      /(?:^|\s)complete[sd]?(?:\s|$)/,
      /(?:^|\s)finish(?:ed|es|ing)?(?:\s|$)/,
      /(?:^|\s)consistent(?:ly)?(?:\s|$)/,
      /(?:^|\s)daily(?:\s|$)/,
      /(?:^|\s)routine(?:\s|$)/,
      /(?:^|\s)habit(?:\s|$)/,
      /(?:^|\s)disciplin(?:e|ed)(?:\s|$)/,
      /(?:^|\s)commit(?:ted|ment)?(?:\s|$)/,
      /(?:^|\s)follow.?through(?:\s|$)/,
      /(?:^|\s)stick.?to(?:\s|$)/
    ];

    // Check for NEGATIVE discipline indicators (negated positives)
    const negativeIndicators = [
      /never\s+(?:complete|finish|consistent)/,
      /not\s+(?:complete|finish|consistent)/,
      /didn'?t\s+(?:complete|finish)/,
      /couldn'?t\s+(?:complete|finish)/,
      /failed\s+to\s+(?:complete|finish)/,
      /quit|give.?up|abandon/,
      /procrastinat/,
      /inconsistent/,
      /no\s+(?:routine|habit|discipline)/
    ];

    const hasPositiveEvidence = positiveIndicators.some(regex => regex.test(evidenceLower));
    const hasNegativeEvidence = negativeIndicators.some(regex => regex.test(evidenceLower));

    // Has concrete evidence only if positive indicators exist AND no strong negative indicators
    const hasConcreteEvidence = evidence.length > 50 && hasPositiveEvidence && !hasNegativeEvidence;

    if (!hasConcreteEvidence) {
      contradictionsFound = true;
      flags.push({
        rule: 'Discipline Consistency Check',
        mcqClaim: 'Q13=A claims High Discipline / Follows Procedures',
        openEndedEvidence: evidence || 'No concrete examples provided in Q08, Q16, Q20',
        coachingDirective: 'Discipline is built through small daily wins, not declarations. Start with 14-day micro-commitments.'
      });
    }
  }

  // Check Q14-A (Calm Under Pressure claim) vs Q16, Q25
  const q14 = getMCQAnswer(input, 'Q14');
  if (q14 === 'A') {
    const q16Text = getTextAnswer(input, 'Q16');
    const q25Text = getTextAnswer(input, 'Q25');

    const evidence = [q16Text, q25Text].filter(t => t.length > 0).join(' | ');
    const showsPanic = evidence.toLowerCase().includes('panic') ||
      evidence.toLowerCase().includes('freeze') ||
      evidence.toLowerCase().includes('blank') ||
      evidence.toLowerCase().includes('ghabrahat');

    if (showsPanic || evidence.length < 30) {
      contradictionsFound = true;
      flags.push({
        rule: 'Emotional Stability Consistency Check',
        mcqClaim: 'Q14=A claims Calm Under Pressure',
        openEndedEvidence: evidence || 'No pressure-handling examples in Q16, Q25',
        coachingDirective: 'True calm under pressure shows in how you describe past crises. Reflect on one real example.'
      });
    }
  }

  return { contradictionsFound, flags };
}

// ============================================================================
// HARD CONFLICT CONSTRAINTS (Rules A, B, C, D)
// ============================================================================

function computeHardConflictConstraints(input: CareerAssessmentInput): HardConflictConstraints {
  // Rule A: Low Discipline (Q13 = B or C)
  const q13 = getMCQAnswer(input, 'Q13');
  const ruleA_lowDiscipline = q13 === 'B' || q13 === 'C';

  // Rule B: Urgent Cash - Two Phase Required (Q21 = A)
  const q21 = getMCQAnswer(input, 'Q21');
  const ruleB_urgentCashTwoPhaseRequired = q21 === 'A';

  // Rule C: Mobile Only Filter (Q24 = B or C)
  const q24 = getMCQAnswer(input, 'Q24');
  const ruleC_mobileOnlyFilter = q24 === 'B' || q24 === 'C';

  // Rule D: Core Psychological Block (Q25, Q27)
  const q25Text = getTextAnswer(input, 'Q25');
  const q27Text = getTextAnswer(input, 'Q27');
  const sourceQuestions: QuestionId[] = [];
  let rawFearSignal = '';
  let requiredReframeAngle = '';

  if (q25Text.length > 10) {
    sourceQuestions.push('Q25');
    rawFearSignal += `Q25: ${q25Text} `;
  }
  if (q27Text.length > 10) {
    sourceQuestions.push('Q27');
    rawFearSignal += `Q27: ${q27Text} `;
  }

  if (rawFearSignal.toLowerCase().includes('fail') || rawFearSignal.toLowerCase().includes('not good enough')) {
    requiredReframeAngle = 'Failure is data, not identity. Each attempt teaches the next move.';
  } else if (rawFearSignal.toLowerCase().includes('money') || rawFearSignal.toLowerCase().includes('financial') || rawFearSignal.toLowerCase().includes('paisa')) {
    requiredReframeAngle = 'Money follows value creation. Focus on one skill that solves a paid problem today.';
  } else if (rawFearSignal.toLowerCase().includes('family') || rawFearSignal.toLowerCase().includes('parents') || rawFearSignal.toLowerCase().includes('spouse')) {
    requiredReframeAngle = 'Family respects results. Show them a 30-day win, not a 3-year plan.';
  } else if (rawFearSignal.toLowerCase().includes('age') || rawFearSignal.toLowerCase().includes('late') || rawFearSignal.toLowerCase().includes('old')) {
    requiredReframeAngle = 'People start at 40, 50, 60. The best time was yesterday. Second best is now.';
  } else {
    requiredReframeAngle = 'Name the fear. Shrink it to a 48-hour micro-step. Action dissolves anxiety.';
  }

  // Blocked career categories based on rules
  const blockedCareerCategories: string[] = [];
  if (ruleA_lowDiscipline) {
    blockedCareerCategories.push('Solo Unstructured Freelancing', 'Self-Directed Research', 'Independent Content Creation without Deadlines');
  }
  if (ruleB_urgentCashTwoPhaseRequired) {
    blockedCareerCategories.push('Long Academic Degrees (2+ years)', 'Unpaid Internships', 'Speculative Startups without Revenue Model');
  }
  if (ruleC_mobileOnlyFilter) {
    blockedCareerCategories.push('Heavy PC Software Development', '3D Modeling/Animation', 'Video Editing (Premiere/After Effects)', 'Data Science (Heavy Compute)', 'Game Development (Unity/Unreal)');
  }

  return {
    ruleA_lowDiscipline,
    ruleB_urgentCashTwoPhaseRequired,
    ruleC_mobileOnlyFilter,
    ruleD_corePsychologicalBlock: {
      sourceQuestions,
      rawFearSignal: rawFearSignal.trim() || 'No explicit fear signal in Q25/Q27',
      requiredReframeAngle
    },
    blockedCareerCategories
  };
}

// ============================================================================
// PAKISTANI PERSONA, TONE & CONVERSION TRIGGER
// ============================================================================

function computePakistaniToneAndConversion(
  input: CareerAssessmentInput,
  dossier: Partial<DeterministicPsychometricDossier>
): PakistaniToneAndConversion {
  const q01 = getMCQAnswer(input, 'Q01');
  const q24 = getMCQAnswer(input, 'Q24');
  const q27Text = getTextAnswer(input, 'Q27').toLowerCase();
  const q21 = getMCQAnswer(input, 'Q21');

  let personaSegment: PersonaSegment = 'Unemployed_Confused_Youth';

  // Persona classification
  if (q21 === 'A' || q27Text.includes('earn') || q27Text.includes('kamai') || q27Text.includes('paisa') || q27Text.includes('support')) {
    personaSegment = 'Financially_Pressured_Breadwinner';
  } else if (q24 === 'B' || q24 === 'C' || q27Text.includes('home') || q27Text.includes('ghar') || q27Text.includes('family') || q27Text.includes('mobility')) {
    personaSegment = 'Homemaker_Mobility_Restricted';
  } else if (q01 === 'A' || q27Text.includes('build') || q27Text.includes('scale') || q27Text.includes('business') || q27Text.includes('entrepreneur')) {
    personaSegment = 'Ambitious_Builder';
  }

  // Find tone mapping
  const foundMapping = PERSONA_TONE_MAPPINGS.find(m => m.persona === personaSegment);
  const toneMapping = foundMapping ?? PERSONA_TONE_MAPPINGS[0]!;

  // Conversion trigger
  let conversionTrigger: ConversionTrigger = 'Aspiration_Freedom';
  if (q21 === 'A' || q27Text.includes('fear') || q27Text.includes('dar') || q27Text.includes('worried')) {
    conversionTrigger = 'Loss_Aversion_Urgency';
  }

  return {
    personaSegment,
    toneDirective: toneMapping.toneDirective,
    conversionTrigger
  };
}

// ============================================================================
// SMART LEARNING PRE-MATCH
// ============================================================================

function computeSmartLearningPreMatch(
  input: CareerAssessmentInput,
  dossier: DeterministicPsychometricDossier
): SmartLearningPreMatch {
  const q23 = getMCQAnswer(input, 'Q23');
  const recommendationType: RecommendationType = (q23 === 'B' || q23 === 'C') ? 'Full_Deal' : 'Single_Individual_Course';

  const { primary, secondary } = selectBestDeals(dossier);

  // IKIGAI missing piece based on top RIASEC vs current activity
  const topCode = dossier.riasecProfile.topTwoCode[0];
  const ikigaiMap: Record<string, string> = {
    'I': 'Paid Application of Your Analytical Skills (Monetize Your Curiosity)',
    'A': 'Structured Creative Income (Art + Business Systems)',
    'S': 'Scalable Helping (Coaching/Consulting/Teaching Products)',
    'E': 'Owned Revenue Channels (Products/Services You Control)',
    'C': 'Systematized Expertise (Frameworks/Templates/Processes)'
  };

  // Kolb dropout risk & fix
  const vakPrimary = dossier.vakSensoryChannel.primary;
  const kolbMap: Record<VAKPrimaryChannel, string> = {
    'Visual': 'Risk: Over-planning, under-doing. Fix: Ship one visual artifact daily (post, design, diagram).',
    'Auditory_Verbal': 'Risk: Endless talking/research, no execution. Fix: Record one 2-min action video daily.',
    'Kinesthetic_Practical': 'Risk: Perfectionist practice, no launch. Fix: Launch ugly v1 in 48h, iterate live.'
  };

  return {
    recommendationType,
    primaryDealId: primary.dealId,
    primaryDealName: primary.dealName,
    recommendedCourses: primary.recommendedCourses,
    secondaryDealName: secondary?.dealName || 'None',
    ikigaiMissingPiece: topCode && ikigaiMap[topCode] ? ikigaiMap[topCode] : 'Integration of Passion, Skill, Market Need & Income',
    kolbDropOffRiskAndFix: kolbMap[vakPrimary]
  };
}

// ============================================================================
// MAIN ENGINE FUNCTION
// ============================================================================

export function analyzeCareerAssessment(input: CareerAssessmentInput): DeterministicPsychometricDossier {
  // Validate input
  if (!input.sessionId || !input.userName) {
    throw new Error('Invalid input: sessionId and userName are required');
  }

  // Step 1: Language Detection
  const detectedLanguage = detectLanguage(input);

  // Step 2: Meta-Programs
  const metaPrograms = computeMetaPrograms(input);

  // Step 3: VAK Sensory Channel
  const vakSensoryChannel = computeVAKSensoryChannel(input);

  // Step 4: RIASEC Profile
  const riasecProfile = computeRIASECProfile(input);

  // Step 5: Big Five & Grit
  const bigFiveAndGrit = computeBigFiveAndGrit(input);

  // Step 6: Behavioral Telemetry
  const averageResponseSeconds = calculateAverageResponseTime(input);
  const hesitationSpikes = detectHesitationSpikes(input, averageResponseSeconds);
  const passiveOrFearMarkersDetected = detectPassiveOrFearMarkers(input);
  const behavioralTelemetry: BehavioralTelemetry = {
    averageResponseSeconds: Number(averageResponseSeconds.toFixed(1)),
    hesitationSpikes,
    passiveOrFearMarkersDetected
  };

  // Step 7: Consistency Audit
  const consistencyAudit = computeConsistencyAudit(input);

  // Step 8: Hard Conflict Constraints
  const hardConflictConstraints = computeHardConflictConstraints(input);

  // Build partial dossier for tone computation
  const partialDossier: Partial<DeterministicPsychometricDossier> = {
    riasecProfile,
    vakSensoryChannel,
    hardConflictConstraints,
    bigFiveAndGrit
  };

  // Step 9: Pakistani Tone & Conversion
  const pakistaniToneAndConversion = computePakistaniToneAndConversion(input, partialDossier);

  // Step 10: Smart Learning Pre-Match (needs full dossier)
  const fullDossierSoFar: DeterministicPsychometricDossier = {
    metaPrograms,
    vakSensoryChannel,
    riasecProfile,
    bigFiveAndGrit,
    behavioralTelemetry,
    consistencyAudit,
    hardConflictConstraints,
    pakistaniToneAndConversion,
    smartLearningPreMatch: {} as SmartLearningPreMatch // placeholder
  };

  const smartLearningPreMatch = computeSmartLearningPreMatch(input, fullDossierSoFar);

  // Return complete dossier
  return {
    metaPrograms,
    vakSensoryChannel,
    riasecProfile,
    bigFiveAndGrit,
    behavioralTelemetry,
    consistencyAudit,
    hardConflictConstraints,
    pakistaniToneAndConversion,
    smartLearningPreMatch
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

export { analyzeCareerAssessment as default };