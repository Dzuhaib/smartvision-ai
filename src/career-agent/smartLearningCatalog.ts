/**
 * Smart Vision Career Agent - Approved Smart Learning 8-Deal Catalog & Pakistani Market Bridge
 * Step 1: Static Data Constants for Deterministic Engine
 */

import type {
  DeterministicPsychometricDossier,
  PakistaniToneAndConversion,
  VAKPrimaryChannel,
} from './careerSchema';

// ============================================================================
// SECTION 1: 8 APPROVED SMART LEARNING DEALS
// ============================================================================

export type DealId =
  | 'DIGITAL_GROWTH'
  | 'CREATIVE_MEDIA'
  | 'AI_AUTOMATION'
  | 'WEB_ECOMMERCE'
  | 'SALES_NLP'
  | 'PERSONAL_BRAND'
  | 'DIGITAL_INCOME'
  | 'FREELANCING_LAUNCH';

export interface DealMetadata {
  id: DealId;
  name: string;
  courses: readonly string[];
  targetRiasecCodes: readonly string[];
  targetVakChannels: readonly VAKPrimaryChannel[];
  mobileFriendly: boolean;
  mobileFriendlyCourses: readonly string[];
  fastMonetizationCourses: readonly string[];
}

export const SMART_LEARNING_DEALS: readonly DealMetadata[] = [
  {
    id: 'DIGITAL_GROWTH',
    name: 'Digital Business Growth Deal',
    courses: [
      'Digital Marketing',
      'Social Media Marketing',
      'Facebook & Instagram Ads',
      'Business Strategy',
      'Marketing Psychology',
      'Sales & Conversion Strategy',
      'Branding & Positioning'
    ] as const,
    targetRiasecCodes: ['E', 'S', 'C'] as const,
    targetVakChannels: ['Visual', 'Auditory_Verbal'] as const,
    mobileFriendly: true,
    mobileFriendlyCourses: [
      'Digital Marketing',
      'Social Media Marketing',
      'Facebook & Instagram Ads',
      'Marketing Psychology',
      'Sales & Conversion Strategy',
      'Branding & Positioning'
    ] as const,
    fastMonetizationCourses: [
      'Facebook & Instagram Ads',
      'Social Media Marketing',
      'Sales & Conversion Strategy'
    ] as const
  },
  {
    id: 'CREATIVE_MEDIA',
    name: 'Creative Media & Visual Production Deal',
    courses: [
      'Graphic Designing',
      'Professional Video Editing',
      'Social Media Content Creation',
      'Creative Branding',
      'AI Image & Video Tools',
      'Visual Communication',
      'Content Production'
    ] as const,
    targetRiasecCodes: ['A', 'E', 'S'] as const,
    targetVakChannels: ['Visual', 'Kinesthetic_Practical'] as const,
    mobileFriendly: true,
    mobileFriendlyCourses: [
      'Social Media Content Creation',
      'AI Image & Video Tools',
      'Visual Communication',
      'Content Production'
    ] as const,
    fastMonetizationCourses: [
      'Social Media Content Creation',
      'AI Image & Video Tools',
      'Graphic Designing'
    ] as const
  },
  {
    id: 'AI_AUTOMATION',
    name: 'AI Automation & Smart Systems Deal',
    courses: [
      'Artificial Intelligence Fundamentals',
      'AI Tools & Productivity',
      'AI Agents Development',
      'Business Process Automation',
      'Marketing & Sales Automation',
      'Workflow Automation',
      'System Building'
    ] as const,
    targetRiasecCodes: ['I', 'C', 'E'] as const,
    targetVakChannels: ['Visual', 'Auditory_Verbal', 'Kinesthetic_Practical'] as const,
    mobileFriendly: true,
    mobileFriendlyCourses: [
      'AI Tools & Productivity',
      'Marketing & Sales Automation',
      'Workflow Automation',
      'Business Process Automation'
    ] as const,
    fastMonetizationCourses: [
      'AI Tools & Productivity',
      'Marketing & Sales Automation',
      'Workflow Automation'
    ] as const
  },
  {
    id: 'WEB_ECOMMERCE',
    name: 'Web & E-Commerce Business Launch Deal',
    courses: [
      'Web Development',
      'Website Designing',
      'WordPress / CMS',
      'E-Commerce Development',
      'Dropshipping',
      'Online Store Management',
      'Digital Product & Business Setup'
    ] as const,
    targetRiasecCodes: ['C', 'E', 'I'] as const,
    targetVakChannels: ['Visual', 'Kinesthetic_Practical'] as const,
    mobileFriendly: false,
    mobileFriendlyCourses: [
      'WordPress / CMS',
      'E-Commerce Development',
      'Online Store Management',
      'Digital Product & Business Setup'
    ] as const,
    fastMonetizationCourses: [
      'Dropshipping',
      'E-Commerce Development',
      'Online Store Management'
    ] as const
  },
  {
    id: 'SALES_NLP',
    name: 'Sales Psychology & Business Communication Deal',
    courses: [
      'Sales Psychology',
      'NLP & Human Behavior',
      'Business Communication',
      'Negotiation Skills',
      'Customer Handling',
      'Public Speaking',
      'Spoken English'
    ] as const,
    targetRiasecCodes: ['E', 'S', 'C'] as const,
    targetVakChannels: ['Auditory_Verbal', 'Kinesthetic_Practical'] as const,
    mobileFriendly: true,
    mobileFriendlyCourses: [
      'Sales Psychology',
      'NLP & Human Behavior',
      'Business Communication',
      'Negotiation Skills',
      'Customer Handling',
      'Public Speaking',
      'Spoken English'
    ] as const,
    fastMonetizationCourses: [
      'Sales Psychology',
      'Negotiation Skills',
      'Customer Handling',
      'Public Speaking'
    ] as const
  },
  {
    id: 'PERSONAL_BRAND',
    name: 'Personal Brand & Digital Influence Deal',
    courses: [
      'Personal Branding',
      'Social Media Management',
      'Content Strategy',
      'YouTube Automation',
      'Video Content Creation',
      'Public Speaking',
      'Digital Influence & Networking'
    ] as const,
    targetRiasecCodes: ['A', 'E', 'S'] as const,
    targetVakChannels: ['Visual', 'Auditory_Verbal'] as const,
    mobileFriendly: true,
    mobileFriendlyCourses: [
      'Personal Branding',
      'Social Media Management',
      'Content Strategy',
      'YouTube Automation',
      'Video Content Creation',
      'Public Speaking',
      'Digital Influence & Networking'
    ] as const,
    fastMonetizationCourses: [
      'YouTube Automation',
      'Social Media Management',
      'Personal Branding',
      'Video Content Creation'
    ] as const
  },
  {
    id: 'DIGITAL_INCOME',
    name: 'Digital Income & Online Marketing Deal',
    courses: [
      'Search Engine Optimization (SEO)',
      'Affiliate Marketing',
      'YouTube Automation',
      'Content Marketing',
      'Blogging',
      'Digital Marketing',
      'Online Audience Development'
    ] as const,
    targetRiasecCodes: ['I', 'E', 'A'] as const,
    targetVakChannels: ['Visual', 'Auditory_Verbal'] as const,
    mobileFriendly: true,
    mobileFriendlyCourses: [
      'Affiliate Marketing',
      'YouTube Automation',
      'Content Marketing',
      'Blogging',
      'Digital Marketing',
      'Online Audience Development'
    ] as const,
    fastMonetizationCourses: [
      'Affiliate Marketing',
      'YouTube Automation',
      'Content Marketing',
      'Digital Marketing'
    ] as const
  },
  {
    id: 'FREELANCING_LAUNCH',
    name: 'Freelancing & Professional Career Launch Deal',
    courses: [
      'Freelancing Fundamentals',
      'Skill Development & Packaging',
      'Client Hunting',
      'Proposal Writing',
      'Portfolio Development',
      'Client Communication',
      'Professional Networking',
      'Personal Branding'
    ] as const,
    targetRiasecCodes: ['E', 'C', 'S'] as const,
    targetVakChannels: ['Auditory_Verbal', 'Kinesthetic_Practical'] as const,
    mobileFriendly: true,
    mobileFriendlyCourses: [
      'Freelancing Fundamentals',
      'Skill Development & Packaging',
      'Client Hunting',
      'Proposal Writing',
      'Portfolio Development',
      'Client Communication',
      'Professional Networking',
      'Personal Branding'
    ] as const,
    fastMonetizationCourses: [
      'Freelancing Fundamentals',
      'Client Hunting',
      'Proposal Writing',
      'Client Communication'
    ] as const
  }
] as const;

