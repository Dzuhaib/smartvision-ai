import {
  DealDiagnosticBlueprint,
  DealSelectionAudit,
  IdeaAnswers,
  Language,
  RuledOutDealReason,
  SelectedDealContext,
  SmartLearningDeal,
  StudentAnswers,
  Tier1CourseStep,
} from '../types/career';
import { SmartLearningRecommendedDeal } from '../types/intelligenceReport';

export const SMART_LEARNING_DEALS: SmartLearningDeal[] = [
  {
    id: 'deal-01',
    dealNumber: '01',
    badge: {
      roman: 'Deal 01 · Digital Business Growth',
      en: 'Deal 01 · Digital Business Growth',
    },
    title: 'Digital Business Growth Program',
    subtitle: {
      roman: 'Apne ya kisi doosre karobar ko digital tareeqe se barhane ke liye.',
      en: 'Built to scale your own business or client brands digitally.',
    },
    deviceType: 'laptop',
    deviceAndDuration: {
      roman: 'Laptop / PC Behtar · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
      en: 'Laptop / PC Recommended · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
    },
    earningRange: 'PKR 75k - 250k / mo',
    courses: [
      'Digital Marketing',
      'Social Media Marketing',
      'Content Creation',
      'Sales & Marketing Psychology',
      'Branding',
      'Communication & Client Dealing',
    ],
    outcome: {
      roman:
        'Nateeja: Karobar ki marketing, content creation, branding aur sales ko ek saath chalane ki mukammal salahiyat.',
      en: 'Outcome: Complete capability to run business marketing, content creation, branding, and sales together.',
    },
  },
  {
    id: 'deal-02',
    dealNumber: '02',
    badge: {
      roman: 'Deal 02 · Mobile + PC Supported',
      en: 'Deal 02 · Mobile + PC Supported',
    },
    title: 'Creative Media & Visual Production Program',
    subtitle: {
      roman: 'Social media aur brands ke liye high-impact graphics aur AI videos banane ke liye.',
      en: 'Create high-impact graphics and AI videos for brands and social media.',
    },
    deviceType: 'mobile_pc',
    deviceAndDuration: {
      roman: 'Mobile + PC Supported · 8–10 Weeks (Full) | 2–3 Weeks (Custom)',
      en: 'Mobile + PC Supported · 8–10 Weeks (Full) | 2–3 Weeks (Custom)',
    },
    earningRange: 'PKR 50k - 180k / mo',
    courses: [
      'Graphic Designing',
      'Video Editing',
      'AI Video Creation',
      'Content Creation',
      'Personal Branding',
    ],
    outcome: {
      roman:
        'Nateeja: Brands, social media aur karobaron ke liye mukammal visual aur video content taiyar karna.',
      en: 'Outcome: Produce complete visual and video content for brands, social media, and businesses.',
    },
  },
  {
    id: 'deal-03',
    dealNumber: '03',
    badge: {
      roman: 'Deal 03 · High-Ticket AI Systems',
      en: 'Deal 03 · High-Ticket AI Systems',
    },
    title: 'AI Automation & Smart Systems Program',
    subtitle: {
      roman: 'Karobari kaamon aur sales ko AI agents aur automated systems par shift karne ke liye.',
      en: 'Automate business operations, marketing, and sales with AI agents.',
    },
    deviceType: 'laptop',
    deviceAndDuration: {
      roman: 'Laptop / PC Behtar · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
      en: 'Laptop / PC Recommended · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
    },
    earningRange: 'PKR 90k - 280k / mo',
    courses: [
      'Artificial Intelligence',
      'AI Agents',
      'Business Automation',
      'Marketing Automation',
      'Sales Automation',
      'System Building',
    ],
    outcome: {
      roman:
        'Nateeja: Karobari kaamon ko AI aur automated systems ke zariye tez aur behtar banana.',
      en: 'Outcome: Upgrade and streamline business operations through AI and automated systems.',
    },
  },
  {
    id: 'deal-04',
    dealNumber: '04',
    badge: {
      roman: 'Deal 04 · Web & E-Commerce Launch',
      en: 'Deal 04 · Web & E-Commerce Launch',
    },
    title: 'Web & E-Commerce Business Launch Program',
    subtitle: {
      roman: 'Apna online store, website aur dropshipping brand launch aur scale karne ke liye.',
      en: 'Launch and scale your own website, online store, and dropshipping brand.',
    },
    deviceType: 'laptop',
    deviceAndDuration: {
      roman: 'Laptop / PC Behtar · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
      en: 'Laptop / PC Recommended · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
    },
    earningRange: 'PKR 80k - 260k / mo',
    courses: [
      'Web Development',
      'E-Commerce',
      'Online Business',
      'Dropshipping',
      'Branding',
      'Digital Marketing',
    ],
    outcome: {
      roman:
        'Nateeja: Online business ki buniyad, website, product aur marketing ka mukammal marboot tajurba.',
      en: 'Outcome: Integrated practical mastery of online business setup, website, product, and marketing.',
    },
  },
  {
    id: 'deal-05',
    dealNumber: '05',
    badge: {
      roman: 'Deal 05 · Mobile + PC Supported',
      en: 'Deal 05 · Mobile + PC Supported',
    },
    title: 'Sales Psychology & Business Communication Program',
    subtitle: {
      roman:
        'Clients ko convince karne, confidence barhane aur high-ticket deals close karne ke liye.',
      en: 'Master client persuasion, confidence, presentations, and high-ticket sales closing.',
    },
    deviceType: 'mobile_pc',
    deviceAndDuration: {
      roman: 'Mobile + PC Supported · 8–10 Weeks (Full) | 2–3 Weeks (Custom)',
      en: 'Mobile + PC Supported · 8–10 Weeks (Full) | 2–3 Weeks (Custom)',
    },
    earningRange: 'PKR 65k - 220k / mo',
    courses: [
      'Psychology',
      'NLP',
      'Sales',
      'Marketing',
      'Networking',
      'Communication',
      'Spoken English',
    ],
    outcome: {
      roman:
        'Nateeja: Client se guftagu, aitmaad sazi, presentation aur sales ki amli maharatein.',
      en: 'Outcome: Practical skills in client communication, trust building, presentation, and closing sales.',
    },
  },
  {
    id: 'deal-06',
    dealNumber: '06',
    badge: {
      roman: 'Deal 06 · Mobile + PC Supported',
      en: 'Deal 06 · Mobile + PC Supported',
    },
    title: 'Personal Brand & Digital Influence Program',
    subtitle: {
      roman:
        'Social media par apni pehchan, authority aur loyal audience banane ke liye.',
      en: 'Build your personal brand, public speaking confidence, and digital authority.',
    },
    deviceType: 'mobile_pc',
    deviceAndDuration: {
      roman: 'Mobile + PC Supported · 8–10 Weeks (Full) | 2–3 Weeks (Custom)',
      en: 'Mobile + PC Supported · 8–10 Weeks (Full) | 2–3 Weeks (Custom)',
    },
    earningRange: 'PKR 60k - 210k / mo',
    courses: [
      'Personal Branding',
      'Public Speaking',
      'Content Creation',
      'Social Media Marketing',
      'Video Editing',
      'Communication',
    ],
    outcome: {
      roman:
        'Nateeja: Apni pehchan, digital maujoodgi aur professional saakh (credibility) banana.',
      en: 'Outcome: Build your personal identity, digital presence, and professional credibility.',
    },
  },
  {
    id: 'deal-07',
    dealNumber: '07',
    badge: {
      roman: 'Deal 07 · Multi-Stream Income',
      en: 'Deal 07 · Multi-Stream Income',
    },
    title: 'Digital Income & Online Marketing Program',
    subtitle: {
      roman:
        'YouTube automation, SEO aur affiliate marketing ke zariye online income streams banane ke liye.',
      en: 'Build online income streams through YouTube automation, SEO, and affiliate marketing.',
    },
    deviceType: 'laptop',
    deviceAndDuration: {
      roman: 'Laptop / PC Behtar · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
      en: 'Laptop / PC Recommended · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
    },
    earningRange: 'PKR 70k - 240k / mo',
    courses: [
      'Affiliate Marketing',
      'YouTube Automation',
      'SEO',
      'Content Creation',
      'Digital Marketing',
      'E-Commerce Fundamentals',
    ],
    outcome: {
      roman:
        'Nateeja: Mukhtalif online business models aur digital marketing channels ko samajhna aur un par kaam karna.',
      en: 'Outcome: Understand and execute across multiple online business models and digital marketing channels.',
    },
  },
  {
    id: 'deal-08',
    dealNumber: '08',
    badge: {
      roman: 'Deal 08 · Career Launchpad',
      en: 'Deal 08 · Career Launchpad',
    },
    title: 'Freelancing & Professional Career Launch Program',
    subtitle: {
      roman:
        'Apni pasandida core IT skill ko portfolio aur paid freelance clients mein badalne ke liye.',
      en: 'Turn your chosen core IT skill into a client-ready portfolio and paid freelance career.',
    },
    deviceType: 'laptop',
    deviceAndDuration: {
      roman: 'Laptop / PC Behtar · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
      en: 'Laptop / PC Recommended · 10–12 Weeks (Full) | 3–4 Weeks (Custom)',
    },
    earningRange: 'PKR 80k - 270k / mo',
    courses: [
      'Selected Core IT Skill',
      'Communication & Spoken English',
      'Personal Branding',
      'Client Acquisition',
      'Sales',
      'Portfolio & Practical Projects',
    ],
    outcome: {
      roman:
        'Nateeja: Apni maharat ko service, portfolio aur client work mein tabdeel karne ki mukammal tayyari.',
      en: 'Outcome: Complete readiness to turn your core skill into a paid service, portfolio, and client work.',
    },
  },
];

