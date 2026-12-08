import {
  CareerTrack,
  DayOneActionKitData,
  IdeaAnswers,
  IdeaBlueprint,
  IdeaQuestionDefinition,
  IdeaQuestionId,
  Language,
  StudentAnswers,
} from '../types/career';
import {
  extractFirstName,
  generateCareerRecommendations,
} from './careerData';
import ideaQuestionsData from '../../questions/idea.25.questions.json';

export interface IdeaSubmitOpeningConfig {
  submitNumber: 1 | 2 | 3 | 4 | 5;
  audioUrl: string;
  romanOpeningText: string;
  enOpeningText: string;
}

export const IDEA_SUBMIT_OPENINGS: Record<1 | 2 | 3 | 4 | 5, IdeaSubmitOpeningConfig> = {
  1: {
    submitNumber: 1,
    audioUrl: '/audio/idea/submit1-intro.mp3',
    romanOpeningText:
      'Dil se mubarakbaad! Aapka 5-Stage Business & Idea Validation Blueprint unlock ho chuka hai — chaliye Submit 01: Founder DNA & Grit se shuru karte hain.\n\n1. Sab se pehle apna taaruf karwaiye—aapka naam kya hai, umar kya hai aur aap kis shehar se hain?',
    enOpeningText:
      'Dil se mubarakbaad! Aapka 5-Stage Business & Idea Validation Blueprint unlock ho chuka hai — chaliye Submit 01: Founder DNA & Grit se shuru karte hain.\n\n1. Sab se pehle apna taaruf karwaiye—aapka naam kya hai, umar kya hai aur aap kis shehar se hain?',
  },
  2: {
    submitNumber: 2,
    audioUrl: '/audio/idea/submit2-intro.mp3',
    romanOpeningText:
      'Zabardast! Aapka Submit 01: Founder DNA & Grit 100% mukammal ho chuka hai. Ab chalte hain Submit 02: Idea & Market Reality ki taraf:\nAb hum dekhenge ke market ko waqai aapke idea ki zaroorat hai ya nahi—bas apne tajurbe ke mutabiq jawab dein:\n\n1. Aapka karobar logon ko buniyadi taur par kya faraham karega—koi product ya koi service?',
    enOpeningText:
      'Zabardast! Aapka Submit 01: Founder DNA & Grit 100% mukammal ho chuka hai. Ab chalte hain Submit 02: Idea & Market Reality ki taraf:\nAb hum dekhenge ke market ko waqai aapke idea ki zaroorat hai ya nahi—bas apne tajurbe ke mutabiq jawab dein:\n\n1. Aapka karobar logon ko buniyadi taur par kya faraham karega—koi product ya koi service?',
  },
  3: {
    submitNumber: 3,
    audioUrl: '/audio/idea/submit3-intro.mp3',
    romanOpeningText:
      'Bohot khoob! Aapka Submit 02: Idea & Market Reality 100% mukammal ho chuka hai. Ab chalte hain Submit 03: Market & Competitor Radar ki taraf:\nAb zara aapke karobar ki market aur muqable ko qareeb se dekhte hain—bas woh jawab chunein jo aapki haqeeqat se sab se zyada milta ho:\n\n1. Aapke jaise karobar is waqt market mein kitne maujood hain?',
    enOpeningText:
      'Bohot khoob! Aapka Submit 02: Idea & Market Reality 100% mukammal ho chuka hai. Ab chalte hain Submit 03: Market & Competitor Radar ki taraf:\nAb zara aapke karobar ki market aur muqable ko qareeb se dekhte hain—bas woh jawab chunein jo aapki haqeeqat se sab se zyada milta ho:\n\n1. Aapke jaise karobar is waqt market mein kitne maujood hain?',
  },
  4: {
    submitNumber: 4,
    audioUrl: '/audio/idea/submit4-intro.mp3',
    romanOpeningText:
      'Kamal yaar! Aapka Submit 03: Market & Competitor Radar 100% mukammal ho chuka hai. Ab chalte hain Submit 04: Capital & Control Room ki taraf:\nAb tasawwur karein ke aap apna karobar shuru karne ja rahe hain—aaiye dekhte hain ke aapke paas kitna sarmaya, team aur wasail maujood hain:\n\n1. Ibtidai karobar shuru karne ke liye aap kitni raqam (capital) laga sakte hain?',
    enOpeningText:
      'Kamal yaar! Aapka Submit 03: Market & Competitor Radar 100% mukammal ho chuka hai. Ab chalte hain Submit 04: Capital & Control Room ki taraf:\nAb tasawwur karein ke aap apna karobar shuru karne ja rahe hain—aaiye dekhte hain ke aapke paas kitna sarmaya, team aur wasail maujood hain:\n\n1. Ibtidai karobar shuru karne ke liye aap kitni raqam (capital) laga sakte hain?',
  },
  5: {
    submitNumber: 5,
    audioUrl: '/audio/idea/submit5-intro.mp3',
    romanOpeningText:
      'La-jawab! Aapka Submit 04: Capital & Control Room 100% mukammal ho chuka hai. Ab chalte hain aakhri marhale Submit 05: Launch & Survival War-Room ki taraf:\nYahan koi jawab sahi ya ghalat nahi—bas yeh dekhna hai ke agar halaat plan ke mutabiq na chalein to aap apne karobar ko kaise zinda rakhenge:\n\n1. Farz karein aapko aaj se apna karobar shuru karna hai—aapka pehla amli qadam kya hoga?',
    enOpeningText:
      'La-jawab! Aapka Submit 04: Capital & Control Room 100% mukammal ho chuka hai. Ab chalte hain aakhri marhale Submit 05: Launch & Survival War-Room ki taraf:\nYahan koi jawab sahi ya ghalat nahi—bas yeh dekhna hai ke agar halaat plan ke mutabiq na chalein to aap apne karobar ko kaise zinda rakhenge:\n\n1. Farz karein aapko aaj se apna karobar shuru karna hai—aapka pehla amli qadam kya hoga?',
  },
};