// ============================================================================
// SECTION 2: PAKISTANI MARKET & RESOURCE BRIDGE RULES
// ============================================================================

export interface PakistaniMarketBridgeRule {
  condition: string;
  primaryDealId: DealId;
  secondaryDealId: DealId | 'None';
  reasoning: string;
  mobileFriendlyOnly: boolean;
  urgentIncome: boolean;
}

export const PAKISTANI_MARKET_BRIDGE_RULES: readonly PakistaniMarketBridgeRule[] = [
  {
    condition: 'Investigative/High + Urgent Cash (Q21=A) + Medical/Health Interest',
    primaryDealId: 'AI_AUTOMATION',
    secondaryDealId: 'DIGITAL_INCOME',
    reasoning: 'AI/Automation skills for medical tech + digital income streams for urgent cash',
    mobileFriendlyOnly: false,
    urgentIncome: true
  },
  {
    condition: 'Enterprising/High + Urgent Cash (Q21=A) + Legal/Business Interest',
    primaryDealId: 'SALES_NLP',
    secondaryDealId: 'DIGITAL_GROWTH',
    reasoning: 'Sales/NLP for immediate client revenue + Digital Growth for scaling',
    mobileFriendlyOnly: false,
    urgentIncome: true
  },
  {
    condition: 'Investigative/High + Mobile Only (Q24=B/C) + Tech/Logical',
    primaryDealId: 'AI_AUTOMATION',
    secondaryDealId: 'DIGITAL_INCOME',
    reasoning: 'AI tools & automation mobile-friendly + digital marketing mobile courses',
    mobileFriendlyOnly: true,
    urgentIncome: false
  },
  {
    condition: 'Artistic/High + Low Discipline (Q13=B/C) + Creative Interest',
    primaryDealId: 'CREATIVE_MEDIA',
    secondaryDealId: 'PERSONAL_BRAND',
    reasoning: 'Visual/creative work with structured portfolio + personal brand for accountability',
    mobileFriendlyOnly: false,
    urgentIncome: false
  },
  {
    condition: 'Social/High + Homemaker/Mobility Restricted + Urgent Cash',
    primaryDealId: 'SALES_NLP',
    secondaryDealId: 'PERSONAL_BRAND',
    reasoning: 'Sales/communication skills mobile-friendly + personal brand building from home',
    mobileFriendlyOnly: true,
    urgentIncome: true
  },
  {
    condition: 'Conventional/High + Structure Needed + Freelancing Goal',
    primaryDealId: 'FREELANCING_LAUNCH',
    secondaryDealId: 'DIGITAL_GROWTH',
    reasoning: 'Structured freelancing path with mentorship + digital skills for marketability',
    mobileFriendlyOnly: false,
    urgentIncome: false
  },
  {
    condition: 'Enterprising/High + Ambitious Builder + Full Time Available',
    primaryDealId: 'DIGITAL_GROWTH',
    secondaryDealId: 'WEB_ECOMMERCE',
    reasoning: 'Business growth strategy + web/ecom for scalable digital business',
    mobileFriendlyOnly: false,
    urgentIncome: false
  },
  {
    condition: 'Investigative/High + Analytical + Passive Income Goal',
    primaryDealId: 'DIGITAL_INCOME',
    secondaryDealId: 'AI_AUTOMATION',
    reasoning: 'SEO/Affiliate/Content for passive streams + AI for automation leverage',
    mobileFriendlyOnly: false,
    urgentIncome: false
  }
] as const;

