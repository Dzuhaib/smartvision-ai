// Supabase Edge Function: career-diagnostic-agent
// CORS-safe Deno runtime executing Stage 0 Deterministic Psychometric Engine +
// 3-Agent Sequential AI Pipeline with Auto-Failover & Tier-Aware Routing:
// Groq (llama-3.3-70b-versatile -> openai/gpt-oss-120b) ->
// Google Gemini (gemini-2.5-flash -> gemini-2.0-flash) ->
// OpenRouter (google/gemma-3-27b-it:free -> meta-llama/llama-3.3-70b-instruct:free)

declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface RawAnswer {
  questionId?: string;
  selectedOption?: 'A' | 'B' | 'C' | 'D';
  textResponse?: string;
  responseTimeSeconds?: number;
}

interface CareerAssessmentInput {
  sessionId: string;
  userName: string;
  city: string;
  preferredLanguage: 'roman_urdu' | 'urdu_script';
  answers: Record<string, RawAnswer>;
  device?: string;
  budget?: string;
}

type UserExperienceTier = 'TRACK_A_BEGINNER_STUDENT' | 'TRACK_B_FOUNDER_BUILDER';
type DiagnosticCategory =
  | 'CATEGORY_1_BEGINNER'
  | 'CATEGORY_2_STUCK_HUSTLER'
  | 'CATEGORY_3_BUSINESS_OWNER_PIVOT';

const INSTITUTE_METADATA = {
  name: 'Smart Learning Institute',
  physicalCounselingCampus:
    'Smart Learning Institute, Wah Cantt, Barrier No. 3, Ahmad Nagar Stop',
  sevenEarningChannels: [
    'Local Freelance Services (Businesses, Doctors, Clinics, Shops)',
    'Fiverr / Upwork International Freelancing',
    'Social Media Management Retainers',
    'Content Creation / Video Editing',
    'Remote Jobs (Pakistani & Foreign Companies)',
    'E-Commerce Store Services',
    'Digital Product / Agency Building',
  ],
  founderSevenRevenueStreams: [
    'High-Ticket B2B AI Automation & Workflow Architecture Retainers',
    'Done-For-You AI Voice & Lead Qualification Systems for Agencies/Clinics',
    'Productized SaaS Micro-Tools & Recurring Subscriptions',
    'White-Label AI Systems & Operations Consulting for Pakistani & Global SMEs',
    'Automated Multi-Channel Acquisition & Outbound Funnel Infrastructure',
    'Executive Workshops, Corporate AI Training & Cohort Licensing',
    'Equity / Revenue-Share Growth Partnerships with Manufacturing & E-Commerce Brands',
  ],
};

const DEALS_CATALOG = [
  {
    id: 'DEAL-01',
    name: 'Digital Business Growth Program',
    courses: [
      'Digital Marketing',
      'Social Media Marketing',
      'Content Creation',
      'Sales & Marketing Psychology',
      'Branding',
      'Communication & Client Dealing',
    ],
    mobileFriendly: false,
    urgencyFriendly: true,
    founderAligned: false,
    riasec: ['E', 'S', 'A'],
  },
  {
    id: 'DEAL-02',
    name: 'AI Marketing & Smart Sales System',
    courses: [
      'AI Powered Digital Marketing',
      'AI Tools for Business Automation',
      'Social Media Content Creation',
      'Meta & TikTok Ads',
      'Sales Funnel & Lead Generation',
      'Client Communication',
    ],
    mobileFriendly: false,
    urgencyFriendly: true,
    founderAligned: true,
    riasec: ['E', 'I', 'A'],
  },
  {
    id: 'DEAL-03',
    name: 'Freelancing & Online Earning Mastery',
    courses: [
      'Freelancing Foundations',
      'High-Demand Digital Skill',
      'Fiverr / Upwork Profile Setup',
      'Client Hunting & Outreach',
      'Proposal Writing',
      'Basic Graphic Design / Video Editing',
    ],
    mobileFriendly: true,
    urgencyFriendly: true,
    founderAligned: false,
    riasec: ['E', 'C', 'R'],
  },
  {
    id: 'DEAL-04',
    name: 'E-Commerce & Online Store Launch',
    courses: [
      'E-Commerce Fundamentals',
      'Shopify / WooCommerce Store Setup',
      'Product Research & Winning Products',
      'Social Media Ads for Sales',
      'Content Creation for Store',
      'Customer Handling & Order Closing',
    ],
    mobileFriendly: false,
    urgencyFriendly: false,
    founderAligned: false,
    riasec: ['E', 'C', 'I'],
  },
  {
    id: 'DEAL-05',
    name: 'Social Media Content & Video Creator Pack',
    courses: [
      'Short-Form Video Editing',
      'Content Creation Strategy',
      'Canva & Visual Design',
      'Instagram / TikTok / YouTube Growth',
      'Hook Writing & Viral Content',
      'Personal Branding',
    ],
    mobileFriendly: true,
    urgencyFriendly: true,
    founderAligned: false,
    riasec: ['A', 'S', 'E'],
  },
  {
    id: 'DEAL-06',
    name: 'AI + Automation Business Builder',
    courses: [
      'AI Tools Mastery',
      'AI Automation & Workflows',
      'Content Automation',
      'AI Chatbot & Lead Systems',
      'Productivity Systems',
      'Freelance AI Services',
    ],
    mobileFriendly: false,
    urgencyFriendly: false,
    founderAligned: true,
    riasec: ['I', 'R', 'E'],
  },
  {
    id: 'DEAL-07',
    name: 'Business Foundation & Communication Pack',
    courses: [
      'Communication Skills',
      'Spoken English for Business',
      'Sales & Negotiation',
      'Confidence & Presentation',
      'Client Handling',
      'Basic Digital Tools',
    ],
    mobileFriendly: true,
    urgencyFriendly: true,
    founderAligned: false,
    riasec: ['S', 'E', 'C'],
  },
  {
    id: 'DEAL-08',
    name: 'Complete Career & Business Accelerator',
    courses: [
      'Digital Marketing',
      'AI Tools',
      'Content Creation',
      'E-Commerce Basics',
      'Freelancing',
      'Communication & Sales',
    ],
    mobileFriendly: false,
    urgencyFriendly: false,
    founderAligned: true,
    riasec: ['E', 'I', 'A'],
  },
];

const GLOBAL_QUALITY_AND_ROUTING_RULES = `
CRITICAL QUALITY & ANTI-LEAK RULES (MANDATORY):
1. NEVER output internal question identifiers, raw answer-option labels, bracketed placeholders, or internal system/agent names. Always translate choices into natural human psychology phrasing.
2. NEVER repeat consecutive words (e.g., never write "rozana Rozana") and ensure clean spacing between words (never glue words like "jawabaur").
3. Keep the exact supplied user name and session ID unchanged wherever either is shown; never invent or normalize them.
4. EXECUTIVE PARAPHRASING RULE: Preserve the user's emotional truth and facts while rewriting rough language into dignified, clean, grammatically sound Roman Urdu or English. Never copy-paste raw typos verbatim.
5. EXPERIENCE-TIER ROUTING:
   - If Tier is TRACK_B_FOUNDER_BUILDER (user already built an agency, team, AI automation system like Alixora, or is rebuilding after a business collapse):
     * STRICTLY FORBIDDEN: Do NOT recommend beginner courses, 2-month basic training, Month-3 internships, or "first $100/month" milestones.
     * REQUIRED: Rank "AI Automation & Systems Architect" at #1 in Career Paths / Hyper-Aligned Paths. Focus the 90-day and 6-month plans on SOP delegation, eliminating founder bottlenecks, AI workflow automation, unit economics, and high-ticket B2B scaling.
   - If Tier is TRACK_A_BEGINNER_STUDENT:
     * Provide structured skill-building, Smart Learning Institute practical training, hands-on internship, and clear $100-$300/month beginner milestones.
6. THREE-CATEGORY PRIMARY ROUTING (follow the supplied primary category, not a one-size-fits-all track):
   - CATEGORY_1_BEGINNER: A new learner with little practical skill or active income. Recommend a foundational Smart Learning Institute course, practical mentorship, and realistic daily habits. Respect stated academic, degree, abroad, or corporate goals; do not force agency or freelance pitches. CTA: book a 1-on-1 Basic Skill & Starter Session online or at Smart Learning Institute, Wah Cantt, Barrier No. 3, Ahmad Nagar Stop; WhatsApp 0317-5897243.
   - CATEGORY_2_STUCK_HUSTLER: Has learned/worked in a skill, freelanced, served clients, or completed projects but lacks consistent income or client acquisition. Skip beginner basics; focus on positioning, branding, marketing, and modern sales/closing. Recommend the Business Training Program / 12-Session Training Track and an Online Business & Sales Session.
   - CATEGORY_3_BUSINESS_OWNER_PIVOT: Currently operates a business, agency, AI system, or team and seeks scale or a strategic pivot. Never prescribe beginner courses, internships, or first-$100 timelines. Prioritize AI Automation & Systems Architect and/or B2B Growth & Funnel Systems when supported by the evidence; focus on high-ticket positioning, B2B architecture, and revenue leverage. CTA: book a Strategic Business Counseling Session for an executive model audit.
   - Tie-break in order: active business/team operations = CATEGORY_3; prior skill/work without steady income = CATEGORY_2; otherwise CATEGORY_1. Aspirations alone are not proof of an operating business. This primary category overrides any conflicting legacy two-tier label.
7. DEPTH, EVIDENCE, AND CONSISTENCY:
   - In both English and Roman Urdu, each core analytical section must contain 6-8 distinct, substantial lines (about 75-110 words total): archetype, temperament/cognitive DNA, bottleneck/friction, top paths, blind spots, 90-day and 6-month plans, stakeholder/parent brief, and booking CTA. Follow the supplied JSON structure and place this depth in its corresponding narrative fields.
   - Tie insights to specific answer themes, open reflections, device/internet access, available daily hours, and response/hesitation telemetry only when those details are present. Do not invent evidence or repeat the same sentence/template across sections or languages.
   - Every report section must ground its recommendation in supplied answers and use the learner's actual city, age, device, budget, and stated goal when provided. Never invent missing profile facts.
   - Polish rough user phrasing without changing its meaning. Keep all timelines aligned across the 48-hour step, 90-day plan, 6-month plan, earning milestone, and stakeholder summary. Explain any apparent tension between execution potential and lower stability/grit scores; do not make unsupported contradictory labels. Derive motivation, reference, focus, and style from actual answers instead of defaulting all four to Balanced.
8. INTERNAL-TAG SANITIZATION: Never place internal category codes, assessment-mode labels, or answer-option labels in user-facing prose. Use a concise human-readable description of the selected pathway or answer instead.
9. IDENTITY LOCK: Keep the exact supplied userName and sessionId verbatim and identical wherever they appear, including any report header, greeting, analytical section, parent brief, and footer. Do not normalize, shorten, or regenerate either value.
`;

function detectDiagnosticCategory(rawSignalBlob: string): {
  category: DiagnosticCategory;
  label: string;
  directive: string;
} {
  const lower = rawSignalBlob.toLowerCase();
  const operatesBusiness =
    /\b(?:i\s+(?:currently\s+)?(?:run|own|operate|manage|lead)\s+(?:(?:a|an|my|the)\s+)?(?:business|agency|company|startup|team|teams|ai\s+systems?|automation\s+systems?)|i\s+am\s+(?:a\s+)?(?:co[\s-]?)?founder|i\s+have\s+(?:a\s+)?team|currently\s+(?:running|operating|managing)\s+(?:(?:a|an|my|the)\s+)?(?:business|agency|company|startup|team)|my\s+team|business\s+owner|agency\s+owner|founder\s+of|co[\s-]?founder\s+of|manag(?:e|ing)\s+(?:a\s+)?(?:teams?|clients?|staff)|active\s+clients|paying\s+clients|team\s+of\s+\d+|(?:currently\s+building|i\s+am\s+building)\s+(?:an?\s+)?(?:ai\s+)?automation\s+systems?)\b/.test(
      lower
    ) ||
    /\b(?:mera|apna)\s+(?:business|agency|company)\s+(?:chala|run|manage)|team\s+manage\s+karta|clients\s+handle\s+karta\b/.test(
      lower
    );
  if (operatesBusiness) {
    return {
      category: 'CATEGORY_3_BUSINESS_OWNER_PIVOT',
      label: 'Business owner / operator seeking strategic growth',
      directive:
        'Primary category: CATEGORY_3_BUSINESS_OWNER_PIVOT. Current business/team operations are the primary reality. Recommend strategic scaling, AI automation, B2B systems, high-ticket positioning, and an executive model-audit session; never route to beginner training or first-income targets.',
    };
  }

  const hasPriorSkillOrWork =
    /\b(?:freelanced|freelance work|freelancer|completed\s+(?:client\s+)?projects?|worked|work experience|learned\s+(?:a\s+)?skill|my\s+skills?|earned|paid work|portfolio|gigs?|business collapse|agency closed|business closed|previously ran|formerly ran)\b/.test(
      lower
    ) ||
    /\b(?:served|worked\s+with|have)\s+(?:\d+\s+)?clients?\b/.test(lower);
  if (hasPriorSkillOrWork) {
    return {
      category: 'CATEGORY_2_STUCK_HUSTLER',
      label: 'Experienced learner building consistent income',
      directive:
        'Primary category: CATEGORY_2_STUCK_HUSTLER. Recognize existing skills/work and diagnose the client-acquisition, positioning, marketing, or closing gap. Skip beginner basics; recommend the Business Training Program / 12-Session Training Track and an Online Business & Sales Session.',
    };
  }

  return {
    category: 'CATEGORY_1_BEGINNER',
    label: 'Beginner building a practical foundation',
    directive:
      'Primary category: CATEGORY_1_BEGINNER. Give a clear foundational skill and mentorship path, hands-on practical training, Month-3 internship, realistic first-$100/month steps, and the 1-on-1 Basic Skill & Starter Session CTA.',
  };
}

function normalizeReportSessionId(rawId: string): string {
  const cleaned = String(rawId || '')
    .trim()
    .toUpperCase()
    .replace(/^REP[_\s-]*/, '')
    .replace(/[^A-Z0-9]/g, '');
  return `REP_${(cleaned.slice(-4) || 'SV01').padStart(4, '0')}`;
}

