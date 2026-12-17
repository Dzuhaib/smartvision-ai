/**
 * Smart Vision Career Agent - Website Diagnostic Runner
 * Connects Career Discovery Q01-Q27 answers -> Step 1 Psychometric Engine ->
 * Live Multi-Agent Pipeline (optional) or Deterministic Bilingual Master Revelation Report.
 */

import type { CareerAnswers27Map, StudentAnswers } from '../types/career';
import {
  SEVEN_EARNING_CHANNELS,
  type CareerAssessmentInput,
  type DeterministicPsychometricDossier,
  type PreferredLanguage,
  type QuestionId,
} from './careerSchema';
import type {
  FullCareerDiagnosticReport,
  MasterRevelationPart3Item,
  MasterRevelationPart4Item,
} from './careerAgentTypes';
import type { CareerEightModuleLangContent } from '../types/intelligenceReport';
import {
  INSTITUTE_METADATA,
  MOTIVATIONAL_BANNER,
  SMART_LEARNING_DEALS,
  selectBestDeals,
} from './smartLearningCatalog';
import { analyzeCareerAssessment } from './psychometricEngine';
import {
  buildCareerAssessmentInput,
  executeSmartVisionCareerDiagnostic,
  mapReportToWebsiteModules,
  type RawUserAnswer,
  type WebsiteModuleSummary,
} from './smartVisionWebsiteAdapter';
import { renderCareerReportHtml } from './careerReportHtmlRenderer';
import {
  extractCareerFullReportBundle,
  fetchCareerReport,
} from '../services/careerAgentClient';
import { getSupabaseConfigSync } from '../services/telemetryStore';
import {
  DEFAULT_SUPABASE_URL,
  getEffectiveSupabaseCredentialsSync,
} from '../services/adminActionsClient';

export type WebsitePreferredLanguage =
  | PreferredLanguage
  | 'english'
  | 'roman'
  | 'en';

export interface CareerDiagnosticProgressEvent {
  stage: 1 | 2 | 3;
  message: string;
}

export interface GenerateWebsiteCareerDiagnosticParams {
  userName: string;
  city?: string;
  sessionId?: string;
  preferredLanguage?: WebsitePreferredLanguage;
  answers27?: CareerAnswers27Map | Partial<Record<QuestionId, RawUserAnswer>>;
  legacyAnswers?: StudentAnswers;
  onProgress?: (event: CareerDiagnosticProgressEvent) => void;
}

export type CareerGenerationSource = 'live_3_agent_ai' | 'deterministic_fallback';

export interface WebsiteCareerDiagnosticResult {
  dossier: DeterministicPsychometricDossier;
  fullReport: FullCareerDiagnosticReport;
  fullReportRomanUrdu: FullCareerDiagnosticReport;
  fullReportEnglish: FullCareerDiagnosticReport;
  printableHtml: string;
  websiteModules: WebsiteModuleSummary;
  modulesEnglish?: CareerEightModuleLangContent;
  modulesRomanUrdu?: CareerEightModuleLangContent;
  reportEnglish?: CareerEightModuleLangContent;
  reportRomanUrdu?: CareerEightModuleLangContent;
  engine?: string;
  provider?: string;
  usedLiveApi: boolean;
  generationSource: CareerGenerationSource;
  generationError?: string;
  generatedAt: string;
}

const ALL_Q_IDS: QuestionId[] = [
  'Q01', 'Q02', 'Q03', 'Q04', 'Q05', 'Q06', 'Q07', 'Q08', 'Q09',
  'Q10', 'Q11', 'Q12', 'Q13', 'Q14', 'Q15', 'Q16', 'Q17', 'Q18',
  'Q19', 'Q20', 'Q21', 'Q22', 'Q23', 'Q24', 'Q25', 'Q26', 'Q27',
];

function isEnglishLang(lang?: WebsitePreferredLanguage): boolean {
  return lang === 'english' || lang === 'en';
}

function toSchemaPreferredLanguage(lang?: WebsitePreferredLanguage): PreferredLanguage {
  return lang === 'urdu_script' ? 'urdu_script' : 'roman_urdu';
}

function normalizeRawAnswersFrom27(
  answers27?: CareerAnswers27Map | Partial<Record<QuestionId, RawUserAnswer>>,
  legacyAnswers?: StudentAnswers
): Partial<Record<QuestionId, RawUserAnswer>> {
  const out: Partial<Record<QuestionId, RawUserAnswer>> = {};

  for (const qId of ALL_Q_IDS) {
    const entry = answers27?.[qId];
    if (entry) {
      out[qId] = {
        selectedOption: entry.selectedOption,
        textResponse: entry.textResponse,
        responseTimeSeconds:
          typeof entry.responseTimeSeconds === 'number' && entry.responseTimeSeconds > 0
            ? entry.responseTimeSeconds
            : 8,
      };
    }
  }

  // Enrich Q01/Q23/Q24/Q27 from legacy answers only if Q01-Q27 entries are absent
  if (!out.Q01?.textResponse && legacyAnswers?.nameAndAge) {
    out.Q01 = {
      ...out.Q01,
      textResponse: legacyAnswers.nameAndAge,
      responseTimeSeconds: out.Q01?.responseTimeSeconds ?? 10,
    };
  }
  if (!out.Q24?.selectedOption && legacyAnswers?.device) {
    const dev = legacyAnswers.device.toLowerCase();
    out.Q24 = {
      ...out.Q24,
      selectedOption: dev.includes('mobile') && !dev.includes('laptop') ? 'B' : 'A',
      textResponse: out.Q24?.textResponse || legacyAnswers.device,
      responseTimeSeconds: out.Q24?.responseTimeSeconds ?? 8,
    };
  }
  if (!out.Q23?.selectedOption && legacyAnswers?.dailyHours) {
    const hrs = legacyAnswers.dailyHours.toLowerCase();
    const opt = hrs.includes('6') || hrs.includes('5') ? 'C' : hrs.includes('3') || hrs.includes('4') ? 'B' : 'A';
    out.Q23 = {
      ...out.Q23,
      selectedOption: opt,
      textResponse: out.Q23?.textResponse || legacyAnswers.dailyHours,
      responseTimeSeconds: out.Q23?.responseTimeSeconds ?? 8,
    };
  }
  if (!out.Q27?.textResponse && legacyAnswers?.realLifeConstraint) {
    out.Q27 = {
      ...out.Q27,
      textResponse: legacyAnswers.realLifeConstraint,
      responseTimeSeconds: out.Q27?.responseTimeSeconds ?? 12,
    };
  }

  return out;
}

function getExcerpt(input: CareerAssessmentInput, qId: QuestionId, fallback: string): string {
  const txt = input.answers[qId]?.textResponse?.trim();
  if (txt && txt.length > 0) {
    return txt.length > 160 ? `${txt.slice(0, 157)}...` : txt;
  }
  const opt = input.answers[qId]?.selectedOption;
  if (opt) {
    return `Option ${opt}`;
  }
  return fallback;
}

function getDailyHoursLabel(input: CareerAssessmentInput, english: boolean): string {
  const q23 = input.answers.Q23;
  if (q23?.textResponse?.trim()) return q23.textResponse.trim();
  if (q23?.selectedOption === 'C') return english ? '6+ focused hours daily' : 'Rozana 6+ ghantay';
  if (q23?.selectedOption === 'B') return english ? '3–5 focused hours daily' : 'Rozana 3 se 5 ghantay';
  return english ? '1–2 focused hours daily' : 'Rozana 1 se 2 ghantay';
}

function getDeviceLabel(input: CareerAssessmentInput, dossier: DeterministicPsychometricDossier, english: boolean): string {
  const q24 = input.answers.Q24;
  if (q24?.textResponse?.trim()) return q24.textResponse.trim();
  if (dossier.hardConflictConstraints.ruleC_mobileOnlyFilter) {
    return english ? 'Mobile-First / Limited PC Access' : 'Mobile-First / Mehdood Wasail';
  }
  return english ? 'Laptop/PC & Reliable Internet' : 'Laptop/PC aur Internet';
}