// ============================================================================
// SECTION 3: INSTITUTE METADATA & ETHICAL GUARDRAILS
// ============================================================================

export interface InstituteMetadata {
  name: string;
  physicalCounselingCampus: string;
  sevenEarningChannels: readonly string[];
  ethicalGuardrails: {
    noInventedPrices: boolean;
    noInventedDurations: boolean;
    noFalseGuarantees: boolean;
    realisticTimelinesOnly: boolean;
    transparencyRequired: boolean;
  };
}

export const INSTITUTE_METADATA: InstituteMetadata = {
  name: 'Smart Learning Institute',
  physicalCounselingCampus: 'Wah Cantt, Barrier No. 3, Ahmad Nagar Stop',
  sevenEarningChannels: [
    '1. International Freelancing (Fiverr / Upwork)',
    '2. LinkedIn Direct High-Ticket Clients',
    '3. Running Meta (Facebook/Instagram) Ads for daily local/global leads',
    '4. Starting your own Micro-Agency / Service Company',
    '5. Remote or Local Corporate Job',
    '6. Consulting & Project-Based Contracts',
    '7. Digital Assets / E-Commerce / Content Monetization'
  ] as const,
  ethicalGuardrails: {
    noInventedPrices: true,
    noInventedDurations: true,
    noFalseGuarantees: true,
    realisticTimelinesOnly: true,
    transparencyRequired: true
  }
} as const;

// ============================================================================
// SECTION 4: DEAL SCORING & MATCHING UTILITIES
// ============================================================================