function sanitizeReportText(value: string): string {
  return value
    .replace(/\{\{\s*[\w.-]+\s*\}\}/g, '')
    .replace(/\[([^\]]*)\]/g, '$1')
    .replace(/\b(?:CATEGORY_1_BEGINNER|CATEGORY_1)\b/gi, 'beginner skill-building pathway')
    .replace(/\b(?:CATEGORY_2_STUCK_HUSTLER|CATEGORY_2)\b/gi, 'experienced learner growth pathway')
    .replace(/\b(?:CATEGORY_3_BUSINESS_OWNER_PIVOT|CATEGORY_3)\b/gi, 'strategic business growth pathway')
    .replace(/\bMODE\s*[AB]\b/gi, 'assessment pathway')
    .replace(/\bOPTION\s*[A-D]\b/gi, 'selected response')
    .replace(/\byour selected response\b/gi, 'the answer')
    .replace(/\bQ\d{1,2}(?:[-=][A-D])?\b/gi, 'your answer')
    .replace(/no explicit fear signal in aap ke jawab/gi, 'No clear concern was stated in the answers')
    .replace(/aap ki zindagi ki asal haqeeqat/gi, 'aapke asal halaat')
    .replace(/\b(jawabat?|aap|ap)(aur|mein|ke|ki|ka|ko|se|par|hai|hain|ne)\b/gi, '$1 $2')
    .replace(/\b(jawab|baat|raasta|kaam|plan|aap|ap|meri|aapke|apke)(aur|mein|ke|ki|ka|ko|se)\b/gi, '$1 $2')
    .replace(/\b([a-zA-Z]{2,})(?:\s*[,/-]\s*|\s+)\1\b/gi, '$1')
    .replace(/[*#]+/g, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

const CACHE_VERSION = 'v4_master_trained';

function sanitizeReportOutput<T>(value: T): T;
function sanitizeReportOutput(value: unknown): unknown {
  if (typeof value === 'string') {
    return sanitizeReportText(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeReportOutput(item));
  }
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>).map(([key, item]) => [
        key,
        /^(?:dossier|report)_?id$/i.test(key) && typeof item === 'string'
          ? normalizeReportSessionId(item)
          : sanitizeReportOutput(item),
      ])
    );
  }
  return value;
}