function getTopCareersForDossier(
  dossier: DeterministicPsychometricDossier,
  english: boolean
): Array<{
  title: string;
  match: string;
  whyFitsEn: string;
  whyFitsRoman: string;
  priceTagEn: string;
  priceTagRoman: string;
  outperformEn: string;
  outperformRoman: string;
  timelineEn: string;
  timelineRoman: string;
  scopeEn: string;
  scopeRoman: string;
}> {
  const { primary, secondary } = selectBestDeals(dossier);
  const mobileOnly = dossier.hardConflictConstraints.ruleC_mobileOnlyFilter;
  const urgentCash = dossier.hardConflictConstraints.ruleB_urgentCashTwoPhaseRequired;

  const dealCareers: Record<
    string,
    Array<{
      title: string;
      match: string;
      whyFitsEn: string;
      whyFitsRoman: string;
      priceTagEn: string;
      priceTagRoman: string;
      outperformEn: string;
      outperformRoman: string;
      timelineEn: string;
      timelineRoman: string;
      scopeEn: string;
      scopeRoman: string;
    }>
  > = {
    DIGITAL_GROWTH: [
      {
        title: 'Performance Marketing & Paid Ads Strategist',
        match: '94%',
        whyFitsEn: 'Matches your Enterprising drive and strategic persuasion instincts without forcing passive desk work.',
        whyFitsRoman: 'Aapki enterprising soch aur logon ko qail karne ki qudrat se bilkul match karta hai.',
        priceTagEn: 'Requires daily campaign metric tracking and testing budgets calmly when ads fluctuate.',
        priceTagRoman: 'Rozana ad metrics dekhna aur campaign test karne ka sabr mangta hai.',
        outperformEn: 'You combine business psychology with clear conversion targets rather than guessing blindly.',
        outperformRoman: 'Aap sirf design nahi balke business psychology aur sales results par focus karte hain.',
        timelineEn: urgentCash ? 'First local client retainer in 6–10 weeks after practical training' : '2–3.5 months to initial client retainers',
        timelineRoman: urgentCash ? 'Practical training ke baad 6–10 hafton mein pehla local client' : '2 se 3.5 maah mein pehla paid client retainer',
        scopeEn: 'High demand across Pakistani SMEs, clinics, real estate & international DTC brands.',
        scopeRoman: 'Pakistan ke local businesses, clinics, brands aur international clients mein zabardast demand.',
      },
      {
        title: 'Brand Positioning & Funnel Growth Consultant',
        match: '89%',
        whyFitsEn: 'Lets you architect complete customer journeys and lead systems using big-picture thinking.',
        whyFitsRoman: 'Big-picture soch aur complete marketing funnel banane ki salahiyat ko ujaagar karta hai.',
        priceTagEn: 'Demands clear client communication and weekly accountability on lead quality.',
        priceTagRoman: 'Client ko clear strategy samjhana aur weekly results dikhana zaroori hota hai.',
        outperformEn: 'Most freelancers sell isolated posts; you solve full revenue bottlenecks.',
        outperformRoman: 'Aam freelancers sirf posts banate hain; aap poora revenue system solve karenge.',
        timelineEn: '3–4 months to steady monthly retainers',
        timelineRoman: '3 se 4 maah mein steady monthly retainers',
        scopeEn: 'Strong fit for LinkedIn outreach, local agencies, and service-based micro-agencies.',
        scopeRoman: 'LinkedIn high-ticket clients aur apni micro-agency launch karne ke liye behtareen.',
      },
    ],
    CREATIVE_MEDIA: [
      {
        title: mobileOnly ? 'Short-Form Viral Content & Mobile Reels Strategist' : 'Short-Form Video Production & Creative Brand Strategist',
        match: '93%',
        whyFitsEn: 'Channels your expressive creativity and visual instinct into high-retention digital storytelling.',
        whyFitsRoman: 'Aapki qudrati creativity aur visual expression ko high-demand market skill mein badalta hai.',
        priceTagEn: 'Requires shipping creative work consistently even when perfectionism tempts you to delay.',
        priceTagRoman: 'Perfectionism chhor kar waqt par regular reels aur designs deliver karna zaroori hai.',
        outperformEn: 'You bring emotional resonance and authentic hooks rather than generic templates.',
        outperformRoman: 'Aapke kaam mein asli kahani aur audience hook hota hai, sirf copy-paste templates nahi.',
        timelineEn: '6–12 weeks to first creator/brand retainers',
        timelineRoman: '6 se 12 hafton mein pehle creators ya brands ke saath paid kaam',
        scopeEn: 'Every Pakistani brand, coach, and e-commerce store needs Reels, Shorts & visual storytelling.',
        scopeRoman: 'Har Pakistani brand, YouTuber aur business ko aaj short-form video aur creative direction chahiye.',
      },
      {
        title: 'AI-Assisted Visual Brand Identity & Social Media Designer',
        match: '87%',
        whyFitsEn: 'Blends visual aesthetics with AI speed so you produce agency-grade output efficiently.',
        whyFitsRoman: 'Visual design aur AI tools ke mel se aap kam waqt mein agency-level kaam kar sakte hain.',
        priceTagEn: 'Involves handling client revisions gracefully without taking feedback personally.',
        priceTagRoman: 'Client ke feedback ya changes ko dil par liye baghair professional tareeqay se handle karna.',
        outperformEn: 'Your eye for visual hierarchy and mood pairs naturally with modern AI workflows.',
        outperformRoman: 'Aapka visual taste aur AI workflows ka combination aapko baqi designers se tez banata hai.',
        timelineEn: '2.5–3.5 months to consistent freelance income',
        timelineRoman: '2.5 se 3.5 maah mein regular freelance earning',
        scopeEn: 'Strong demand on Fiverr, Upwork, and local digital agencies.',
        scopeRoman: 'Fiverr, Upwork aur local digital agencies mein musalsal kaam.',
      },
    ],
    AI_AUTOMATION: [
      {
        title: 'AI Productivity & Business Workflow Automation Specialist',
        match: '94%',
        whyFitsEn: 'Fits your investigative problem-solving mind that loves building smart systems over repetitive labor.',
        whyFitsRoman: 'Aapke tehqeeqi aur analytical dimagh ke mutabiq hai jo smart systems banana pasand karta hai.',
        priceTagEn: 'Requires patience to debug workflows and translate technical tools into simple business value.',
        priceTagRoman: 'Workflows test karne aur client ko asaan alfaaz mein ROI samjhanay ka sabr chahiye.',
        outperformEn: 'Businesses are desperate for someone who connects AI tools directly to time and cost savings.',
        outperformRoman: 'Aaj har business ko aisa expert chahiye jo AI tools se unka waqt aur paisa bachaye.',
        timelineEn: '2–3.5 months to first automation setup contracts',
        timelineRoman: '2 se 3.5 maah mein pehle automation projects',
        scopeEn: 'Fastest-growing remote & global freelance category with low competition in Pakistan.',
        scopeRoman: 'Pakistan aur global market mein sab se tezi se barhne wali high-ticket skill.',
      },
      {
        title: 'AI Marketing & Lead-System Implementer',
        match: '88%',
        whyFitsEn: 'Combines logical systems with automated client outreach and chatbot lead capture.',
        whyFitsRoman: 'Logical systems aur automated lead generation ka behtareen sangam hai.',
        priceTagEn: 'Needs clean documentation and reliable follow-through across multi-step setups.',
        priceTagRoman: 'Har step ko saaf tareeqay se document aur test karne ki aadat zaroori hai.',
        outperformEn: 'You bridge technical curiosity with real-world revenue workflows.',
        outperformRoman: 'Aap sirf AI chat nahi chalate balke business ke liye lead systems build karte hain.',
        timelineEn: '2.5–4 months to recurring retainers',
        timelineRoman: '2.5 se 4 maah mein monthly retainers',
        scopeEn: 'High ROI for real estate, clinics, coaching institutes, and global agencies.',
        scopeRoman: 'Clinics, institutes, real estate aur international agencies mein zabardast scope.',
      },
    ],
    WEB_ECOMMERCE: [
      {
        title: 'E-Commerce Store Architect & Conversion Builder',
        match: '92%',
        whyFitsEn: 'Aligns with structured system-building and commercial product execution.',
        whyFitsRoman: 'Structured nizam banane aur online store ko profit mein laane ki soch se match karta hai.',
        priceTagEn: 'Requires methodical testing of store speed, product listings, and COD order confirmation.',
        priceTagRoman: 'Store setup, product research aur COD order confirmation ko bariki se manage karna hota hai.',
        outperformEn: 'You focus on store conversion and clean UX rather than just installing themes.',
        outperformRoman: 'Aap sirf theme install nahi karte balke store ki sales conversion par kaam karte hain.',
        timelineEn: '2.5–4 months to client store builds or your own lean store',
        timelineRoman: '2.5 se 4 maah mein client stores ya apna lean e-commerce launch',
        scopeEn: 'Booming demand across Pakistani COD brands and international Shopify clients.',
        scopeRoman: 'Pakistan ke COD brands aur international Shopify clients mein bari demand.',
      },
      {
        title: 'WordPress & Digital Product Systems Specialist',
        match: '86%',
        whyFitsEn: 'Gives you repeatable procedures and tangible deliverables every week.',
        whyFitsRoman: 'Clear step-by-step tareeqay aur har haftay nazar aanay wala practical kaam deta hai.',
        priceTagEn: 'Demands attention to client revisions, backups, and clear milestone tracking.',
        priceTagRoman: 'Client ke revisions aur backups ko disciplined tareeqay se handle karna zaroori hai.',
        outperformEn: 'Your methodical approach prevents broken layouts and scope creep.',
        outperformRoman: 'Aapka structured andaaz projects ko waqt par aur saaf mukammal karta hai.',
        timelineEn: '2–3.5 months to initial freelance orders',
        timelineRoman: '2 se 3.5 maah mein pehle freelance projects',
        scopeEn: 'Steady global and local demand for business websites and landing pages.',
        scopeRoman: 'Business websites aur landing pages ki har shehar aur global market mein demand.',
      },
    ],
    SALES_NLP: [
      {
        title: 'High-Ticket Client Closing & Business Communication Specialist',
        match: '95%',
        whyFitsEn: 'Direct match for your persuasive voice, human empathy, and ability to build trust fast.',
        whyFitsRoman: 'Aapki guftagu, insani samajh aur logon ka aetamad jeetne ki qudrat se 100% match karta hai.',
        priceTagEn: 'Requires handling rejection calmly without tying self-worth to every "no".',
        priceTagRoman: 'Client ki "na" ya tanqeed ko dil par liye baghair aglay prospect par focus rakhna.',
        outperformEn: 'Technical people struggle to sell; your NLP & communication edge makes you indispensable.',
        outperformRoman: 'Technical log bechna nahi jaante; aapki communication aur sales psychology aapko sab se aagay rakhti hai.',
        timelineEn: '4–8 weeks to commission/retainer opportunities (works seamlessly even on mobile)',
        timelineRoman: '4 se 8 hafton mein commission ya retainer income (mobile se bhi mumkin)',
        scopeEn: 'Every software house, agency, and digital business in Pakistan needs skilled closers & client managers.',
        scopeRoman: 'Har Pakistani software house, agency aur online brand ko expert client closers chahiye.',
      },
      {
        title: 'Consultative Account Manager & Negotiation Strategist',
        match: '89%',
        whyFitsEn: 'Turns your conflict-resolution and verbal persuasion strengths into steady retainers.',
        whyFitsRoman: 'Masail sun kar hal pesh karne aur negotiation karne ki taqat ko steady kamai mein badalta hai.',
        priceTagEn: 'Needs consistent CRM follow-ups and structured daily outreach habits.',
        priceTagRoman: 'Rozana follow-ups aur structured client tracking ki aadat zaroori hai.',
        outperformEn: 'Clients stay long-term because they feel genuinely heard and guided.',
        outperformRoman: 'Clients aapke saath lambe arsay rehte hain kyunke aap unhein sahi mashwara dete hain.',
        timelineEn: '2–3 months to stable remote role or agency partnership',
        timelineRoman: '2 se 3 maah mein stable remote role ya agency partnership',
        scopeEn: 'High demand in remote customer success, B2B outreach, and local consultancies.',
        scopeRoman: 'Remote customer success aur B2B outreach mein zabardast growth.',
      },
    ],
    PERSONAL_BRAND: [
      {
        title: 'Personal Branding & Video Authority Strategist',
        match: '92%',
        whyFitsEn: 'Harnesses your voice, influence, and storytelling to build digital trust at scale.',
        whyFitsRoman: 'Aapki awaaz, storytelling aur influence ko digital authority mein badalta hai.',
        priceTagEn: 'Requires showing up consistently on camera or behind scripts without fear of judgment.',
        priceTagRoman: 'Logon ki baaton ka dar chhor kar musalsal content publish karne ki himmat mangta hai.',
        outperformEn: 'You communicate with warmth and conviction that audiences naturally trust.',
        outperformRoman: 'Aapki baat mein asli asar hai jis par log qudrati taur par bharosa karte hain.',
        timelineEn: '2–3.5 months to creator management / brand retainers',
        timelineRoman: '2 se 3.5 maah mein creators ya founders ke saath retainers',
        scopeEn: 'Doctors, founders, educators, and creators across Pakistan hire brand managers.',
        scopeRoman: 'Doctors, coaches, founders aur brands apni personal branding manage karwane ke liye hire karte hain.',
      },
      {
        title: 'YouTube Automation & Faceless Channel Producer',
        match: '86%',
        whyFitsEn: 'Lets you build scalable media assets from home with clear weekly production cycles.',
        whyFitsRoman: 'Ghar baithay scalable media assets aur content channels build karne ka mauqa deta hai.',
        priceTagEn: 'Needs patience during the first 60–90 days before compounding views and revenue kick in.',
        priceTagRoman: 'Shuru ke 60–90 din lagatar mehnat aur sabr mangta hai.',
        outperformEn: 'You combine hook psychology with structured audience research.',
        outperformRoman: 'Aap audience ki psychology aur hook writing ko behtar samajhte hain.',
        timelineEn: '2.5–4 months via client channel services + asset growth',
        timelineRoman: '2.5 se 4 maah mein client channel services aur apna asset',
        scopeEn: 'Strong global freelance demand for script, hook, and channel management.',
        scopeRoman: 'Script writing, hook strategy aur channel management ki global demand.',
      },
    ],
    DIGITAL_INCOME: [
      {
        title: 'SEO, Content Growth & Affiliate Asset Strategist',
        match: '92%',
        whyFitsEn: 'Rewards deep research, structured thinking, and compounding traffic assets.',
        whyFitsRoman: 'Aapki research aur analytical soch ko compounding digital assets mein badalta hai.',
        priceTagEn: 'Requires steady consistency over 8–12 weeks before search/content momentum compounds.',
        priceTagRoman: '8 se 12 haftay musalsal kaam aur analysis ki aadat zaroori hai.',
        outperformEn: 'You investigate what actually converts rather than chasing random viral trends.',
        outperformRoman: 'Aap sirf trends ke peechay bhagne ke bajaye asal search intent aur conversion samajhte hain.',
        timelineEn: '2–3.5 months via client SEO/content + asset monetization',
        timelineRoman: '2 se 3.5 maah mein SEO/content client work aur digital income',
        scopeEn: 'Evergreen global demand across SaaS, blogs, e-commerce, and affiliate networks.',
        scopeRoman: 'Global websites, e-commerce aur affiliate networks mein hamesha rehne wali demand.',
      },
      {
        title: 'Digital Marketing & Audience Monetization Specialist',
        match: '87%',
        whyFitsEn: 'Turns research and written/digital expression into measurable traffic and sales.',
        whyFitsRoman: 'Research aur content strategy ko measurable traffic aur leads mein badalta hai.',
        priceTagEn: 'Demands disciplined tracking of CTR, conversions, and weekly publishing.',
        priceTagRoman: 'Weekly publishing aur data metrics check karne ki discipline chahiye.',
        outperformEn: 'You pair analytical clarity with persuasive messaging.',
        outperformRoman: 'Aap data clarity aur behtareen messaging dono ko saath le kar chalte hain.',
        timelineEn: '2.5–4 months to steady remote income',
        timelineRoman: '2.5 se 4 maah mein steady remote kamai',
        scopeEn: 'High versatility across agencies, remote teams, and independent projects.',
        scopeRoman: 'Agencies, remote teams aur independent projects mein wasee gunjaish.',
      },
    ],
    FREELANCING_LAUNCH: [
      {
        title: 'Structured Freelance Service Specialist (Fiverr / Upwork)',
        match: '94%',
        whyFitsEn: 'Provides clear milestones, mentorship accountability, and direct international earning.',
        whyFitsRoman: 'Wazeh milestones, mentor ki nigrani aur direct international clients se kamai ka saaf raasta.',
        priceTagEn: 'Requires daily proposal/outreach discipline even before the first 5-star review lands.',
        priceTagRoman: 'Pehla review milne tak rozana outreach aur proposals bhejne ka hosla chahiye.',
        outperformEn: 'You package one clear problem-solving skill instead of competing as a generic generalist.',
        outperformRoman: 'Aap ek focused skill ko sahi package karke pitch karenge jabke zyada log random gigs banate hain.',
        timelineEn: '6–10 weeks to first paid international or local freelance order',
        timelineRoman: '6 se 10 hafton mein pehla paid freelance order',
        scopeEn: 'Direct earning potential from home across Pakistan.',
        scopeRoman: 'Ghar baithay home par independent kamai ka sab se practical rasta.',
      },
      {
        title: 'Client Acquisition & Boutique Outreach Coordinator',
        match: '88%',
        whyFitsEn: 'Turns structured communication and follow-up systems into reliable client pipelines.',
        whyFitsRoman: 'Structured follow-ups aur saaf communication se regular client pipeline banata hai.',
        priceTagEn: 'Needs steady daily outreach blocks and calm handling of silent prospects.',
        priceTagRoman: 'Rozana outreach time block aur silent clients se ghabraye baghair follow-up.',
        outperformEn: 'Your step-by-step reliability makes international clients trust you quickly.',
        outperformRoman: 'Aapki reliability aur waqt ki pabandi international clients ka bharosa jeet leti hai.',
        timelineEn: '2–3 months to steady monthly income',
        timelineRoman: '2 se 3 maah mein steady monthly income',
        scopeEn: 'Needed by every digital freelancer, agency, and remote founder.',
        scopeRoman: 'Har digital agency aur remote founder ko client coordinators ki zaroorat hoti hai.',
      },
    ],
  };

  const primaryList = dealCareers[primary.dealId] || dealCareers.FREELANCING_LAUNCH;
  const secondaryList = secondary ? dealCareers[secondary.dealId] : dealCareers.DIGITAL_GROWTH;
  const thirdTrack = secondaryList[0] || primaryList[1];

  const combined = [
    primaryList[0],
    primaryList[1],
    {
      ...thirdTrack,
      match: '84%',
    },
  ];

  // Ensure parameter 'english' is referenced cleanly while returning full localized payload
  void english;
  return combined;
}