export function deriveDeterministicVipVoucher(
  transactionId?: string | null,
  sessionId?: string | null,
  answers?: StudentAnswers
): string {
  const seed = `${transactionId || ''}|${sessionId || ''}|${answers?.nameAndAge || ''}|${answers?.city || ''}|${answers?.device || ''}`;
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  let state = hash >>> 0 || 918273645;
  for (let i = 0; i < 4; i += 1) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    suffix += alphabet.charAt(state % alphabet.length);
  }

  return `SL-VIP-${suffix}`;
}

interface ScoredDealEntry {
  deal: SmartLearningDeal;
  score: number;
}

function scoreDealsForProfile(
  answers: StudentAnswers,
  selectedDealContext?: SelectedDealContext | null
): ScoredDealEntry[] {
  const device = (answers.device || '').toLowerCase();
  const hours = (answers.dailyHours || '').toLowerCase();
  const experience = (answers.experience || '').toLowerCase();
  const interest = (
    answers.submit09SubAnswers?.s9_q03_six_month_skill ||
    answers.interest ||
    ''
  ).toLowerCase();
  const goal = (answers.careerGoal || '').toLowerCase();
  const english = (answers.englishLevel || '').toLowerCase();
  const fear = (answers.biggestFear || '').toLowerCase();
  const financial = (
    answers.submit10SubAnswers?.s10_q02_financial_reality || ''
  ).toLowerCase();

  const isMobileOnly =
    device.includes('sirf mobile') ||
    device.includes('only have a mobile') ||
    answers.submit07Details?.s7_q01_device?.selectedKey === 'B';
  const isLaptopSoon = device.includes('jald laptop');
  const isLowHours =
    hours.includes('1–2') ||
    hours.includes('1-2') ||
    hours.includes('1 se 2') ||
    hours.includes('1 to 2') ||
    hours.includes('weekends') ||
    hours.includes('under 1 hour');
  const isHighHours = hours.includes('6+') || hours.includes('3 se 4') || hours.includes('3 to 4');
  const isBeginner = experience.includes('zero') || experience.includes('beginner');
  const isImmediateIncome =
    answers.submit10Details?.s10_q02_financial_reality?.selectedKey === 'C' ||
    financial.includes('fori aamdani') ||
    financial.includes('immediate income');
  const isBudgetLimited =
    answers.submit10Details?.s10_q02_financial_reality?.selectedKey === 'B' ||
    financial.includes('mehdood') ||
    financial.includes('limited');
  const isFreelanceGoal = goal.includes('freelanc') || goal.includes('dollar');
  const isJobGoal = goal.includes('job') || goal.includes('company');
  const isBrandGoal = goal.includes('brand') || goal.includes('business');
  const isFluentEnglish = english.includes('fluent') || english.includes('intermediate');

  const isAiInterest =
    interest.includes('ai') || interest.includes('tech') || interest.includes('coding') || interest.includes('automation');
  const isMarketingInterest =
    interest.includes('marketing') || interest.includes('ads') || interest.includes('sales');
  const isEcomInterest = interest.includes('commerce') || interest.includes('business');
  const isCreativeInterest =
    interest.includes('design') || interest.includes('video') || interest.includes('creativity') || interest.includes('content');

  const entries: ScoredDealEntry[] = SMART_LEARNING_DEALS.map((deal) => {
    let score = 68;

    // 1. Strict Device Rule
    if (isMobileOnly) {
      if (deal.deviceType === 'mobile_pc') {
        score += 24;
      } else {
        score -= 36;
      }
    } else if (isLaptopSoon) {
      if (deal.deviceType === 'mobile_pc') {
        score += 10;
      } else {
        score += 3;
      }
    } else {
      if (deal.deviceType === 'laptop') {
        score += 10;
      } else {
        score += 5;
      }
    }

    // 2. Interest Alignment
    if (isAiInterest) {
      if (deal.id === 'deal-03') score += 26;
      if (deal.id === 'deal-08') score += 16;
      if (deal.id === 'deal-04') score += 12;
      if (deal.id === 'deal-07') score += 8;
    }

    if (isMarketingInterest) {
      if (deal.id === 'deal-01') score += 24;
      if (deal.id === 'deal-05') score += 20;
      if (deal.id === 'deal-07') score += 18;
      if (deal.id === 'deal-06') score += 12;
    }

    if (isEcomInterest) {
      if (deal.id === 'deal-04') score += 26;
      if (deal.id === 'deal-01') score += 20;
      if (deal.id === 'deal-07') score += 14;
      if (deal.id === 'deal-05') score += 8;
    }

    if (isCreativeInterest) {
      if (deal.id === 'deal-02') score += 26;
      if (deal.id === 'deal-06') score += 21;
      if (deal.id === 'deal-07') score += 10;
      if (deal.id === 'deal-08') score += 8;
    }

    // 3. Career Goal Alignment
    if (isFreelanceGoal) {
      if (deal.id === 'deal-08') score += 16;
      if (deal.id === 'deal-03') score += 12;
      if (deal.id === 'deal-02') score += 12;
      if (deal.id === 'deal-07') score += 10;
    }

    if (isJobGoal) {
      if (deal.id === 'deal-03') score += 12;
      if (deal.id === 'deal-01') score += 11;
      if (deal.id === 'deal-05') score += 10;
      if (deal.id === 'deal-04') score += 9;
    }

    if (isBrandGoal) {
      if (deal.id === 'deal-04') score += 14;
      if (deal.id === 'deal-01') score += 14;
      if (deal.id === 'deal-06') score += 15;
      if (deal.id === 'deal-07') score += 11;
    }

    // 4. Time, Experience & Comfort Calibration
    if (isLowHours || isBeginner) {
      if (
        deal.id === 'deal-02' ||
        deal.id === 'deal-05' ||
        deal.id === 'deal-06' ||
        deal.id === 'deal-08'
      ) {
        score += 5;
      }
      if (deal.id === 'deal-04' && isBeginner && isLowHours) {
        score -= 4;
      }
    }

    if (isHighHours) {
      if (deal.id === 'deal-03' || deal.id === 'deal-04' || deal.id === 'deal-01') {
        score += 5;
      }
    }

    if (isFluentEnglish && (deal.id === 'deal-05' || deal.id === 'deal-08' || deal.id === 'deal-03')) {
      score += 4;
    }

    if (
      fear.includes('jaldi') ||
      isImmediateIncome ||
      isBudgetLimited
    ) {
      if (
        deal.id === 'deal-02' ||
        deal.id === 'deal-05' ||
        deal.id === 'deal-08' ||
        deal.id === 'deal-01'
      ) {
        score += 5;
      }
      if (isBudgetLimited && deal.id === 'deal-04') {
        score -= 4;
      }
    }

    // Legacy compatibility if a previously stored Vault session carried a selection
    if (
      selectedDealContext &&
      selectedDealContext.dealId === deal.id &&
      !(isMobileOnly && deal.deviceType === 'laptop')
    ) {
      score += 6;
    }

    return {
      deal,
      score: Math.max(42, Math.min(97, score)),
    };
  });

  return entries.sort((a, b) => b.score - a.score);
}