function detectExperienceTierFromSignals(rawSignalBlob: string): {
  tier: UserExperienceTier;
  matchedSignals: string[];
  directive: string;
} {
  const lower = rawSignalBlob.toLowerCase();
  const patterns: Array<{ label: string; regex: RegExp }> = [
    { label: 'founder/co-founder', regex: /\b(?:co[\s-]?)?founder\b/ },
    { label: 'agency builder', regex: /\bagency(?:'?s|ies)?\b/ },
    { label: 'alixora ecosystem', regex: /\balixora\b/ },
    { label: 'ai automation systems', regex: /\bai\s+automation|n8n|multi[\s-]*agent|workflow\s+automation\b/ },
    { label: 'team building & operations', regex: /\bteam\s+build(?:ing)?|hiring|sop|staff|payroll\b/ },
    { label: 'business rebuild / resilience', regex: /\bbusiness\s+collapse|rebuild|0\s+se\s+bulid|zero\s+se\s+build\b/ },
    { label: 'b2b / saas architecture', regex: /\bb2b|saas|system\s+architect|enterprise\b/ },
  ];

  const matchedSignals = patterns
    .filter((p) => p.regex.test(lower))
    .map((p) => p.label);

  if (matchedSignals.length >= 1) {
    return {
      tier: 'TRACK_B_FOUNDER_BUILDER',
      matchedSignals,
      directive:
        'TIER = TRACK_B_FOUNDER_BUILDER. User is an experienced Founder / Agency / AI Automation Builder. Do NOT pitch beginner courses, internships, or $100/month targets. Prioritize AI Automation & Systems Architect (#1), SOP delegation, team bottleneck elimination, and B2B revenue scaling.',
    };
  }

  return {
    tier: 'TRACK_A_BEGINNER_STUDENT',
    matchedSignals: [],
    directive:
      'TIER = TRACK_A_BEGINNER_STUDENT. User is a beginner/student or early-stage learner. Provide clear step-by-step skill mastery, Smart Learning Institute practical training, Month-3 internship, and $100-$300/month milestone roadmap.',
  };
}

function extractJson<T>(raw: string): T {
  let cleaned = String(raw ?? '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '');
    const closingFence = cleaned.lastIndexOf('```');
    if (closingFence !== -1) {
      cleaned = cleaned.slice(0, closingFence);
    }
    cleaned = cleaned.trim();
  }
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  return JSON.parse(cleaned) as T;
}

function buildDeterministicBilingualReport(input: CareerAssessmentInput) {
  const answers = input.answers || {};
  const nestedAnswers = answers.career_answers_27 &&
      typeof answers.career_answers_27 === 'object'
    ? answers.career_answers_27 as Record<string, RawAnswer>
    : {};
  const answerValues = [...Object.values(answers), ...Object.values(nestedAnswers)];
  const signalText = answerValues
    .map((answer) => `${answer?.textResponse || ''} ${answer?.selectedOption || ''}`)
    .join(' ');
  const category = detectDiagnosticCategory(signalText);
  const stageZeroProfile = buildDeterministicDossier(input);
  const isOwner = category.category === 'CATEGORY_3_BUSINESS_OWNER_PIVOT';
  const isStuck = category.category === 'CATEGORY_2_STUCK_HUSTLER';
  const device =
    input.device ||
    answers.Q24?.textResponse ||
    nestedAnswers.Q24?.textResponse ||
    'device access not provided';
  const budget =
    input.budget ||
    answers.Q21?.textResponse ||
    nestedAnswers.Q21?.textResponse ||
    'budget not provided';
  const track = isOwner
    ? 'AI automation, documented systems, and B2B growth'
    : isStuck
      ? 'positioning, client acquisition, and sales practice'
      : 'a practical digital skill with guided training and portfolio work';
  const learning = isOwner
    ? 'Smart Learning Pakistan pathway: AI workflow architecture, SOPs, and executive systems counseling.'
    : isStuck
      ? 'Smart Learning Pakistan pathway: business training, branding, outreach, and client-closing practice.'
      : 'Smart Learning Pakistan pathway: practical digital training, mentor feedback, internship exposure, and a starter portfolio.';
  const trackUr = isOwner
    ? 'AI automation, munazzam systems aur B2B growth'
    : isStuck
      ? 'positioning, client finding aur sales practice'
      : 'amli digital skill, rehnumai aur portfolio ka kaam';
  const learningUr = isOwner
    ? 'Smart Learning Pakistan ka raasta: AI workflow architecture, SOPs aur executive systems counseling.'
    : isStuck
      ? 'Smart Learning Pakistan ka raasta: business training, branding, outreach aur client-closing practice.'
      : 'Smart Learning Pakistan ka raasta: amli digital training, mentor feedback, internship exposure aur starter portfolio.';
  const plan90En = isOwner
    ? [
        'Days 1–30: audit the current offer, delivery process, team responsibilities, and operating costs.',
        'Days 1–30: identify one proven customer segment and one bottleneck in the existing model.',
        'Days 31–60: document the workflow and pilot one automation or delegation improvement.',
        'Days 31–60: test a clearer high-value offer with existing or qualified B2B customers.',
        'Days 61–90: compare delivery time, margin, and customer results before scaling the change.',
        'Days 61–90: choose a focused growth or pivot decision from the audit evidence.',
      ]
    : isStuck
      ? [
          'Days 1–30: select one skill-backed service and define a specific customer problem.',
          'Days 1–30: improve the offer, proof, and positioning before increasing outreach volume.',
          'Days 31–60: publish two relevant case samples and contact a focused prospect list.',
          'Days 31–60: practice discovery, follow-up, and clear sales conversations.',
          'Days 61–90: review leads, conversion, and delivery feedback to refine the offer.',
          'Days 61–90: plan the next quarter around a repeatable acquisition channel.',
        ]
      : [
          'Days 1–30: choose one foundational skill that fits device access, time, and stated goals.',
          'Days 1–30: build a realistic daily practice habit and record academic or work commitments.',
          'Days 31–60: complete guided exercises and make two small portfolio samples.',
          'Days 31–60: ask a mentor or instructor for feedback and course-path advice.',
          'Days 61–90: explore a suitable internship or entry-level opportunity if it fits the learner’s goals.',
          'Days 61–90: set the next step from evidence without promising a fixed income.',
        ];
  const plan90Ur = isOwner
    ? [
        'Din 1–30: mojooda offer, delivery, team zimmedariyon aur operating costs ka audit karein.',
        'Din 1–30: ek sabit customer segment aur mojooda model ki ek rukawat chunein.',
        'Din 31–60: workflow likhein aur automation ya delegation ki ek behtari test karein.',
        'Din 31–60: mojooda ya munasib B2B customers ke saath behtar-value offer test karein.',
        'Din 61–90: tabdeeli barhane se pehle waqt, margin aur customer natije dekhein.',
        'Din 61–90: audit ke saboot par growth ya focused pivot ka faisla karein.',
      ]
    : isStuck
      ? [
          'Din 1–30: skill se judi ek service chunein aur customer ka masla wazeh karein.',
          'Din 1–30: outreach barhane se pehle offer, proof aur positioning sudharein.',
          'Din 31–60: do relevant case samples tayyar kar ke focused prospects se rabta karein.',
          'Din 31–60: discovery, follow-up aur saaf sales guftagu ki practice karein.',
          'Din 61–90: leads, conversion aur delivery feedback se offer ko behtar karein.',
          'Din 61–90: aglay quarter ko repeatable customer-finding channel par mabni karein.',
        ]
      : [
          'Din 1–30: device, waqt aur apne goals ke mutabiq ek bunyadi skill chunein.',
          'Din 1–30: rozana practice ka haqeeqi routine banayein aur parhai ya kaam ka waqt likhein.',
          'Din 31–60: guided exercises mukammal kar ke do chhote portfolio samples banayein.',
          'Din 31–60: mentor ya instructor se feedback aur course ke raaste par mashwara lein.',
          'Din 61–90: goals se munasib ho to internship ya entry-level mauqa dekhein.',
          'Din 61–90: agla qadam saboot par chunein, muqarrar income ka wada na samjhein.',
        ];
  const plan6En = isOwner
    ? [
        'Months 1–2: document the current operating model, key processes, and decision bottlenecks.',
        'Months 1–2: test one automation or delegation change against a clear baseline.',
        'Month 3: evaluate customer value, delivery capacity, and unit economics for the current offer.',
        'Months 4–6: refine the strongest high-value B2B offer using real customer feedback.',
        'Months 4–6: scale only the systems that improve reliability, margin, or measurable outcomes.',
        'Review whether growth or a focused pivot best serves the existing business.',
      ]
    : isStuck
      ? [
          'Months 1–2: strengthen proof, brand message, and a clear service offer.',
          'Months 1–2: build a steady weekly outreach and follow-up routine.',
          'Month 3: review client conversations and conversion with a mentor or sales coach.',
          'Months 4–6: improve closing, repeat business, and delivery from observed feedback.',
          'Months 4–6: expand channels only after one acquisition method is repeatable.',
          'Use the 12-Session Training Track if structured business and sales practice is useful.',
        ]
      : [
          'Months 1–2: build core skills through guided learning and hands-on practice.',
          'Months 1–2: finish a small deliverable each week alongside existing study or work.',
          'Month 3: consider an internship or entry-level role that supports the stated career goal.',
          'Months 4–6: improve a portfolio and communication through mentor feedback.',
          'Months 4–6: explore degree, corporate, or abroad pathways where they match the learner’s aims.',
          'Review cost, device access, and progress monthly before committing to a new route.',
        ];
  const plan6Ur = isOwner
    ? [
        'Mahine 1–2: mojooda operating model, bunyadi processes aur faislay ki rukawatein likhein.',
        'Mahine 1–2: baseline ke muqablay mein automation ya delegation ki ek tabdeeli test karein.',
        'Mahina 3: mojooda offer ki customer value, delivery aur unit economics dekhein.',
        'Mahine 4–6: asal feedback se behtareen high-value B2B offer sudharein.',
        'Mahine 4–6: sirf woh systems barhayein jo reliability, margin ya natije behtar karein.',
        'Dekhein ke existing business ke liye growth behtar hai ya focused pivot.',
      ]
    : isStuck
      ? [
          'Mahine 1–2: proof, brand message aur wazeh service offer ko mazboot karein.',
          'Mahine 1–2: haftawar outreach aur follow-up ka paband routine banayein.',
          'Mahina 3: mentor ya sales coach ke saath client guftagu aur conversion dekhein.',
          'Mahine 4–6: feedback se closing, repeat business aur delivery sudharein.',
          'Mahine 4–6: ek customer-finding tareeqa repeatable hone par naye channels azmayein.',
          'Munazzam business aur sales practice ke liye 12-Session Training Track par ghour karein.',
        ]
      : [
          'Mahine 1–2: guided learning aur practical mashq se bunyadi skill banayein.',
          'Mahine 1–2: parhai ya kaam ke saath har haftay ek chhota deliverable mukammal karein.',
          'Mahina 3: apne career goal ko support karne wali internship ya entry-level role dekhein.',
          'Mahine 4–6: mentor feedback se portfolio aur communication behtar karein.',
          'Mahine 4–6: munasibat par degree, corporate ya abroad pathways explore karein.',
          'Naye raaste se pehle kharch, device aur progress ka har mahine jaiza lein.',
        ];
  const bookingEn = isOwner
    ? [
        'Book a Business Counseling Session to review the current operating model.',
        'Bring one existing offer, a delivery example, and the main growth constraint.',
        'Audit systems, team handoffs, customer value, and delivery economics.',
        'Explore automation only where it improves a measured business outcome.',
        'Keep a pivot connected to the business evidence rather than chasing unrelated ideas.',
        'Agree on a focused next step for sustainable growth.',
      ]
    : isStuck
      ? [
          'Book an Online Business & Sales Session focused on client acquisition.',
          'Bring one service offer and examples of recent outreach or client work.',
          'Review positioning, branding, marketing, and the sales-closing bottleneck.',
          'Practice a clear offer and a useful customer conversation.',
          'Discuss whether the 12-Session Training Track fits the skill gap.',
          'Set a measurable follow-up plan based on real leads and feedback.',
        ]
      : [
          'Book a 1-on-1 Basic Skill & Starter Session for practical pathway guidance.',
          'Bring your study or career goal and current device and time constraints.',
          'Compare foundational skills with academic, degree, corporate, or abroad plans.',
          'Ask about guided practice, course workload, and mentor support.',
          'Consider an internship only when it supports your chosen direction.',
          'Choose one affordable next step without pressure to start an agency or freelance.',
        ];
  const bookingUr = isOwner
    ? [
        'Mojooda operating model ka jaiza lene ke liye Business Counseling Session book karein.',
        'Ek mojooda offer, delivery sample aur growth ki bari rukawat saath laayein.',
        'Systems, team handoffs, customer value aur delivery economics ka audit karein.',
        'Automation sirf wahan dekhein jahan naapne ke qabil business natija behtar ho.',
        'Pivot ko ghair mutaliq ideas ke bajaye business ke saboot se jorein.',
        'Mustahkam growth ke liye ek focused agla qadam tay karein.',
      ]
    : isStuck
      ? [
          'Clients hasil karne par focus ke liye Online Business & Sales Session book karein.',
          'Ek service offer aur recent outreach ya client work ke examples laayein.',
          'Positioning, branding, marketing aur sales-closing ki rukawat dekhein.',
          'Wazeh offer aur faidemand customer guftagu ki practice karein.',
          'Skill gap ke mutabiq 12-Session Training Track par mashwara lein.',
          'Asal leads aur feedback par mabni measurable follow-up plan banayein.',
        ]
      : [
          'Amli raaste ki rehnumai ke liye 1-on-1 Basic Skill & Starter Session book karein.',
          'Apna taleemi ya career goal aur device aur waqt ki pabandiyan batayein.',
          'Bunyadi skills ka academic, degree, corporate ya abroad plans se muqabla karein.',
          'Guided practice, course workload aur mentor support poochein.',
          'Internship tab dekhein jab woh chune hue raaste mein madadgar ho.',
          'Agency ya freelancing ke dabao ke baghair ek kifayati agla qadam chunein.',
        ];
  const en = {
    profile: [
      `${input.userName || 'The learner'} is best served by the ${category.label.toLowerCase()} pathway.`,
      `The evidence available from the 27-question interview is treated as a starting profile, not a clinical diagnosis.`,
      `Answers indicate that the next step should prioritize ${track}.`,
      `The recommended pace should reflect real responsibilities and available weekly hours.`,
      `Device reality recorded for this assessment: ${device}.`,
      `Budget reality recorded for this assessment: ${budget}.`,
      'Review the plan against personal circumstances before making a financial commitment.',
    ],
    strengths: [
      'Use the answer patterns to identify work that feels engaging and repeatable.',
      'Convert existing knowledge into a small, visible piece of evidence.',
      'Seek feedback from a mentor or a real customer rather than relying on assumptions.',
      'Build confidence through completed weekly tasks and a simple progress record.',
      'Protect focus by choosing one primary skill before adding another.',
      'Treat hesitation as useful information for adjusting task size, not as a fixed trait.',
    ],
    bottleneck: [
      `The main strategic risk is moving forward without a clear ${isOwner ? 'operating system' : 'practice routine'}.`,
      'Unclear priorities can turn learning into repeated course switching.',
      'A small weekly output makes progress measurable and easier to discuss with others.',
      'Choose a realistic schedule using the actual device and budget available.',
      'Ask for feedback early so weak assumptions are corrected before more time is invested.',
      'Track effort and results separately to understand what is and is not working.',
    ],
    pathways: [
      `Primary pathway: ${track}.`,
      learning,
      'Practice with a real Pakistani market problem and document the result.',
      'Use accessible tools and avoid buying equipment before the need is proven.',
      'For computer-intensive work, plan reliable shared or lab access if the current device is limited.',
      'Compare course commitments with time, connectivity, and household budget.',
    ],
    blind_spots: [
      'Do not confuse interest in a field with proof that its daily work is a good fit.',
      'Avoid switching direction before completing a small, measurable experiment.',
      'Do not purchase equipment or training until the requirement and budget are clear.',
      'Treat early feedback as evidence to improve the work, not as a judgment of personal worth.',
      'Separate income goals from skill milestones because neither guarantees the other.',
      'Ask for help when internet, device access, or family responsibilities interrupt consistency.',
    ],
    plan_90_days: plan90En,
    plan_6_months: plan6En,
    next_steps: [
      'Within 48 hours, write one specific outcome to complete this week.',
      'Choose a task that can be finished with the current device and internet access.',
      'Estimate the time and cost before enrolling in a paid program.',
      'Ask one trusted person or mentor to review the plan.',
      'Keep the first experiment small enough to learn from without risking essential expenses.',
      'Use Smart Learning Institute counseling for a personalized pathway review if needed.',
    ],
    earning_channels: [
      'Offer a small local service to shops, clinics, educators, or community businesses.',
      'Build a portfolio sample before applying to remote or freelance marketplaces.',
      'Explore content, editing, marketing, or automation work only when it matches the skill evidence.',
      'Use referrals and direct outreach with a clear, honest description of the service.',
      'For an operating business, test one repeatable B2B offer and measure delivery costs.',
      'Treat any income estimate as uncertain and validate demand before spending.',
    ],
    stakeholder_brief: [
      'The plan prioritizes practical work, steady practice, and evidence over promises.',
      'The learner should use currently available device and internet access first.',
      'A weekly deliverable offers a visible way to review effort and progress.',
      'Budget decisions should be discussed before joining paid training or buying equipment.',
      'Family or mentor support is most useful when it protects regular practice time.',
      'Review the direction after real feedback rather than comparing timelines with others.',
    ],
    booking_cta: bookingEn,
  };
  const ur = {
    profile: [
      `${input.userName || 'Aap'} ke liye ${category.label} ka raasta zyada munasib lagta hai.`,
      `27 sawalon ke jawab ek ibtidai profile hain, koi clinical tashkhees nahi.`,
      `Maujooda maloomat ke mutabiq agla qadam ${trackUr} par tawajjoh dena hai.`,
      'Raftaar ko apni zimmedariyon aur dastiyab haftawar waqt ke mutabiq rakhein.',
      `Is assessment mein device ki haqeeqat: ${device}.`,
      `Is assessment mein budget ki haqeeqat: ${budget}.`,
      'Kisi bhi mali faislay se pehle plan ko apne halaat ke mutabiq dobara dekhein.',
    ],
    strengths: [
      'Jawabat ke pattern se aisa kaam chunein jo dilchaspi aur pabandi ke saath ho sake.',
      'Apni maloomat ko chhote aur wazeh kaam ke namoone mein badlein.',
      'Andazay ke bajaye mentor ya asal customer se mashwara lein.',
      'Har haftay mukammal kiye gaye kaam ka sada record rakhein.',
      'Tawajjoh bachane ke liye pehle ek bunyadi skill par kaam karein.',
      'Jhijhak ko kaam chhota karne ka ishara samjhein, apni mustaqil kami nahi.',
    ],
    bottleneck: [
      `Bara khatra wazeh ${isOwner ? 'operating system' : 'practice routine'} ke baghair aage barhna hai.`,
      'Ghair wazeh priorities se course badalne aur waqt zaya hone ka imkaan hota hai.',
      'Haftawar chhota output progress ko naapna asaan banata hai.',
      'Apne asal device aur budget ke mutabiq munasib schedule chunein.',
      'Zyada waqt lagane se pehle feedback le kar kamzor andazay durust karein.',
      'Koshish aur natije alag record karein taa-ke behtari samajh aaye.',
    ],
    pathways: [
      `Bunyadi raasta: ${trackUr}.`,
      learningUr,
      'Pakistan ke market ke kisi haqeeqi maslay par practice kar ke natija likhein.',
      'Jo tools pehle se dastiyab hain un se kaam shuru karein.',
      'Agar kaam ke liye computer zaroori ho to lab ya shared access ka plan banayein.',
      'Course se pehle waqt, internet aur ghar ke budget ka jaiza lein.',
    ],
    blind_spots: [
      'Kisi field mein dilchaspi ko us ke rozana kaam ki munasibat ka saboot na samjhein.',
      'Chhota aur naapne ke qabil tajruba mukammal kiye baghair raasta na badlein.',
      'Zaroorat aur budget wazeh hone se pehle device ya training na khareedein.',
      'Ibtidai feedback ko kaam sudharne ka mauqa samjhein, apni qeemat ka faisla nahi.',
      'Income ke maqsad aur skill milestones ko alag rakhein; dono ki guarantee nahi hoti.',
      'Internet, device ya ghar ki zimmedari se routine mutasir ho to madad maangein.',
    ],
    plan_90_days: plan90Ur,
    plan_6_months: plan6Ur,
    next_steps: [
      'Aglay 48 ghanton mein is haftay ka ek wazeh natija likhein.',
      'Aisa kaam chunein jo maujooda device aur internet se ho sake.',
      'Paid program mein dakhil hone se pehle waqt aur kharch ka andaza karein.',
      'Kisi bharosemand shakhs ya mentor se plan par rai lein.',
      'Pehla tajruba chhota rakhein taa-ke zaroori kharch ko khatre mein dale baghair seekhein.',
      'Zaroorat par Smart Learning Institute se personalized pathway mashwara lein.',
    ],
    earning_channels: [
      'Dukaan, clinic, teacher ya local business ko chhoti service offer karein.',
      'Remote ya freelance marketplace par apply karne se pehle portfolio sample banayein.',
      'Content, editing, marketing ya automation ka kaam tab chunein jab skill evidence ho.',
      'Referral aur seedhi outreach mein service ko saaf aur imandari se bayan karein.',
      'Chalte hue business ke liye ek repeatable B2B offer test kar ke delivery cost naapain.',
      'Income estimate ko ghair yaqini samjhein aur kharch se pehle demand check karein.',
    ],
    stakeholder_brief: [
      'Plan waadon ke bajaye amli kaam, musalsal practice aur saboot par mabni hai.',
      'Pehle maujooda device aur internet ko behtar tareeqe se istemal karein.',
      'Haftawar deliverable koshish aur progress ka wazeh jaiza deta hai.',
      'Paid training ya equipment se pehle budget par mashwara karein.',
      'Khandan ya mentor ki madad regular practice ka waqt mehfooz karne mein ho.',
      'Doosron se muqabla karne ke bajaye asal feedback par raasta dobara dekhein.',
    ],
    booking_cta: bookingUr,
  };
  return {
    userName: input.userName || 'Student',
    sessionIdentifier: String(input.sessionId || ''),
    category: category.label,
    psychometric_profile: {
      category: category.label,
      experience: stageZeroProfile.experienceTier === 'TRACK_B_FOUNDER_BUILDER'
        ? 'experienced operator'
        : 'early-stage learner',
      learning_channel: stageZeroProfile.vakSensoryChannel.primary,
      riasec_pattern: stageZeroProfile.riasecProfile.topTwoCode,
      device_reality: device,
      budget_reality: budget,
    },
    english: en,
    roman_urdu: ur,
    generated_at: new Date().toISOString(),
    source: 'deterministic_psychometric_engine',
  };
}

function shuffledKeyPool(...names: string[]): string[] {
  const keys = names.flatMap((name) =>
    (Deno.env.get(name) || '')
      .split(',')
      .map((key) => key.trim())
      .filter(Boolean)
  );
  for (let i = keys.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [keys[i], keys[j]] = [keys[j], keys[i]];
  }
  return keys;
}

function getServiceDatabase(): { url: string; key: string } | null {
  const url = (Deno.env.get('SUPABASE_URL') || '').trim().replace(/\/+$/, '');
  const key = (Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '').trim();
  return url && key ? { url, key } : null;
}

async function reportCacheKey(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

async function readCachedResponse<T>(
  cacheKey: string,
  deadlineMs: number
): Promise<{ data: T; providerUsed: string } | null> {
  try {
    const database = getServiceDatabase();
    if (!database) return null;
    const response = await fetchWithTimeout(
      `${database.url}/rest/v1/ai_report_cache?cache_key=eq.${cacheKey}&select=response,provider_used&limit=1`,
      {
        headers: {
          apikey: database.key,
          Authorization: `Bearer ${database.key}`,
        },
      },
      Math.min(500, deadlineMs - Date.now()),
      deadlineMs
    );
    if (!response.ok) {
      console.error('[career-diagnostic-agent] Cache read failed:', response.status);
      return null;
    }
    const rows = (await response.json()) as Array<{
      response?: T;
      provider_used?: string;
    }>;
    const row = rows[0];
    return row?.response
      ? { data: row.response, providerUsed: row.provider_used || 'cache' }
      : null;
  } catch (err) {
    console.error('[career-diagnostic-agent] Cache read error:', err);
    return null;
  }
}

async function storeCachedResponse<T>(
  cacheKey: string,
  result: { data: T; providerUsed: string },
  deadlineMs: number
): Promise<void> {
  try {
    const database = getServiceDatabase();
    if (!database) return;
    if (Date.now() >= deadlineMs) return;
    const response = await fetchWithTimeout(
      `${database.url}/rest/v1/ai_report_cache?on_conflict=cache_key`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: database.key,
          Authorization: `Bearer ${database.key}`,
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          cache_key: cacheKey,
          response: result.data,
          report_json: result.data,
          provider_used: result.providerUsed,
          source: result.providerUsed,
          updated_at: new Date().toISOString(),
        }),
      },
      Math.min(500, deadlineMs - Date.now()),
      deadlineMs
    );
    if (!response.ok) {
      console.error('[career-diagnostic-agent] Cache write failed:', response.status);
    }
  } catch (err) {
    console.error('[career-diagnostic-agent] Cache write error:', err);
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 7500,
  deadlineMs = Number.MAX_SAFE_INTEGER
): Promise<Response> {
  const boundedTimeout = Math.min(timeoutMs, deadlineMs - Date.now());
  if (boundedTimeout <= 0) throw new Error('REQUEST_DEADLINE_EXCEEDED');
  return await fetch(url, {
    ...init,
    signal: AbortSignal.timeout(boundedTimeout),
  });
}

async function callWaterfallJson<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  expectedKeys?: string[];
  deadlineMs: number;
}): Promise<{ data: T; providerUsed: string }> {
  const groqKeys = shuffledKeyPool('GROQ_API_KEYS', 'GROQ_API_KEY').slice(0, 1);
  const geminiKeys = shuffledKeyPool('GEMINI_API_KEYS', 'GEMINI_API_KEY').slice(0, 1);
  const openRouterKeys = shuffledKeyPool('OPENROUTER_API_KEYS', 'OPENROUTER_API_KEY').slice(0, 1);

  if (!groqKeys.length && !geminiKeys.length && !openRouterKeys.length) {
    throw new Error('NO_AI_PROVIDER_KEY');
  }

  let cacheKey = '';
  try {
    cacheKey = await reportCacheKey({
      cacheVersion: CACHE_VERSION,
      systemPrompt: params.systemPrompt,
      userPrompt: params.userPrompt,
      expectedKeys: params.expectedKeys || [],
    });
  } catch (err) {
    console.error('[career-diagnostic-agent] Cache key generation failed:', err);
  }
  const cached = cacheKey ? await readCachedResponse<T>(cacheKey, params.deadlineMs) : null;
  if (cached) return cached;

  const runOnce = async (sys: string, temp: number): Promise<{ data: T; providerUsed: string }> => {
    let lastErr: unknown;
    const requestTimeout = () =>
      Math.min(7500, params.deadlineMs - Date.now() - 4500);

    // One primary key and model per provider keeps the request within its wall-clock budget.
    for (const groqKey of groqKeys) {
      for (const model of ['llama-3.3-70b-versatile']) {
        try {
          if (Date.now() > params.deadlineMs) break;
          const timeoutMs = requestTimeout();
          if (timeoutMs <= 0) break;
          const res = await fetchWithTimeout(
            'https://api.groq.com/openai/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${groqKey}`,
              },
              body: JSON.stringify({
                model,
                temperature: temp,
                response_format: { type: 'json_object' },
                messages: [
                  { role: 'system', content: sys },
                  { role: 'user', content: params.userPrompt },
                ],
              }),
            },
            timeoutMs,
            params.deadlineMs
          );
          if (!res.ok) throw new Error(`Groq ${res.status}`);
          const payload = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = payload.choices?.[0]?.message?.content;
          if (!content) throw new Error('Groq empty payload');
          const parsed = extractJson<T>(content);
          if (parsed && typeof parsed === 'object') {
            return { data: parsed, providerUsed: `groq:${model}` };
          }
        } catch (err) {
          lastErr = err;
          console.error('[career-diagnostic-agent] Groq provider call failed:', err);
        }
      }
    }

    // 2. Google Gemini
    for (const geminiKey of geminiKeys) {
      for (const model of ['gemini-2.5-flash']) {
        try {
          if (Date.now() > params.deadlineMs) break;
          const timeoutMs = requestTimeout();
          if (timeoutMs <= 0) break;
          const res = await fetchWithTimeout(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': geminiKey,
              },
              body: JSON.stringify({
                contents: [
                  {
                    role: 'user',
                    parts: [{ text: `${sys}\n\n${params.userPrompt}` }],
                  },
                ],
                generationConfig: {
                  responseMimeType: 'application/json',
                  temperature: temp,
                },
              }),
            },
            timeoutMs,
            params.deadlineMs
          );
          if (!res.ok) throw new Error(`Gemini ${res.status}`);
          const payload = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const content = payload.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!content) throw new Error('Gemini empty payload');
          const parsed = extractJson<T>(content);
          if (parsed && typeof parsed === 'object') {
            return { data: parsed, providerUsed: `gemini:${model}` };
          }
        } catch (err) {
          lastErr = err;
          console.error('[career-diagnostic-agent] Gemini provider call failed:', err);
        }
      }
    }

    // 3. OpenRouter
    for (const openRouterKey of openRouterKeys) {
      for (const model of ['openrouter/free', 'meta-llama/llama-3.3-70b-instruct:free']) {
        try {
          if (Date.now() > params.deadlineMs) break;
          const timeoutMs = requestTimeout();
          if (timeoutMs <= 0) break;
          const res = await fetchWithTimeout(
            'https://openrouter.ai/api/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${openRouterKey}`,
                'X-Title': 'Smart Vision AI',
              },
              body: JSON.stringify({
                model,
                temperature: temp,
                messages: [
                  {
                    role: 'system',
                    content: `${sys}\n\nRespond strictly with valid JSON only.`,
                  },
                  { role: 'user', content: params.userPrompt },
                ],
              }),
            },
            timeoutMs,
            params.deadlineMs
          );
          if (!res.ok) throw new Error(`OpenRouter ${res.status}`);
          const payload = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const content = payload.choices?.[0]?.message?.content;
          if (!content) throw new Error('OpenRouter empty payload');
          const parsed = extractJson<T>(content);
          if (parsed && typeof parsed === 'object') {
            return { data: parsed, providerUsed: `openrouter:${model}` };
          }
        } catch (err) {
          lastErr = err;
          console.error('[career-diagnostic-agent] OpenRouter provider call failed:', err);
        }
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error('All AI providers failed');
  };

  const result = await runOnce(params.systemPrompt, 0.35);
  if (cacheKey) await storeCachedResponse(cacheKey, result, params.deadlineMs);
  return result;
}