function buildDiagnosticReportVariant(params: {
  input: CareerAssessmentInput;
  dossier: DeterministicPsychometricDossier;
  english: boolean;
}): FullCareerDiagnosticReport {
  const { input, dossier, english } = params;
  const {
    metaPrograms,
    vakSensoryChannel,
    riasecProfile,
    bigFiveAndGrit,
    behavioralTelemetry,
    consistencyAudit,
    hardConflictConstraints,
    pakistaniToneAndConversion,
    smartLearningPreMatch,
  } = dossier;

  const firstName = input.userName.split(/\s+/)[0] || input.userName;
  const primaryArchetype = riasecProfile.mappedArchetypes[0] || 'Strategic Builder';
  const secondaryArchetype = riasecProfile.mappedArchetypes[1] || 'Practical Problem Solver';
  const dailyHours = getDailyHoursLabel(input, english);
  const deviceLabel = getDeviceLabel(input, dossier, english);

  const q01Excerpt = getExcerpt(input, 'Q01', english ? 'your proudest personal milestone' : 'aapka woh lamha jis par aapko fakhr hua');
  const q03Excerpt = getExcerpt(input, 'Q03', english ? 'your 5-year unconstrained vision' : 'aapka 5 saal ka khwab');
  const q08Excerpt = getExcerpt(input, 'Q08', english ? 'learning a skill independently' : 'khud se koi hunar seekhna');
  const q12Excerpt = getExcerpt(input, 'Q12', english ? 'work that energizes you naturally' : 'woh kaam jo baghair thakawat khushi deta hai');
  const q16Excerpt = getExcerpt(input, 'Q16', english ? 'standing firm under pressure' : 'sakht dabao mein datay rehna');
  const q20Excerpt = getExcerpt(input, 'Q20', english ? 'practical real-world execution' : 'aapka amli tajurba');
  const q25Excerpt = getExcerpt(input, 'Q25', hardConflictConstraints.ruleD_corePsychologicalBlock.rawFearSignal);
  const q27Excerpt = getExcerpt(input, 'Q27', english ? 'your real-life ground reality' : 'aapki zindagi ki asal haqeeqat');

  const topCareers = getTopCareersForDossier(dossier, english);

  const primaryDealObj = SMART_LEARNING_DEALS.find((d) => d.id === smartLearningPreMatch.primaryDealId) || SMART_LEARNING_DEALS[0];
  const recommendedCourses = smartLearningPreMatch.recommendedCourses.length > 0
    ? smartLearningPreMatch.recommendedCourses
    : [...primaryDealObj.courses.slice(0, 5)];

  const recTypeLabel: 'Full Deal' | 'Single Individual Course' =
    smartLearningPreMatch.recommendationType === 'Full_Deal'
      ? 'Full Deal'
      : 'Single Individual Course';

  const coreDrivers = [
    riasecProfile.scores.Enterprising >= 60 ? 'Autonomy' : 'Mastery',
    riasecProfile.scores.Social >= 60
      ? 'Impact_Helping'
      : hardConflictConstraints.ruleB_urgentCashTwoPhaseRequired
      ? 'Financial_Security'
      : 'Status_Recognition',
  ];

  const industriousnessVsOrderliness =
    hardConflictConstraints.ruleA_lowDiscipline
      ? english
        ? `High creative/goal drive (Industriousness) when interested, paired with low tolerance for rigid repetitive routines (Orderliness: ${bigFiveAndGrit.conscientiousness}). You don't lack work ethic — you shut down under boring, unmonitored repetition.`
        : `Aap mein kaam ka jazba (Industriousness) maujood hai jab maqsad wazeh ho, lekin sakht aur boring routine (Orderliness: ${bigFiveAndGrit.conscientiousness}) se aapka dil jaldi uchat ho jata hai. Aap sust nahi hain — aapko sirf nigrani aur clear milestones wale system ki zaroorat hai.`
      : english
      ? `Balanced Industriousness and Orderliness (${bigFiveAndGrit.conscientiousness} Conscientiousness). Once you understand the rules and expected outcome, you execute steadily without needing constant external nagging.`
      : `Aapki Industriousness aur Orderliness (${bigFiveAndGrit.conscientiousness}) mein acha tawazun hai. Jab aapke saamne saaf plan aur usool hon to aap musalsal mehnat se kaam mukammal kar lete hain.`;

  const energyAuditSummary = english
    ? `Recharges you: ${vakSensoryChannel.primary.replace('_', ' ')} creation, solving meaningful problems (${q12Excerpt}), and visible progress. Drains you: passive memorization, unclear expectations, and environment friction.`
    : `Energy badhata hai: ${vakSensoryChannel.primary.replace('_', ' ')} andaaz mein kaam, apni pasand ke masail hal karna (${q12Excerpt}), aur nazar aanay wale results. Energy khatam karta hai: be-maqsad ratta, uljha hua mahaul, aur bina nateeja kaam.`;

  const topHesitation = behavioralTelemetry.hesitationSpikes[0];
  const hesitationSummaryEn = topHesitation
    ? `Detected a ${topHesitation.seconds}s pause (${topHesitation.ratioToAverage}x your ${behavioralTelemetry.averageResponseSeconds}s baseline) on ${topHesitation.questionId} (${topHesitation.psychologicalTrigger}).`
    : `Your response cadence averaged ${behavioralTelemetry.averageResponseSeconds}s with steady emotional clarity across Q01–Q27.`;
  const hesitationSummaryRoman = topHesitation
    ? `${topHesitation.questionId} par aap ne ${topHesitation.seconds}s ka waqfa liya (aapki ${behavioralTelemetry.averageResponseSeconds}s aam raftar se ${topHesitation.ratioToAverage}x zyada) — jo "${topHesitation.psychologicalTrigger}" ki nishandahi karta hai.`
    : `Q01 se Q27 tak aapki ausat jawab dene ki raftar ${behavioralTelemetry.averageResponseSeconds}s rahi jo mutawazan zehni tawajjo dikhati hai.`;

  const consistencyNoteEn = consistencyAudit.contradictionsFound && consistencyAudit.flags[0]
    ? `Audit Flag (${consistencyAudit.flags[0].rule}): ${consistencyAudit.flags[0].coachingDirective}`
    : `Your MCQ selections and open-ended life stories align cleanly without major self-perception contradictions.`;
  const consistencyNoteRoman = consistencyAudit.contradictionsFound && consistencyAudit.flags[0]
    ? `Consistency Note (${consistencyAudit.flags[0].rule}): Aapke MCQ aur khulay jawabat mein ek farq samne aaya — ${consistencyAudit.flags[0].coachingDirective}`
    : `Aapke MCQs aur zindagi ke asli waqiyat mein gehri hum-aahangi (alignment) payi gayi.`;

  const part3Items: MasterRevelationPart3Item[] = [
    {
      trap_title: hardConflictConstraints.ruleA_lowDiscipline
        ? english
          ? 'Trap 1: The Novelty-Fade & Accountability Drop-Off'
          : 'Trap 1: Shuruati Josh ke Baad Consistency Tootna'
        : english
        ? 'Trap 1: Over-Researching Before Shipping'
        : 'Trap 1: Zyada Soch-Bichar Mein Action Delay Karna',
      honest_diagnosis: hardConflictConstraints.ruleA_lowDiscipline
        ? english
          ? `Your Q13 & Q07 answers show high curiosity at launch, but momentum drops once novelty wears off without external deadlines. ${consistencyNoteEn}`
          : `Q13 aur Q07 ke mutabiq shuru mein josh tez hota hai lekin agar fori nateeja ya nigrani na mile to dil uchat ho jata hai. ${consistencyNoteRoman}`
        : english
        ? `Your analytical/reflective nature can trap you in endless preparation mode instead of putting real work in front of clients.`
        : `Aapki barik-beeni kabhi kabhi aapko zyada tayyari mein uljha deti hai aur real market action peechay reh jata hai.`,
      how_to_break_it: english
        ? 'Use 14-day micro-commitments with an external mentor/peer check-in every 72 hours.'
        : '14 din ke chhotay milestones banayein aur har 72 ghantay baad mentor ya peer ko apna kaam dikhayein.',
    },
    {
      trap_title: topHesitation
        ? english
          ? `Trap 2: Hidden Friction Trigger (${topHesitation.questionId})`
          : `Trap 2: Posheeda Zehni Hichkichahat (${topHesitation.questionId})`
        : english
        ? 'Trap 2: Social Comparison & Second-Guessing'
        : 'Trap 2: Logon ki Baaton aur Muqablay ka Dabao',
      honest_diagnosis: english
        ? `${hesitationSummaryEn} Under ${hardConflictConstraints.ruleD_corePsychologicalBlock.rawFearSignal}, you risk shrinking your goals before testing them.`
        : `${hesitationSummaryRoman} "${q25Excerpt}" jaisi soch aapke qadam shuru hone se pehle rok sakti hai.`,
      how_to_break_it: english
        ? hardConflictConstraints.ruleD_corePsychologicalBlock.requiredReframeAngle
        : `Dar ko khatam karne ka wahid ilaj 48 ghantay ka chhota practical qadam hai — ${hardConflictConstraints.ruleD_corePsychologicalBlock.requiredReframeAngle}`,
    },
    {
      trap_title: english
        ? `Trap 3: ${smartLearningPreMatch.kolbDropOffRiskAndFix.split('.')[0]}`
        : 'Trap 3: Seekhne aur Kamanay ke Beech Pul Na Banana',
      honest_diagnosis: english
        ? `${smartLearningPreMatch.kolbDropOffRiskAndFix} Also watch your real-world constraint (${q27Excerpt}) so it doesn't silently derail weekly consistency.`
        : `${smartLearningPreMatch.kolbDropOffRiskAndFix} Saath hi apni zindagi ki haqeeqat ("${q27Excerpt}") ko nazar-andaz na karein.`,
      how_to_break_it: english
        ? `Block ${dailyHours} at a fixed time slot using your ${deviceLabel}, and pair every learning hour with one portfolio output.`
        : `Apne ${deviceLabel} par rozana ${dailyHours} ka waqt fix karein aur har seekhi hui cheez se ek chhota practical sample tayar karein.`,
    },
  ];

  const part4Items: MasterRevelationPart4Item[] = topCareers.map((c) => ({
    path_title: c.title,
    match_score: c.match,
    psychological_price_tag: english ? c.priceTagEn : c.priceTagRoman,
    why_you_will_outperform: english ? c.outperformEn : c.outperformRoman,
  }));

  const sixMonthTimelineMilestone = hardConflictConstraints.ruleB_urgentCashTwoPhaseRequired
    ? english
      ? 'Realistic Minimum Timeline to First Stable Earning Milestone: 2.5 to 3.5 Months (Month 1–2 focused fast-monetization training + Month 3 live Smart Learning internship & local/freelance client outreach). Zero false overnight promises — consistent daily execution drives results.'
      : 'Pehli stable earning milestone tak haqeeqi muddat: 2.5 se 3.5 Maah (Maah 1–2 tez-tar practical skill training + Maah 3 Smart Learning ki live internship aur local/freelance clients). Koi jhoota raaton-raat wada nahi — rozana pabandi se kaam hi nateeja deta hai.'
    : english
    ? 'Realistic Minimum Timeline to First Stable Earning Milestone: 3 to 4 Months (Months 1–2 Skill Foundation + Month 3 Hands-On Smart Learning Internship + Month 4 Paid Portfolio Client). Built for durable, compounding income.'
    : 'Pehli stable earning milestone tak haqeeqi muddat: 3 se 4 Maah (Maah 1–2 Buniyadi Practical Skill + Maah 3 Smart Learning Internship + Maah 4 Paid Client Launch). Mustahkam aur barhne wali kamai ke liye.';

  const avoidJobsList = hardConflictConstraints.blockedCareerCategories.length > 0
    ? [...hardConflictConstraints.blockedCareerCategories]
    : english
    ? ['Rigid clerical data-entry without growth', 'Purely unguided 4-year theory tracks', 'Low-margin saturated copy-paste gigs']
    : ['Bina taraqqi wali clerical data-entry jobs', 'Sirf ratta aur theory par mabni 4-saala degrees', 'Bina skill ke copy-paste freelance gigs'];

  return {
    language: toSchemaPreferredLanguage(input.preferredLanguage),
    page_1_personality_and_nlp: {
      motivational_banner: english
        ? 'Every human being is wired differently — once you understand your true personality, you can achieve extraordinary breakthroughs that seem impossible to others.'
        : MOTIVATIONAL_BANNER,
      nlp_personality_type: `${primaryArchetype} (${riasecProfile.topTwoCode}) · ${vakSensoryChannel.primary.replace('_', ' ')}`,
      archetype_three_line_summary: english
        ? `${firstName}, your psychometric fingerprint combines ${primaryArchetype} and ${secondaryArchetype} (${riasecProfile.topTwoCode}). Your Meta-Programs show ${metaPrograms.motivationDirection.replace(/_/g, ' ')} energy with a ${metaPrograms.referenceFrame.replace(/_/g, ' ')} decision compass. Aligned with your ${deviceLabel}, you thrive when practical execution meets meaningful results.`
        : `${firstName}, aapka psychometric naqsha ${primaryArchetype} aur ${secondaryArchetype} (${riasecProfile.topTwoCode}) ki qudrati taqat dikhata hai. Aapke dimagh ka pattern ${metaPrograms.motivationDirection.replace(/_/g, ' ')} aur ${metaPrograms.referenceFrame.replace(/_/g, ' ')} hai. Apne ${deviceLabel} aur rozana ${dailyHours} ke saath aap amli kaam mein sab se behtar perform karte hain.`,
      deep_temperament_analysis: english
        ? `${industriousnessVsOrderliness} Your emotional resilience is ${bigFiveAndGrit.emotionalStability} and grit is ${bigFiveAndGrit.gritAndRecovery}. In Q01 you shared pride in "${q01Excerpt}", and in Q03 your unconstrained vision pointed toward "${q03Excerpt}". This proves your nervous system comes alive through purposeful creation rather than blind conformity.`
        : `${industriousnessVsOrderliness} Aapka emotional balance ${bigFiveAndGrit.emotionalStability} aur mushkilat mein datay rehne ka hosla (Grit) ${bigFiveAndGrit.gritAndRecovery} hai. Q01 mein aapne "${q01Excerpt}" par fakhr zahir kiya aur Q03 mein "${q03Excerpt}" ka khwab bayan kiya — jo sabit karta hai ke aap maqsad aur amli takhleeq se zinda rehte hain, be-maqsad bandishon se nahi.`,
      meta_programs_breakdown: {
        motivation: metaPrograms.motivationDirection.replace(/_/g, ' '),
        reference: metaPrograms.referenceFrame.replace(/_/g, ' '),
        focus: metaPrograms.chunkSize.replace(/_/g, ' '),
        style: metaPrograms.decisionStyle.replace(/_/g, ' '),
      },
      vak_sensory_profile: {
        dominant_channel: vakSensoryChannel.primary.replace('_', ' '),
        learning_and_work_implication: english
          ? `Your primary intake channel is ${vakSensoryChannel.primary.replace('_', ' ')}. Learn through live visual breakdowns, real demonstrations, and hands-on client simulations rather than dry textbook theory.`
          : `Aapka buniyadi seekhne ka zariya ${vakSensoryChannel.primary.replace('_', ' ')} hai. Sookhi kitabi theory ke bajaye live practical demonstrations aur haath se kaam karke aap 3x zyada tezi se seekhte hain.`,
      },
    },
    page_2_positive_strengths_and_cognitive_dna: {
      zero_negativity_framing_note: english
        ? `Every challenge in your past was never a sign of low capability — it was simply a mismatch between your natural ${riasecProfile.topTwoCode} wiring and conventional expectations.`
        : `Maazi ki har rukawat aapki kamzori nahi thi — balke aapki qudrati ${riasecProfile.topTwoCode} shakhsiyat aur ghalat track ke darmiyan mismatch ka nateeja thi.`,
      what_you_are_made_for: [
        {
          strength_title: english ? `1. ${primaryArchetype} Instinct` : `1. ${primaryArchetype} Ki Qudrati Salahiyat`,
          proof_from_answers: english
            ? `Proven in your Q01 & Q12 reflections: "${q01Excerpt}" and "${q12Excerpt}".`
            : `Q01 aur Q12 ke jawabat mein wazeh hai: "${q01Excerpt}" aur "${q12Excerpt}".`,
        },
        {
          strength_title: english ? '2. Self-Taught Resourcefulness' : '2. Khud-Aetamadi aur Seekhne ki Taqat',
          proof_from_answers: english
            ? `Demonstrated in Q08 when you figured things out on your own: "${q08Excerpt}".`
            : `Q08 ke waqia mein aapne khud raasta nikala: "${q08Excerpt}".`,
        },
        {
          strength_title: english ? '3. Pressure Endurance & Recovery' : '3. Dabao Mein Kharay Rehne Ka Hosla',
          proof_from_answers: english
            ? `Backed by your Q16 grit story: "${q16Excerpt}".`
            : `Q16 mein mushkil waqt par qabu pane ka saboot: "${q16Excerpt}".`,
        },
        {
          strength_title: english ? '4. Real-World Execution Proof' : '4. Amli (Practical) Kaam Ka Tajurba',
          proof_from_answers: english
            ? `Reflected in Q20 practical experience: "${q20Excerpt}".`
            : `Q20 ke amli tajarbay se zahir hota hai: "${q20Excerpt}".`,
        },
      ],
      cognitive_dna: {
        thinking_style: english
          ? `${metaPrograms.chunkSize.replace(/_/g, ' ')} thinker with ${metaPrograms.decisionStyle.replace(/_/g, ' ')} execution preference (${vakSensoryChannel.primary.replace('_', ' ')}).`
          : `${metaPrograms.chunkSize.replace(/_/g, ' ')} soch aur ${metaPrograms.decisionStyle.replace(/_/g, ' ')} kaam karne ka andaaz (${vakSensoryChannel.primary.replace('_', ' ')}).`,
        discipline_score_and_audit: english
          ? `Conscientiousness: ${bigFiveAndGrit.conscientiousness}. ${consistencyNoteEn}`
          : `Discipline Level: ${bigFiveAndGrit.conscientiousness}. ${consistencyNoteRoman}`,
        emotional_resilience_and_grit: english
          ? `Emotional Stability: ${bigFiveAndGrit.emotionalStability} | Grit: ${bigFiveAndGrit.gritAndRecovery}. ${bigFiveAndGrit.needsFourteenDayMicroWins ? '14-Day Micro-Wins Protocol activated for rapid confidence.' : 'Ready for structured 30-day sprint execution.'}`
          : `Emotional Stability: ${bigFiveAndGrit.emotionalStability} | Grit: ${bigFiveAndGrit.gritAndRecovery}. ${bigFiveAndGrit.needsFourteenDayMicroWins ? 'Confidence barhanay ke liye 14-Day Micro-Wins protocol active kiya gaya hai.' : '30-day structured sprint ke liye tayar.'}`,
      },
    },
    page_3_career_fit_vs_mismatch: {
      top_3_careers: topCareers.map((c, idx) => ({
        rank: (idx + 1) as 1 | 2 | 3,
        career_title: c.title,
        match_percentage: c.match,
        why_it_fits_your_soul: english ? c.whyFitsEn : c.whyFitsRoman,
        earning_timeline: english ? c.timelineEn : c.timelineRoman,
        pakistani_market_scope: english ? c.scopeEn : c.scopeRoman,
      })),
      what_not_to_do: {
        avoid_jobs_and_fields: avoidJobsList,
        avoid_degrees_and_colleges: english
          ? 'Avoid unaccredited generic theory-only diplomas or 4-year degrees chosen purely out of peer pressure without a parallel practical income skill.'
          : 'Sirf muashray ke dabao mein aakar bina practical skill wali generic theory degrees ya be-maqsad ratta diplomas mein 2–4 saal zaya karne se bachein.',
        why_they_drain_you: english
          ? `Your non-negotiable boundary (Q26: "${getExcerpt(input, 'Q26', 'dignified halal growth')}") and ${pakistaniToneAndConversion.personaSegment.replace(/_/g, ' ')} reality clash directly with slow, rigid, low-autonomy tracks.`
          : `Aapke buniyadi usool (Q26: "${getExcerpt(input, 'Q26', 'izzat-dar aur mustahkam kamai')}") aur aapki maujooda zindagi ke halaat sust aur boring tracks se bilkul takrate hain.`,
      },
    },
    page_4_six_month_roadmap_and_earning: {
      ai_and_skill_reality_note: english
        ? 'In 2026–2027 Pakistan, degrees alone no longer guarantee income — professionals who pair human judgment with AI & practical execution win the market.'
        : '2026–2027 ke daur mein sirf degree kafi nahi rahi — kamyabi unhein milti hai jo apni qudrati salahiyat ko practical digital skill aur AI tools ke saath jor kar market mein utartay hain.',
      ikigai_and_learning_strategy: {
        missing_ikigai_piece: smartLearningPreMatch.ikigaiMissingPiece,
        drop_off_risk_and_fix: smartLearningPreMatch.kolbDropOffRiskAndFix,
      },
      mental_block_breaker: {
        identified_fear: q25Excerpt,
        nlp_reframe: hardConflictConstraints.ruleD_corePsychologicalBlock.requiredReframeAngle,
        first_small_step_48h: english
          ? `Within 48 hours: Write down your #1 chosen skill (${recommendedCourses[0] || smartLearningPreMatch.primaryDealName}), block ${dailyHours} on your calendar, and book your diagnostic briefing at Smart Learning Institute.`
          : `Agle 48 ghanton mein: Apni #1 skill (${recommendedCourses[0] || smartLearningPreMatch.primaryDealName}) par pehla 45-minute practical block lagayein aur Smart Learning Institute ke counselor se apna personalized schedule confirm karein.`,
      },
      smart_learning_recommendation: {
        recommendation_type: recTypeLabel,
        primary_deal: smartLearningPreMatch.primaryDealName,
        specific_courses_to_focus: recommendedCourses,
        secondary_deal: smartLearningPreMatch.secondaryDealName,
        why_this_matches_you: english
          ? `Matched automatically to your ${riasecProfile.topTwoCode} profile, ${vakSensoryChannel.primary.replace('_', ' ')} learning style, and ${deviceLabel} availability.`
          : `Yeh deal aapke ${riasecProfile.topTwoCode} dimaghi naqshay, ${vakSensoryChannel.primary.replace('_', ' ')} seekhne ke andaaz aur ${deviceLabel} ke mutabiq muntakhib ki gayi hai.`,
        potential_challenges_and_fix: english
          ? `${consistencyNoteEn} Keep weekly mentor check-ins so momentum never drops after Week 2.`
          : `${consistencyNoteRoman} Hafta-war mentor check-in se Week 2 ke baad bhi raftar barqarar rahegi.`,
        recommended_next_step: english
          ? `Start ${smartLearningPreMatch.primaryDealName} focused on ${recommendedCourses.slice(0, 3).join(', ')} with Smart Learning Institute mentorship.`
          : `Smart Learning Institute ki mentorship mein ${smartLearningPreMatch.primaryDealName} (${recommendedCourses.slice(0, 3).join(', ')}) se aaghaz karein.`,
      },
      six_month_action_plan: {
        months_1_to_2_learning: english
          ? `Months 1–2 (Practical Training at Smart Learning Institute): Master core execution in ${recommendedCourses.slice(0, 4).join(', ')} dedicating ${dailyHours} on your ${deviceLabel}. Build 3 real portfolio deliverables.`
          : `Months 1–2 (Smart Learning Institute mein Practical Training): Rozana ${dailyHours} aur ${deviceLabel} ke saath ${recommendedCourses.slice(0, 4).join(', ')} par mukammal amli aboor hasil karein aur 3 real portfolio samples banayein.`,
        month_3_internship: english
          ? `Month 3 (1-Month Hands-On Internship INSIDE Smart Learning): Work on live agency tasks, real client briefs, and feedback loops inside Smart Learning Institute to turn classroom skill into market confidence.`
          : `Month 3 (Smart Learning ke ANDAR 1-Maah ki Hands-On Internship): Live projects, asli client tasks aur senior mentors ke saath kaam karke apni skill ko market-ready banayein.`,
        months_4_to_6_launch: english
          ? `Months 4–6 (Sales, Marketing & Income Launch): Activate client outreach, Fiverr/Upwork & LinkedIn positioning, and local/international retainers across the 7 earning channels.`
          : `Months 4–6 (Sales, Marketing aur Earning Launch): Fiverr/Upwork, LinkedIn outreach aur local businesses ke saath kaam shuru karke baqaida kamai ko scale karein.`,
      },
      seven_earning_channels: SEVEN_EARNING_CHANNELS,
      earning_milestone_timeline: sixMonthTimelineMilestone,
      physical_visit_cta: english
        ? `Visit ${INSTITUTE_METADATA.name} (${INSTITUTE_METADATA.physicalCounselingCampus}) for your 1-on-1 Physical Counseling Briefing, live lab walkthrough, and custom batch placement.`
        : `Apne 1-on-1 Physical Counseling Session aur practical lab tour ke liye ${INSTITUTE_METADATA.name} (${INSTITUTE_METADATA.physicalCounselingCampus}) tashreef layein.`,
    },
    master_revelation_five_parts: {
      part_1_deep_psychological_mirror: english
        ? `${firstName}, beneath the surface you operate as a "${primaryArchetype}" (${riasecProfile.topTwoCode}).\n• Industriousness vs. Orderliness: ${industriousnessVsOrderliness}\n• Top 2 Core Psychological Drivers: ${coreDrivers.join(' & ').replace(/_/g, ' ')} (evidenced in Q01: "${q01Excerpt}" & Q03: "${q03Excerpt}").\n• Energy Audit: ${energyAuditSummary}\n• Hidden Superpower: Your ${vakSensoryChannel.primary.replace('_', ' ')} processing allows you to grasp real-world patterns quickly once shown practical proof.`
        : `${firstName}, aapki asal shakhsiyat ka aaina "${primaryArchetype}" (${riasecProfile.topTwoCode}) hai.\n• Industriousness banam Orderliness: ${industriousnessVsOrderliness}\n• Aapke Top 2 Core Drivers: ${coreDrivers.join(' aur ').replace(/_/g, ' ')} (jiska saboot Q01: "${q01Excerpt}" aur Q03: "${q03Excerpt}" mein mojood hai).\n• Energy Audit: ${energyAuditSummary}\n• Posheeda Taqat: Aapka ${vakSensoryChannel.primary.replace('_', ' ')} dimagh jab kisi kaam ka amli nateeja dekh le to tezi se maharat hasil karta hai.`,
      part_2_friction_forensics: english
        ? `Right Engine on the Wrong Track: When you struggled before, it was NOT laziness or low intelligence — you tried running a ${primaryArchetype} engine on a track built for passive compliance. ${hesitationSummaryEn} ${consistencyNoteEn} Once we align your daily ${dailyHours} with structured practical outcomes on ${deviceLabel}, friction turns into flow.`
        : `Right Engine on the Wrong Track (Sahi Engine, Ghalat Patri): Maazi mein jahan aap rukay ya thakawat mehsoos ki, woh aapki na-ahli nahi thi — balke aap apne "${primaryArchetype}" engine ko ek aisi patri par chala rahe thay jo aapke mizaj ke khilaf thi. ${hesitationSummaryRoman} ${consistencyNoteRoman} Jab aapki rozana ${dailyHours} ki mehnat sahi practical track aur ${deviceLabel} ke mutabiq set ho jati hai, to rasta khud saaf ho jata hai.`,
      part_3_blind_spots_and_self_sabotage: part3Items,
      part_4_hyper_aligned_paths: part4Items,
      part_5_ninety_day_ignition_roadmap: {
        days_1_to_30_foundation: english
          ? `Days 1–30 (Foundation & Micro-Wins): Enroll in ${smartLearningPreMatch.primaryDealName} (${recommendedCourses.slice(0, 2).join(' + ')}), lock a daily ${dailyHours} study ritual on ${deviceLabel}, and complete your first 2 guided practical mini-projects.`
          : `Days 1–30 (Buniyad aur Pehli Jeet): ${smartLearningPreMatch.primaryDealName} (${recommendedCourses.slice(0, 2).join(' + ')}) shuru karein, ${deviceLabel} par rozana ${dailyHours} ka time fix karein aur pehle 2 practical mini-projects mukammal karein.`,
        days_31_to_60_real_world_proof: english
          ? `Days 31–60 (Real-World Proof & Portfolio): Build 3 commercial-grade portfolio case studies, refine your offer pitch using Smart Learning mentor reviews, and prepare for your Month-3 hands-on internship.`
          : `Days 31–60 (Asli Portfolio aur Saboot): 3 commercial-grade portfolio projects tayar karein, Smart Learning ke mentors se feedback le kar apna offer/profile mazboot banayein aur Month-3 ki internship ke liye tayar hon.`,
        days_61_to_90_positioning_momentum: english
          ? `Days 61–90 (Smart Learning Internship & First Client Momentum): Complete your 1-month live internship inside Smart Learning Institute, launch daily outreach across Fiverr/Upwork, LinkedIn & local leads, and target your first paid milestone.`
          : `Days 61–90 (Smart Learning Internship aur Client Momentum): Smart Learning Institute ke andar 1-maah ki hands-on internship mukammal karein, Fiverr/Upwork, LinkedIn aur local market mein daily outreach shuru karein aur apna pehla paid project hasil karein.`,
      },
    },
  };
}