interface Tier1CourseBlueprintTemplate {
  coreCourse: string;
  coreDescRoman: string;
  coreDescEn: string;
  monetizationCourse: string;
  monetizationDescRoman: string;
  monetizationDescEn: string;
  multiplierCourse: string;
  multiplierDescRoman: string;
  multiplierDescEn: string;
}

const DEAL_TIER1_TEMPLATES: Record<string, Tier1CourseBlueprintTemplate> = {
  'deal-01': {
    coreCourse: 'Social Media Marketing',
    coreDescRoman:
      'Brands aur karobaron ke Meta/Instagram pages grow karne aur targeted ad campaigns chalane ki practical mastery.',
    coreDescEn:
      'Practical mastery in growing brand social channels and running profitable Meta/Instagram ad campaigns.',
    monetizationCourse: 'Communication & Client Dealing',
    monetizationDescRoman:
      'Local aur remote clients ko monthly retainers par onboard aur deal karne ka professional tareeqa.',
    monetizationDescEn:
      'Confidently pitch, onboard, and retain local and international business clients on monthly retainers.',
    multiplierCourse: 'Sales & Marketing Psychology',
    multiplierDescRoman:
      'Customer buying psychology samajh kar campaigns aur offers ki conversion rate double karein.',
    multiplierDescEn:
      'Double campaign conversions by mastering buyer psychology and irresistible offer positioning.',
  },
  'deal-02': {
    coreCourse: 'Video Editing',
    coreDescRoman:
      'Mobile aur PC par high-retention commercial Reels, TikToks aur brand videos edit karne ka practical skill.',
    coreDescEn:
      'Produce high-retention commercial Reels, TikToks, and brand promos using mobile-friendly and PC workflows.',
    monetizationCourse: 'Content Creation',
    monetizationDescRoman:
      'Hooks, storytelling scripts aur monthly brand content calendars banakar clients ko complete service dein.',
    monetizationDescEn:
      'Pair editing with viral hook writing and monthly brand content systems to command higher client retainers.',
    multiplierCourse: 'Personal Branding',
    multiplierDescRoman:
      'Apne kaam ko online showcase karke inbound brand deals aur global freelance clients attract karein.',
    multiplierDescEn:
      'Showcase your creative portfolio online so brands and freelance clients reach out to you directly.',
  },
  'deal-03': {
    coreCourse: 'AI Agents',
    coreDescRoman:
      'Businesses ke liye custom AI chatbots, WhatsApp assistants aur lead-qualification agents build karna seekhein.',
    coreDescEn:
      'Build custom AI chatbots, WhatsApp assistants, and automated lead-qualification agents for businesses.',
    monetizationCourse: 'Business Automation',
    monetizationDescRoman:
      'Manual kaamon ko automated workflows (webhooks, CRM, sheets) mein badal kar high-ticket projects deliver karein.',
    monetizationDescEn:
      'Replace manual company workflows with automated pipelines to deliver high-value client systems.',
    multiplierCourse: 'Sales Automation',
    multiplierDescRoman:
      'Automated follow-up aur CRM conversion systems setup karke $400–$1,200/mo retainers close karein.',
    multiplierDescEn:
      'Deploy automated follow-up and CRM sales engines to command $400–$1,200+ client retainers.',
  },
  'deal-04': {
    coreCourse: 'E-Commerce',
    coreDescRoman:
      'High-converting online store setup, winning product selection aur local COD / global operations mastery.',
    coreDescEn:
      'Master high-converting online store setup, product validation, and end-to-end COD or global fulfillment.',
    monetizationCourse: 'Digital Marketing',
    monetizationDescRoman:
      'Meta aur TikTok traffic funnels chalakar apne ya clients ke store par daily consistent orders layein.',
    monetizationDescEn:
      'Drive consistent daily store orders using structured Meta and TikTok paid acquisition funnels.',
    multiplierCourse: 'Branding',
    multiplierDescRoman:
      'Saste general store se nikal kar ek trusted high-margin brand identity build karein.',
    multiplierDescEn:
      'Elevate beyond generic stores by building a trustworthy, high-margin brand identity.',
  },
  'deal-05': {
    coreCourse: 'Sales',
    coreDescRoman:
      'Consultative selling, objection handling aur high-ticket deals close karne ke proven practical frameworks.',
    coreDescEn:
      'Master consultative selling, objection handling, and high-ticket deal closing frameworks.',
    monetizationCourse: 'Communication',
    monetizationDescRoman:
      'Client calls, discovery meetings aur persuasive presentations mein aitmaad ke sath baat karein.',
    monetizationDescEn:
      'Lead client discovery calls, pitches, and negotiations with clarity and executive confidence.',
    multiplierCourse: 'Psychology',
    multiplierDescRoman:
      'Decision psychology aur rapport building ke zariye closing ratio tez karein.',
    multiplierDescEn:
      'Accelerate your closing rate by applying decision psychology and trust-building principles.',
  },
  'deal-06': {
    coreCourse: 'Personal Branding',
    coreDescRoman:
      'Apni digital pehchan, niche positioning aur authority profile zero se build karne ka step-by-step system.',
    coreDescEn:
      'Build your digital identity, niche authority, and high-trust personal profile from scratch.',
    monetizationCourse: 'Content Creation',
    monetizationDescRoman:
      'Short-form video aur value posts ke zariye audience ko paid clients aur brand deals mein badlein.',
    monetizationDescEn:
      'Turn short-form videos and authority content into inbound clients and paid collaborations.',
    multiplierCourse: 'Public Speaking',
    multiplierDescRoman:
      'Camera confidence aur stage/live speaking skills se apni credibility double karein.',
    multiplierDescEn:
      'Build magnetic camera confidence and persuasive speaking delivery for podcasts, reels, and clients.',
  },
  'deal-07': {
    coreCourse: 'YouTube Automation',
    coreDescRoman:
      'Faceless aur branded YouTube channels ke liye niche research, retention scripting aur growth systems.',
    coreDescEn:
      'Launch and grow faceless or branded YouTube channels using retention scripting and analytics.',
    monetizationCourse: 'SEO',
    monetizationDescRoman:
      'Search ranking aur organic traffic mastery taake videos aur blogs bina ad spend ke views aur leads layein.',
    monetizationDescEn:
      'Capture compounding organic search traffic for channels, websites, and digital assets.',
    multiplierCourse: 'Affiliate Marketing',
    multiplierDescRoman:
      'Organic views aur SEO traffic se recurring affiliate commissions aur digital income streams banayein.',
    multiplierDescEn:
      'Monetize organic content and search traffic with recurring affiliate partnerships.',
  },
  'deal-08': {
    coreCourse: 'Selected Core IT Skill',
    coreDescRoman:
      'Apni pasand ke mutabiq ek high-demand digital skill par strong practical grip banayein.',
    coreDescEn:
      'Build deep, practical execution command over one high-demand digital service skill.',
    monetizationCourse: 'Client Acquisition',
    monetizationDescRoman:
      'Upwork, Fiverr aur direct LinkedIn/cold outreach se pehle paid international aur local clients hasil karein.',
    monetizationDescEn:
      'Land your first paying clients on Upwork, Fiverr, and direct outreach with proven pitch systems.',
    multiplierCourse: 'Portfolio & Practical Projects',
    multiplierDescRoman:
      'Clients ko bharosa dilane ke liye 3 real-world case studies aur live portfolio showcase tayar karein.',
    multiplierDescEn:
      'Package 3 commercial case studies into an undeniable portfolio that wins client trust fast.',
  },
};