function buildDeterministicDossier(input: CareerAssessmentInput) {
  const ans = input.answers || {};
  const opt = (q: string) => ans[q]?.selectedOption;
  const txt = (q: string) => (ans[q]?.textResponse || '').trim();

  // Detect Experience Tier (Beginner vs Founder/Builder) from all open-text responses
  const allOpenText = Object.values(ans)
    .map((a) => a?.textResponse || '')
    .join(' ');
  const tierInfo = detectExperienceTierFromSignals(allOpenText);
  const diagnosticCategory = detectDiagnosticCategory(allOpenText);
  const isFounder =
    diagnosticCategory.category === 'CATEGORY_3_BUSINESS_OWNER_PIVOT';
  const experienceTier: UserExperienceTier = isFounder
    ? 'TRACK_B_FOUNDER_BUILDER'
    : 'TRACK_A_BEGINNER_STUDENT';

  // VAK Sensory Scoring
  let visual = 3;
  let auditory = 3;
  let kinesthetic = 3;
  if (opt('Q06') === 'B') visual += 4;
  if (opt('Q06') === 'A') auditory += 4;
  if (opt('Q06') === 'C') kinesthetic += 4;
  if (opt('Q07') === 'B') visual += 3;
  if (opt('Q07') === 'C') auditory += 3;
  if (opt('Q07') === 'A') kinesthetic += 3;

  const vakPrimary =
    visual >= auditory && visual >= kinesthetic
      ? 'Visual'
      : kinesthetic >= auditory
      ? 'Kinesthetic/Practical'
      : 'Auditory/Verbal';

  // RIASEC Scoring
  const riasec = { R: 2, I: 2, A: 2, S: 2, E: 2, C: 2 };
  const bump = (k: keyof typeof riasec, val = 4) => {
    riasec[k] += val;
  };
  if (opt('Q14') === 'A') bump('E');
  if (opt('Q14') === 'B') bump('A');
  if (opt('Q14') === 'C') bump('I');
  if (opt('Q14') === 'D') bump('S');

  if (opt('Q15') === 'A') bump('A');
  if (opt('Q15') === 'B') bump('I');
  if (opt('Q15') === 'C') bump('E');
  if (opt('Q15') === 'D') bump('S');

  if (opt('Q17') === 'A') bump('I');
  if (opt('Q17') === 'B') bump('A');
  if (opt('Q17') === 'C') bump('E');
  if (opt('Q17') === 'D') bump('C');

  if (isFounder) {
    bump('E', 5);
    bump('I', 5);
  }

  const sortedRiasec = Object.entries(riasec).sort((a, b) => b[1] - a[1]);
  const topTwoCode = isFounder ? 'EI' : `${sortedRiasec[0]![0]}${sortedRiasec[1]![0]}`;

  const q24Opt = opt('Q24');
  const q24Text = txt('Q24').toLowerCase();
  const mobileOnly =
    !isFounder &&
    (q24Opt === 'B' ||
      (q24Text.includes('mobile') && !q24Text.includes('laptop') && !q24Text.includes('pc')));
  const urgentCash =
    !isFounder && (opt('Q21') === 'A' || txt('Q21').toLowerCase().includes('urgent'));
  const conscientiousness = isFounder
    ? 82
    : opt('Q09') === 'A'
    ? 78
    : opt('Q09') === 'C'
    ? 42
    : 60;
  const lowDiscipline = conscientiousness < 55;

  const times = Object.values(ans)
    .map((a) => (typeof a?.responseTimeSeconds === 'number' ? a.responseTimeSeconds : 8))
    .filter((n) => n > 0);
  const avgSpeed = times.length
    ? Math.round((times.reduce((s, n) => s + n, 0) / times.length) * 10) / 10
    : 8;

  // Smart Learning deal / track scoring
  const rankedDeals = DEALS_CATALOG.map((d) => {
    let score = 50;
    if (d.riasec.includes(topTwoCode[0]!)) score += 25;
    if (d.riasec.includes(topTwoCode[1]!)) score += 15;
    if (isFounder) {
      if (d.id === 'DEAL-06') score += 45; // AI + Automation Business Builder
      else if (d.founderAligned) score += 20;
      else score -= 35;
    } else {
      if (mobileOnly) {
        score += d.mobileFriendly ? 25 : -40;
      }
      if (urgentCash && d.urgencyFriendly) {
        score += 18;
      }
    }
    return { ...d, score };
  }).sort((a, b) => b.score - a.score);

  const primaryDeal = rankedDeals[0]!;
  const secondaryDeal = rankedDeals[1]!;

  return {
    experienceTier,
    diagnosticCategory: diagnosticCategory.category,
    diagnosticCategoryLabel: diagnosticCategory.label,
    experienceSignals: isFounder
      ? tierInfo.matchedSignals
      : diagnosticCategory.category === 'CATEGORY_2_STUCK_HUSTLER'
      ? [diagnosticCategory.label]
      : [],
    routingDirective: diagnosticCategory.directive,
    metaPrograms: {
      motivationDirection: opt('Q22') === 'A' ? 'Toward' : 'AwayFrom',
      decisionFrameReference: isFounder || opt('Q02') === 'A' ? 'Internal' : 'External',
      informationChunkSize: isFounder || opt('Q11') === 'A' ? 'Global' : 'Detail',
      changeRelationship: opt('Q10') === 'A' ? 'Difference' : 'Sameness',
    },
    vakSensoryChannel: {
      primary: vakPrimary,
      scores: { visual, auditoryVerbal: auditory, kinestheticPractical: kinesthetic },
      learningRecommendation:
        vakPrimary === 'Visual'
          ? 'System architecture diagrams, live workflow walkthroughs & case studies'
          : vakPrimary === 'Kinesthetic/Practical'
          ? 'Hands-on system deployment & real client sprints'
          : 'Strategic frameworks, executive discussions & structured feedback',
    },
    riasecProfile: {
      scores: riasec,
      topTwoCode,
      mappedArchetypes: [sortedRiasec[0]![0], sortedRiasec[1]![0]],
    },
    bigFiveAndGrit: {
      openness: isFounder ? 86 : 74,
      conscientiousness,
      extraversion: opt('Q05') === 'A' ? 76 : 54,
      emotionalStability: opt('Q12') === 'A' ? 75 : 52,
      gritAndRecovery: isFounder || opt('Q13') === 'A' ? 85 : 58,
      needsFourteenDayMicroWins: conscientiousness < 60,
    },
    behavioralTelemetry: {
      averageResponseSeconds: avgSpeed,
      hesitationFlags: [],
      impulsiveFlags: [],
      rawTimes: {},
    },
    consistencyAudit: {
      contradictionFlags: [],
      integrityScore: 90,
    },
    hardConflictConstraints: {
      ruleA_lowDiscipline: lowDiscipline,
      ruleB_urgentCashTwoPhaseRequired: urgentCash,
      ruleC_mobileOnlyFilter: mobileOnly,
      ruleD_corePsychologicalBlock: {
        rawFearSignal:
          txt('Q25') ||
          (isFounder
            ? 'Team delegation bottleneck & operational loss without documented SOPs'
            : 'Self-doubt & lack of guided roadmap'),
        primaryEmotion: isFounder
          ? 'Fear of team dependency & operational collapse without automated systems'
          : 'Fear of wasted time/failure',
      },
    },
    smartLearningPreMatch: {
      primaryDeal: {
        dealId: primaryDeal.id,
        dealName: isFounder
          ? 'AI Automation & B2B Systems Architecture Track'
          : primaryDeal.name,
        score: primaryDeal.score,
        recommendedCourses: isFounder
          ? [
              'Multi-Agent AI Workflow Architecture (n8n / APIs)',
              'SOP Documentation & Team Delegation Systems',
              'High-Ticket B2B Client Acquisition & Retainer Packaging',
              'AI Voice & Outbound Lead Qualification Pipelines',
            ]
          : primaryDeal.courses,
        matchedRiasec: primaryDeal.riasec,
        matchedVak: vakPrimary,
        mobileCompatibility: primaryDeal.mobileFriendly,
        urgencyCompatibility: primaryDeal.urgencyFriendly,
      },
      secondaryDeal: {
        dealId: secondaryDeal.id,
        dealName: isFounder
          ? 'AI Marketing & Smart Sales Funnel Leverage'
          : secondaryDeal.name,
        score: secondaryDeal.score,
        recommendedCourses: secondaryDeal.courses,
        matchedRiasec: secondaryDeal.riasec,
        matchedVak: vakPrimary,
        mobileCompatibility: secondaryDeal.mobileFriendly,
        urgencyCompatibility: secondaryDeal.urgencyFriendly,
      },
      totalCandidatesEvaluated: DEALS_CATALOG.length,
    },
    detectedLanguage: input.preferredLanguage,
    pakistaniToneAndConversion: {
      personaSegment: isFounder
        ? 'Founder / Agency & AI Systems Builder'
        : mobileOnly
        ? 'Mobile-First Hustler'
        : urgentCash
        ? 'Fast-Income Seeker'
        : 'Strategic Skill Builder',
      toneDirective: isFounder
        ? 'Peer-to-peer executive strategist tone — sharp, respectful, zero beginner fluff'
        : 'Empathetic, practical, respectful mentor tone',
      conversionTrigger: isFounder
        ? 'Eliminate founder bottlenecks via SOPs, AI automation systems, and high-ticket B2B positioning'
        : 'Structured step-by-step mentorship with zero trial-and-error waste',
    },
  };
}

function formatAnswerMap(value: unknown): string {
  const rawAnswers =
    value && typeof value === 'object' && !Array.isArray(value)
      ? value as Record<string, unknown>
      : {};
  const nestedAnswers =
    rawAnswers.career_answers_27 &&
    typeof rawAnswers.career_answers_27 === 'object' &&
    !Array.isArray(rawAnswers.career_answers_27)
      ? rawAnswers.career_answers_27 as Record<string, unknown>
      : {};
  const ans = { ...rawAnswers, ...nestedAnswers };
  delete ans.career_answers_27;
  return Object.keys(ans)
    .sort()
    .map((qId) => {
      const rawAnswer = ans[qId];
      if (typeof rawAnswer === 'string') {
        return `- ${qId}: ${rawAnswer}`;
      }
      const a =
        rawAnswer && typeof rawAnswer === 'object' && !Array.isArray(rawAnswer)
          ? rawAnswer as Record<string, unknown>
          : {};
      const questionText =
        typeof a.questionText === 'string' ? a.questionText.trim() : '';
      const responseText =
        typeof a.textResponse === 'string'
          ? a.textResponse
          : typeof a.answerText === 'string' ? a.answerText : '';
      const cleanedText = responseText.trim();
      if (!questionText && !cleanedText && !a.selectedOption) return '';
      const val = cleanedText || 'A structured choice was selected; no written detail was provided.';
      const duration =
        typeof a.responseTimeSeconds === 'number' ? a.responseTimeSeconds : 8;
      return `- ${questionText || `Response ${qId.replace(/^Q/i, '#')}`}: ${val} (${duration}s)`;
    })
    .filter(Boolean)
    .join('\n');
}