export function buildDeterministicCareerDiagnosticSync(
  params: GenerateWebsiteCareerDiagnosticParams
): WebsiteCareerDiagnosticResult {
  const userName = params.userName?.trim() || 'Student';
  const city = params.city?.trim() || 'Pakistan';
  const sessionId = params.sessionId?.trim() || `sv_${Date.now().toString(36)}`;
  const rawAnswers = normalizeRawAnswersFrom27(params.answers27, params.legacyAnswers);

  const assessmentInput = buildCareerAssessmentInput({
    sessionId,
    userName,
    city,
    preferredLanguage: toSchemaPreferredLanguage(params.preferredLanguage),
    rawAnswers,
  });

  const dossier = analyzeCareerAssessment(assessmentInput);
  const fullReportRomanUrdu = buildDeterministicReportVariantSafe(assessmentInput, dossier, false);
  const fullReportEnglish = buildDeterministicReportVariantSafe(assessmentInput, dossier, true);
  const preferEn = isEnglishLang(params.preferredLanguage);
  const fullReport = preferEn ? fullReportEnglish : fullReportRomanUrdu;

  const generatedAt = new Date().toISOString();
  const printableHtml = renderCareerReportHtml(fullReport, {
    userName,
    city,
    sessionId,
    generatedAt,
  });
  const websiteModules = mapReportToWebsiteModules(fullReport, dossier);

  return {
    dossier,
    fullReport,
    fullReportRomanUrdu,
    fullReportEnglish,
    printableHtml,
    websiteModules,
    usedLiveApi: false,
    generationSource: 'deterministic_fallback',
    generatedAt,
  };
}