export function getIdeaSubmitOpeningMessage(
  submitNumber: 1 | 2 | 3 | 4 | 5,
  _lang: Language
): string {
  return IDEA_SUBMIT_OPENINGS[submitNumber].romanOpeningText;
}

export const IDEA_QUESTIONS: IdeaQuestionDefinition[] =
  ideaQuestionsData.questions as unknown as IdeaQuestionDefinition[];

export const DEFAULT_DEMO_IDEA_ANSWERS: IdeaAnswers = {
  founderIdentity: 'Saad Humayun, 23, Lahore',
  coreBusinessIdea:
    'Pakistani university students ke liye minimalist modest clothing & hoodie brand launch karna',
  founderExperience: 'University societies mein events & merchandise coordination ki hai',
  businessKnowledgeDepth:
    'Online e-commerce courses, Faisalabad textile suppliers aur local Instagram brands ki research ki hai',
  founderStrengths: 'Visual branding, social media content, aur fast communication',
  founderWeaknessesAndGaps: 'Kam initial budget aur Meta ads scaling ka darr',
  businessModelFormat: 'A — Koi physical ya digital product farokht karunga',
  customerPainPoint: 'B — Logon ko behtar mayar, sahulat ya naya tajurba degi',
  realCustomerValidation:
    'A — Haan, maine mumkinah gahakon se baat ki hai aur unhone dilchaspi dikhayi hai',
  payingMarketProof:
    'A — Haan, log pehle se doosron ko paisa de rahe hain—main behtar hal dunga',
  competitionIntensity: 'B — Bohot se karobar hain, muqabla kaafi zyada hai',
  uniqueCompetitiveEdge: 'B — Munfarid product, sahulat ya customer ka behtar tajurba',
  marketIntelligenceLevel:
    'A — Mujhe gahakon, qeematon aur hareefon ka kaafi ilm hai',
  targetMarketScope: 'B — Poore Pakistan ya online bain-ul-aqwami gahak',
  initialCapitalBracket: '1 Lakh rupay se kam',
  existingAssets:
    'Laptop, computer ya machinery, Maujooda gahak ya social media audience',
  teamExecutionModel: 'A — Main khud tamam kaam sambhalunga',
  financialRunway: '3 se 6 mah',
  launchReadiness:
    'B — Mehdood wasail ke saath chhotay paimane par lean launch karunga aur aamdani se barhaunga',
  thirtyDayActionPlan:
    '1) Supplier se 3 samples shoot karna 2) WhatsApp pre-order page banana 3) Pehle 15 orders close karna',
  fundingFlexibility:
    'B — Bina sarmaye ya pre-orders, partnership aur skill/service ke zariye shuru karunga',
  failurePreparedness:
    'B — Kharch rok kar gahakon se feedback lunga aur business model tabdeel karunga',
  riskManagementLimit: 'Maximum PKR 35,000 test loss ke baad design ya model pivot karunga',
  adaptabilityScore:
    'B — Customer, pricing, model aur zaroorat parne par poora idea bhi tabdeel dunga',
  founderCommitmentAndPreMortem:
    'Part-time parhai ke saath 4 ghante rozana — sab se bara risk fake COD returns aur galat ad targeting hai',
  nameAndAge: 'Saad Humayun, 23, Lahore',
  ideaSummary:
    'Pakistani university students ke liye minimalist modest clothing & hoodie brand launch karna',
  ideaCategory: 'E-Commerce & Online Brand',
  budget: '1 Lakh rupay se kam',
  customerProblem: 'Better Quality / Trust',
  targetMarket: 'Poora Pakistan',
  currentSkills: 'Visual branding, social media content, aur fast communication',
  dailyTimeTimeline: '3 se 6 mah',
  biggestFear: 'Maximum PKR 35,000 test loss ke baad design ya model pivot karunga',
};

function inferCategoryFromIdeaText(ideaText?: string, formatText?: string): string {
  const combined = `${ideaText || ''} ${formatText || ''}`.toLowerCase();
  if (
    combined.includes('saas') ||
    combined.includes('app') ||
    combined.includes('software') ||
    combined.includes('ai ') ||
    combined.includes('website') ||
    combined.includes('tech') ||
    combined.includes('automation')
  ) {
    return 'IT, App & AI Tech';
  }
  if (
    combined.includes('agency') ||
    combined.includes('freelanc') ||
    combined.includes('marketing') ||
    combined.includes('service') ||
    combined.includes('hunar') ||
    combined.includes('consult')
  ) {
    return 'Agency / Freelance Service';
  }
  if (
    combined.includes('dukan') ||
    combined.includes('shop') ||
    combined.includes('food') ||
    combined.includes('restaurant') ||
    combined.includes('clinic') ||
    combined.includes('cafe') ||
    combined.includes('salon')
  ) {
    return 'Physical / Local Business';
  }
  return 'E-Commerce & Online Brand';
}

export function mapIdeaQuestionToLegacyAnswers(
  qId: IdeaQuestionId | keyof IdeaAnswers,
  answerText: string,
  baseAnswers: IdeaAnswers
): IdeaAnswers {
  const next: IdeaAnswers = { ...baseAnswers };
  if (qId === 'founderIdentity') {
    next.nameAndAge = answerText;
  } else if (qId === 'coreBusinessIdea') {
    next.ideaSummary = answerText;
    next.ideaCategory = inferCategoryFromIdeaText(answerText, next.businessModelFormat);
  } else if (qId === 'businessModelFormat') {
    next.ideaCategory = inferCategoryFromIdeaText(next.coreBusinessIdea || next.ideaSummary, answerText);
  } else if (qId === 'customerPainPoint') {
    next.customerProblem = answerText;
  } else if (qId === 'targetMarketScope') {
    next.targetMarket = answerText;
  } else if (qId === 'initialCapitalBracket') {
    next.budget = answerText;
  } else if (qId === 'founderStrengths') {
    next.currentSkills = answerText;
  } else if (qId === 'financialRunway') {
    next.dailyTimeTimeline = answerText;
  } else if (qId === 'founderWeaknessesAndGaps' || qId === 'riskManagementLimit' || qId === 'founderCommitmentAndPreMortem') {
    next.biggestFear = answerText;
  }
  return next;
}