function buildRuledOutReason(
  deal: SmartLearningDeal,
  answers: StudentAnswers,
  winner: SmartLearningDeal
): RuledOutDealReason {
  const deviceLabel = answers.device || 'aapki device';
  const hoursLabel = answers.dailyHours || '3–4 Hours Daily';
  const goalLabel = answers.careerGoal || 'Freelancing / Earning';
  const isMobileOnly = (answers.device || '').toLowerCase().includes('sirf mobile');
  const isLowHours =
    (answers.dailyHours || '').toLowerCase().includes('1–2') ||
    (answers.dailyHours || '').toLowerCase().includes('1-2');

  if (isMobileOnly && deal.deviceType === 'laptop') {
    return {
      dealId: deal.id,
      dealNumber: deal.dealNumber,
      dealTitle: deal.title,
      reason: {
        roman: `Aapne "${deviceLabel}" bataya hai, jabke ${deal.title} ke core tools Laptop/PC maangte hain. Isliye pehle mobile-supported ${winner.title} ke courses chune gaye taake bina ruke earning shuru ho.`,
        en: `Since you selected "${deviceLabel}", ${deal.title} requires Laptop/PC workflows. We prioritized mobile-compatible skills from ${winner.title} so you can start earning right away.`,
      },
    };
  }

  if (isLowHours && (deal.id === 'deal-03' || deal.id === 'deal-04')) {
    return {
      dealId: deal.id,
      dealNumber: deal.dealNumber,
      dealTitle: deal.title,
      reason: {
        roman: `Aapke paas rozana "${hoursLabel}" hain, aur ${deal.title} mein technical setup zyada waqt maangta hai. Aapke schedule mein recommended track zyada tez nateeja degi.`,
        en: `With "${hoursLabel}" daily availability, ${deal.title} demands heavier technical setup time. Your prescribed path delivers faster momentum within your daily routine.`,
      },
    };
  }

  return {
    dealId: deal.id,
    dealNumber: deal.dealNumber,
    dealTitle: deal.title,
    reason: {
      roman: `Aapke goal ("${goalLabel}") aur daily waqt ("${hoursLabel}") ke mutabiq ${deal.title} ek doosri simt mein focus karta hai, jabke recommended track aapki natural dilchaspi aur fastest income path se zyada match karta hai.`,
      en: `Given your primary goal ("${goalLabel}") and daily schedule ("${hoursLabel}"), ${deal.title} pulls focus in a different direction compared to your highest-fit primary path.`,
    },
  };
}