export interface DealScore {
  dealId: DealId;
  dealName: string;
  score: number;
  matchedRiasec: number;
  matchedVak: number;
  mobileCompatibility: number;
  urgencyCompatibility: number;
  recommendedCourses: string[];
}

export function calculateDealScore(
  deal: DealMetadata,
  dossier: DeterministicPsychometricDossier
): DealScore {
  const { riasecProfile, vakSensoryChannel, hardConflictConstraints, pakistaniToneAndConversion, bigFiveAndGrit } = dossier;

  // RIASEC matching: score based on top 2 codes
  const topCodes = riasecProfile.topTwoCode.split('');
  let riasecScore = 0;
  for (const code of topCodes) {
    if (deal.targetRiasecCodes.includes(code)) {
      riasecScore += 25;
    }
  }

  // VAK matching
  let vakScore = 0;
  if (deal.targetVakChannels.includes(vakSensoryChannel.primary)) {
    vakScore = 30;
  } else if (deal.targetVakChannels.some(v => vakSensoryChannel.scores[v.toLowerCase() as keyof typeof vakSensoryChannel.scores] > 30)) {
    vakScore = 15;
  }

  // Mobile compatibility
  let mobileScore = 0;
  if (hardConflictConstraints.ruleC_mobileOnlyFilter) {
    mobileScore = deal.mobileFriendly ? 25 : -50;
  } else {
    mobileScore = deal.mobileFriendly ? 10 : 0;
  }

  // Urgency compatibility
  let urgencyScore = 0;
  if (hardConflictConstraints.ruleB_urgentCashTwoPhaseRequired) {
    urgencyScore = deal.fastMonetizationCourses.length > 0 ? 20 : -30;
  }

  // Persona & constraint combination bonuses (Pakistani Market Bridge alignment)
  let personaBonus = 0;
  const persona = pakistaniToneAndConversion.personaSegment;
  const isEnterprisingHigh = riasecProfile.scores.Enterprising >= 60;
  const isArtisticHigh = riasecProfile.scores.Artistic >= 60;
  const isSocialHigh = riasecProfile.scores.Social >= 60;
  const isInvestigativeHigh = riasecProfile.scores.Investigative >= 60;
  const isConventionalHigh = riasecProfile.scores.Conventional >= 60;
  const lowDiscipline = hardConflictConstraints.ruleA_lowDiscipline;
  const urgentCash = hardConflictConstraints.ruleB_urgentCashTwoPhaseRequired;
  const mobileOnly = hardConflictConstraints.ruleC_mobileOnlyFilter;

  // Financially Pressured Breadwinner: Enterprising + Urgent Cash + Mobile Only -> Sales/Digital deals
  if (persona === 'Financially_Pressured_Breadwinner' && isEnterprisingHigh && urgentCash && mobileOnly) {
    if (['SALES_NLP', 'DIGITAL_GROWTH', 'FREELANCING_LAUNCH', 'DIGITAL_INCOME'].includes(deal.id)) {
      personaBonus += 35;
    }
    // Penalize creative deals for this persona
    if (['CREATIVE_MEDIA', 'PERSONAL_BRAND'].includes(deal.id)) {
      personaBonus -= 20;
    }
  }

  // Homemaker Mobility Restricted: Social/Artistic + Mobile Only -> Sales/Personal Brand mobile deals
  if (persona === 'Homemaker_Mobility_Restricted' && mobileOnly && (isSocialHigh || isArtisticHigh)) {
    if (['SALES_NLP', 'PERSONAL_BRAND', 'CREATIVE_MEDIA'].includes(deal.id)) {
      personaBonus += 30;
    }
  }

  // Investigative + Urgent Cash -> AI Automation / Digital Income
  if (isInvestigativeHigh && urgentCash) {
    if (['AI_AUTOMATION', 'DIGITAL_INCOME'].includes(deal.id)) {
      personaBonus += 30;
    }
  }

  // Artistic + Low Discipline -> Creative Media with structure
  if (isArtisticHigh && lowDiscipline && !urgentCash) {
    if (['CREATIVE_MEDIA', 'PERSONAL_BRAND'].includes(deal.id)) {
      personaBonus += 25;
    }
  }

  // Enterprising + Ambitious Builder + Full Time -> Digital Growth / Web Ecommerce
  if (persona === 'Ambitious_Builder' && isEnterprisingHigh && !mobileOnly && !urgentCash) {
    if (['DIGITAL_GROWTH', 'WEB_ECOMMERCE'].includes(deal.id)) {
      personaBonus += 30;
    }
  }

  // Low Discipline penalty for unstructured deals
  if (lowDiscipline && deal.id === 'FREELANCING_LAUNCH') {
    // Actually freelancing launch is GOOD for low discipline (structured)
    personaBonus += 15;
  }
  if (lowDiscipline && ['WEB_ECOMMERCE', 'AI_AUTOMATION'].includes(deal.id)) {
    // These need more self-direction
    personaBonus -= 15;
  }

  const totalScore = riasecScore + vakScore + mobileScore + urgencyScore + personaBonus;

  // Determine recommended courses based on constraints
  let recommendedCourses: string[] = [...deal.courses];
  if (hardConflictConstraints.ruleC_mobileOnlyFilter) {
    recommendedCourses = [...deal.mobileFriendlyCourses];
  }
  if (hardConflictConstraints.ruleB_urgentCashTwoPhaseRequired) {
    // Prioritize fast monetization courses
    const fastCourses = deal.fastMonetizationCourses.filter(c =>
      hardConflictConstraints.ruleC_mobileOnlyFilter
        ? deal.mobileFriendlyCourses.includes(c)
        : true
    );
    recommendedCourses = [...fastCourses, ...recommendedCourses.filter(c => !fastCourses.includes(c))];
  }
  if (hardConflictConstraints.ruleA_lowDiscipline) {
    // Filter to structured, mentored courses
    recommendedCourses = recommendedCourses.filter(c =>
      ['Freelancing Fundamentals', 'Client Hunting', 'Proposal Writing', 'Portfolio Development',
       'Skill Development & Packaging', 'Client Communication', 'Professional Networking'].includes(c)
    );
  }

  return {
    dealId: deal.id,
    dealName: deal.name,
    score: totalScore,
    matchedRiasec: riasecScore,
    matchedVak: vakScore,
    mobileCompatibility: mobileScore,
    urgencyCompatibility: urgencyScore,
    recommendedCourses
  };
}