function buildDeterministicReportVariantSafe(
  input: CareerAssessmentInput,
  dossier: DeterministicPsychometricDossier,
  english: boolean
): FullCareerDiagnosticReport {
  return buildDiagnosticReportVariant({ input, dossier, english });
}

/**
 * Generates the complete Career Diagnostic bundle for the website.
 * - Live 3-Agent AI Mode: Calls server-side /api/career-agent/diagnostic (or optional Supabase Edge Function)
 *   to execute Stage 1 (Forensics) -> Stage 2 (Price Tag) -> Stage 3 (Master Report) with live stage progress.
 * - Deterministic Fallback Mode: Falls back gracefully on network/API failure and logs error details.
 */
export async function generateWebsiteCareerDiagnostic(
  params: GenerateWebsiteCareerDiagnosticParams
): Promise<WebsiteCareerDiagnosticResult> {
  const deterministic = buildDeterministicCareerDiagnosticSync(params);

  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const edgeEndpoint = env.VITE_CAREER_AGENT_ENDPOINT?.trim();
  const storedSupabase = getSupabaseConfigSync();
  const effectiveCreds = getEffectiveSupabaseCredentialsSync();
  const supabaseUrl =
    effectiveCreds?.baseUrl ||
    env.VITE_SUPABASE_URL?.trim() ||
    (edgeEndpoint ? edgeEndpoint.replace(/\/functions\/v1\/.*$/, '') : '') ||
    (storedSupabase.enabled ? storedSupabase.supabaseUrl.trim() : '') ||
    DEFAULT_SUPABASE_URL;
  const supabaseAnonKey =
    effectiveCreds?.anonKey ||
    env.VITE_SUPABASE_ANON_KEY?.trim() ||
    (storedSupabase.enabled ? storedSupabase.supabaseAnonKey.trim() : '');

  const userName = params.userName?.trim() || 'Student';
  const city = params.city?.trim() || 'Pakistan';
  const sessionId = params.sessionId?.trim() || `sv_${Date.now().toString(36)}`;
  const rawAnswers = normalizeRawAnswersFrom27(params.answers27, params.legacyAnswers);

  const assessmentInput = buildCareerAssessmentInput({
    sessionId,
    userName,
    city,
    preferredLanguage: toSchemaPreferredLanguage(params.preferredLanguage),
    rawAnswers,
  });

  const isEn = isEnglishLang(params.preferredLanguage);

  // Tier 0: Python career backend (authoritative, AI-written FullCareerDiagnosticReport).
  try {
    const pythonPayload = await fetchCareerReport(rawAnswers, {
      userName,
      city,
      sessionId,
      preferredLanguage: isEn ? 'english' : 'roman_urdu',
      useLlm: true,
      timeoutMs: 180000,
    });
    const bundle = extractCareerFullReportBundle(pythonPayload, isEn);
    if (bundle) {
      const generatedAt = new Date().toISOString();
      const engine = String(pythonPayload?.engine || '').toLowerCase();
      const isLiveAi = engine.includes('llm') || engine.includes('agent');
      params.onProgress?.({
        stage: 3,
        message: 'Phase 3/3: Compiling Your Career Blueprint...',
      });
      return {
        dossier: (pythonPayload?.dossier as typeof deterministic.dossier) ||
          deterministic.dossier,
        fullReport: bundle.fullReport,
        fullReportRomanUrdu: bundle.fullReportRomanUrdu,
        fullReportEnglish: bundle.fullReportEnglish,
        printableHtml: renderCareerReportHtml(bundle.fullReport, {
          userName,
          city,
          sessionId,
          generatedAt,
        }),
        websiteModules: mapReportToWebsiteModules(
          bundle.fullReport,
          (pythonPayload?.dossier as typeof deterministic.dossier) ||
            deterministic.dossier
        ),
        modulesEnglish: bundle.modulesEnglish,
        modulesRomanUrdu: bundle.modulesRomanUrdu,
        engine: bundle.engine || pythonPayload?.engine,
        provider: bundle.provider || pythonPayload?.provider,
        usedLiveApi: isLiveAi,
        generationSource: isLiveAi ? 'live_3_agent_ai' : 'deterministic_fallback',
        generationError: isLiveAi
          ? undefined
          : 'Live AI synthesis was unavailable; showing the structured baseline.',
        generatedAt: bundle.generatedAt || generatedAt,
      };
    }
  } catch {
    // Fall through to Supabase edge / deterministic engine.
  }

  try {
    // Tier 1: Supabase Edge Function (career-diagnostic-agent) with Groq -> Gemini -> OpenRouter
    if (supabaseUrl && supabaseAnonKey) {
      params.onProgress?.({ stage: 1, message: 'Stage 1/3: Psychometric & Friction Forensics...' });
      const liveRes = await executeSmartVisionCareerDiagnostic(assessmentInput, {
        mode: 'edge_function',
        supabaseUrl,
        supabaseAnonKey,
        edgeFunctionName: 'career-diagnostic-agent',
      });
      params.onProgress?.({ stage: 3, message: 'Stage 3/3: Building Your Executive Career Blueprint...' });
      return {
        dossier: liveRes.dossier,
        fullReport: liveRes.report,
        fullReportRomanUrdu: isEn ? deterministic.fullReportRomanUrdu : liveRes.report,
        fullReportEnglish: isEn ? liveRes.report : deterministic.fullReportEnglish,
        printableHtml: liveRes.printableHtml,
        websiteModules: mapReportToWebsiteModules(liveRes.report, liveRes.dossier),
        usedLiveApi: true,
        generationSource: 'live_3_agent_ai',
        generatedAt: new Date().toISOString(),
      };
    }

    // Tier 2: Pre-Built Structured Deterministic Engine (Static Hostinger zero-server mode)
    params.onProgress?.({ stage: 3, message: 'Building Your Executive Career Blueprint...' });
    return {
      ...deterministic,
      generationSource: 'deterministic_fallback',
    };
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    console.warn('[CareerAgent] Edge Function unavailable; using built-in structured engine:', errMsg);
    return {
      ...deterministic,
      generationSource: 'deterministic_fallback',
      generationError: errMsg,
    };
  }
}