export function generateDealDiagnosticBlueprint(
  answers: StudentAnswers,
  selectedDealContext: SelectedDealContext | null | undefined,
  _lang: Language = 'roman',
  transactionId?: string | null,
  sessionId?: string | null
): DealDiagnosticBlueprint {
  const scored = scoreDealsForProfile(answers, selectedDealContext);
  const deviceText = answers.device || 'Laptop / PC';
  const hoursText = answers.dailyHours || '3–4 Hours Daily';
  const experienceText = answers.experience || 'Beginner';
  const goalText = answers.careerGoal || 'Freelancing & Stable Income';
  const isLowHours =
    hoursText.toLowerCase().includes('1–2') ||
    hoursText.toLowerCase().includes('1-2') ||
    hoursText.toLowerCase().includes('1 se 2') ||
    hoursText.toLowerCase().includes('1 to 2') ||
    hoursText.toLowerCase().includes('weekends') ||
    hoursText.toLowerCase().includes('under 1 hour');
  const isMobileOnly =
    deviceText.toLowerCase().includes('sirf mobile') ||
    deviceText.toLowerCase().includes('only have a mobile') ||
    answers.submit07Details?.s7_q01_device?.selectedKey === 'B';

  // Strict device constraint: if Smartphone-only, isolate ONLY mobile_pc deals (Deal 02, Deal 06, Deal 05)
  const compatiblePool = isMobileOnly
    ? scored.filter((entry) => entry.deal.deviceType === 'mobile_pc')
    : scored;

  const top = compatiblePool[0] || scored[0] || { deal: SMART_LEARNING_DEALS[0], score: 92 };
  const recommendedDeal = top.deal;
  const matchPercent = top.score;

  // Strictly expose ONLY top 2–3 matching deals (never all 8)
  const matchedDeals = compatiblePool.slice(0, 3).map((entry) => entry.deal);

  const tmpl = DEAL_TIER1_TEMPLATES[recommendedDeal.id] || DEAL_TIER1_TEMPLATES['deal-01'];

  // Phase 1 (Core Earning Skill): 1 primary skill; Phase 2 (Client & Growth Skill): 1–2 supporting skills
  const tier1Steps: Tier1CourseStep[] = [
    {
      stepNumber: 1,
      phaseLabel: {
        roman: 'Phase 1 · Core Earning Skill',
        en: 'Phase 1 · Core Earning Skill',
      },
      courseName: tmpl.coreCourse,
      roleLabel: {
        roman: 'Primary Income Skill',
        en: 'Primary Income Skill',
      },
      description: {
        roman: tmpl.coreDescRoman,
        en: tmpl.coreDescEn,
      },
      durationLabel: {
        roman: 'Weeks 1–3 · Core Mastery',
        en: 'Weeks 1–3 · Core Mastery',
      },
    },
    {
      stepNumber: 2,
      phaseLabel: {
        roman: 'Phase 2 · Client & Growth Skill',
        en: 'Phase 2 · Client & Growth Skill',
      },
      courseName: tmpl.monetizationCourse,
      roleLabel: {
        roman: 'Execution & Monetization',
        en: 'Execution & Monetization',
      },
      description: {
        roman: tmpl.monetizationDescRoman,
        en: tmpl.monetizationDescEn,
      },
      durationLabel: {
        roman: 'Weeks 4–6 · Client Ready',
        en: 'Weeks 4–6 · Client Ready',
      },
    },
  ];

  if (!isLowHours) {
    tier1Steps.push({
      stepNumber: 3,
      phaseLabel: {
        roman: 'Phase 2 · Client & Growth Skill',
        en: 'Phase 2 · Client & Growth Skill',
      },
      courseName: tmpl.multiplierCourse,
      roleLabel: {
        roman: 'Growth & Scale Multiplier',
        en: 'Growth & Scale Multiplier',
      },
      description: {
        roman: tmpl.multiplierDescRoman,
        en: tmpl.multiplierDescEn,
      },
      durationLabel: {
        roman: 'Weeks 7–8 · Scaling',
        en: 'Weeks 7–8 · Scaling',
      },
    });
  }

  const chosenSkillText =
    answers.submit09SubAnswers?.s9_q03_six_month_skill ||
    answers.interest ||
    recommendedDeal.title;
  const financialText =
    answers.submit10SubAnswers?.s10_q02_financial_reality || '';
  const familyFreedomText =
    answers.submit10SubAnswers?.s10_q01_decision_freedom || '';
  const achievementText = answers.proudAchievement || '';
  const constraintText = (answers.realLifeConstraint || '').trim();
  const hasRealConstraint =
    Boolean(constraintText) &&
    !['none', 'koi khaas nahi', 'nothing', 'n/a'].includes(
      constraintText.toLowerCase()
    );

  const financialNoteRoman = financialText
    ? ` Aapki mali soorat-e-haal ("${financialText}") ko dekhte hue pehle free/low-cost tools aur tez income steps par focus rakha gaya hai.`
    : '';
  const financialNoteEn = financialText
    ? ` Respecting your financial reality ("${financialText}"), this track prioritizes zero/low-cost tooling and practical early income.`
    : '';
  const proofNoteRoman = achievementText
    ? ` Aapki kamyabi ("${achievementText}") aur 10-stage profile prove karti hai ke aap step-by-step execution mein strong hain.`
    : '';
  const proofNoteEn = achievementText
    ? ` Your proud achievement ("${achievementText}") and 10-stage assessment confirm strong execution potential.`
    : '';
  const constraintNoteRoman = hasRealConstraint
    ? ` Saath hi aapki zati haqeeqat ("${constraintText}") aur "${familyFreedomText || 'family balance'}" ko roadmap mein adjust kiya gaya hai.`
    : '';
  const constraintNoteEn = hasRealConstraint
    ? ` Your real-life constraint ("${constraintText}") and "${familyFreedomText || 'family context'}" are directly accommodated inside this schedule.`
    : '';

  const whyChosenSummary = {
    roman: `Tamam 10 Submit segments ke mutabiq: aapke paas "${deviceText}" hai, aapne 6-month target "${chosenSkillText}" chuna hai, aapka tajurba "${experienceText}" hai, rozana "${hoursText}" nikal sakte hain, aur aapka maqsad "${goalText}" hai — isliye Fatima Zara ne 6–7 courses ke bajaye sirf yeh ${tier1Steps.length} exact courses prescribe kiye hain.${financialNoteRoman}${proofNoteRoman}${constraintNoteRoman} Phase 1 mein aap "${tmpl.coreCourse}" se core skill pakki karenge aur Phase 2 mein "${tmpl.monetizationCourse}" se paid clients aur income hasil karenge.`,
    en: `Synthesized across all 10 Submit segments: your hardware ("${deviceText}"), 6-month target ("${chosenSkillText}"), experience ("${experienceText}"), daily availability ("${hoursText}"), and goal ("${goalText}") led Fatima Zara to prescribe only these ${tier1Steps.length} focused courses instead of overwhelming you with 6–7 modules.${financialNoteEn}${proofNoteEn}${constraintNoteEn} Master "${tmpl.coreCourse}" in Phase 1, then convert it into real clients and income in Phase 2.`,
  };

  const parentBundleComparison = {
    roman: `Smart Learning is waqt in ${matchedDeals.length} top-matching tracks par active scholarship deal chala raha hai. Aap chahein toh sirf Fatima Zara ke upar diye gaye ${tier1Steps.length} Prescribed Courses se start karein, ya complete A-to-Z training ke liye in ${matchedDeals.length} matching Deals mein se kisi 1 ko choose karein.`,
    en: `Smart Learning is currently running an active scholarship deal on these exact ${matchedDeals.length} matching tracks. You can enroll in Fatima Zara's ${tier1Steps.length} Prescribed Courses above, OR select 1 of these ${matchedDeals.length} matching Deals for complete A-to-Z training.`,
  };

  // Legacy support if an older Vault session saved selectedDealContext
  let selectionAudit: DealSelectionAudit | null = null;
  if (selectedDealContext) {
    const chosenDeal =
      SMART_LEARNING_DEALS.find((d) => d.id === selectedDealContext.dealId) ||
      recommendedDeal;
    const chosenScoreEntry = scored.find((s) => s.deal.id === chosenDeal.id);
    const rawScore = chosenScoreEntry ? chosenScoreEntry.score : 78;
    const hardwareMismatch = isMobileOnly && chosenDeal.deviceType === 'laptop';
    const selectedCourses = selectedDealContext.selectedCourses.length
      ? selectedDealContext.selectedCourses
      : chosenDeal.courses;
    const missingClientCourse =
      selectedCourses.length === 1 && !selectedDealContext.isFullDeal;

    const isIdealMatch = !hardwareMismatch && rawScore >= 78 && !missingClientCourse;
    const displayScore = hardwareMismatch
      ? Math.min(rawScore, 66)
      : Math.max(76, Math.min(96, rawScore));

    selectionAudit = {
      selectedDealId: chosenDeal.id,
      selectedDealNumber: chosenDeal.dealNumber,
      selectedDealTitle: chosenDeal.title,
      selectedCourses,
      isFullDeal: selectedDealContext.isFullDeal,
      matchScore: displayScore,
      isIdealMatch,
      statusLabel: {
        roman: `${displayScore}% Profile Match`,
        en: `${displayScore}% Profile Match`,
      },
      honestFeedback: {
        roman: `Deal ${chosenDeal.dealNumber} (${chosenDeal.title}) aapki profile ke sath check ki gayi hai.`,
        en: `Deal ${chosenDeal.dealNumber} (${chosenDeal.title}) has been audited against your profile.`,
      },
      recommendedAdjustment: null,
    };
  }

  // 2 Intentionally Ruled-Out Tracks for Transparency
  const matchedIds = new Set(matchedDeals.map((d) => d.id));
  const nonMatchedDeals = scored
    .map((entry) => entry.deal)
    .filter((d) => !matchedIds.has(d.id));

  const prioritizedRuledOut: SmartLearningDeal[] = [];
  if (isMobileOnly) {
    const heavyLaptop = nonMatchedDeals.find((d) => d.deviceType === 'laptop');
    if (heavyLaptop) prioritizedRuledOut.push(heavyLaptop);
  }
  const reversePool = [...nonMatchedDeals].reverse();
  for (const candidate of reversePool) {
    if (
      prioritizedRuledOut.length < 2 &&
      !prioritizedRuledOut.some((item) => item.id === candidate.id)
    ) {
      prioritizedRuledOut.push(candidate);
    }
  }

  const ruledOutDeals = prioritizedRuledOut
    .slice(0, 2)
    .map((d) => buildRuledOutReason(d, answers, recommendedDeal));

  const deterministicVoucherCode = deriveDeterministicVipVoucher(
    transactionId,
    sessionId,
    answers
  );

  return {
    recommendedDeal,
    matchedDeals,
    matchPercent,
    tier1Steps,
    whyChosenSummary,
    parentBundleComparison,
    selectionAudit,
    ruledOutDeals,
    deterministicVoucherCode,
  };
}