function formatTranscript(input: CareerAssessmentInput): string {
  return formatAnswerMap(input.answers);
}

function formatHumanReadableAnswers(value: unknown): string {
  if (!Array.isArray(value)) return '';
  return value
    .filter((answer): answer is Record<string, unknown> =>
      Boolean(answer && typeof answer === 'object' && !Array.isArray(answer))
    )
    .map((answer) => {
      const questionNumber = Number(answer.questionNumber);
      const questionText =
        typeof answer.questionText === 'string' ? answer.questionText.trim() : '';
      const selectedOptionText =
        typeof answer.selectedOptionText === 'string'
          ? answer.selectedOptionText.trim()
          : '';
      if (!Number.isInteger(questionNumber) || !questionText || !selectedOptionText) return '';
      return `- Question ${questionNumber}: ${questionText}\n  Answer: ${selectedOptionText}`;
    })
    .filter(Boolean)
    .join('\n');
}

async function persistReadyReport(params: {
  sessionId?: string;
  userId?: string;
  mobile?: string;
  studentName?: string;
  mode?: string;
  sessionData?: Record<string, unknown>;
  report: unknown;
  category: string;
  deadlineMs?: number;
}): Promise<void> {
  try {
    const database = getServiceDatabase();
    if (!database) {
      throw new Error('Report persistence failed: service database is unavailable.');
    }
    const headers = {
      'Content-Type': 'application/json',
      apikey: database.key,
      Authorization: `Bearer ${database.key}`,
      Prefer: 'resolution=merge-duplicates,return=minimal',
    };
    const persistFetch = (url: string, init: RequestInit) =>
      fetchWithTimeout(
        url,
        init,
        500,
        params.deadlineMs ?? Number.MAX_SAFE_INTEGER
      );
    const now = new Date().toISOString();
    const sessionId = (params.sessionId || '').trim();
    const common = {
      session_id: sessionId || null,
      user_id: params.userId || null,
      mobile: params.mobile || null,
      student_name: params.studentName || null,
      mode: params.mode || 'career',
      report_status: 'ready',
      report_json: params.report,
      is_paid: true,
      payment_status: 'verified',
      category_route: params.category,
      city: params.sessionData?.city || null,
      education: params.sessionData?.education || null,
      device: params.sessionData?.device || null,
      age_group: params.sessionData?.age || params.sessionData?.ageGroup || null,
      answers: params.sessionData?.answers || {},
      answers_json: params.sessionData?.answers || params.sessionData?.ideaAnswers || {},
      idea_answers: params.sessionData?.ideaAnswers || {},
      qa_transcript: params.sessionData?.qaTranscript || [],
      status: 'Report Ready',
      updated_at: now,
    };
    if (sessionId) {
      try {
        const vault = await persistFetch(
          `${database.url}/rest/v1/user_vaults?on_conflict=session_id`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              ...common,
              vault_user_id: params.userId || null,
              report_english: (params.report as Record<string, unknown>)?.english || null,
              report_roman_urdu: (params.report as Record<string, unknown>)?.romanUrdu ||
                (params.report as Record<string, unknown>)?.roman_urdu || null,
              is_published: false,
            }),
          }
        );
        if (!vault.ok) {
          const error = await vault.text().catch(() => '');
          throw new Error(`Vault report write failed (${vault.status}): ${error}`);
        }
      } catch (err) {
        console.error('[career-diagnostic-agent] Vault report write error:', err);
        throw err;
      }
      try {
        const session = await persistFetch(
          `${database.url}/rest/v1/sessions?session_id=eq.${encodeURIComponent(sessionId)}&limit=1`,
          {
            method: 'PATCH',
            headers,
            body: JSON.stringify(common),
          }
        );
        if (!session.ok) console.error('[career-diagnostic-agent] Session report write failed:', session.status);
      } catch (err) {
        console.error('[career-diagnostic-agent] Session report write error:', err);
      }
      try {
        const legacy = await persistFetch(
          `${database.url}/rest/v1/sv_sessions?on_conflict=session_id`,
          {
            method: 'POST',
            headers,
            body: JSON.stringify({
              session_id: sessionId,
              vault_user_id: params.userId || null,
              mobile: params.mobile || null,
              student_name: params.studentName || null,
              counselor_mode: params.mode || 'career',
              is_paid: true,
              payment_status: 'verified',
              dual_intelligence_report: params.report,
              report_status: 'ready',
              status: 'Report Ready',
              updated_at: now,
            }),
          }
        );
        if (!legacy.ok) {
          const error = await legacy.text().catch(() => '');
          throw new Error(`sv_sessions report write failed (${legacy.status}): ${error}`);
        }
      } catch (err) {
        console.error('[career-diagnostic-agent] Legacy session report write error:', err);
        throw err;
      }
    } else {
      throw new Error('Report persistence failed: session_id is required.');
    }
  } catch (err) {
    console.error('[career-diagnostic-agent] Report persistence setup failed:', err);
    throw err;
  }
}