export function extractCityFromIdeaQ1(nameAndAge?: string): string {
  if (!nameAndAge) return 'Pakistan';
  const parts = nameAndAge.split(',').map((p) => p.trim()).filter(Boolean);
  if (parts.length >= 3) return parts[2];
  const lower = nameAndAge.toLowerCase();
  if (lower.includes('lahore')) return 'Lahore';
  if (lower.includes('karachi')) return 'Karachi';
  if (lower.includes('islamabad') || lower.includes('rawalpindi')) return 'Islamabad / Rawalpindi';
  if (lower.includes('faisalabad')) return 'Faisalabad';
  if (lower.includes('multan')) return 'Multan';
  if (lower.includes('peshawar')) return 'Peshawar';
  if (lower.includes('quetta')) return 'Quetta';
  if (lower.includes('sialkot')) return 'Sialkot';
  if (lower.includes('gujranwala')) return 'Gujranwala';
  return 'Lahore';
}

export function buildIdeaEmpatheticFollowUp(
  prevQIndex: number,
  userAnswer: string,
  updatedAnswers: IdeaAnswers,
  nextPrompt: string,
  lang: Language
): string {
  const firstName = extractFirstName(
    updatedAnswers.founderIdentity || updatedAnswers.nameAndAge
  );
  const ans = userAnswer.trim();
  const shortAns = ans.length > 64 ? `${ans.slice(0, 61)}...` : ans;
  let ack = '';

  if (prevQIndex === 0) {
    ack =
      lang === 'roman'
        ? `Khush aamdeed, ${firstName}! Aapka founder profile record ho gaya hai — ab aapke asli business khayal par baat karte hain.`
        : `Welcome, ${firstName}! Your founder profile is recorded — now let us look closely at your business idea.`;
  } else if (prevQIndex === 1) {
    ack =
      lang === 'roman'
        ? `Wah! "${shortAns}" — aapka idea 100% encrypted vault mein mehfooz kar liya gaya hai. Ab aapke amli tajurbe par baat karte hain.`
        : `Awesome! "${shortAns}" has been locked securely inside your encrypted vault. Now let us understand your practical background.`;
  } else if (prevQIndex === 2) {
    ack =
      lang === 'roman'
        ? `Shabash! Yeh tajurba aapke launch mein bohat kaam aayega.`
        : `Great! That hands-on experience is a real asset for your launch.`;
  } else if (prevQIndex === 3) {
    ack =
      lang === 'roman'
        ? `Zabardast — industry ka ilm kisi bhi karobar mein ghaltiyan aadhi kar deta hai.`
        : `Got it—domain knowledge cuts beginner mistakes in half.`;
  } else if (prevQIndex === 4) {
    ack =
      lang === 'roman'
        ? `Bohat umda! Aapki strengths "${shortAns}" aapke idea ka sab se mazboot engine banengi.`
        : `Impressive! Leveraging "${shortAns}" gives you an immediate edge.`;
  } else if (prevQIndex >= 6 && prevQIndex <= 23) {
    ack =
      lang === 'roman'
        ? `Noted! Yeh signal aapke Venture Blueprint mein shaamil ho gaya hai.`
        : `Noted! That signal is factored directly into your Venture Blueprint.`;
  }

  return ack ? `${ack}\n\n${nextPrompt}` : nextPrompt;
}