export function normalizeWhatsAppDigits(rawNumber?: string): string {
  const digits = (rawNumber || '923175897243').replace(/[^\d]/g, '');
  if (!digits || digits === '923001234567') return '923175897243';
  if (digits.startsWith('03') && digits.length >= 11) {
    return `92${digits.slice(1)}`;
  }
  if (digits.startsWith('3') && digits.length === 10) {
    return `92${digits}`;
  }
  return digits;
}

export function buildSmartLearningWhatsAppUrl(params: {
  advisorPhone?: string;
  firstName: string;
  dealTitle: string;
  city?: string;
}): string {
  const cleanDigits = normalizeWhatsAppDigits(params.advisorPhone);
  const safeName = (params.firstName || 'Student').trim();
  const cityNote = params.city ? ` (${params.city})` : '';
  const message = `Assalam-o-Alaikum Smart Learning Institute! Mera naam ${safeName}${cityNote} hai. Meri Smart Vision AI Report ke mutabiq main "${params.dealTitle}" verified training aur counseling ke bare mein maloomat lena chahta/chahti hoon.`;
  return `https://wa.me/${cleanDigits}?text=${encodeURIComponent(message)}`;
}

function scoreDealsForIdea(ideaAnswers: IdeaAnswers): ScoredDealEntry[] {
  const hay = [
    ideaAnswers.coreBusinessIdea,
    ideaAnswers.ideaSummary,
    ideaAnswers.ideaCategory,
    ideaAnswers.businessModelFormat,
    ideaAnswers.customerPainPoint,
    ideaAnswers.existingAssets,
    ideaAnswers.founderWeaknessesAndGaps,
    ideaAnswers.thirtyDayActionPlan,
    ideaAnswers.targetMarketScope,
    ideaAnswers.initialCapitalBracket,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  const isEcom =
    /shopify|ecom|e-commerce|store|shop|cloth|brand|product|dropship|retail|daraz|food|kitchen|physical/.test(
      hay
    );
  const isAiOrTech =
    /ai|agent|automation|saas|software|chatbot|tech|crm|system|workflow|app|agency/.test(
      hay
    );
  const isMediaOrContent =
    /video|reel|tiktok|youtube|content|creator|media|editing|podcast|brand|social|graphic|design/.test(
      hay
    );
  const isServiceOrB2B =
    /service|consult|agency|freelanc|b2b|client|sales|marketing|ads|lead|real estate/.test(
      hay
    );
  const isLowCapital =
    /zero|0 |no budget|bina|10,000|20,000|25,000|small/.test(hay);

  const entries: ScoredDealEntry[] = SMART_LEARNING_DEALS.map((deal) => {
    let score = 68;

    if (isEcom) {
      if (deal.id === 'deal-04') score += 27;
      if (deal.id === 'deal-01') score += 21;
      if (deal.id === 'deal-02') score += 14;
      if (deal.id === 'deal-05') score += 10;
    }

    if (isAiOrTech) {
      if (deal.id === 'deal-03') score += 27;
      if (deal.id === 'deal-08') score += 17;
      if (deal.id === 'deal-01') score += 13;
      if (deal.id === 'deal-04') score += 11;
    }

    if (isMediaOrContent) {
      if (deal.id === 'deal-02') score += 25;
      if (deal.id === 'deal-06') score += 22;
      if (deal.id === 'deal-07') score += 16;
      if (deal.id === 'deal-01') score += 12;
    }

    if (isServiceOrB2B) {
      if (deal.id === 'deal-01') score += 20;
      if (deal.id === 'deal-05') score += 22;
      if (deal.id === 'deal-08') score += 16;
      if (deal.id === 'deal-03') score += 13;
    }

    if (isLowCapital) {
      if (
        deal.id === 'deal-01' ||
        deal.id === 'deal-02' ||
        deal.id === 'deal-05' ||
        deal.id === 'deal-06'
      ) {
        score += 6;
      }
      if (deal.id === 'deal-04') {
        score -= 3;
      }
    }

    // Universal venture baseline boost so every founder gets a sharp triad (growth + sales + systems)
    if (!isEcom && !isAiOrTech && !isMediaOrContent && !isServiceOrB2B) {
      if (deal.id === 'deal-01') score += 22;
      if (deal.id === 'deal-05') score += 17;
      if (deal.id === 'deal-03') score += 14;
    }

    return {
      deal,
      score: Math.max(45, Math.min(97, score)),
    };
  });

  return entries.sort((a, b) => b.score - a.score);
}

export function selectThreeSmartLearningDeals(params: {
  mode: 'career' | 'idea';
  answers?: StudentAnswers;
  ideaAnswers?: IdeaAnswers;
  voucherCode?: string;
}): {
  english: SmartLearningRecommendedDeal[];
  romanUrdu: SmartLearningRecommendedDeal[];
} {
  const safeVoucher = params.voucherCode || 'SV-VIP';

  if (params.mode === 'idea') {
    const ideaAns = params.ideaAnswers || {};
    const scored = scoreDealsForIdea(ideaAns);
    const topThree = scored.slice(0, 3).map((e) => e.deal);
    const ideaTitle = (ideaAns.coreBusinessIdea || ideaAns.ideaCategory || 'your business venture').trim();
    const shortIdea = ideaTitle.length > 52 ? `${ideaTitle.slice(0, 49)}...` : ideaTitle;

    const mapDeal = (
      deal: SmartLearningDeal,
      idx: number,
      lang: 'en' | 'roman'
    ): SmartLearningRecommendedDeal => {
      const tierRole: 'primary' | 'complementary' = idx === 0 ? 'primary' : 'complementary';
      const coreSkills = deal.courses.slice(0, 3).join(', ');
      const essentialReasons: [string, string] =
        lang === 'roman'
          ? idx === 0
            ? [
                `"${shortIdea}" ke liye yeh #1 lazmi practical skill hai (${coreSkills}) jo aapko mehnge agencies par depend kiye baghair demand prove karne mein madad deti hai.`,
                `${deal.outcome.roman.replace(/^Nateeja:\s*/i, '')}`,
              ]
            : [
                `Aapke venture ke liye mazboot complementary skill (${coreSkills}) taake customer acquisition aur delivery mein koi ghalti na ho.`,
                `${deal.outcome.roman.replace(/^Nateeja:\s*/i, '')}`,
              ]
          : idx === 0
          ? [
              `Essential #1 execution skill for "${shortIdea}" (${coreSkills}) so you validate customers directly without burning capital on outside agencies.`,
              `${deal.outcome.en.replace(/^Outcome:\s*/i, '')}`,
            ]
          : [
              `High-leverage complementary capability (${coreSkills}) to strengthen client acquisition, closing, and consistent delivery.`,
              `${deal.outcome.en.replace(/^Outcome:\s*/i, '')}`,
            ];

      return {
        dealId: deal.id,
        dealNumber: deal.dealNumber,
        title: deal.title,
        tierRole,
        verifiedBadge: 'Verified by Smart Learning',
        durationBadge:
          lang === 'roman' ? '1–4 Mahinay Practical Track' : '1–4 Months Practical Track',
        certificateBadge:
          lang === 'roman'
            ? 'Smart Learning Verified Certificate'
            : 'Verified Smart Learning Certificate',
        essentialReasons,
        svVipNotice:
          lang === 'roman'
            ? `SV-VIP Scholarship Eligible · Code: ${safeVoucher}`
            : `SV-VIP Scholarship Eligible · Code: ${safeVoucher}`,
      };
    };

    return {
      english: topThree.map((d, idx) => mapDeal(d, idx, 'en')),
      romanUrdu: topThree.map((d, idx) => mapDeal(d, idx, 'roman')),
    };
  }

  // Career mode
  const ans = params.answers || {};
  const scored = scoreDealsForProfile(ans, null);
  const device = (ans.device || '').toLowerCase();
  const isMobileOnly =
    device.includes('sirf mobile') ||
    device.includes('only have a mobile') ||
    ans.submit07Details?.s7_q01_device?.selectedKey === 'B';

  const pool = isMobileOnly
    ? [
        ...scored.filter((s) => s.deal.deviceType === 'mobile_pc'),
        ...scored.filter((s) => s.deal.deviceType !== 'mobile_pc'),
      ]
    : scored;

  const uniqueThree: SmartLearningDeal[] = [];
  for (const item of pool) {
    if (!uniqueThree.some((d) => d.id === item.deal.id)) {
      uniqueThree.push(item.deal);
    }
    if (uniqueThree.length === 3) break;
  }

  const goalLabel = (
    ans.careerGoal ||
    ans.submit09SubAnswers?.s9_q03_six_month_skill ||
    'practical career growth'
  ).trim();
  const shortGoal = goalLabel.length > 48 ? `${goalLabel.slice(0, 45)}...` : goalLabel;
  const deviceLabel = ans.device || 'your setup';

  const mapCareerDeal = (
    deal: SmartLearningDeal,
    idx: number,
    lang: 'en' | 'roman'
  ): SmartLearningRecommendedDeal => {
    const tierRole: 'primary' | 'complementary' = idx === 0 ? 'primary' : 'complementary';
    const coreSkills = deal.courses.slice(0, 3).join(', ');
    const essentialReasons: [string, string] =
      lang === 'roman'
        ? idx === 0
          ? [
              `Aapke career goal ("${shortGoal}") aur device (${deviceLabel}) ke mutabiq #1 practical track jisme ${coreSkills} ki amli tayari shamil hai.`,
              `${deal.outcome.roman.replace(/^Nateeja:\s*/i, '')}`,
            ]
          : [
              `Aapki primary skill ke sath zaroori complementary support (${coreSkills}) taake portfolio, confidence aur client conversion tezi se barhe.`,
              `${deal.outcome.roman.replace(/^Nateeja:\s*/i, '')}`,
            ]
        : idx === 0
        ? [
            `#1 primary skill fit for your goal ("${shortGoal}") and device (${deviceLabel}), covering hands-on ${coreSkills}.`,
            `${deal.outcome.en.replace(/^Outcome:\s*/i, '')}`,
          ]
        : [
            `Complementary skill stack (${coreSkills}) that accelerates portfolio credibility, communication, and real client readiness.`,
            `${deal.outcome.en.replace(/^Outcome:\s*/i, '')}`,
          ];

    return {
      dealId: deal.id,
      dealNumber: deal.dealNumber,
      title: deal.title,
      tierRole,
      verifiedBadge: 'Verified by Smart Learning',
      durationBadge:
        lang === 'roman' ? '1–4 Mahinay Practical Track' : '1–4 Months Practical Track',
      certificateBadge:
        lang === 'roman'
          ? 'Smart Learning Verified Certificate'
          : 'Verified Smart Learning Certificate',
      essentialReasons,
      svVipNotice:
        lang === 'roman'
          ? `SV-VIP Scholarship Eligible · Code: ${safeVoucher}`
          : `SV-VIP Scholarship Eligible · Code: ${safeVoucher}`,
    };
  };

  return {
    english: uniqueThree.map((d, idx) => mapCareerDeal(d, idx, 'en')),
    romanUrdu: uniqueThree.map((d, idx) => mapCareerDeal(d, idx, 'roman')),
  };
}