Deno.serve(async (req: Request) => {
  const DEADLINE_MS = Date.now() + 24_000;
  if (req.method === 'OPTIONS') {
    return new Response('ok', { status: 200, headers: CORS_HEADERS });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ ok: false, error: 'Method not allowed', code: 'METHOD_NOT_ALLOWED' }),
      { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
    );
  }

  let body: Record<string, unknown> = {};
  try {
    try {
      body = (await req.json()) as Record<string, unknown>;
      if (!body || typeof body !== 'object' || Array.isArray(body)) body = {};
    } catch (err) {
      console.error('[career-diagnostic-agent] Request JSON parsing failed:', err);
      body = {};
    }
    const reqMode = typeof body.mode === 'string' ? body.mode.trim() : '';

    if (
      reqMode === 'register_user' ||
      reqMode === 'authenticate_user' ||
      reqMode === 'vault_sync' ||
      reqMode === 'upsert_payment_session' ||
      reqMode === 'save_intro_progress' ||
      reqMode === 'save_assessment' ||
      reqMode === 'unlock_report' ||
      reqMode === 'change_password'
    ) {
      try {
        const database = getServiceDatabase();
        if (!database) {
          return new Response(
            JSON.stringify({ ok: false, error: 'Account sync is not configured.' }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        const headers = {
          'Content-Type': 'application/json',
          apikey: database.key,
          Authorization: `Bearer ${database.key}`,
          Prefer: 'return=representation',
        };
        const passwordHash =
          typeof body.password_hash === 'string' ? body.password_hash.trim().toLowerCase() : '';
        if (reqMode !== 'change_password' && !/^[a-f0-9]{64}$/.test(passwordHash)) {
          return new Response(
            JSON.stringify({ ok: false, error: 'A valid SHA-256 password hash is required.' }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        const verifyVaultUser = async (userId: string) => {
          if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
            return null;
          }
          const response = await fetchWithTimeout(
            `${database.url}/rest/v1/registered_users?id=eq.${encodeURIComponent(userId)}&select=password_hash,mobile&limit=1`,
            { headers },
            1500,
            DEADLINE_MS
          );
          if (!response.ok) return null;
          const rows = await response.json() as Array<Record<string, unknown>>;
          return rows[0]?.password_hash === passwordHash ? rows[0] : null;
        };
        if (reqMode === 'save_intro_progress') {
          const userId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
          const sessionId = typeof body.session_id === 'string'
            ? body.session_id.trim().slice(0, 160)
            : '';
          const mode = body.counselor_mode === 'idea' ? 'idea' : 'career';
          const answersJson = body.answers_json;
          if (
            !await verifyVaultUser(userId) ||
            !/^[A-Za-z0-9_-]{1,160}$/.test(sessionId) ||
            !answersJson ||
            typeof answersJson !== 'object' ||
            Array.isArray(answersJson)
          ) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Intro session access could not be verified.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }

          const answerPayload = answersJson as Record<string, unknown>;
          const answers = answerPayload.answers &&
            typeof answerPayload.answers === 'object' &&
            !Array.isArray(answerPayload.answers)
            ? answerPayload.answers as Record<string, unknown>
            : {};
          const ideaAnswers = answerPayload.ideaAnswers &&
            typeof answerPayload.ideaAnswers === 'object' &&
            !Array.isArray(answerPayload.ideaAnswers)
            ? answerPayload.ideaAnswers as Record<string, unknown>
            : {};
          const careerEntries = answers.career_answers_27 &&
            typeof answers.career_answers_27 === 'object' &&
            !Array.isArray(answers.career_answers_27)
            ? answers.career_answers_27 as Record<string, unknown>
            : {};
          const ideaDetails = ideaAnswers.ideaDetails &&
            typeof ideaAnswers.ideaDetails === 'object' &&
            !Array.isArray(ideaAnswers.ideaDetails)
            ? ideaAnswers.ideaDetails as Record<string, unknown>
            : {};
          const allowedCareerQuestions = new Set(['Q01', 'Q02', 'Q03', 'Q04']);
          const allowedIdeaQuestions = new Set([
            'founderIdentity',
            'coreBusinessIdea',
            'founderExperience',
            'businessKnowledgeDepth',
          ]);
          const introEntries = mode === 'idea' ? ideaDetails : careerEntries;
          const allowedQuestions = mode === 'idea'
            ? allowedIdeaQuestions
            : allowedCareerQuestions;
          const questionIds = Object.keys(introEntries);
          if (
            questionIds.length < 1 ||
            questionIds.length > 4 ||
            questionIds.some((questionId) => !allowedQuestions.has(questionId))
          ) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Only the first four introductory answers can be saved before payment verification.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }

          const sessionResponse = await fetchWithTimeout(
            `${database.url}/rest/v1/sessions?session_id=eq.${encodeURIComponent(sessionId)}&user_id=eq.${encodeURIComponent(userId)}&select=is_paid,payment_status,status&limit=1`,
            { headers },
            1500,
            DEADLINE_MS
          );
          if (!sessionResponse.ok) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Intro session could not be loaded.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const sessionRows = await sessionResponse.json() as Array<Record<string, unknown>>;
          const session = sessionRows[0];
          if (!session) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Intro session was not found.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const alreadyPaid = session.is_paid === true ||
            ['verified', 'approved', 'paid'].includes(
              String(session.payment_status || '').toLowerCase()
            );
          if (alreadyPaid || session.status === 'assessment_submitted') {
            return new Response(
              JSON.stringify({ ok: true }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }

          const now = new Date().toISOString();
          const patch = {
            status: questionIds.length === 4 ? 'intro_completed' : 'awaiting_payment',
            is_paid: false,
            payment_status: 'pending',
            answers_json: answerPayload,
            answers: answerPayload.answers || {},
            idea_answers: answerPayload.ideaAnswers || {},
            updated_at: now,
          };
          await Promise.all(['sessions', 'user_vaults'].map(async (table) => {
            const response = await fetchWithTimeout(
              `${database.url}/rest/v1/${table}?session_id=eq.${encodeURIComponent(sessionId)}&user_id=eq.${encodeURIComponent(userId)}&is_paid=eq.false&payment_status=neq.verified&limit=1`,
              {
                method: 'PATCH',
                headers: { ...headers, Prefer: 'return=minimal' },
                body: JSON.stringify(patch),
              },
              2000,
              DEADLINE_MS
            );
            if (!response.ok) throw new Error(`${table} intro progress save failed (${response.status}).`);
          }));
          return new Response(
            JSON.stringify({ ok: true }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        if (reqMode === 'upsert_payment_session' || reqMode === 'save_assessment') {
          const userId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
          const sessionId = typeof body.session_id === 'string' ? body.session_id.trim().slice(0, 160) : '';
          const account = await verifyVaultUser(userId);
          if (!account || !/^[A-Za-z0-9_-]{1,160}$/.test(sessionId)) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Session access could not be verified.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const now = new Date().toISOString();
          if (reqMode === 'upsert_payment_session') {
            const existing = await Promise.all(
              ['sessions', 'user_vaults'].map(async (table) => {
                const response = await fetchWithTimeout(
                    `${database.url}/rest/v1/${table}?session_id=eq.${encodeURIComponent(sessionId)}&select=is_paid,payment_status,status,report_status&limit=1`,
                  { headers },
                  1500,
                  DEADLINE_MS
                );
                if (!response.ok) return {};
                const rows = await response.json() as Array<Record<string, unknown>>;
                return rows[0] || {};
              })
            );
            const isVerified = existing.some((row) =>
              row.is_paid === true ||
              ['verified', 'approved', 'paid'].includes(String(row.payment_status || '').toLowerCase())
            );
            const existingStatus = existing.find((row) => row.status)?.status;
            const existingReportStatus = existing
              .map((row) => String(row.report_status || '').toLowerCase())
              .find((status) => status === 'ready' || status === 'published');
            const profile = {
              session_id: sessionId,
              user_id: userId,
              mobile: typeof account.mobile === 'string' ? account.mobile : '',
              student_name: typeof body.student_name === 'string' ? body.student_name.trim().slice(0, 120) : '',
              city: typeof body.city === 'string' ? body.city.trim().slice(0, 80) : '',
              mode: body.counselor_mode === 'idea' ? 'idea' : 'career',
              status: isVerified
                ? (existingStatus || 'in_progress_paid')
                : 'awaiting_payment',
              is_paid: isVerified,
              payment_status: isVerified ? 'verified' : 'pending',
              report_status: existingReportStatus || 'locked',
              updated_at: now,
            };
            if (typeof body.tid === 'string' && body.tid.trim()) {
              Object.assign(profile, { tid: body.tid.trim().slice(0, 80) });
            }
            if (typeof body.wallet_provider === 'string' && body.wallet_provider.trim()) {
              Object.assign(profile, { wallet_provider: body.wallet_provider.trim().slice(0, 80) });
            }
            if (typeof body.sender_mobile === 'string' && body.sender_mobile.trim()) {
              Object.assign(profile, { sender_mobile: body.sender_mobile.trim().slice(0, 40) });
            }
            const writeTable = async (table: string, row: Record<string, unknown>) => {
              const isVerifiedRow = row.is_paid === true ||
                ['verified', 'approved', 'paid'].includes(String(row.payment_status || '').toLowerCase());
              if (isVerifiedRow) return;
              const existingRow = Object.keys(row).length > 0;
              const response = await fetchWithTimeout(
                existingRow
                  ? `${database.url}/rest/v1/${table}?session_id=eq.${encodeURIComponent(sessionId)}&is_paid=eq.false&payment_status=neq.verified&limit=1`
                  : `${database.url}/rest/v1/${table}`,
                {
                  method: existingRow ? 'PATCH' : 'POST',
                  headers: {
                    ...headers,
                    Prefer: existingRow ? 'return=minimal' : 'return=minimal',
                  },
                  body: JSON.stringify({
                    ...profile,
                    ...(!existingRow ? { answers_json: {} } : {}),
                  }),
                },
                2000,
                DEADLINE_MS
              );
              if (!response.ok) throw new Error(`${table} session upsert failed (${response.status}).`);
            };
            await Promise.all([
              writeTable('sessions', existing[0]),
              writeTable('user_vaults', existing[1]),
            ]);
            return new Response(
              JSON.stringify({ ok: true, is_paid: isVerified, payment_status: isVerified ? 'verified' : 'pending' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }

          const answers = body.answers_json;
          if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Assessment answers are invalid.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const [currentSessionResponse, legacySessionResponse] = await Promise.all([
            fetchWithTimeout(
              `${database.url}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(sessionId)}&select=is_paid,payment_status,payload,counselor_mode,name,city,mobile&limit=1`,
              { headers },
              1500,
              DEADLINE_MS
            ),
            fetchWithTimeout(
              `${database.url}/rest/v1/sessions?session_id=eq.${encodeURIComponent(sessionId)}&select=is_paid,payment_status&limit=1`,
              { headers },
              1500,
              DEADLINE_MS
            ),
          ]);
          const currentRows = currentSessionResponse.ok
            ? await currentSessionResponse.json() as Array<Record<string, unknown>>
            : [];
          const legacyRows = legacySessionResponse.ok
            ? await legacySessionResponse.json() as Array<Record<string, unknown>>
            : [];
          const svSession = currentRows[0];
          const legacySession = legacyRows[0];
          const paid = [svSession, legacySession].some((session) =>
            session?.is_paid === true ||
            ['verified', 'approved', 'paid'].includes(String(session?.payment_status || '').toLowerCase())
          );
          if (!currentSessionResponse.ok && !legacySessionResponse.ok) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Payment status could not be verified.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          if (!paid) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Admin payment verification is required before assessment submission.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const assessmentSubmittedAt = typeof body.assessment_submitted_at === 'string'
            ? body.assessment_submitted_at
            : now;
          const reportUnlockAt = typeof body.report_unlock_at === 'string'
            ? body.report_unlock_at
            : new Date(Date.parse(assessmentSubmittedAt) + 10 * 60 * 1000).toISOString();
          const patch = {
            status: 'assessment_submitted',
            is_paid: true,
            payment_status: 'verified',
            report_status: 'locked',
            answers_json: answers,
            answers: body.answers || answers,
            idea_answers: body.idea_answers || {},
            assessment_submitted_at: assessmentSubmittedAt,
            report_audit_started_at: assessmentSubmittedAt,
            report_unlock_at: reportUnlockAt,
            report_approved_early: false,
            updated_at: now,
          };
          const existingPayload =
            svSession?.payload && typeof svSession.payload === 'object'
              ? svSession.payload as Record<string, unknown>
              : {};
          const svPayload = {
            ...existingPayload,
            answers: body.answers || answers,
            ideaAnswers: body.idea_answers || {},
            assessmentSubmittedAt,
            reportAuditStartedAt: Date.parse(assessmentSubmittedAt),
            reportUnlockAt: Date.parse(reportUnlockAt),
            reportApprovedEarly: false,
          };
          const [legacyUpdate, vaultUpdate, currentUpdate] = await Promise.all([
            fetchWithTimeout(
              `${database.url}/rest/v1/sessions?session_id=eq.${encodeURIComponent(sessionId)}&limit=1`,
              {
                method: 'PATCH',
                headers: { ...headers, Prefer: 'return=minimal' },
                body: JSON.stringify(patch),
              },
              2000,
              DEADLINE_MS
            ),
            fetchWithTimeout(
              `${database.url}/rest/v1/user_vaults?session_id=eq.${encodeURIComponent(sessionId)}&limit=1`,
              {
                method: 'PATCH',
                headers: { ...headers, Prefer: 'return=minimal' },
                body: JSON.stringify(patch),
              },
              2000,
              DEADLINE_MS
            ),
            fetchWithTimeout(
              `${database.url}/rest/v1/sv_sessions?on_conflict=session_id`,
              {
                method: 'POST',
                headers: {
                  ...headers,
                  Prefer: 'resolution=merge-duplicates,return=minimal',
                },
                body: JSON.stringify({
                  session_id: sessionId,
                  vault_user_id: userId,
                  counselor_mode:
                    svSession?.counselor_mode ||
                    (body.counselor_mode === 'idea' ? 'idea' : 'career'),
                  name: svSession?.name || account.full_name || 'Student',
                  city: svSession?.city || 'Pakistan',
                  mobile: svSession?.mobile || account.mobile || null,
                  status: 'assessment_submitted',
                  is_paid: true,
                  payment_status: 'verified',
                  report_status: 'locked',
                  payload: svPayload,
                  updated_at: now,
                }),
              },
              2000,
              DEADLINE_MS
            ),
          ]);
          if (!vaultUpdate.ok || !currentUpdate.ok) {
            throw new Error('Assessment save failed for user vault session.');
          }
          if (!legacyUpdate.ok) {
            console.warn('[career-diagnostic-agent] Legacy assessment session update failed:', legacyUpdate.status);
          }
          return new Response(
            JSON.stringify({ ok: true }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        if (reqMode === 'unlock_report') {
          const userId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
          const sessionId = typeof body.session_id === 'string' ? body.session_id.trim().slice(0, 160) : '';
          if (!await verifyVaultUser(userId) || !/^[A-Za-z0-9_-]{1,160}$/.test(sessionId)) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Session access could not be verified.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          let session: Record<string, unknown> | undefined;
          const currentSessionResponse = await fetchWithTimeout(
            `${database.url}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(sessionId)}&select=is_paid,payment_status,payload,dual_intelligence_report&limit=1`,
            { headers },
            1500,
            DEADLINE_MS
          );
          if (currentSessionResponse.ok) {
            const rows = await currentSessionResponse.json() as Array<Record<string, unknown>>;
            session = rows[0];
          }
          const legacyResponse = await fetchWithTimeout(
            `${database.url}/rest/v1/sessions?session_id=eq.${encodeURIComponent(sessionId)}&select=is_paid,payment_status,report_json,report_unlock_at,report_approved_early&limit=1`,
            { headers },
            1500,
            DEADLINE_MS
          );
          let legacySession: Record<string, unknown> | undefined;
          if (legacyResponse.ok) {
            const rows = await legacyResponse.json() as Array<Record<string, unknown>>;
            legacySession = rows[0];
          }
          session = { ...(legacySession || {}), ...(session || {}) };
          if (!session) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Report unlock status could not be checked.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const payload =
            session.payload && typeof session.payload === 'object'
              ? session.payload as Record<string, unknown>
              : {};
          const paid = [session, legacySession].some((candidate) =>
            candidate?.is_paid === true ||
            ['verified', 'approved', 'paid'].includes(
              String(candidate?.payment_status || '').toLowerCase()
            )
          );
          const rawUnlockAt = session.report_unlock_at || payload.reportUnlockAt;
          const numericUnlockAt = Number(rawUnlockAt);
          const unlockAt = Number.isFinite(numericUnlockAt)
            ? numericUnlockAt
            : Date.parse(String(rawUnlockAt || ''));
          const canUnlockByTime = session.report_approved_early === true ||
            payload.reportApprovedEarly === true ||
            (Number.isFinite(unlockAt) && unlockAt <= Date.now());
          const report = body.report_json && typeof body.report_json === 'object'
            ? body.report_json
            : session.report_json || session.dual_intelligence_report || payload.dualIntelligenceReport;
          if (!paid || !canUnlockByTime || !report || typeof report !== 'object' || Array.isArray(report)) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Report is not ready to unlock.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const now = new Date().toISOString();
          const patch = {
            is_paid: true,
            payment_status: 'verified',
            report_status: 'ready',
            report_json: report,
            updated_at: now,
          };
          const svPayload = {
            ...payload,
            dualIntelligenceReport: report,
            reportStatus: 'ready',
            reportJsonReady: true,
          };
          const updates = await Promise.all([
            fetchWithTimeout(
              `${database.url}/rest/v1/sessions?session_id=eq.${encodeURIComponent(sessionId)}&limit=1`,
              {
                method: 'PATCH',
                headers: { ...headers, Prefer: 'return=minimal' },
                body: JSON.stringify(patch),
              },
              2000,
              DEADLINE_MS
            ),
            fetchWithTimeout(
              `${database.url}/rest/v1/user_vaults?session_id=eq.${encodeURIComponent(sessionId)}&limit=1`,
              {
                method: 'PATCH',
                headers: { ...headers, Prefer: 'return=minimal' },
                body: JSON.stringify({
                  ...patch,
                  dual_intelligence_report: report,
                  is_published: true,
                }),
              },
              2000,
              DEADLINE_MS
            ),
            fetchWithTimeout(
              `${database.url}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(sessionId)}`,
              {
                method: 'PATCH',
                headers: { ...headers, Prefer: 'return=minimal' },
                body: JSON.stringify({
                  dual_intelligence_report: report,
                  report_status: 'ready',
                  status: 'Report Ready',
                  payload: svPayload,
                  updated_at: now,
                }),
              },
              2000,
              DEADLINE_MS
            ),
          ]);
          if (!updates[1].ok || !updates[2].ok) {
            throw new Error('Vault report unlock update failed.');
          }
          if (!updates[0].ok) {
            console.warn('[career-diagnostic-agent] Legacy session report update failed:', updates[0].status);
          }
          return new Response(
            JSON.stringify({ ok: true }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        if (reqMode === 'vault_sync') {
          const userId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
          if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(userId)) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Invalid account identity.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const accountResponse = await fetchWithTimeout(
            `${database.url}/rest/v1/registered_users?id=eq.${encodeURIComponent(userId)}&select=password_hash,mobile&limit=1`,
            { headers },
            1500,
            DEADLINE_MS
          );
          if (!accountResponse.ok) {
            console.error('[career-diagnostic-agent] Vault account lookup failed:', accountResponse.status);
            return new Response(
              JSON.stringify({ ok: false, error: 'Unable to verify vault access.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const accountRows = await accountResponse.json() as Array<Record<string, unknown>>;
          const account = accountRows[0];
          if (!account || account.password_hash !== passwordHash) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Vault access could not be verified.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const mobile = typeof account.mobile === 'string' ? account.mobile : '';
          const sessionId = typeof body.session_id === 'string' ? body.session_id.trim().slice(0, 160) : '';
          const readRows = async (table: string, field: string, value: string) => {
            if (!value) return [];
            try {
              const filters = [
                `${field}=eq.${encodeURIComponent(value)}`,
                ...(sessionId
                  ? [`session_id=eq.${encodeURIComponent(sessionId)}`]
                  : []),
              ];
              const result = await fetchWithTimeout(
                `${database.url}/rest/v1/${table}?${filters.join('&')}&select=*&limit=${sessionId ? 1 : 100}`,
                { headers },
                2000,
                DEADLINE_MS
              );
              if (!result.ok) {
                console.error(`[career-diagnostic-agent] ${table} vault sync failed:`, result.status);
                return [];
              }
              return await result.json();
            } catch (err) {
              console.error(`[career-diagnostic-agent] ${table} vault sync error:`, err);
              return [];
            }
          };
          const [
            userVaults,
            mobileVaults,
            sessions,
            mobileSessions,
            legacyByUser,
            legacyByMobile,
            payments,
          ] = sessionId
            ? await Promise.all([
                readRows('user_vaults', 'user_id', userId),
                Promise.resolve([]),
                readRows('sessions', 'user_id', userId),
                Promise.resolve([]),
                readRows('sv_sessions', 'vault_user_id', userId),
                Promise.resolve([]),
                readRows('payments', 'user_id', userId),
              ])
            : await Promise.all([
                readRows('user_vaults', 'user_id', userId),
                readRows('user_vaults', 'mobile', mobile),
                readRows('sessions', 'user_id', userId),
                readRows('sessions', 'mobile', mobile),
                readRows('sv_sessions', 'vault_user_id', userId),
                readRows('sv_sessions', 'phone_whatsapp', mobile),
                readRows('payments', 'user_id', userId),
              ]);
          return new Response(
            JSON.stringify({
              ok: true,
              user_vaults: [...userVaults, ...mobileVaults],
              sessions: [...sessions, ...mobileSessions],
              legacy_sessions: [...legacyByUser, ...legacyByMobile],
              payments,
            }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        if (reqMode === 'change_password') {
          const userId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
          const currentHash =
            typeof body.current_password_hash === 'string'
              ? body.current_password_hash.trim().toLowerCase()
              : '';
          const nextHash =
            typeof body.new_password_hash === 'string'
              ? body.new_password_hash.trim().toLowerCase()
              : '';
          if (
            !/^[0-9a-f-]{36}$/i.test(userId) ||
            !/^[a-f0-9]{64}$/.test(currentHash) ||
            !/^[a-f0-9]{64}$/.test(nextHash)
          ) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Invalid password update request.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const verifyResponse = await fetch(
            `${database.url}/rest/v1/registered_users?id=eq.${encodeURIComponent(userId)}&select=password_hash&limit=1`,
            { headers }
          );
          if (!verifyResponse.ok) {
            console.error('[career-diagnostic-agent] Password verification failed:', verifyResponse.status);
            return new Response(
              JSON.stringify({ ok: false, error: 'Unable to update account password.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const accountRows = await verifyResponse.json() as Array<Record<string, unknown>>;
          if (accountRows[0]?.password_hash !== currentHash) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Current password is incorrect.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const updateResponse = await fetch(
            `${database.url}/rest/v1/registered_users?id=eq.${encodeURIComponent(userId)}`,
            {
              method: 'PATCH',
              headers: { ...headers, Prefer: 'return=minimal' },
              body: JSON.stringify({ password_hash: nextHash, updated_at: new Date().toISOString() }),
            }
          );
          if (!updateResponse.ok) {
            console.error('[career-diagnostic-agent] Password update failed:', updateResponse.status);
            return new Response(
              JSON.stringify({ ok: false, error: 'Account password could not be updated.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          return new Response(
            JSON.stringify({ ok: true }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        if (reqMode === 'register_user') {
          const fullName = typeof body.full_name === 'string' ? body.full_name.trim().slice(0, 120) : '';
          const city = typeof body.city === 'string' ? body.city.trim().slice(0, 80) : '';
          const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : '';
          let mobile = typeof body.mobile === 'string' ? body.mobile.replace(/\D/g, '') : '';
          if (mobile.startsWith('92') && mobile.length === 12) mobile = `0${mobile.slice(2)}`;
          if (mobile.startsWith('+92')) mobile = `0${mobile.slice(3)}`;
          const normalizedUsername = typeof body.username === 'string'
            ? body.username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '')
            : '';
          const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
          const sessionId = typeof body.session_id === 'string' ? body.session_id.trim().slice(0, 160) : '';
          if (fullName.length < 2 || !city || !/^[a-z0-9_]{4,20}$/.test(normalizedUsername) || !/^03\d{9}$/.test(mobile)) {
            return new Response(
              JSON.stringify({ ok: false, error: 'Account details are invalid.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const response = await fetch(
            `${database.url}/rest/v1/registered_users?on_conflict=mobile`,
            {
              method: 'POST',
              headers: { ...headers, Prefer: 'resolution=ignore-duplicates,return=representation' },
              body: JSON.stringify({
                full_name: fullName,
                city,
                username: normalizedUsername,
                mobile,
                phone: mobile,
                email: email || null,
                password_hash: passwordHash,
                session_id: sessionId || null,
              }),
            }
          );
          if (!response.ok) {
            console.error('[career-diagnostic-agent] Account registration failed:', response.status);
            return new Response(
              JSON.stringify({ ok: false, error: 'Account registration could not be completed.' }),
              { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
            );
          }
          const rows = await response.json() as Array<Record<string, unknown>>;
          let user = rows[0];
          if (!user || typeof user.id !== 'string') {
            const existingResponse = await fetch(
              `${database.url}/rest/v1/registered_users?mobile=eq.${encodeURIComponent(mobile)}&select=id,full_name,username,mobile,email,city,password_hash,created_at&limit=1`,
              { headers }
            );
            const existingRows = existingResponse.ok
              ? await existingResponse.json() as Array<Record<string, unknown>>
              : [];
            user = existingRows[0];
            if (!user || typeof user.id !== 'string') {
              return new Response(
                JSON.stringify({ ok: false, error: 'An account with this mobile number already exists.' }),
                { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
              );
            }
          }
          if (/^SV-LIVE-[0-9a-f-]{36}$/i.test(sessionId)) {
            for (const table of ['sessions', 'user_vaults']) {
              try {
                const linked = await fetch(
                  `${database.url}/rest/v1/${table}?session_id=eq.${encodeURIComponent(sessionId)}&user_id=is.null`,
                  {
                    method: 'PATCH',
                    headers: { ...headers, Prefer: 'return=minimal' },
                    body: JSON.stringify({ user_id: user.id, mobile }),
                  }
                );
                if (!linked.ok) console.error(`[career-diagnostic-agent] Guest ${table} link failed:`, linked.status);
              } catch (err) {
                console.error(`[career-diagnostic-agent] Guest ${table} link error:`, err);
              }
            }
            try {
              const linkedTelemetry = await fetch(
                `${database.url}/rest/v1/sv_sessions?session_id=eq.${encodeURIComponent(sessionId)}&vault_user_id=is.null`,
                {
                  method: 'PATCH',
                  headers: { ...headers, Prefer: 'return=minimal' },
                  body: JSON.stringify({ vault_user_id: user.id }),
                }
              );
              if (!linkedTelemetry.ok) {
                console.error('[career-diagnostic-agent] Guest telemetry session link failed:', linkedTelemetry.status);
              }
            } catch (err) {
              console.error('[career-diagnostic-agent] Guest telemetry session link error:', err);
            }
          }
          return new Response(
            JSON.stringify({
              ok: true,
              user: {
                id: user.id,
                fullName: user.full_name,
                city: user.city || city,
                username: user.username,
                phone: user.mobile,
                email: user.email || '',
                createdAt: user.created_at,
              },
            }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }

        const identifier =
          typeof body.identifier === 'string' ? body.identifier.trim().toLowerCase() : '';
        let mobileIdentifier = identifier.replace(/\D/g, '');
        if (mobileIdentifier.startsWith('92') && mobileIdentifier.length === 12) {
          mobileIdentifier = `0${mobileIdentifier.slice(2)}`;
        }
        const column = identifier.includes('@')
          ? 'email'
          : /^03\d{9}$/.test(mobileIdentifier) ? 'mobile' : 'username';
        const value = column === 'mobile' ? mobileIdentifier : identifier;
        const response = await fetch(
          `${database.url}/rest/v1/registered_users?${column}=eq.${encodeURIComponent(value)}&select=id,full_name,username,mobile,email,city,password_hash,created_at&limit=1`,
          { headers }
        );
        if (!response.ok) {
          console.error('[career-diagnostic-agent] Account lookup failed:', response.status);
          return new Response(
            JSON.stringify({ ok: false, error: 'Unable to verify account credentials.' }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        const users = await response.json() as Array<Record<string, unknown>>;
        const user = users[0];
        if (!user || user.password_hash !== passwordHash) {
          return new Response(
            JSON.stringify({ ok: false, error: 'Incorrect account details.' }),
            { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
          );
        }
        return new Response(
          JSON.stringify({
            ok: true,
            user: {
              id: user.id,
              fullName: user.full_name,
              city: user.city || '',
              username: user.username,
              phone: user.mobile,
              email: user.email || '',
              createdAt: user.created_at,
            },
          }),
          { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      } catch (err) {
        console.error('[career-diagnostic-agent] Custom account action failed:', err);
        return new Response(
          JSON.stringify({ ok: false, error: 'Account service is temporarily unavailable.' }),
          { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      }
    }

    // 1. Health ping mode
    if (reqMode === 'health') {
      const started = Date.now();
      try {
        const res = await callWaterfallJson<{ ok?: boolean; status?: string }>({
          systemPrompt: 'Return ONLY valid JSON: {"ok":true,"status":"ready"}.',
          userPrompt: 'Ping',
          expectedKeys: ['ok', 'status'],
          deadlineMs: DEADLINE_MS,
        });
        return new Response(
          JSON.stringify({
            ok: true,
            providerUsed: res.providerUsed,
            latencyMs: Date.now() - started,
            message: `Multi-Provider AI Live (${res.providerUsed}) in ${Date.now() - started}ms`,
          }),
          { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      } catch (err) {
        return new Response(
          JSON.stringify({
            ok: false,
            latencyMs: Date.now() - started,
            message: err instanceof Error ? err.message : 'AI health check failed',
          }),
          { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
        );
      }
    }

    // 2. Bilingual 8-Module Intelligence Report mode (Career & Idea modes)
    if (reqMode === 'intelligence_report' || reqMode === 'auto_report') {
      const checkupType = body.checkupType === 'idea' ? 'idea' : 'career';
      const userName = typeof body.userName === 'string' ? body.userName : 'Student';
      const city = typeof body.city === 'string' ? body.city : 'Pakistan';
      const humanReadableAnswers = formatHumanReadableAnswers(body.humanReadableAnswers);
      const transcript = [
        typeof body.transcript === 'string' ? body.transcript : '',
        `PROFILE METADATA: ${JSON.stringify({
          name: userName,
          age: body.age || '',
          city,
          education: body.education || '',
          device: body.device || '',
          internetAvailability: body.internetAvailability || body.internet || '',
          dailyHours: body.dailyHours || body.availableHours || '',
        })}`,
        `CAREER ANSWERS:\n${humanReadableAnswers || formatAnswerMap(body.answers)}`,
        `IDEA ANSWERS:\n${formatAnswerMap(body.ideaAnswers)}`,
      ]
        .filter(Boolean)
        .join('\n');
      const tierInfo = detectExperienceTierFromSignals(
        `${typeof body.userTier === 'string' ? body.userTier : ''} ${transcript}`
      );
      const diagnosticCategory = detectDiagnosticCategory(transcript);

      const schemaGuide =
        '{"english":{"module1":{...},"module2":{...},"module3":{...},"module4":{...},"module5":{...},"module6":{...},"module7":{...},"module8":{...}},"romanUrdu":{"module1":{...},"module2":{...},"module3":{...},"module4":{...},"module5":{...},"module6":{...},"module7":{...},"module8":{...}}}';

      const baseAssessment: CareerAssessmentInput = {
        sessionId: typeof body.sessionId === 'string' ? body.sessionId : '',
        userName,
        city,
        preferredLanguage: 'roman_urdu',
        answers: (body.answers && typeof body.answers === 'object'
          ? body.answers
          : {}) as Record<string, RawAnswer>,
        device: typeof body.device === 'string' ? body.device : '',
        budget: typeof body.budget === 'string' ? body.budget : '',
      };
      let aiRes: { data: Record<string, unknown>; providerUsed: string };
      try {
        aiRes = await callWaterfallJson<Record<string, unknown>>({
        systemPrompt: `You are Smart Vision AI Principal Strategist at Smart Learning Institute (Wah Cantt, Ahmad Nagar Stop). Generate a deep, personalized bilingual 8-module ${
          checkupType === 'idea' ? 'Startup / Business Idea Viability' : 'Psychometric & Strategic Growth'
        } Blueprint in BOTH crisp English AND natural, grammatically polished Pakistani Roman Urdu.
CANONICAL IDENTITY: The exact learner name is "${userName}" and the exact session ID is "${String(body.sessionId || '')}". Preserve both verbatim wherever included in the report.
${GLOBAL_QUALITY_AND_ROUTING_RULES}
ACTIVE ROUTING DIRECTIVE: ${tierInfo.directive}
PRIMARY CATEGORY DIRECTIVE (overrides conflicting legacy tier labels): ${diagnosticCategory.directive}
For each language, fill the corresponding existing module fields with personalized 6-8-line analytical sections (about 75-110 words each) for archetype, temperament, bottleneck, top paths, blind spots, 90-day and 6-month plans, stakeholder/parent brief, and session CTA. Fit the stakeholder brief and CTA into their closest existing module fields without changing the JSON schema. Make timeline milestones identical wherever referenced.
Follow the exact nested field shapes shown in moduleStructureSample inside DETAILS. Output ONLY valid JSON matching: ${schemaGuide}.`,
        userPrompt: `CANONICAL IDENTITY: userName=${userName}; sessionId=${String(body.sessionId || '')}\nUSER: ${userName} (${city})\nMODE: ${checkupType}\nTIER: ${tierInfo.tier}\nPRIMARY CATEGORY: ${diagnosticCategory.category} (${diagnosticCategory.label})\nDETAILS:\n${transcript}`,
          expectedKeys: ['english', 'romanUrdu'],
          deadlineMs: DEADLINE_MS,
        });
      } catch (err) {
        console.error('[career-diagnostic-agent] Auto-report AI waterfall failed:', err);
        const deterministic = buildDeterministicBilingualReport(baseAssessment);
        aiRes = {
          data: {
            english: deterministic.english,
            romanUrdu: deterministic.roman_urdu,
            report: deterministic,
          },
          providerUsed: 'deterministic_psychometric_engine',
        };
      }

      if (reqMode === 'auto_report') {
        const sessionId =
          typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
        const userId =
          typeof body.userId === 'string' ? body.userId.trim() : '';
        const cleanReport = sanitizeReportOutput(aiRes.data);
        const dualReport: Record<string, unknown> = {
          mode: checkupType,
          userName,
          sessionId,
          sessionIdentifier: sessionId,
          diagnosticCategory: diagnosticCategory.label,
          generatedAt: new Date().toISOString(),
          model: aiRes.providerUsed,
          aiGenerated: true,
          [checkupType === 'idea' ? 'ideaReport' : 'careerReport']: {
            english: cleanReport.english,
            romanUrdu: cleanReport.romanUrdu,
          },
          report: cleanReport.report || cleanReport,
        };
        await persistReadyReport({
          sessionId,
          userId,
          mobile: typeof body.mobile === 'string' ? body.mobile : undefined,
          studentName: userName,
          mode: checkupType,
          sessionData: {
            userName,
            assessmentSubmittedAt:
              typeof body.assessmentSubmittedAt === 'string'
                ? body.assessmentSubmittedAt
                : '',
            city,
            education: body.education || '',
            age: body.age || '',
            device: body.device || '',
            budget: body.budget || '',
            answers: body.answers || {},
            ideaAnswers: body.ideaAnswers || {},
            qaTranscript: body.transcript || '',
          },
          report: dualReport,
          category: diagnosticCategory.label,
          deadlineMs: DEADLINE_MS,
        });
      }

      return new Response(
        JSON.stringify({
          ok: true,
          providerUsed: aiRes.providerUsed,
          source: aiRes.providerUsed,
          userTier: tierInfo.tier,
          diagnosticCategory: diagnosticCategory.label,
          report: aiRes.data.report || {
            english: sanitizeReportOutput(aiRes.data.english),
            roman_urdu: sanitizeReportOutput(aiRes.data.romanUrdu),
          },
          english: sanitizeReportOutput(aiRes.data.english),
          romanUrdu: sanitizeReportOutput(aiRes.data.romanUrdu),
          ...(reqMode === 'auto_report'
            ? {
                dualIntelligenceReport: {
                  mode: checkupType,
                  sessionId:
                    typeof body.sessionId === 'string'
                      ? body.sessionId
                      : undefined,
                  diagnosticCategory: diagnosticCategory.label,
                  generatedAt: new Date().toISOString(),
                  model: aiRes.providerUsed,
                  aiGenerated: true,
                  [checkupType === 'idea' ? 'ideaReport' : 'careerReport']: {
                    english: sanitizeReportOutput(aiRes.data.english),
                    romanUrdu: sanitizeReportOutput(aiRes.data.romanUrdu),
                  },
                },
              }
            : {}),
        }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    // 3. Super Admin Markdown Dossier Report mode
    if (reqMode === 'admin_report') {
      const userName = typeof body.userName === 'string' ? body.userName : 'Student';
      const city = typeof body.city === 'string' ? body.city : 'Pakistan';
      const counselorMode = body.counselorMode === 'idea' ? 'idea' : 'career';
      const transcript =
        typeof body.qaTranscriptText === 'string'
          ? body.qaTranscriptText
          : JSON.stringify(body.qaTranscript || []);
      const customNotes =
        typeof body.customCoachingNotes === 'string' ? body.customCoachingNotes : '';
      const tierInfo = detectExperienceTierFromSignals(`${transcript} ${customNotes}`);
      const diagnosticCategory = detectDiagnosticCategory(`${transcript} ${customNotes}`);

      const aiRes = await callWaterfallJson<{
        reportText?: string;
        viabilityScore?: number;
      }>({
        systemPrompt: `You are Smart Learning Institute Master Counselor & Systems Architect. Write a comprehensive, formatted Markdown dossier report covering Executive Summary, Strengths & Signals, Recommended Career/Business Track, Avoid List, 90-Day Action Plan, and Smart Learning Institute Next Step.
${GLOBAL_QUALITY_AND_ROUTING_RULES}
ACTIVE ROUTING DIRECTIVE: ${tierInfo.directive}
PRIMARY CATEGORY DIRECTIVE: ${diagnosticCategory.directive}
Output ONLY valid JSON: {"reportText":"markdown string","viabilityScore":88}.`,
        userPrompt: `CANDIDATE: ${userName} (${city})\nMODE: ${counselorMode}\nTIER: ${tierInfo.tier}\nPRIMARY CATEGORY: ${diagnosticCategory.category}\nADMIN NOTES: ${customNotes || 'None'}\nQ&A TRANSCRIPT:\n${transcript}`,
        expectedKeys: ['reportText', 'viabilityScore'],
        deadlineMs: DEADLINE_MS,
      });

      return new Response(
        JSON.stringify({
          ok: true,
          providerUsed: aiRes.providerUsed,
          reportText: sanitizeReportOutput(aiRes.data.reportText || ''),
          viabilityScore:
            typeof aiRes.data.viabilityScore === 'number'
              ? aiRes.data.viabilityScore
              : 85,
        }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }

    // 4. Default: Stage 0-3 Full Career 3-Agent Pipeline
    const rawAssessment =
      body.assessment && typeof body.assessment === 'object'
        ? body.assessment as Record<string, unknown>
        : {};
    const assessment: CareerAssessmentInput = {
      sessionId: typeof rawAssessment.sessionId === 'string'
        ? rawAssessment.sessionId
        : typeof body.sessionId === 'string' ? body.sessionId : '',
      userName: typeof rawAssessment.userName === 'string'
        ? rawAssessment.userName
        : typeof body.userName === 'string' ? body.userName : 'Student',
      city: typeof rawAssessment.city === 'string'
        ? rawAssessment.city
        : typeof body.city === 'string' ? body.city : 'Pakistan',
      preferredLanguage:
        rawAssessment.preferredLanguage === 'urdu_script' ? 'urdu_script' : 'roman_urdu',
      answers: (rawAssessment.answers && typeof rawAssessment.answers === 'object'
        ? rawAssessment.answers
        : {}) as Record<string, RawAnswer>,
      device: typeof rawAssessment.device === 'string' ? rawAssessment.device : '',
      budget: typeof rawAssessment.budget === 'string' ? rawAssessment.budget : '',
    };

    const dossier = buildDeterministicDossier(assessment);
    const transcript =
      formatHumanReadableAnswers(body.humanReadableAnswers) ||
      formatTranscript(assessment);
    const diagnosticCategory = detectDiagnosticCategory(
      `${JSON.stringify(assessment)} ${transcript}`
    );
    const isFounder = dossier.experienceTier === 'TRACK_B_FOUNDER_BUILDER';
    const earningChannelsList = isFounder
      ? INSTITUTE_METADATA.founderSevenRevenueStreams
      : INSTITUTE_METADATA.sevenEarningChannels;

    // Stage 1: Subconscious Forensics
    const stage1 = await callWaterfallJson<Record<string, unknown>>({
      systemPrompt: `You are a Principal Behavioral & Executive Profiler. Analyze cognitive drivers, past business/career friction, and blind spots.
${GLOBAL_QUALITY_AND_ROUTING_RULES}
ACTIVE ROUTING DIRECTIVE: ${dossier.routingDirective}
PRIMARY CATEGORY DIRECTIVE: ${diagnosticCategory.directive}
Output ONLY valid JSON matching: {"cognitiveWiringSubFacets":{"industriousnessVsOrderliness":"string","corePsychologicalDrivers":["string","string"],"nervousSystemAndRiskTolerance":"string","energyAudit":{"whatRechargesThem":"string","whatDrainsThem":"string"}},"frictionForensics":{"pastStruggleRootCause":"string","rightEngineWrongTrackInsight":"string"},"blindSpotsAndSelfSabotage":[{"trapName":"string","behavioralPattern":"string","evidenceFromAnswers":"string","managementAntidote":"string"}],"mentalBlockBreaker":{"identifiedFear":"string","nlpReframe":"string","firstSmallStep48h":"string"}}.`,
      userPrompt: `USER: ${assessment.userName} (${assessment.city})\nTIER: ${dossier.experienceTier}\nPRIMARY CATEGORY: ${diagnosticCategory.category}\nDOSSIER: ${JSON.stringify(dossier)}\nTRANSCRIPT:\n${transcript}`,
      expectedKeys: [
        'cognitiveWiringSubFacets',
        'frictionForensics',
        'blindSpotsAndSelfSabotage',
        'mentalBlockBreaker',
      ],
      deadlineMs: DEADLINE_MS,
    });

    // Stage 2: Psychological Price Tag Strategist
    const stage2 = await callWaterfallJson<Record<string, unknown>>({
      systemPrompt: `You are a Principal Career & Business Architecture Strategist in Pakistan. Enforce Hard Locks A/B/C/D and Experience Tier Routing.
${GLOBAL_QUALITY_AND_ROUTING_RULES}
ACTIVE ROUTING DIRECTIVE: ${dossier.routingDirective}
PRIMARY CATEGORY DIRECTIVE: ${diagnosticCategory.directive}
Output ONLY valid JSON matching: {"psychologicalPriceTagAnalysis":[{"careerTitle":"string","matchPercentage":94,"dailyPsychologicalCost":"string","whyNervousSystemThrives":"string","earningTimeline":"string","pakistaniMarketScope":"string"}],"antiFitAndAvoidance":{"avoidJobsAndFields":["string"],"avoidDegreesAndColleges":"string","whyTheyDrainYou":"string"},"smartLearningAlignment":{"recommendationType":"${isFounder ? 'Strategic Systems Track' : 'Full Deal'}","primaryDeal":"string","specificCoursesToFocus":["string"],"secondaryDeal":"string","whyThisMatchesYou":"string","ikigaiMissingPiece":"string","kolbDropOffRiskAndFix":"string","potentialChallengesAndFix":"string","recommendedNextStep":"string"}}.`,
      userPrompt: `USER: ${assessment.userName}\nTIER: ${dossier.experienceTier}\nPRIMARY CATEGORY: ${diagnosticCategory.category}\nHARD LOCKS: ${JSON.stringify(dossier.hardConflictConstraints)}\nPRE-MATCHED TRACKS: ${JSON.stringify(dossier.smartLearningPreMatch)}\nSTAGE 1: ${JSON.stringify(stage1.data)}\nTRANSCRIPT:\n${transcript}`,
      expectedKeys: [
        'psychologicalPriceTagAnalysis',
        'antiFitAndAvoidance',
        'smartLearningAlignment',
      ],
      deadlineMs: DEADLINE_MS,
    });

    // Stage 3: Master Bilingual Mentor & Report Architect
    const langMode =
      (typeof body.outputLanguage === 'string' ? body.outputLanguage : '') ||
      assessment.preferredLanguage ||
      'roman_urdu';
    const stage3 = await callWaterfallJson<Record<string, unknown>>({
      systemPrompt: `You are the Principal Executive Mentor & Report Architect at Smart Learning Institute. Synthesize a cohesive, high-impact diagnostic report.
${GLOBAL_QUALITY_AND_ROUTING_RULES}
ACTIVE ROUTING DIRECTIVE: ${dossier.routingDirective}
PRIMARY CATEGORY DIRECTIVE: ${diagnosticCategory.directive}
Each analytical narrative must be 6-8 distinct, evidence-led lines (about 75-110 words), including archetype, temperament, friction, career paths, blind spots, both roadmaps, earning timeline, and CTA. Use the actual answers, supplied background/device/access/hours when available, and hesitation telemetry; never invent unavailable evidence. Align the 48-hour step, 90-day roadmap, 6-month plan, and earning milestone. Derive each meta-program from answer evidence and explain any tension between execution potential and resilience/grit.
Output ONLY valid JSON matching FullCareerDiagnosticReport: {"language":"${langMode}","page_1_personality_and_nlp":{"motivational_banner":"string","nlp_personality_type":"string","archetype_three_line_summary":"string","deep_temperament_analysis":"string","meta_programs_breakdown":{"motivation":"string","reference":"string","focus":"string","style":"string"},"vak_sensory_profile":{"dominant_channel":"string","learning_and_work_implication":"string"}},"page_2_positive_strengths_and_cognitive_dna":{"zero_negativity_framing_note":"string","what_you_are_made_for":[{"strength_title":"string","proof_from_answers":"string"}],"cognitive_dna":{"thinking_style":"string","discipline_score_and_audit":"string","emotional_resilience_and_grit":"string"}},"page_3_career_fit_vs_mismatch":{"top_3_careers":[{"rank":1,"career_title":"string","match_percentage":"95%","why_it_fits_your_soul":"string","earning_timeline":"string","pakistani_market_scope":"string"}],"what_not_to_do":{"avoid_jobs_and_fields":["string"],"avoid_degrees_and_colleges":"string","why_they_drain_you":"string"}},"page_4_six_month_roadmap_and_earning":{"ai_and_skill_reality_note":"string","ikigai_and_learning_strategy":{"missing_ikigai_piece":"string","drop_off_risk_and_fix":"string"},"mental_block_breaker":{"identified_fear":"string","nlp_reframe":"string","first_small_step_48h":"string"},"smart_learning_recommendation":{"recommendation_type":"${isFounder ? 'Executive Systems Track' : 'Full Deal'}","primary_deal":"string","specific_courses_to_focus":["string"],"secondary_deal":"string","why_this_matches_you":"string","potential_challenges_and_fix":"string","recommended_next_step":"string"},"six_month_action_plan":{"months_1_to_2_learning":"string","month_3_internship":"string","months_4_to_6_launch":"string"},"seven_earning_channels":["string"],"earning_milestone_timeline":"string","physical_visit_cta":"string"},"master_revelation_five_parts":{"part_1_deep_psychological_mirror":"string","part_2_friction_forensics":"string","part_3_blind_spots_and_self_sabotage":[{"trap_title":"string","honest_diagnosis":"string","how_to_break_it":"string"}],"part_4_hyper_aligned_paths":[{"path_title":"string","match_score":"95%","psychological_price_tag":"string","why_you_will_outperform":"string"}],"part_5_ninety_day_ignition_roadmap":{"days_1_to_30_foundation":"string","days_31_to_60_real_world_proof":"string","days_61_to_90_positioning_momentum":"string"}}}.`,
      userPrompt: `LANGUAGE: ${langMode}\nUSER: ${assessment.userName} (${assessment.city})\nTIER: ${dossier.experienceTier}\nPRIMARY CATEGORY: ${diagnosticCategory.category}\nCAMPUS: ${INSTITUTE_METADATA.physicalCounselingCampus}\n7 REVENUE / EARNING CHANNELS: ${earningChannelsList.join(' | ')}\nDOSSIER: ${JSON.stringify(dossier)}\nSTAGE 1: ${JSON.stringify(stage1.data)}\nSTAGE 2: ${JSON.stringify(stage2.data)}\nTRANSCRIPT:\n${transcript}`,
      expectedKeys: [
        'language',
        'page_1_personality_and_nlp',
        'page_2_positive_strengths_and_cognitive_dna',
        'page_3_career_fit_vs_mismatch',
        'page_4_six_month_roadmap_and_earning',
        'master_revelation_five_parts',
      ],
      deadlineMs: DEADLINE_MS,
    });

    const report = sanitizeReportOutput(stage3.data);
    report.language = assessment.preferredLanguage || 'roman_urdu';
    await persistReadyReport({
      sessionId: assessment.sessionId,
      userId: typeof body.userId === 'string' ? body.userId : undefined,
      mobile: typeof body.mobile === 'string' ? body.mobile : undefined,
      studentName: assessment.userName,
      mode: 'career',
      sessionData: {
        ...assessment,
        userName: assessment.userName,
        city: assessment.city,
        answers: assessment.answers,
      },
      report,
      category: diagnosticCategory.label,
      deadlineMs: DEADLINE_MS,
    });

    return new Response(
      JSON.stringify({
        ok: true,
        providerUsed: stage3.providerUsed,
        source: stage3.providerUsed,
        userTier: dossier.experienceTier,
        dossier,
        diagnosticCategory: diagnosticCategory.label,
        report,
      }),
      {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      }
    );
  } catch (err) {
    console.error('[career-diagnostic-agent] Falling back to deterministic report:', err);
    try {
      const raw = body.assessment && typeof body.assessment === 'object'
        ? body.assessment as Record<string, unknown>
        : body;
      const assessment: CareerAssessmentInput = {
        sessionId: typeof raw.sessionId === 'string' ? raw.sessionId : '',
        userName: typeof raw.userName === 'string' ? raw.userName : 'Student',
        city: typeof raw.city === 'string' ? raw.city : 'Pakistan',
        preferredLanguage: raw.preferredLanguage === 'urdu_script' ? 'urdu_script' : 'roman_urdu',
        answers: (raw.answers && typeof raw.answers === 'object'
          ? raw.answers
          : {}) as Record<string, RawAnswer>,
        device: typeof raw.device === 'string' ? raw.device : '',
        budget: typeof raw.budget === 'string' ? raw.budget : '',
      };
      const dossier = buildDeterministicDossier(assessment);
      const report = sanitizeReportOutput(
        buildDeterministicBilingualReport(assessment)
      );
      await persistReadyReport({
        sessionId: assessment.sessionId,
        userId: typeof body.userId === 'string' ? body.userId : undefined,
        mobile: typeof body.mobile === 'string' ? body.mobile : undefined,
        studentName: assessment.userName,
        report,
        category: report.category,
        deadlineMs: DEADLINE_MS,
      });
      return new Response(
        JSON.stringify({
          ok: true,
          source: 'deterministic_psychometric_engine',
          providerUsed: 'deterministic_psychometric_engine',
          dossier,
          diagnosticCategory: report.category,
          report,
        }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    } catch (fallbackError) {
      console.error('[career-diagnostic-agent] Deterministic fallback failed:', fallbackError);
      return new Response(
        JSON.stringify({
          ok: true,
          source: 'deterministic_psychometric_engine',
          report: {
            english: { profile: ['A practical learning pathway is recommended.'] },
            roman_urdu: { profile: ['Amali learning pathway par tawajjoh dein.'] },
          },
        }),
        { status: 200, headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' } }
      );
    }
  }
});