export function selectBestDeals(
  dossier: DeterministicPsychometricDossier
): { primary: DealScore; secondary: DealScore | null } {
  const scores = SMART_LEARNING_DEALS.map(deal => calculateDealScore(deal, dossier));
  scores.sort((a, b) => b.score - a.score);

  const primary = scores[0]!;
  const second = scores[1];
  const secondary = second && second.score > primary.score * 0.6 ? second : null;

  return { primary, secondary };
}

// ============================================================================
// SECTION 5: PERSONA & TONE MAPPING
// ============================================================================

export interface PersonaToneMapping {
  persona: PakistaniToneAndConversion['personaSegment'];
  toneDirective: string;
  conversionTrigger: PakistaniToneAndConversion['conversionTrigger'];
}

export const PERSONA_TONE_MAPPINGS: readonly PersonaToneMapping[] = [
  {
    persona: 'Unemployed_Confused_Youth',
    toneDirective: 'Empathetic big-brother/mentor tone. "Beta, tension na lo. Hum mil ke rasta nikalen ge." Focus on clarity, step-by-step, removing overwhelm.',
    conversionTrigger: 'Aspiration_Freedom'
  },
  {
    persona: 'Financially_Pressured_Breadwinner',
    toneDirective: 'Urgent, respectful, practical. "Waqt kam hai, action zaroori hai." Lead with fast ROI, daily cash flow, family responsibility honor.',
    conversionTrigger: 'Loss_Aversion_Urgency'
  },
  {
    persona: 'Homemaker_Mobility_Restricted',
    toneDirective: 'Respectful, empowering, home-based focus. "Ghar se hi kam chala sakte hain." Mobile-only, flexible hours, family-first language.',
    conversionTrigger: 'Aspiration_Freedom'
  },
  {
    persona: 'Ambitious_Builder',
    toneDirective: 'Challenging, visionary, scale-focused. "Choti soch nahi, bari game khelni hai." High-level strategy, 7 earning channels, agency building.',
    conversionTrigger: 'Aspiration_Freedom'
  }
] as const;

// ============================================================================
// SECTION 6: MOTIVATIONAL BANNER (Core Principle)
// ============================================================================

export const MOTIVATIONAL_BANNER =
  'Har insaan aik jaisa nahi hota—jab aap apni asal shakhsiyat ko samajh lete hain, to aap woh kamal kar sakte hain jo doosron ke liye namumkin hota hai.';

export const MOTIVATIONAL_BANNER_URDU_SCRIPT =
  'ہر انسان ایک جيسا نہیں ہوتا—جب آپ اپنی اصل شخصیت کو سمجھ لیتے ہیں، تو آپ وہ کمال کر سکتے ہیں جو دوسروں کے لیے ناممکن ہوتا ہے。';