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

export const IDEA_QUESTIONS: IdeaQuestionDefinition[] = [
  // =========================================================================
  // SUBMIT 01: FOUNDER DNA & GRIT (6 OPEN-TEXT QUESTIONS — ZERO MCQ CARDS)
  // =========================================================================
  {
    id: 'founderIdentity',
    number: 1,
    submitNumber: 1,
    code: 'S1-Q01',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: 'Naam, Umar & Shehar', en: 'Founder Identity & City' },
    prompt: {
      roman:
        '1. Sab se pehle apna taaruf karwaiye—aapka naam kya hai, umar kya hai aur aap kis shehar se hain?',
      en: '1. Sab se pehle apna taaruf karwaiye—aapka naam kya hai, umar kya hai aur aap kis shehar se hain?',
    },
    chips: [],
    placeholder: {
      roman: 'Apna naam, umar aur shehar likhein ya mic se bolein...',
      en: 'Type your name, age, and city (or tap the mic)...',
    },
  },
  {
    id: 'coreBusinessIdea',
    number: 2,
    submitNumber: 1,
    code: 'S1-Q02',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: 'Core Business Idea', en: 'Core Business Idea' },
    prompt: {
      roman:
        '2. Ab khul kar batayein—aapke paas kaunsa business ya startup idea hai? Poori detail mein likhein ya voice note bhej dein (aapka idea 100% encrypted aur mehfooz rahega):',
      en: '2. Ab khul kar batayein—aapke paas kaunsa business ya startup idea hai? Poori detail mein likhein ya voice note bhej dein (aapka idea 100% encrypted aur mehfooz rahega):',
    },
    chips: [],
    placeholder: {
      roman: 'Apne business idea ki poori detail likhein ya mic use karein...',
      en: 'Describe your business or startup idea in detail...',
    },
  },
  {
    id: 'founderExperience',
    number: 3,
    submitNumber: 1,
    code: 'S1-Q03',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: 'Amli Tajurba', en: 'Founder Experience' },
    prompt: {
      roman:
        '3. Ab tak aapne kaunse kaam, jobs ya chhotay karobar kiye hain, aur un se aapko kya amli tajurba hasil hua?',
      en: '3. Ab tak aapne kaunse kaam, jobs ya chhotay karobar kiye hain, aur un se aapko kya amli tajurba hasil hua?',
    },
    chips: [],
    placeholder: {
      roman: 'Apne pichle kaam, jobs ya chhotay karobar ka tajurba batayein...',
      en: 'Share your past jobs, side projects, or business lessons...',
    },
  },
  {
    id: 'businessKnowledgeDepth',
    number: 4,
    submitNumber: 1,
    code: 'S1-Q04',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: 'Industry Ilm', en: 'Business Knowledge Depth' },
    prompt: {
      roman:
        '4. Jis karobar ya idea par aap kaam karna chahte hain, uske baare mein aapko kitna ilm hai aur aapne yeh sab kahan se seekha (tajurba, internet, courses ya kisi ustad se)?',
      en: '4. Jis karobar ya idea par aap kaam karna chahte hain, uske baare mein aapko kitna ilm hai aur aapne yeh sab kahan se seekha (tajurba, internet, courses ya kisi ustad se)?',
    },
    chips: [],
    placeholder: {
      roman: 'Batayein aapko is field ka kitna ilm hai aur kahan se seekha...',
      en: 'Explain how well you know this industry and where you learned it...',
    },
  },
  {
    id: 'founderStrengths',
    number: 5,
    submitNumber: 1,
    code: 'S1-Q05',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: 'Khas Salahiyatein', en: 'Founder Strengths' },
    prompt: {
      roman:
        '5. Aapke andar aisi kaunsi 2–3 khas salahiyatein (strengths) hain jo is karobar ko kamyab banane mein sab se zyada madad dein gi? (Maslan sales, marketing, technical kaam, management waghera)',
      en: '5. Aapke andar aisi kaunsi 2–3 khas salahiyatein (strengths) hain jo is karobar ko kamyab banane mein sab se zyada madad dein gi? (Maslan sales, marketing, technical kaam, management waghera)',
    },
    chips: [],
    placeholder: {
      roman: 'Apni 2–3 mazboot salahiyatein likhein...',
      en: 'List your 2–3 strongest founder capabilities...',
    },
  },
  {
    id: 'founderWeaknessesAndGaps',
    number: 6,
    submitNumber: 1,
    code: 'S1-Q06',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: 'Kami & Rukawat', en: 'Weaknesses & Gaps' },
    prompt: {
      roman:
        '6. Is karobar ko shuru karne mein aapko apni kaunsi kami ya rukawat sab se zyada mehsoos hoti hai? (Maslan budget, waqt, confidence, team ya kisi skill ki kami)',
      en: '6. Is karobar ko shuru karne mein aapko apni kaunsi kami ya rukawat sab se zyada mehsoos hoti hai? (Maslan budget, waqt, confidence, team ya kisi skill ki kami)',
    },
    chips: [],
    placeholder: {
      roman: 'Imandari se apni sab se bari kami ya rukawat likhein...',
      en: 'Share your honest bottleneck or resource gap...',
    },
  },

  // =========================================================================
  // SUBMIT 02: IDEA & MARKET REALITY (4 A/B + OTHER INTERACTIVE QUESTIONS)
  // =========================================================================
  {
    id: 'businessModelFormat',
    number: 7,
    submitNumber: 2,
    code: 'S2-Q01',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Product vs Service', en: 'Business Model Format' },
    prompt: {
      roman:
        '1. Aapka karobar logon ko buniyadi taur par kya faraham karega—koi product ya koi service?',
      en: '1. Aapka karobar logon ko buniyadi taur par kya faraham karega—koi product ya koi service?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Koi physical ya digital product farokht karunga',
        en: 'Koi physical ya digital product farokht karunga',
      },
      {
        key: 'B',
        roman: 'Koi service, hunar ya sahulat faraham karunga',
        en: 'Koi service, hunar ya sahulat faraham karunga',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'customerPainPoint',
    number: 8,
    submitNumber: 2,
    code: 'S2-Q02',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Asli Masla (Pain Point)', en: 'Customer Pain Point' },
    prompt: {
      roman:
        '2. Aapka yeh product ya service gahakon (customers) ka kaunsa asli masla hal karegi?',
      en: '2. Aapka yeh product ya service gahakon (customers) ka kaunsa asli masla hal karegi?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Logon ka waqt, paisa ya rozmarra ki mehnat bachayegi',
        en: 'Logon ka waqt, paisa ya rozmarra ki mehnat bachayegi',
      },
      {
        key: 'B',
        roman: 'Logon ko behtar mayar, sahulat ya naya tajurba degi',
        en: 'Logon ko behtar mayar, sahulat ya naya tajurba degi',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'realCustomerValidation',
    number: 9,
    submitNumber: 2,
    code: 'S2-Q03',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Customer Validation', en: 'Real Customer Validation' },
    prompt: {
      roman:
        '3. Kya aapne apne is idea ke baare mein asli gahakon (potential customers) se baat karke unki raye li hai?',
      en: '3. Kya aapne apne is idea ke baare mein asli gahakon (potential customers) se baat karke unki raye li hai?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman:
          'Haan, maine mumkinah gahakon se baat ki hai aur unhone dilchaspi dikhayi hai',
        en: 'Haan, maine mumkinah gahakon se baat ki hai aur unhone dilchaspi dikhayi hai',
      },
      {
        key: 'B',
        roman:
          'Abhi gahakon se baat nahi ki, sirf apni observation aur research ki hai',
        en: 'Abhi gahakon se baat nahi ki, sirf apni observation aur research ki hai',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'payingMarketProof',
    number: 10,
    submitNumber: 2,
    code: 'S2-Q04',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Paying Demand Proof', en: 'Paying Market Proof' },
    prompt: {
      roman:
        '4. Kya market mein log is masle ke hal ke liye pehle se paisa kharch kar rahe hain?',
      en: '4. Kya market mein log is masle ke hal ke liye pehle se paisa kharch kar rahe hain?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman:
          'Haan, log pehle se doosron ko paisa de rahe hain—main behtar hal dunga',
        en: 'Haan, log pehle se doosron ko paisa de rahe hain—main behtar hal dunga',
      },
      {
        key: 'B',
        roman:
          'Yeh bilkul naya concept hai—logon ko pehle samjhana aur aadat dalni paregi',
        en: 'Yeh bilkul naya concept hai—logon ko pehle samjhana aur aadat dalni paregi',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },

  // =========================================================================
  // SUBMIT 03: MARKET & COMPETITOR RADAR (4 A/B + OTHER QUESTIONS)
  // =========================================================================
  {
    id: 'competitionIntensity',
    number: 11,
    submitNumber: 3,
    code: 'S3-Q01',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Muqabla (Competition)', en: 'Competition Intensity' },
    prompt: {
      roman: '1. Aapke jaise karobar is waqt market mein kitne maujood hain?',
      en: '1. Aapke jaise karobar is waqt market mein kitne maujood hain?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Chand karobar hain, muqabla mehdood hai',
        en: 'Chand karobar hain, muqabla mehdood hai',
      },
      {
        key: 'B',
        roman: 'Bohot se karobar hain, muqabla kaafi zyada hai',
        en: 'Bohot se karobar hain, muqabla kaafi zyada hai',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'uniqueCompetitiveEdge',
    number: 12,
    submitNumber: 3,
    code: 'S3-Q02',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Unique Bartari (Edge)', en: 'Unique Competitive Edge' },
    prompt: {
      roman:
        '2. Agar gahak ke paas aap aur aapke hareef (competitor) dono ke options hon, to aapki sab se bari bartari kya hogi?',
      en: '2. Agar gahak ke paas aap aur aapke hareef (competitor) dono ke options hon, to aapki sab se bari bartari kya hogi?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Behtar qeemat, mayar ya tez service',
        en: 'Behtar qeemat, mayar ya tez service',
      },
      {
        key: 'B',
        roman: 'Munfarid product, sahulat ya customer ka behtar tajurba',
        en: 'Munfarid product, sahulat ya customer ka behtar tajurba',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'marketIntelligenceLevel',
    number: 13,
    submitNumber: 3,
    code: 'S3-Q03',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Market & Pricing Data', en: 'Market Intelligence Level' },
    prompt: {
      roman:
        '3. Apne karobar ki market ke baare mein aapke paas qeematon (pricing) aur hareefon ka kitna data maujood hai?',
      en: '3. Apne karobar ki market ke baare mein aapke paas qeematon (pricing) aur hareefon ka kitna data maujood hai?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Mujhe gahakon, qeematon aur hareefon ka kaafi ilm hai',
        en: 'Mujhe gahakon, qeematon aur hareefon ka kaafi ilm hai',
      },
      {
        key: 'B',
        roman: 'Mujhe buniyadi maloomat hain, lekin mazeed tehqeeq darkar hai',
        en: 'Mujhe buniyadi maloomat hain, lekin mazeed tehqeeq darkar hai',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'targetMarketScope',
    number: 14,
    submitNumber: 3,
    code: 'S3-Q04',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Target Customers Scope', en: 'Target Market Scope' },
    prompt: {
      roman:
        '4. Aapka khayal hai ke aapka karobar sab se pehle kin gahakon tak pohanch sakta hai?',
      en: '4. Aapka khayal hai ke aapka karobar sab se pehle kin gahakon tak pohanch sakta hai?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Apne shehar ya qareebi ilaqe ke gahak',
        en: 'Apne shehar ya qareebi ilaqe ke gahak',
      },
      {
        key: 'B',
        roman: 'Poore Pakistan ya online bain-ul-aqwami gahak',
        en: 'Poore Pakistan ya online bain-ul-aqwami gahak',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },

  // =========================================================================
  // SUBMIT 04: CAPITAL & CONTROL ROOM (4 INTERACTIVE MISSIONS)
  // =========================================================================
  {
    id: 'initialCapitalBracket',
    number: 15,
    submitNumber: 4,
    code: 'S4-Q01',
    kind: 'single_pills_other',
    phase: 'deep',
    label: { roman: 'Ibtidai Sarmaya', en: 'Initial Capital Bracket' },
    prompt: {
      roman:
        '1. Ibtidai karobar shuru karne ke liye aap kitni raqam (capital) laga sakte hain?',
      en: '1. Ibtidai karobar shuru karne ke liye aap kitni raqam (capital) laga sakte hain?',
    },
    chips: [
      '1 Lakh rupay se kam',
      '1 se 5 Lakh rupay',
      '5 se 20 Lakh rupay',
      '20 se 50 Lakh rupay',
      '50 Lakh rupay se zyada',
      'Sarmaya abhi dastiyab nahi',
    ],
    allowOtherButton: true,
    placeholder: {
      roman: 'Upar sarmaya bracket chunein ya Other par click karein...',
      en: 'Tap a capital bracket above or click Other...',
    },
  },
  {
    id: 'existingAssets',
    number: 16,
    submitNumber: 4,
    code: 'S4-Q02',
    kind: 'multi_select_confirm',
    phase: 'deep',
    label: { roman: 'Maujooda Wasail', en: 'Existing Assets' },
    prompt: {
      roman:
        '2. Apne karobar ke liye aapke paas pehle se kaunse wasail maujood hain? (Ek se zyada chun sakte hain)',
      en: '2. Apne karobar ke liye aapke paas pehle se kaunse wasail maujood hain? (Ek se zyada chun sakte hain)',
    },
    chips: [
      'Apni dukan ya office',
      'Laptop, computer ya machinery',
      'Product ya stock',
      'Tajurbakar team ya mulazimeen',
      'Suppliers ya karobari rabtay',
      'Maujooda gahak ya social media audience',
      'Filhaal koi khas waseela nahi',
    ],
    exclusiveLastOption: true,
    placeholder: {
      roman: 'Upar checklist se wasail select karke Confirm dabayein...',
      en: 'Select assets from the checklist above and tap Confirm Selection...',
    },
  },
  {
    id: 'teamExecutionModel',
    number: 17,
    submitNumber: 4,
    code: 'S4-Q03',
    kind: 'abcd_other',
    phase: 'deep',
    label: { roman: 'Team & Execution', en: 'Team Execution Model' },
    prompt: {
      roman: '3. Agar karobar kal shuru karna ho to kaam kaun sambhalega?',
      en: '3. Agar karobar kal shuru karna ho to kaam kaun sambhalega?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Main khud tamam kaam sambhalunga',
        en: 'Main khud tamam kaam sambhalunga',
      },
      {
        key: 'B',
        roman: 'Khandan ya dost madad karenge',
        en: 'Khandan ya dost madad karenge',
      },
      {
        key: 'C',
        roman: 'Mere paas partner ya team maujood hai',
        en: 'Mere paas partner ya team maujood hai',
      },
      {
        key: 'D',
        roman: 'Mujhe mulazimeen bharti karne honge',
        en: 'Mujhe mulazimeen bharti karne honge',
      },
    ],
    placeholder: {
      roman: 'Upar A, B, C, D ya Other card chunein...',
      en: 'Select A, B, C, D, or Other above...',
    },
  },
  {
    id: 'financialRunway',
    number: 18,
    submitNumber: 4,
    code: 'S4-Q04',
    kind: 'single_pills',
    phase: 'deep',
    label: { roman: 'Financial Runway', en: 'Financial Runway' },
    prompt: {
      roman:
        '4. Farz karein shuru ke mahinon mein karobar se aamdani na ho, to aap isay kitne arsay tak chala sakte hain?',
      en: '4. Farz karein shuru ke mahinon mein karobar se aamdani na ho, to aap isay kitne arsay tak chala sakte hain?',
    },
    chips: [
      '1 mah se kam',
      '1 se 3 mah',
      '3 se 6 mah',
      '6 se 12 mah',
      '1 saal se zyada',
      'Abhi andaza nahi',
    ],
    allowOtherButton: false,
    placeholder: {
      roman: 'Upar apna survival runway option chunein...',
      en: 'Select your financial runway bracket above...',
    },
  },

  // =========================================================================
  // SUBMIT 05: LAUNCH & SURVIVAL WAR-ROOM (7 MIXED MISSIONS)
  // =========================================================================
  {
    id: 'launchReadiness',
    number: 19,
    submitNumber: 5,
    code: 'S5-Q01',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Launch Andaaz', en: 'Launch Readiness' },
    prompt: {
      roman:
        '1. Farz karein aapko aaj se apna karobar shuru karna hai—aapka pehla amli qadam kya hoga?',
      en: '1. Farz karein aapko aaj se apna karobar shuru karna hai—aapka pehla amli qadam kya hoga?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman:
          'Pehle mukammal sarmaya, office, team aur saman tayyar karke launch karunga',
        en: 'Pehle mukammal sarmaya, office, team aur saman tayyar karke launch karunga',
      },
      {
        key: 'B',
        roman:
          'Mehdood wasail ke saath chhotay paimane par lean launch karunga aur aamdani se barhaunga',
        en: 'Mehdood wasail ke saath chhotay paimane par lean launch karunga aur aamdani se barhaunga',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'thirtyDayActionPlan',
    number: 20,
    submitNumber: 5,
    code: 'S5-Q02',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: '30-Day Action Plan', en: '30-Day Action Plan' },
    prompt: {
      roman:
        '2. Pehle 30 din mein aap kaunse 3 amli kaam lazmi mukammal karenge jin se pehli sale ya customer response aaye?',
      en: '2. Pehle 30 din mein aap kaunse 3 amli kaam lazmi mukammal karenge jin se pehli sale ya customer response aaye?',
    },
    chips: [],
    placeholder: {
      roman: 'Pehle 30 din ke apne 3 amli qadam likhein...',
      en: 'Write your 3 concrete actions for the first 30 days...',
    },
  },
  {
    id: 'fundingFlexibility',
    number: 21,
    submitNumber: 5,
    code: 'S5-Q03',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Zero-Capital Flexibility', en: 'Funding Flexibility' },
    prompt: {
      roman:
        '3. Farz karein is waqt aapke paas matlooba sarmaya (investment) maujood nahi—to aap kya karenge?',
      en: '3. Farz karein is waqt aapke paas matlooba sarmaya (investment) maujood nahi—to aap kya karenge?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Sarmaya jama hone tak intezar karunga',
        en: 'Sarmaya jama hone tak intezar karunga',
      },
      {
        key: 'B',
        roman:
          'Bina sarmaye ya pre-orders, partnership aur skill/service ke zariye shuru karunga',
        en: 'Bina sarmaye ya pre-orders, partnership aur skill/service ke zariye shuru karunga',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'failurePreparedness',
    number: 22,
    submitNumber: 5,
    code: 'S5-Q04',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Slow-Sales Response', en: 'Failure Preparedness' },
    prompt: {
      roman:
        '4. Farz karein karobar shuru ho gaya, lekin pehle 3 mah mein gahak nahi aate aur kharch jari rehta hai—aapka fori rad-e-amal kya hoga?',
      en: '4. Farz karein karobar shuru ho gaya, lekin pehle 3 mah mein gahak nahi aate aur kharch jari rehta hai—aapka fori rad-e-amal kya hoga?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Mazeed paisa laga kar ads aur marketing barhaunga',
        en: 'Mazeed paisa laga kar ads aur marketing barhaunga',
      },
      {
        key: 'B',
        roman:
          'Kharch rok kar gahakon se feedback lunga aur business model tabdeel karunga',
        en: 'Kharch rok kar gahakon se feedback lunga aur business model tabdeel karunga',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'riskManagementLimit',
    number: 23,
    submitNumber: 5,
    code: 'S5-Q05',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: 'Stop-Loss Limit', en: 'Risk Management Limit' },
    prompt: {
      roman:
        '5. Har samajhdar founder nuqsan ki ek had (Stop-Loss Limit) tay karta hai—kis maqam par aap karobar rokein ge ya model badlein ge, aur kitna nuqsan aapki aakhri had hogi?',
      en: '5. Har samajhdar founder nuqsan ki ek had (Stop-Loss Limit) tay karta hai—kis maqam par aap karobar rokein ge ya model badlein ge, aur kitna nuqsan aapki aakhri had hogi?',
    },
    chips: [],
    placeholder: {
      roman: 'Apni Stop-Loss Limit (nuqsan ki aakhri had) likhein...',
      en: 'Write your exact Stop-Loss threshold and pivot trigger...',
    },
  },
  {
    id: 'adaptabilityScore',
    number: 24,
    submitNumber: 5,
    code: 'S5-Q06',
    kind: 'abc_other',
    phase: 'deep',
    label: { roman: 'Pivot & Adaptability', en: 'Adaptability Score' },
    prompt: {
      roman:
        '6. Agar market aapke idea ya qeemat ko qubool na kare, to aap kya tabdeel karne ke liye tayyar hain?',
      en: '6. Agar market aapke idea ya qeemat ko qubool na kare, to aap kya tabdeel karne ke liye tayyar hain?',
    },
    chips: [],
    allowOtherButton: true,
    options: [
      {
        key: 'A',
        roman: 'Sirf product ya marketing behtar karunga, buniyadi idea nahi chhorunga',
        en: 'Sirf product ya marketing behtar karunga, buniyadi idea nahi chhorunga',
      },
      {
        key: 'B',
        roman: 'Customer, pricing, model aur zaroorat parne par poora idea bhi tabdeel dunga',
        en: 'Customer, pricing, model aur zaroorat parne par poora idea bhi tabdeel dunga',
      },
    ],
    placeholder: {
      roman: 'Upar A, B ya Other card chunein...',
      en: 'Select A, B, or Other above...',
    },
  },
  {
    id: 'founderCommitmentAndPreMortem',
    number: 25,
    submitNumber: 5,
    code: 'S5-Q07',
    kind: 'open_text',
    phase: 'deep',
    label: { roman: 'Commitment & Pre-Mortem', en: 'Founder Commitment & Pre-Mortem' },
    prompt: {
      roman:
        '7. Aakhri aur sab se ahem sawal: Kya aap is karobar ko full-time dein ge ya job/parhai ke saath chalaein ge—aur aapki nazar mein is idea ke fail hone ki sab se bari wajah kya ho sakti hai jiska hal aap pehle se nikalenge?',
      en: '7. Aakhri aur sab se ahem sawal: Kya aap is karobar ko full-time dein ge ya job/parhai ke saath chalaein ge—aur aapki nazar mein is idea ke fail hone ki sab se bari wajah kya ho sakti hai jiska hal aap pehle se nikalenge?',
    },
    chips: [],
    placeholder: {
      roman: 'Full-time/part-time commitment aur sab se bara failure risk likhein...',
      en: 'Share your daily commitment and biggest pre-mortem failure risk...',
    },
  },
];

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