export function generateIdeaBlueprint(
  answers: IdeaAnswers,
  lang: Language
): IdeaBlueprint {
  const identity = answers.founderIdentity || answers.nameAndAge || 'Founder, Pakistan';
  const ideaText = answers.coreBusinessIdea || answers.ideaSummary || 'Custom Venture Blueprint';
  const formatText = answers.businessModelFormat || '';
  const category =
    answers.ideaCategory || inferCategoryFromIdeaText(ideaText, formatText);
  const budget =
    answers.initialCapitalBracket || answers.budget || '1 Lakh rupay se kam';
  const problem =
    answers.customerPainPoint || answers.customerProblem || 'Saves Time / Convenience';
  const market =
    answers.targetMarketScope || answers.targetMarket || 'Poora Pakistan';
  const skills =
    answers.founderStrengths || answers.currentSkills || 'Sales & Execution';
  const weaknessGap =
    answers.founderWeaknessesAndGaps || answers.biggestFear || 'Capital & Customer Acquisition';
  const validationText = answers.realCustomerValidation || '';
  const payingProofText = answers.payingMarketProof || '';
  const competitionText = answers.competitionIntensity || '';
  const edgeText = answers.uniqueCompetitiveEdge || '';
  const intelligenceText = answers.marketIntelligenceLevel || '';
  const assetsText = answers.existingAssets || '';
  const teamText = answers.teamExecutionModel || '';
  const runwayText = answers.financialRunway || answers.dailyTimeTimeline || '1 se 3 mah';
  const launchText = answers.launchReadiness || '';
  const thirtyDayPlan = answers.thirtyDayActionPlan || '';
  const fundingFlexText = answers.fundingFlexibility || '';
  const failurePrepText = answers.failurePreparedness || '';
  const stopLossText = answers.riskManagementLimit || '';
  const adaptabilityText = answers.adaptabilityScore || '';
  const preMortemText = answers.founderCommitmentAndPreMortem || '';

  const catLower = category.toLowerCase();
  const budgetLower = budget.toLowerCase();
  const marketLower = market.toLowerCase();

  const isEcom = catLower.includes('e-commerce') || catLower.includes('brand');
  const isTech = catLower.includes('it') || catLower.includes('tech') || catLower.includes('ai');
  const isPhysical = catLower.includes('physical') || catLower.includes('local');
  const isAgency = catLower.includes('agency') || catLower.includes('freelance');

  // Dynamic 25-Signal Venture Viability Score calculation
  let score = 58;

  // Submit 01 signals
  if ((answers.founderExperience || '').trim().length > 15) score += 4;
  if ((answers.businessKnowledgeDepth || '').trim().length > 15) score += 3;
  if ((answers.founderStrengths || '').trim().length > 12) score += 3;

  // Submit 02 signals
  if (validationText.startsWith('A')) score += 8;
  else if (validationText.startsWith('B')) score -= 3;
  if (payingProofText.startsWith('A')) score += 7;
  else if (payingProofText.startsWith('B')) score -= 4;

  // Submit 03 signals
  if (competitionText.startsWith('A')) score += 4;
  if (edgeText.startsWith('B')) score += 4;
  else if (edgeText.startsWith('A')) score += 3;
  if (intelligenceText.startsWith('A')) score += 5;
  if (
    marketLower.includes('pakistan') ||
    marketLower.includes('bain-ul-aqwami') ||
    marketLower.includes('dollar') ||
    marketLower.includes('international')
  ) {
    score += 5;
  } else {
    score += 2;
  }

  // Submit 04 signals
  if (budgetLower.includes('nahi') || budgetLower.includes('zero')) {
    score += isPhysical || isEcom ? -8 : 2;
  } else if (budgetLower.includes('1 lakh se kam') || budgetLower.includes('10k')) {
    score += isPhysical ? -3 : 4;
  } else if (budgetLower.includes('1 se 5') || budgetLower.includes('5 se 20')) {
    score += 6;
  } else {
    score += 8;
  }
  if (assetsText && !assetsText.toLowerCase().includes('koi khas waseela nahi')) {
    score += 4;
  }
  if (runwayText.includes('3 se 6') || runwayText.includes('6 se 12') || runwayText.includes('1 saal')) {
    score += 4;
  } else if (runwayText.includes('1 mah se kam')) {
    score -= 3;
  }

  // Submit 05 War-Room signals
  if (launchText.startsWith('B')) score += 5;
  if (fundingFlexText.startsWith('B')) score += 4;
  if (failurePrepText.startsWith('B')) score += 5;
  if (adaptabilityText.startsWith('B')) score += 4;
  if (stopLossText.trim().length > 10) score += 2;

  const viabilityScore = Math.max(44, Math.min(96, score));

  const pivotNeeded =
    viabilityScore < 72 ||
    validationText.startsWith('B') ||
    launchText.startsWith('A') ||
    ((budgetLower.includes('nahi') || budgetLower.includes('1 lakh se kam')) &&
      (isEcom || isPhysical));

  const verdictBadge =
    viabilityScore >= 82
      ? 'High-Potential Lean Venture'
      : viabilityScore >= 68
      ? 'Strong Lean Opportunity'
      : 'Pivot-First Recommended';

  const firstName = extractFirstName(identity);

  const verdictHeadline =
    lang === 'roman'
      ? viabilityScore >= 82
        ? `${viabilityScore}% Viable — Market Proof & Founder Mindset Dono Mazboot Hain`
        : viabilityScore >= 68
        ? `${viabilityScore}% Viable — Buniyadi Idea Strong Hai, Lean Test Se Risk Zero Karein`
        : `${viabilityScore}% Viable — Bina Customer Validation Bara Paisa Lagana Khatarnaak Hai`
      : viabilityScore >= 82
      ? `${viabilityScore}% High-Potential — Strong Market Proof & Lean Execution Mindset`
      : viabilityScore >= 68
      ? `${viabilityScore}% Viable — Good Core Concept, Validate Lean Before Spending`
      : `${viabilityScore}% Viable — High Capital Risk Unless Pivoted to Pre-Orders First`;

  const fatimaNote =
    lang === 'roman'
      ? `Pyare ${firstName}, aapke 25 answers aur War-Room signals ka tajziya karne ke baad haqeeqat yeh hai: aapka idea ("${ideaText}") "${problem}" par kaam karta hai. Aapke maujooda budget ("${budget}"), runway ("${runwayText}") aur weakness ("${weaknessGap}") ko dekhte hue heavy stock, mehengi shop ya lamba coding build shuru karne se pehle 7-Day Pre-Order Validation zaroori hai!`
      : `Dear ${firstName}, after auditing all 25 signals from your Founder DNA & War-Room, here is the unfiltered truth: your venture ("${ideaText}") targets "${problem}". Considering your capital ("${budget}"), runway ("${runwayText}"), and key bottleneck ("${weaknessGap}"), lock paying pre-orders within 7 days before committing heavy capital.`;

  // Brutally Honest Flaw & Failure Audit points (synthesized from 25 answers)
  const flawAuditPoints: string[] = [
    validationText.startsWith('B')
      ? lang === 'roman'
        ? 'Blind-Spot Alert (Unvalidated Customers): Aapne abhi tak asli gahakon se baat nahi ki — sirf apni observation par paisa lagane se 70% startups pehle 90 din mein fail ho jate hain.'
        : 'Blind-Spot Alert (Unvalidated Demand): You have not spoken to real paying prospects yet—building solely on assumptions causes 70% of early failures.'
      : lang === 'roman'
      ? 'Validation Gap Warning: Zubani "haan, acha hai" aur asli advance payment mein zameen aasmaan ka farq hota hai — pehle paid pre-orders se proof lein.'
      : 'Validation Rigor Warning: Verbal compliments are not revenue—insist on small paid deposits or firm pre-orders before scaling.',
    payingProofText.startsWith('B')
      ? lang === 'roman'
        ? 'Market Education Tax: Naye concept mein gahakon ko aadat dalne aur samjhane par waqt aur ad spend zyada lagta hai — isay chhotay niche se shuru karein.'
        : 'Market Education Tax: New behavioral concepts burn extra budget educating buyers—start with one ultra-specific early-adopter niche.'
      : competitionText.startsWith('B')
      ? lang === 'roman'
        ? 'Crowded Market Trap: Muqabla kaafi zyada hai — agar aap sirf sasta bechne ki koshish karenge to margins khatam ho jayenge; sharp niche aur speed par jeetein.'
        : 'Crowded Market Trap: High competition punishes generic offers—win via sharper positioning and response speed instead of price wars.'
      : lang === 'roman'
      ? `Capital & Runway Pressure: Aapka "${runwayText}" survival runway aur "${weaknessGap}" bottleneck is baat ka taqaza karta hai ke fixed monthly kharch zero ke qareeb rakhein.`
      : `Runway Constraint: With "${runwayText}" runway and "${weaknessGap}", keep fixed monthly overhead near zero until cashflow turns positive.`,
    launchText.startsWith('A') || failurePrepText.startsWith('A')
      ? lang === 'roman'
        ? 'Sunk-Cost Danger: Mukammal setup ke baad ads par mazeed paisa jhonkna bina customer feedback ke sarmaya dobo sakta hai — pehle offer fix karein.'
        : 'Sunk-Cost Danger: Pouring extra ad money into a non-converting offer accelerates losses—fix the offer using direct customer objections first.'
      : preMortemText
      ? lang === 'roman'
        ? `Pre-Mortem Risk Guard: Aapne khud "${preMortemText}" ko failure risk pehchana hai — isay Day 1 se KPI dashboard par track karna lazmi hai.`
        : `Pre-Mortem Risk Guard: You identified "${preMortemText}" as your core failure risk—track this metric weekly from Day 1.`
      : lang === 'roman'
      ? `Founder Bottleneck: "${weaknessGap}" ko akele hal karne ke bajaye template workflows aur micro-testing se risk kam karein.`
      : `Execution Bottleneck: Address "${weaknessGap}" via lean templates and micro-experiments rather than perfectionism.`,
  ];

  let greenFlags: string[] = [];
  let redFlags: string[] = [];
  let pivotTitle = '';
  let pivotSummary = '';
  let leanMvpSteps: string[] = [];
  let zeroRiskLaunchFormula: string[] = [];

  if (isEcom) {
    greenFlags = [
      `Pakistan mein digital COD & social commerce rapid grow kar raha hai — "${market}" mein repeat buyer potential hai.`,
      `Aapki strengths (${skills}) aur edge (${edgeText || 'Quality & Experience'}) brand ko generic pages se alag khara karti hain.`,
      validationText.startsWith('A')
        ? 'Aapne pehle hi mumkinah gahakon se baat karke initial interest verify kar liya hai.'
        : 'Lean sample-first reel testing se bina heavy stock ke demand verify ki ja sakti hai.',
    ];
    redFlags = [
      'Bina customer pre-orders ke bulk inventory khareedne se capital block aur dead stock ka khatra rehta hai.',
      'Fake COD returns (RTO 18%–28%) agar WhatsApp confirmation call na ho to profit khatam kar dete hain.',
      `Key Gap Alert: "${weaknessGap}" aur "${runwayText}" runway ko dekhte hue fixed warehouse ya mehengi custom site avoid karein.`,
    ];
    pivotTitle = pivotNeeded
      ? 'Zero-Inventory Sample Reel & Pre-Order MVP Formula'
      : 'High-Margin Micro-Collection Lean Launch Formula';
    pivotSummary =
      'Bulk inventory ya dukaan rent par paisa phansane ke bajaye supplier ke 3 sample pieces ki viral daylight reels shoot karein aur WhatsApp + COD pre-orders se pehle 15 buyers verify karein.';
    leanMvpSteps = [
      'Supplier se 2–3 sample pieces le kar mobile par crisp daylight demo reels shoot karein.',
      'Simple 1-Page Offer / WhatsApp Business Catalog banayein aur clear delivery promise set karein.',
      'Pehle 15 orders manually WhatsApp voice/call confirm karke ship karein taake RTO 5% se neeche rahe.',
    ];
    zeroRiskLaunchFormula = [
      `Assets Leverage (${assetsText || 'Mobile & Laptop'}): Heavy store setup ke bajaye zero-rent home dispatch aur supplier drop-pick model use karein.`,
      `Capital Protection (${budget}): Kul budget ka 70% testing aur creatives par reserve rakhein, bulk stock par nahi.`,
      `Team Model (${teamText || 'Solo Founder'}): Jab tak rozana 10 consistent orders na aayein, khud fulfillment aur customer feedback handle karein.`,
    ];
  } else if (isTech || isAgency) {
    greenFlags = [
      `Low capital advantage — "${budget}" aur "${runwayText}" runway tech/service MVP launch karne ke liye bilkul suitable hain.`,
      `"${market}" mein businesses fast automation, websites aur revenue-driving retainers ke liye high margin pay karte hain.`,
      `Aapki strengths (${skills}) client trust aur fast prototype delivery mein direct faida dein gi.`,
    ];
    redFlags = [
      'Mahinon tak silent coding ya website perfection mein waqt zaya karna bina kisi paying client ke.',
      'Sab services ek sath bechne se buyers confuse hote hain — 1 sharp flagship offer zaroori hai.',
      `Key Gap Alert: "${weaknessGap}" ko overcome karne ke liye 48-hour live working demo pitch model apnayein.`,
    ];
    pivotTitle = '48-Hour Working Micro-Demo Agency MVP Formula';
    pivotSummary =
      'Puri app ya heavy agency setup banane ke bajaye 3 target businesses ko 48-hour working prototype / AI workflow demo dikha kar advance retainer close karein.';
    leanMvpSteps = [
      'Sirf 1 high-value niche chunein (Clinics, Real Estate, E-Commerce ya Local Brands).',
      'Apne existing tools se 2 live working clickable demos ya automations tayyar karein.',
      'Rozana 10 decision-makers ko personalized 60-second Loom / WhatsApp video demo bhejein.',
    ];
    zeroRiskLaunchFormula = [
      `Zero-Capital Launch (${fundingFlexText.startsWith('B') ? 'Pre-Order & Skill Ready' : 'Lean Service First'}): Pehli 50% advance payment client se le kar execution start karein.`,
      `Assets Leverage (${assetsText || 'Laptop & Internet'}): Zero office rent — remote cloud tools aur WhatsApp/Zoom discovery calls par operate karein.`,
      'Recurring Cashflow: Ek $250–$500 ya PKR 45k/mo retainer client aapka agle 3 mah ka runway secure kar deta hai.',
    ];
  } else if (isPhysical) {
    greenFlags = [
      `Local demand ("${market}") mein trust aur fast neighborhood delivery se strong repeat customers bante hain.`,
      `Aapki strengths (${skills}) aur "${problem}" focus word-of-mouth referrals ko tezi se barhata hai.`,
      'WhatsApp + Google Maps + Instagram Reels add karne se dukaan rent ke baghair bhi orders milte hain.',
    ];
    redFlags = [
      'Heavy dukaan rent, advance pagri aur interior par shuru mein hi savings khatam kar dena.',
      'Sirf walk-in customers par bharosa karna jab ke log ab local WhatsApp delivery prefer karte hain.',
      `Key Gap Alert: "${weaknessGap}" aur "${runwayText}" runway ki wajah se fixed monthly rent se bachein.`,
    ];
    pivotTitle = 'Cloud / Home-Setup & WhatsApp Pre-Order MVP Formula';
    pivotSummary =
      'Commercial dukaan aur furniture par capital phansane ke bajaye ghar/cloud setup + local WhatsApp delivery aur micro-influencer trial boxes se pehle 50 paid orders prove karein.';
    leanMvpSteps = [
      'Sirf 3 best-selling items ka clear menu/catalog Canva aur WhatsApp Business par banayein.',
      'Apne shehar ke local community groups aur 5 micro-creators ko tasting/trial samples bhejein.',
      'Jab rozana 10+ consistent orders 30 din tak aayein tab hi commercial space rent karein.',
    ];
    zeroRiskLaunchFormula = [
      `Rent-Free Start (${budget}): Ibtidai 60 din ghar/cloud model se chalayein aur har order ki unit profit margin track karein.`,
      `Assets Leverage (${assetsText || 'Local Network'}): Maujooda rabton aur qareebi ilaqe mein zero-ad delivery zones banayein.`,
      'Cash-on-Delivery & Advance Discipline: Bulk supplies sirf confirmed weekly demand ke mutabiq khareedein.',
    ];
  } else {
    greenFlags = [
      'Minimum financial risk — aapki skill, strengths aur direct outreach sab se bara sarmaya hain.',
      `Market mein reliable specialists ki sakht kami hai jahan "${problem}" value create karta hai.`,
      'Local aur online dono channels se steady cashflow banaya ja sakta hai.',
    ];
    redFlags = [
      'Bina fixed pricing packages ke kaam karne se customers kam rate par bargain karte hain.',
      'Before/after proof na hone se naye prospects decision lene mein waqt lagate hain.',
      `Key Gap Alert: "${weaknessGap}" aur "${runwayText}" ko handle karne ke liye pre-payment milestone zaroori hai.`,
    ];
    pivotTitle = 'Productized Offer + Pre-Order Funnel MVP Formula';
    pivotSummary =
      'Apne idea ya hunar ko random kaam ke bajaye ek fixed-price branded offer mein convert karein aur WhatsApp discovery + proof se pehle 5 paid bookings lock karein.';
    leanMvpSteps = [
      '3 clear starter packages (Basic, Standard, Pro) aur exact delivery timeline define karein.',
      'Pehle 3 clients ko fast turnaround par serve karke real video/WhatsApp testimonials record karein.',
      'Daily 15 outreach messages bhej kar 7 din mein pehla cash deposit confirm karein.',
    ];
    zeroRiskLaunchFormula = [
      `Zero-Loss Entry (${budget}): Hardware ya office lene ke bajaye service/pre-order deposits se business fund karein.`,
      `Execution Focus (${teamText || 'Lean Team'}): Pehle sirf 1 core offer par focus karein taake quality aur speed top rahe.`,
      'Cashflow Buffer: Har sale ka 30% emergency & growth reserve mein alag rakhein.',
    ];
  }

  const sevenDayTest = [
    {
      day: 'Day 1–2',
      task:
        lang === 'roman'
          ? '1-Page Offer & WhatsApp Business Catalog banayein (bina kisi stock, dukaan ya mehngi website ke).'
          : 'Create a simple 1-page offer & WhatsApp Business catalog (zero inventory or custom code).',
      signal: 'Clear offer + price ready',
    },
    {
      day: 'Day 3–4',
      task:
        lang === 'roman'
          ? '20 target customers ko Day-1 Action Kit scripts bhejein aur unki asli objections note karein.'
          : 'Send Day-1 Action Kit scripts to 20 real prospects and log honest buyer objections.',
      signal: '8+ genuine replies / inquiries',
    },
    {
      day: 'Day 5–6',
      task:
        lang === 'roman'
          ? 'Chota PKR 1,500–2,000 test ya 15 direct demo pitches run karein aur conversion rate check karein.'
          : 'Run a micro PKR 1,500 test or 15 direct pitches and measure conversion rate.',
      signal: '3+ serious buying leads',
    },
    {
      day: 'Day 7',
      task:
        lang === 'roman'
          ? 'Kam az kam 1–2 paid advance/pre-orders confirm karein — agar log pay karein to green light!'
          : 'Collect at least 1–2 paid deposits or pre-orders—paid validation = green light to scale!',
      signal: 'First PKR/USD cash commitment',
    },
  ];

  const stopLossShieldRule = stopLossText
    ? lang === 'roman'
      ? `Aapka Tay Karda Stop-Loss Shield: "${stopLossText}" — is had se ek rupaya bhi upar kharch karne se pehle marketing rok kar gahakon ke feedback par model pivot karein.`
      : `Your Defined Stop-Loss Shield: "${stopLossText}" — freeze all ad/inventory spend the moment this threshold is hit and pivot using direct customer feedback.`
    : lang === 'roman'
    ? 'Strict 45-Day / 20% Capital Stop-Loss Shield: Agar test budget ka 20% kharch karne ke baad bhi 3 paid customers na aayein to kharch turant rok kar offer angle badlein.'
    : 'Strict 45-Day / 20% Capital Stop-Loss Shield: Pause spend immediately if spending 20% of test capital yields fewer than 3 paying customers, then pivot the offer.';

  const planBShield = {
    triggerNote: stopLossShieldRule,
    changes: [
      lang === 'roman'
        ? `1. Offer Angle Pivot (B2C se B2B): Saste individual buyers ke bajaye apna solution 5–10 local businesses ko bulk ya monthly retainer par offer karein.`
        : '1. Pivot from Low-Ticket B2C to B2B Retainers: Package the same core value for 5–10 businesses with reliable margins.',
      lang === 'roman'
        ? `2. Skill-First Cashflow Shield: Smart Learning A-to-Z skills (${skills}) ko freelance/service clients par monetize karke steady PKR 45k–90k/mo income lock karein.`
        : `2. Skill-First Cashflow Shield: Monetize your core strengths (${skills}) for paying clients to lock PKR 45k–90k/mo before reinvesting.`,
    ],
  };

  const roadmap306090 = [
    {
      horizon: 'Day 1–30 · Validation & First Revenue',
      focus:
        thirtyDayPlan.trim().length > 8
          ? `User Target: ${thirtyDayPlan}`
          : 'Lean offer launch + 20 real prospect conversations + first 3–5 paid pre-orders',
      deliverables: [
        '1-Page WhatsApp / landing offer aur sample demo assets publish karein.',
        'Kam az kam 20 target buyers se feedback le kar pricing aur promise refine karein.',
        'Stop-Loss Limit monitor karte hue pehli 3–5 paid sales close karein.',
      ],
    },
    {
      horizon: 'Day 31–60 · Repeatable Sales Engine',
      focus: 'Customer testimonials, repeatable outreach/ads funnel & zero-waste fulfillment',
      deliverables: [
        'Pehle buyers se video/WhatsApp reviews le kar trust proof add karein.',
        'Weekly unit economics (Customer Acquisition Cost vs Net Margin) track karein.',
        'Jo channel sab se zyada orders de raha hai sirf usi par 80% time & budget lagayein.',
      ],
    },
    {
      horizon: 'Day 61–90 · Scale or Smart Pivot Gate',
      focus: 'Profit reinvestment, workflow automation & Plan B checkpoint',
      deliverables: [
        'Agar net profit positive hai to micro-delegation aur winning SKU/service expand karein.',
        'Agar margin ya demand weak hai to Plan B Failure Shield ke mutabiq B2B/adjacent pivot trigger karein.',
        '90-day profit reserve alag lock karke agle quarter ka growth target set karein.',
      ],
    },
  ];

  // Match into Smart Learning ecosystem track
  const mappedAnswers: StudentAnswers = {
    nameAndAge: identity,
    city: extractCityFromIdeaQ1(identity),
    education: 'Bachelors / University',
    device: isTech || isEcom ? 'Laptop / PC Hai 💻' : 'Sirf Mobile Hai 📱',
    dailyHours: runwayText.includes('6') || runwayText.includes('saal')
      ? '6+ Hours Full Focus'
      : '3–4 Hours Daily',
    experience: answers.founderExperience || skills,
    interest: isEcom
      ? 'E-Commerce & Online Business 🛒'
      : isTech
      ? 'AI, Tech & Coding 🤖'
      : 'Marketing, Ads & Sales 📈',
    englishLevel: marketLower.includes('bain-ul-aqwami') || marketLower.includes('dollar')
      ? 'Fluent English'
      : 'Samajh Leta Hoon (Intermediate)',
    careerGoal: 'Apna Online Brand / Business',
    biggestFear: weaknessGap,
  };
  const tracks = generateCareerRecommendations(mappedAnswers, lang);
  const matchedTrack = tracks[0];

  const shortIdeaLabel = ideaText.length > 48 ? `${ideaText.slice(0, 48)}...` : ideaText;

  const actionKit: DayOneActionKitData = {
    whatsappScripts: [
      {
        title: 'Warm Friend & Network Validation Script',
        script: `Assalam-o-Alaikum! Main ${firstName} baat kar raha/rahi hoon. Main ek naya project "${shortIdeaLabel}" launch kar raha/rahi hoon jo ${problem} solve karta hai. Sirf 30 seconds dein—kya aapko lagta hai log isay use karenge, aur aap isay pehli dafa test karna pasand karenge?`,
      },
      {
        title: 'Cold Prospect / First 10 Clients Pitch',
        script: `Assalam-o-Alaikum Sir/Ma'am! Maine notice kiya ke ${market} mein aksar "${problem}" ka issue aata hai. Humne "${shortIdeaLabel}" ke zariye ek fast, reliable solution tayar kiya hai. Agar aap chahein to main aapko bina kisi advance risk ke ek quick demo / sample bhej sakta hoon?`,
      },
    ],
    secondaryTabTitle: '3 Winning Facebook / TikTok Ad Hooks',
    secondaryCards: [
      {
        title: 'Hook 1 — Direct Pain Callout (First 3 Seconds)',
        copy: `"Agar aap bhi ${problem} ki wajah se pareshan hain aur baar baar paise zaya kar chuke hain, to yeh 30-second video skip mat karein..."`,
      },
      {
        title: 'Hook 2 — Local Proof & Curiosity',
        copy: `"${extractCityFromIdeaQ1(identity)} ke logon ne pehle hi haftay mein is tarah ${shortIdeaLabel} se apni problem solve ki — dekhein live result!"`,
      },
      {
        title: 'Hook 3 — Zero-Risk Trial Offer',
        copy: `"Pehle quality check karein, phir bharosa karein! Sirf is haftay ke pehle 15 customers ke liye special VIP launch offer available hai."`,
      },
    ],
    surveyQuestions: [
      `1. Jab aapko "${problem}" ka samna hota hai to abhi aap isay kaise solve karte hain?`,
      '2. Purane solution ya market options mein sab se bari kami kya lagti hai?',
      `3. Agar "${shortIdeaLabel}" aapka yeh masla aasan kar de to aap iske liye kitni qeemat munasib samjhenge?`,
      '4. Kya cheez aapko naye brand ya service par pehli baar bharosa karne par majboor karti hai?',
      '5. Agar hum next week beta launch karein to kya aap pehle 10 test users mein shamil honge?',
    ],
  };

  const founderReadinessNote =
    lang === 'roman'
      ? `Founder Profile: ${identity} · Strengths: ${skills} · Team: ${teamText || 'Solo Founder'} · Runway: ${runwayText} · Adaptability: ${adaptabilityText || 'Lean Pivot Ready'}`
      : `Founder Profile: ${identity} · Strengths: ${skills} · Team: ${teamText || 'Solo Founder'} · Runway: ${runwayText} · Adaptability: ${adaptabilityText || 'Lean Pivot Ready'}`;

  return {
    ideaTitle: ideaText,
    ideaCategory: category,
    budgetTier: budget,
    viabilityScore,
    verdictBadge,
    verdictHeadline,
    fatimaNote,
    pivotNeeded,
    pivotTitle,
    pivotSummary,
    leanMvpSteps,
    greenFlags,
    redFlags,
    sevenDayTest,
    planBShield,
    executiveReport: {
      founderReadinessNote,
      flawAuditPoints,
      zeroRiskLaunchFormula,
      stopLossShieldRule,
      roadmap306090,
    },
    actionKit,
    matchedTrack,
  };
}

export function generateCareerDayOneActionKit(
  answers: StudentAnswers,
  track: CareerTrack,
  lang: Language
): DayOneActionKitData {
  const firstName = extractFirstName(answers.nameAndAge);
  const city = answers.city || 'Pakistan';
  const proudProof = (answers.proudAchievement || '').trim();
  const financialKey = answers.submit10Details?.s10_q02_financial_reality?.selectedKey;
  const locationPref = answers.submit10SubAnswers?.s10_q03_location_preference || '';

  const proofLine = proudProof
    ? ` Recently, I achieved/completed: ${proudProof}.`
    : '';
  const starterOfferLine =
    financialKey === 'C' || financialKey === 'B'
      ? ' Agar aap chahein toh hum is haftay ek quick low-cost trial deliverable se shuru kar sakte hain taake aapko 48 ghante mein result nazar aaye.'
      : ' Agar aap chahein toh hum is haftay ek chote starter package se shuru kar sakte hain taake aapko pehle result nazar aaye.';
  const remoteScopeNote = locationPref.toLowerCase().includes('abroad') || locationPref.toLowerCase().includes('international')
    ? 'Remote Global · International Standards'
    : `Serving ${city} & Global Remote Teams`;

  return {
    whatsappScripts: [
      {
        title:
          lang === 'roman'
            ? 'Local Business / Agency Outreach Script'
            : 'Local Business / Agency Outreach Script',
        script: `Assalam-o-Alaikum! Mera naam ${firstName} hai (${city} se). Main ${track.title} specialist hoon. Maine aapka page/business check kiya aur ek choti si improvement notice ki jo aapki leads aur sales barha sakti hai. Kya main aapke liye ek free 1-minute sample demo bhej sakta hoon?`,
      },
      {
        title:
          lang === 'roman'
            ? 'Direct Client Closing Follow-Up'
            : 'Direct Client Closing Follow-Up',
        script: `Assalam-o-Alaikum! Umeed hai aap khairiyat se honge. Jo sample maine share kiya tha us par aapka feedback janna tha—${starterOfferLine}`,
      },
    ],
    secondaryTabTitle: 'Upwork & Fiverr Profile Bio',
    secondaryCards: [
      {
        title: 'High-Converting Upwork Headline & Bio',
        copy: `${track.title} Specialist | ${remoteScopeNote}\n\nHi! I'm ${firstName}, specializing in ${track.title} for startups and growing businesses.${proudProof ? proofLine : ''} I focus on clean delivery, fast communication, and measurable ROI—starting with a clear milestone plan before you spend a dollar.`,
      },
      {
        title: 'Winning Fiverr / Direct Proposal Opener',
        copy: `"Hi! I reviewed your brief carefully and already sketched a quick 3-step solution for your project. Let's hop on a quick 5-minute chat or I can send a 60-second walkthrough video showing exactly how I will deliver this."`,
      },
    ],
    surveyQuestions: [
      '1. What is the #1 bottleneck slowing down your team or business growth this month?',
      '2. Have you hired a freelancer or agency for this before—what worked or disappointed you?',
      '3. What outcome in the next 30 days would make this project a 10/10 win for you?',
      '4. Do you prefer weekly milestone check-ins on WhatsApp, Slack, or Loom video?',
      '5. What realistic timeline and budget range are you targeting for phase one?',
    ],
  };
}
