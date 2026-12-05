import {
  CareerTrack,
  Language,
  QuestionDefinition,
  StudentAnswers,
  Submit01SubQuestion,
  Submit02SubQuestion,
  Submit03SubQuestion,
  Submit04SubQuestion,
  Submit05SubQuestion,
  Submit06SubQuestion,
  Submit07SubQuestion,
  Submit08SubQuestion,
  Submit09SubQuestion,
  Submit10SubQuestion,
  TimetableSlot,
} from '../types/career';
export {
  SMART_LEARNING_DEALS,
  deriveDeterministicVipVoucher,
  generateDealDiagnosticBlueprint,
} from './smartLearningDeals';
export * from './careerAssessment27';

import regeneratedZaraAvatar from '../assets/images/regenerated_image_1795463325554.png';

export const SMART_VISION_LOGO_PATH = '/smart-vision-logo.png';

export const ASSET_PATHS = {
  brandLogo: '/smart-vision-logo.png',
  logo: '/smart-vision-logo.png',
  zaraAvatar: regeneratedZaraAvatar,
  heroWorkspace: '/src/assets/images/hero_career_workspace_1795246901410.jpg',
  mobilePreview: '/src/assets/images/mobile_earning_preview_1795246900690.jpg',
  certificateMockup: '/src/assets/images/smart_learning_certificate_1795246900354.jpg',
} as const;

export const UI_COPY: Record<
  Language,
  {
    nav: {
      home: string;
      counselor: string;
      demoDashboard: string;
      courses: string;
      startCta: string;
    };
    hero: {
      kicker: string;
      headlinePrefix: string;
      headlineHighlight: string;
      subheadline: string;
      primaryCta: string;
      secondaryCta: string;
      trustItems: string[];
      modeACareerTitle: string;
      modeACareerDesc: string;
      modeBIdeaTitle: string;
      modeBIdeaDesc: string;
      mobileScrollCue: string;
    };
    bento: {
      sectionTitle: string;
      sectionSubtitle: string;
      cards: {
        metric: string;
        title: string;
        description: string;
      }[];
    };
    howItWorks: {
      sectionTitle: string;
      sectionSubtitle: string;
      steps: {
        step: string;
        title: string;
        description: string;
      }[];
    };
    ecosystem: {
      sectionTitle: string;
      sectionSubtitle: string;
      ctaLabel: string;
    };
    faq: {
      sectionTitle: string;
      items: {
        question: string;
        answer: string;
      }[];
    };
    chat: {
      counselorName: string;
      counselorRole: string;
      statusLive: string;
      dossierTitle: string;
      dossierSubtitle: string;
      progressLabel: string;
      freePhaseBadge: string;
      deepPhaseBadge: string;
      voiceListening: string;
      voiceButtonLabel: string;
      sendLabel: string;
      unlockBanner: string;
      unlockButton: string;
      interviewCompleteNotice: string;
      viewDashboardBtn: string;
    };
    paywall: {
      title: string;
      subtitle: string;
      lockedTracksTitle: string;
      includesTitle: string;
      includes: string[];
      paymentTabsTitle: string;
      simulateBtn: string;
      verifyingText: string;
      verifiedText: string;
      oneTimeNote: string;
    };
    dashboard: {
      greetingPrefix: string;
      greetingSuffix: string;
      printPdf: string;
      shareWhatsApp: string;
      rerunInterview: string;
      voucherTitle: string;
      voucherSubtitle: string;
      copyCode: string;
      copied: string;
      metersTitle: string;
      salaryTitle: string;
      salarySubtitle: string;
      roadmapTitle: string;
      roadmapCompletion: string;
      coursesTitle: string;
      coursesSubtitle: string;
      enrollBtn: string;
      syllabusBtn: string;
      whatsappAdvisorBtn: string;
      timetableTitle: string;
      hiringTitle: string;
      parentsTitle: string;
    };
  }
> = {
  roman: {
    nav: {
      home: 'Home',
      counselor: 'AI Counselor',
      demoDashboard: 'View Demo Dashboard',
      courses: 'Reviews',
      startCta: 'Start Career Session',
    },
    hero: {
      kicker: 'Pakistan Ka #1 Neutral AI Career & Idea Diagnostic Lab',
      headlinePrefix: 'Apni Best Skill Aur ',
      headlineHighlight: 'Earning Plan Payein — PKR 99',
      subheadline:
        'Fatima Zara AI ke 4 free diagnostic sawalon ke jawab dein aur apne Mobile ya Laptop ke mutabiq unbiased career fit ya idea viability audit payein.',
      primaryCta: 'Apna Free Career Checkup Shuru Karein â†’',
      secondaryCta: 'How Diagnostic Works',
      trustItems: [
        '1,500+ Pakistani Youth Guided',
        'Mobile-Only Mode Supported',
        'PKR 99 One-Time (No Hidden Fees)',
        '100% Unbiased Career & Idea Audit',
      ],
      modeACareerTitle: 'Mujhe Career / Skill Chahiye',
      modeACareerDesc: 'Education & Device ke mutabiq 6-month salary & skill roadmap.',
      modeBIdeaTitle: 'Mere Paas Ek Idea Hai — Check Karein',
      modeBIdeaDesc: 'Viability Score, Lean Pivot, 7-Day Test & Day-1 Action Kit.',
      mobileScrollCue: 'Neeche Career ya Idea select karein',
    },
    bento: {
      sectionTitle: 'Pakistani Youth Ke Liye Neutral AI Diagnostic Architecture',
      sectionSubtitle:
        'Kisi bhi hype ya random course ke bajaye aapki city, education aur device ke mutabiq imandari se career aur idea audit.',
      cards: [
        {
          metric: 'PKR 99 One-Time',
          title: 'Ek Cup Chai Se Kam Qeemat Mein Complete Diagnostic',
          description:
            'Koi mahana subscription nahi. Ek baar PKR 99 pay karein aur apna 10-point AI analysis, 6-month roadmap checklist aur verified training prescription hasil karein.',
        },
        {
          metric: 'Device-Smart AI',
          title: 'Sirf Mobile Hai? Koi Masla Nahi',
          description:
            'Laptop na hone ki wajah se ab peeche na rahein. Hamara diagnostic engine mobile-first earning tracks alag isolate karta hai taake aap pehle laptop khareed sakein.',
        },
        {
          metric: 'PKR & USD Data',
          title: 'Pakistani Market Aur Remote Dollar Projections',
          description:
            'Lahore, Karachi aur Islamabad ke software houses ki local salaries aur Upwork/Fiverr remote rates ka realistic breakdown dekhein.',
        },
        {
          metric: '100% Unbiased Audit',
          title: 'Sirf Wohi Mashwara Jo Aap par Fit Aaye',
          description:
            'Har checkup mein aapko 2–3 focused steps milte hain aur saaf bataya jata hai ke doosri tracks aapke waqt ya device ki wajah se kyun skip ki gayin.',
        },
      ],
    },
    howItWorks: {
      sectionTitle: 'Sirf 3 Steps Mein Confusion Se Clear Roadmap Tak',
      sectionSubtitle:
        'Bina kisi mushkil form ke—sirf 4 minute ki dil se guftagu aur aapka complete diagnostic report tayar.',
      steps: [
        {
          step: '01',
          title: 'Free Diagnostic Chat (4 Sawalat)',
          description:
            'Fatima Zara (AI Career Counselor) ko apna naam, city, taleem aur device (Mobile ya Laptop) batayein—bilkul muft.',
        },
        {
          step: '02',
          title: 'PKR 99 Instant Unlock',
          description:
            'Raast, JazzCash ya Easypaisa se apni 6-question deep career consultation aur unbiased diagnostic scores unlock karein.',
        },
        {
          step: '03',
          title: 'Unlocked Diagnostic & Action Blueprint',
          description:
            'Interactive week-by-week checklist, salary plan, physical meeting pass, formal parents brief aur custom training prescription hasil karein.',
        },
      ],
    },
    ecosystem: {
      sectionTitle: 'AI Career & Idea Diagnostic Lab',
      sectionSubtitle:
        'Bina kisi pre-selected sales pressure ke aapki real situation ke mutabiq 100% unbiased diagnostic report.',
      ctaLabel: 'Apna Free Checkup Shuru Karein',
    },
    faq: {
      sectionTitle: 'Aksar Puche Jane Wale Sawalat',
      items: [
        {
          question: 'Kya bina laptop ke sirf mobile se earning ho sakti hai?',
          answer:
            'Ji bilkul! Agar aap Q4 mein "Sirf Mobile Hai" select karte hain, toh hamara AI sirf mobile-supported skills (Content Creation, Short-Form Video, Social Growth & Communication) isolate karta hai jisse aap PKR 35,000–60,000/month kama kar apna laptop khareed sakte hain.',
        },
        {
          question: 'PKR 99 pay karne ke baad mujhe kya kya milega?',
          answer:
            'Aapko mukammal 10-point deep AI analysis, 3 matched career tracks (96%, 89%, 84% fit), 6-month interactive checklist, PKR/USD salary breakdown, Parents Convincer Brief, PDF export, aur aapki profile ke mutabiq verified training prescription milta hai.',
        },
        {
          question: 'Kya yeh roadmap aur report parents ko dikha sakte hain?',
          answer:
            'Haan! Dashboard ke aakhir mein ek khaas "Parents Convincer Brief" shamil hai jo Pakistani walidain ke liye respectful aur clear Urdu-English tone mein skill ki demand aur 6-month plan explain karta hai. Aap isay print ya copy kar sakte hain.',
        },
        {
          question: 'Report unlock hone ke baad training aur guidance kaise milti hai?',
          answer:
            'Jab aapka PKR 99 diagnostic complete hota hai, toh sirf aapke unlocked report ke andar Fatima Zara aapke hardware aur time ke mutabiq 2–3 exact courses aur matching execution programs recommend karti hain—bina kisi faltu clutter ke.',
        },
      ],
    },
    chat: {
      counselorName: 'Fatima Zara — Smart Vision AI Counselor',
      counselorRole: 'Aapki Apni Career Best Friend',
      statusLive: 'Dostana Mode Active',
      dossierTitle: 'Live Student Dossier',
      dossierSubtitle: 'Aapke har jawab ke sath profile real-time update hoti hai',
      progressLabel: 'Profile Analyzed',
      freePhaseBadge: 'Free Checkup (Q1–Q4)',
      deepPhaseBadge: '7-Submit Career Discovery (Q01–Q27)',
      voiceListening: 'Bol kar jawab dein... Main dhyan se sun rahi hoon...',
      voiceButtonLabel: 'Voice se jawab dein',
      sendLabel: 'Send',
      unlockBanner: 'Free Voice Checkup Mukammal! 7-Submit Psychometric Interview (Q01–Q27) aur Dashboard unlock karein.',
      unlockButton: 'Unlock PKR 99 Plan',
      interviewCompleteNotice:
        'MashaAllah! Aapke tamam 7 Submits aur 27 sawalat (Q01–Q27) mukammal ho chuke hain. Aapka custom Career Intelligence Blueprint aur Physical Meeting pass tayar hai.',
      viewDashboardBtn: 'Apna Career Dashboard Kholain â†’',
    },
    paywall: {
      title: 'Aapki Profile Analysis 40% Mukammal! 3 High-Earning Career Tracks Match Ho Gayi Hain',
      subtitle:
        'Aapki education aur device ke mutabiq 3 top skills shortlist ho gayi hain. Fatima Zara ke sath deep 10-point interview aur full 6-month roadmap unlock karein.',
      lockedTracksTitle: 'Shortlisted Matches (Locked Preview)',
      includesTitle: 'Sirf PKR 99 One-Time Mein Kya Unlock Hoga:',
      includes: [
        'Complete 10-Point Deep AI Consultation with Fatima Zara (Q5–Q10)',
        'Personalized 3-to-6 Month Week-by-Week Action Roadmap',
        'Local Job (PKR) vs Remote Freelancing (USD) Salary Breakdown',
        'Unique Randomized VIP Scholarship Voucher (PKR 1,000 Off)',
        '1-on-1 Physical Counseling Meeting Pass & Formal Parents Brief',
      ],
      paymentTabsTitle: 'Pakistani Payment Method Chunein',
      simulateBtn: 'Simulate PKR 99 Payment & Unlock Full Interview',
      verifyingText: 'Payment Verify Ho Rahi Hai (PKR 99)...',
      verifiedText: 'Payment Verified! PKR 99 — Deep Interview Unlocked',
      oneTimeNote: 'One-time fee (1 Report) Â· Instant access Â· Unique SV-VIP Voucher shamil hai',
    },
    dashboard: {
      greetingPrefix: 'Assalam-o-Alaikum,',
      greetingSuffix: '! Yeh Hai Aapka Smart Vision 6-Month Career Blueprint',
      printPdf: 'Download / Print PDF Report',
      shareWhatsApp: 'Share Summary on WhatsApp',
      rerunInterview: 'Re-Run AI Interview',
      voucherTitle: 'Smart Vision VIP Scholarship Active — PKR 1,000 Instant Off',
      voucherSubtitle:
        'Yeh aapka unique personal voucher code hai — Smart Learning ke kisi bhi A-to-Z Course bundle mein enroll karte waqt istemal karein.',
      copyCode: 'Copy Voucher',
      copied: 'Copied!',
      metersTitle: 'Compatibility & Market Meters',
      salaryTitle: 'PKR & USD Realistic Earning Roadmap',
      salarySubtitle:
        'Pakistani local software houses/agencies aur international freelance platforms ka comparison.',
      roadmapTitle: 'Interactive 3-to-6 Month Action Checklist',
      roadmapCompletion: 'Roadmap Completion',
      coursesTitle: 'Apna Safar Shuru Karein — Smart Learning Verified A-to-Z Courses',
      coursesSubtitle:
        'Koi scattered tutorials nahi. Level 1 Basic se Level 3 Client Mastery tak ek hi verified ecosystem.',
      enrollBtn: 'Enroll on Smart Learning',
      syllabusBtn: 'Course Syllabus Dekhein',
      whatsappAdvisorBtn: 'Ask Advisor on WhatsApp',
      timetableTitle: 'Aapka Daily Study Timetable',
      hiringTitle: 'Target Pakistani Companies & Global Platforms',
      parentsTitle: 'Formal Parents Convincer Brief',
    },
  },
  en: {
    nav: {
      home: 'Home',
      counselor: 'AI Counselor',
      demoDashboard: 'View Demo Dashboard',
      courses: 'Reviews',
      startCta: 'Start Career Session',
    },
    hero: {
      kicker: "Pakistan's #1 Neutral AI Career & Idea Diagnostic Lab",
      headlinePrefix: 'Find Your Best Skill & ',
      headlineHighlight: 'Earning Plan — Just PKR 99',
      subheadline:
        'Answer 4 free diagnostic questions with Fatima Zara AI to get an unbiased career fit or idea viability audit calibrated to your Mobile or Laptop.',
      primaryCta: 'Start Your Free Career Checkup â†’',
      secondaryCta: 'How Diagnostic Works',
      trustItems: [
        '1,500+ Pakistani Youth Guided',
        'Mobile-Only Mode Supported',
        'PKR 99 One-Time (No Hidden Fees)',
        '100% Unbiased Career & Idea Audit',
      ],
      modeACareerTitle: 'Find My Best Skill & Roadmap',
      modeACareerDesc: 'Tailored 6-month earning & skill diagnostic roadmap.',
      modeBIdeaTitle: 'Validate My Business / App Idea',
      modeBIdeaDesc: 'Viability Score, Lean MVP Pivot, 7-Day Test & Action Kit.',
      mobileScrollCue: 'Swipe up to choose Career or Idea',
    },
    bento: {
      sectionTitle: 'Neutral AI Diagnostic Architecture for Pakistani Youth',
      sectionSubtitle:
        'Move past hype and scattered guesses with an honest diagnostic audit calibrated to your city, academic stage, and hardware.',
      cards: [
        {
          metric: 'PKR 99 One-Time',
          title: 'Complete Diagnostic for Less Than a Cup of Tea',
          description:
            'No recurring subscription. Pay PKR 99 once to unlock your 10-point AI consultation, 6-month execution checklist, and personalized training prescription.',
        },
        {
          metric: 'Device-Smart AI',
          title: 'No Laptop Yet? Start With Mobile-First Tracks',
          description:
            'Our diagnostic engine isolates high-demand skills you can execute on a smartphone first, helping you earn enough to fund your laptop.',
        },
        {
          metric: 'PKR & USD Data',
          title: 'Verified Local Salaries & Global Freelance Rates',
          description:
            'See realistic 2-month, 4-month, and 6-month income bands across Pakistani agencies and international freelance platforms.',
        },
        {
          metric: '100% Unbiased Audit',
          title: 'Zero Confusion, Clear Elimination Logic',
          description:
            'Every unlocked report prescribes only 2–3 exact focus steps and transparently explains why mismatched tracks were ruled out for your schedule.',
        },
      ],
    },
    howItWorks: {
      sectionTitle: 'From Career Doubt to Clear Blueprint in 3 Steps',
      sectionSubtitle:
        'No robotic forms—just a warm 4-minute diagnostic interview with Fatima Zara to generate your complete command report.',
      steps: [
        {
          step: '01',
          title: 'Free Diagnostic Chat (4 Questions)',
          description:
            'Share your name, city, education level, and device access with Fatima Zara, your Smart Vision AI Counselor, completely free.',
        },
        {
          step: '02',
          title: 'PKR 99 Instant Unlock',
          description:
            'Unlock the 6-question deep AI diagnostic and reveal your ranked career or idea fit scores via Raast, JazzCash, or Easypaisa.',
        },
        {
          step: '03',
          title: 'Unlocked Diagnostic & Action Blueprint',
          description:
            'Access your interactive weekly checklist, salary milestones, 1-on-1 physical meeting pass, Parents Brief, and tailored training prescription.',
        },
      ],
    },
    ecosystem: {
      sectionTitle: 'AI Career & Idea Diagnostic Lab',
      sectionSubtitle:
        'An unbiased diagnostic lab focused strictly on matching your hardware, schedule, and market reality before suggesting any training.',
      ctaLabel: 'Start Your Free Checkup',
    },
    faq: {
      sectionTitle: 'Frequently Asked Questions',
      items: [
        {
          question: 'Can I realistically start earning using only a smartphone?',
          answer:
            'Yes. Selecting "Sirf Mobile Hai" routes your blueprint strictly to smartphone-executable skills like Content Creation, Short-Form Video, and Social Growth—designed to help you hit PKR 35,000–60,000/month and fund your laptop.',
        },
        {
          question: 'What is included in the PKR 99 one-time unlock?',
          answer:
            'You unlock the full 10-point deep AI consultation, 3 ranked career tracks (96%, 89%, 84% match), an interactive 6-month checklist, PKR/USD salary table, printable PDF report, Parents Brief, and a tailored training & scholarship prescription.',
        },
        {
          question: 'Can I share this career plan with my parents?',
          answer:
            'Yes. Your dashboard includes a dedicated "Parents Convincer Brief" written respectfully to explain market demand, safety, timeline, and structured accountability—ready to copy or print.',
        },
        {
          question: 'How do training recommendations work after unlocking my report?',
          answer:
            'Once your PKR 99 diagnostic is complete, Fatima Zara prescribes only 2–3 exact skills tailored to your device and daily hours inside your private report—alongside top matching partner programs if you want full A-to-Z training.',
        },
      ],
    },
    chat: {
      counselorName: 'Fatima Zara — Smart Vision AI Counselor',
      counselorRole: 'Your Caring Career Confidante',
      statusLive: 'Friendly Mode Active',
      dossierTitle: 'Live Student Dossier',
      dossierSubtitle: 'Updates automatically as you answer each question',
      progressLabel: 'Profile Analyzed',
      freePhaseBadge: 'Free Hook (Q1–Q4)',
      deepPhaseBadge: '7-Submit Deep Assessment (Q01–Q27)',
      voiceListening: 'Listening closely... Speak in Urdu or English...',
      voiceButtonLabel: 'Voice input',
      sendLabel: 'Send',
      unlockBanner: 'Free Voice Checkup Complete! Unlock the 7-Submit Assessment (Q01–Q27) & Dashboard.',
      unlockButton: 'Unlock PKR 99 Plan',
      interviewCompleteNotice:
        'Wonderful! All 7 Submits and 27 psychometric questions (Q01–Q27) are complete. Your custom Career Intelligence Blueprint & Physical Meeting Pass are ready.',
      viewDashboardBtn: 'Open Career Command Dashboard â†’',
    },
    paywall: {
      title: 'Your Profile Analysis is 40% Complete! 3 High-Earning Career Tracks Matched',
      subtitle:
        'Based on your education and device, 3 tailored skill paths are shortlisted. Unlock your deep 10-point session with Fatima Zara and your complete 6-month blueprint.',
      lockedTracksTitle: 'Shortlisted Matches (Locked Preview)',
      includesTitle: 'Everything Unlocked for PKR 99 (One-Time):',
      includes: [
        'Complete 10-Point Deep AI Consultation with Fatima Zara (Q5–Q10)',
        'Personalized 3-to-6 Month Week-by-Week Action Roadmap',
        'Local Job (PKR) vs Remote Freelancing (USD) Salary Breakdown',
        'Unique Randomized VIP Scholarship Voucher (PKR 1,000 Off)',
        '1-on-1 Physical Counseling Booking Pass & Formal Parents Brief',
      ],
      paymentTabsTitle: 'Select Pakistani Payment Method',
      simulateBtn: 'Simulate PKR 99 Payment & Unlock Full Interview',
      verifyingText: 'Verifying Payment (PKR 99)...',
      verifiedText: 'Payment Verified! PKR 99 — Deep Interview Unlocked',
      oneTimeNote: 'One-time fee (1 Report) Â· Instant access Â· Includes Unique SV-VIP Voucher',
    },
    dashboard: {
      greetingPrefix: 'Assalam-o-Alaikum,',
      greetingSuffix: '! Here Is Your Smart Vision 6-Month Career Blueprint',
      printPdf: 'Download / Print PDF Report',
      shareWhatsApp: 'Share Summary on WhatsApp',
      rerunInterview: 'Re-Run AI Interview',
      voucherTitle: 'Smart Vision VIP Scholarship Active — PKR 1,000 Instant Off',
      voucherSubtitle:
        'Apply your unique personal voucher code when enrolling in any Smart Learning A-to-Z course bundle.',
      copyCode: 'Copy Voucher',
      copied: 'Copied!',
      metersTitle: 'Compatibility & Market Meters',
      salaryTitle: 'PKR & USD Realistic Earning Roadmap',
      salarySubtitle:
        'Side-by-side projection comparing Pakistani agency/tech roles and remote freelance clients.',
      roadmapTitle: 'Interactive 3-to-6 Month Action Checklist',
      roadmapCompletion: 'Roadmap Completion',
      coursesTitle: 'Start Your Journey — Smart Learning Verified A-to-Z Courses',
      coursesSubtitle:
        'Zero scattered tutorials. Move from Level 1 Basic Foundation to Level 3 Client Mastery in one verified ecosystem.',
      enrollBtn: 'Enroll on Smart Learning',
      syllabusBtn: 'View Course Syllabus',
      whatsappAdvisorBtn: 'Ask Advisor on WhatsApp',
      timetableTitle: 'Your Personalized Daily Study Timetable',
      hiringTitle: 'Target Pakistani Companies & Global Platforms',
      parentsTitle: 'Formal Parents Convincer Brief',
    },
  },
};

// SMART_LEARNING_DEALS moved to private post-payment module: src/data/smartLearningDeals.ts


const CAREER_VOICE_OR_TYPE_PLACEHOLDER = {
  roman: 'Apna jawab type karein ya Mic daba kar bolein...',
  en: 'Type your answer or tap the Mic to speak...',
};

export const SUBMIT_01_QUESTIONS: Submit01SubQuestion[] = [
  {
    id: 's1_q02_lifestage',
    number: 1,
    code: 'Q01',
    prompt: {
      roman:
        'Is waqt aap apni zindagi ke kis marhale par hain? Parhai jari hai, mulazmat kar rahe hain, karobar kar rahe hain ya abhi apne mustaqbil ke bare mein faisla karne ki koshish kar rahe hain?',
      en: 'What stage of life are you currently in? Are you continuing your studies, doing a job, running a business, or still trying to decide about your future?',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's1_q03_success',
    number: 1, code: 'Q01',
    prompt: {
      roman:
        'Ek dilchasp sawal hai! Aapke nazdeek zindagi mein kamyab hone ka asal matlab kya hai? Achhi mulazmat, maali azaadi, apna karobar, shohrat, beroon-e-mulk zindagi ya kuch aur?',
      en: 'Here is an interesting question! In your view, what is the true meaning of success in life? A good job, financial freedom, your own business, fame, living abroad, or something else?',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's1_q04_five_years',
    number: 2, code: 'Q02',
    prompt: {
      roman:
        'Agar aapko agle paanch saal apni marzi ke mutabiq zindagi banane ka mauqa mile to aap khud ko kahan dekhna chahenge? Aap kis mulk mein, kis mahaul mein aur kis tarah ki zindagi guzarna pasand karenge?',
      en: 'If you get the opportunity to shape your life according to your own wishes over the next five years, where would you like to see yourself? Which country, environment, and lifestyle would you prefer to live in?',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's1_q05_dream',
    number: 4,
    code: 'Q04',
    prompt: {
      roman:
        'Aisa kaunsa khwab hai jise aap haqeeqat mein badalna chahte hain, lekin abhi tak iski taraf amli qadam nahi utha sake?',
      en: "What is that one dream you want to turn into reality, yet haven't been able to take practical steps toward so far?",
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's1_q06_decisions',
    number: 5,
    code: 'Q05',
    prompt: {
      roman:
        'Aap apni zindagi ke bare faislay khud karte hain ya khandan, doston aur muashray ki raaye aapke faislon par zyada asar andaaz hoti hai?',
      en: 'Do you make the major decisions of your life on your own, or do the opinions of family, friends, and society influence your decisions more?',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's1_q07_unpressured_path',
    number: 6,
    code: 'Q06',
    prompt: {
      roman:
        'Agar aapke saamne kayi raastay hon aur koi aap par dabao na daal raha ho, to aap apni zindagi ke liye kaunsa raasta muntakhib karna chahenge? Aur kyun?',
      en: 'If multiple paths were open in front of you and no one was pressuring you, which path would you choose for your life? And why?',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
];

export const SUBMIT_02_QUESTIONS: Submit02SubQuestion[] = [
  {
    id: 's2_q01_subjects',
    number: 1,
    code: 'Q01',
    prompt: {
      roman:
        'Parhai mein aapko kaunse mazameen (subjects) sab se aasan lagte thay aur kaunse mushkil?',
      en: 'Which subjects felt easiest to you during your studies, and which felt toughest?',
    },
    options: [
      {
        roman: 'Practical, Math ya Computer',
        en: 'Practical, Math or Computer',
      },
      {
        roman: 'Theory, Arts ya Languages',
        en: 'Theory, Arts or Languages',
      },
    ],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's2_q02_exam_prep',
    number: 1, code: 'Q01',
    prompt: {
      roman:
        'Imtihan ya kisi test ki tayyari karte waqt aapka asli tareeqa kya hota tha?',
      en: 'How did you usually prepare for exams or tests?',
    },
    options: [
      {
        roman: 'Concept Samajh Kar & Practice Se',
        en: 'By Understanding Concepts & Practice',
      },
      {
        roman: 'Notes Parh Kar & Yaad Karke',
        en: 'By Reading Notes & Memorizing',
      },
    ],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's2_q03_learning_method',
    number: 2, code: 'Q02',
    prompt: {
      roman:
        'Aaj agar aap koi nayi cheez seekhein, to kis tareeqe se sab se jaldi samajh aati hai?',
      en: 'When learning something new today, which method helps you grasp it fastest?',
    },
    options: [
      {
        roman: 'Videos Dekh Kar & Khud Practice Se',
        en: 'Watching Videos & Hands-On Practice',
      },
      {
        roman: 'Parh Kar ya Ustad Ki Baat Sun Kar',
        en: 'Reading or Listening to a Teacher',
      },
    ],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's2_q04_self_learned',
    number: 4,
    code: 'Q04',
    prompt: {
      roman:
        'Kya aap ne kabhi syllabus se hat kar khud se koi nayi skill seekhi ya kisi mushkil project ko hal kiya?',
      en: 'Have you ever self-learned a skill outside your syllabus or solved a tough project on your own?',
    },
    options: [
      {
        roman: 'Haan, Khud Se Nayi Skill Seekhi Hai',
        en: 'Yes, I Self-Learned a New Skill',
      },
      {
        roman: 'Abhi Nahi, Ab Shuru Karna Hai',
        en: 'Not Yet, Ready to Start Now',
      },
    ],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 's2_q05_strength',
    number: 5,
    code: 'Q05',
    prompt: {
      roman:
        'Agar aaj aap kisi naye field ki training shuru karein, to aapki sab se bari taqat kya hogi?',
      en: 'If you start training in a new field today, what will be your biggest learning strength?',
    },
    options: [
      {
        roman: 'Cheezein Jaldi Samajhna & Logic',
        en: 'Fast Understanding & Logic',
      },
      {
        roman: 'Creativity & Musalsal Mehnat',
        en: 'Creativity & Consistent Hard Work',
      },
    ],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
];

export const SUBMIT_03_QUESTIONS: Submit03SubQuestion[] = [
  {
    id: 's3_q01_decision',
    number: 1,
    code: 'Q01',
    prompt: {
      roman: '1. Jab koi bara faisla lena ho to aap kya karte hain?',
      en: '1. When faced with a big decision, what do you usually do?',
    },
    options: [
      {
        key: 'A',
        roman: 'Kafi soch bichar ke baad faisla karta hoon',
        en: 'Think deeply before deciding',
      },
      {
        key: 'B',
        roman: 'Maloomat le kar jaldi faisla karta hoon',
        en: 'Gather info and decide fast',
      },
      {
        key: 'C',
        roman: 'Apne ehsaas aur dil ki sun kar faisla karta hoon',
        en: 'Trust my gut instinct and feelings',
      },
    ],
  },
  {
    id: 's3_q02_failure',
    number: 1, code: 'Q01',
    prompt: {
      roman: '2. Jab koi kaam umeed ke mutabiq kamyab na ho to aap kya karte hain?',
      en: "2. When something doesn't succeed as expected, how do you react?",
    },
    options: [
      {
        key: 'A',
        roman: 'Foran doosri strategy aazmata hoon',
        en: 'Immediately try another strategy',
      },
      {
        key: 'B',
        roman: 'Pehle apni ghalti talash karta hoon',
        en: 'Find my own mistake first',
      },
      {
        key: 'C',
        roman: 'Kisi tajurbakar shakhs se mashwara leta hoon',
        en: 'Seek advice from an experienced person',
      },
    ],
  },
  {
    id: 's3_q03_environment',
    number: 2, code: 'Q02',
    prompt: {
      roman: '3. Aapko kis qisam ka kaam ka mahaul sab se zyada pasand hai?',
      en: '3. What kind of work environment suits you best?',
    },
    options: [
      {
        key: 'A',
        roman: 'Jahan azaadi ho aur faislay khud kar sakoon',
        en: 'Where I have freedom to make my own decisions',
      },
      {
        key: 'B',
        roman: 'Jahan wazeh usool aur system maujood ho',
        en: 'Where clear rules and systems exist',
      },
      {
        key: 'C',
        roman: 'Jahan logon ke saath mil kar naye tajurbaat hon',
        en: 'Where I collaborate with people on new things',
      },
    ],
  },
  {
    id: 's3_q04_risk',
    number: 4,
    code: 'Q04',
    prompt: {
      roman: '4. Agar kisi naye kaam mein nakami ka bhi imkan ho to aap kya chunenge?',
      en: '4. If a new opportunity carries a risk of failure, what would you choose?',
    },
    options: [
      {
        key: 'A',
        roman: 'Mauqa leta hoon, chahe khatra ho',
        en: 'Take the chance, even with risk',
      },
      {
        key: 'B',
        roman: 'Pehle faida aur nuqsan ka jaiza leta hoon',
        en: 'Weigh the pros and cons first',
      },
      {
        key: 'C',
        roman: 'Chhote paimane par aazma kar dekhta hoon',
        en: 'Test it on a small scale first',
      },
    ],
  },
  {
    id: 's3_q05_role',
    number: 5,
    code: 'Q05',
    prompt: {
      roman: '5. Kisi group ya project mein aapka qudrati kirdar kya hota hai?',
      en: '5. What is your natural role in a group or project?',
    },
    options: [
      {
        key: 'A',
        roman: 'Aagay barh kar leadership aur planning karna',
        en: 'Step up to lead and plan ahead',
      },
      {
        key: 'B',
        roman: 'Logon ke saath mil kar apna hissa poora karna',
        en: 'Collaborate and complete my share',
      },
      {
        key: 'C',
        roman: 'Khamoshi se akele kaam karke result dena',
        en: 'Work quietly solo and deliver results',
      },
    ],
  },
  {
    id: 's3_q06_overload',
    number: 6,
    code: 'Q06',
    prompt: {
      roman: '6. Jab ek saath kayi zimmedariyan aa jayein to aap kya karte hain?',
      en: '6. When multiple responsibilities hit at once, how do you handle them?',
    },
    options: [
      {
        key: 'A',
        roman: 'Sab se ahem kaam pehle mukammal karta hoon',
        en: 'Finish the most important task first',
      },
      {
        key: 'B',
        roman: 'Ek waqt mein sirf ek kaam par tawajjoh deta hoon',
        en: 'Focus on just one task at a time',
      },
      {
        key: 'C',
        roman: 'Aasan kaamon se shuruat karke raftar banata hoon',
        en: 'Start with easy tasks to build momentum',
      },
    ],
  },
];

export const SUBMIT_04_QUESTIONS: Submit04SubQuestion[] = [
  {
    id: 's4_q01_exciting_work',
    number: 1,
    code: 'Q01',
    prompt: {
      roman: '1. Aapko kis qisam ka kaam sab se zyada dilchasp lagta hai?',
      en: '1. What type of work feels most exciting to you?',
    },
    options: [
      {
        key: 'A',
        roman: 'Nayi cheezein design karna ya content banana',
        en: 'Designing new things or creating content',
      },
      {
        key: 'B',
        roman: 'Mushkil masail hal karna aur systems samajhna',
        en: 'Solving tough problems and understanding systems',
      },
      {
        key: 'C',
        roman: 'Logon se baat karna, sales ya karobar chalana',
        en: 'Talking to people, sales, or running a business',
      },
    ],
  },
  {
    id: 's4_q02_daily_task',
    number: 1, code: 'Q01',
    prompt: {
      roman: '2. Agar rozana apni pasand ka ek kaam karna ho to kya chunenge?',
      en: '2. If you could do one favorite task every day, what would you pick?',
    },
    options: [
      {
        key: 'A',
        roman: 'Likhna, graphic design ya videos banana',
        en: 'Writing, graphic design, or making videos',
      },
      {
        key: 'B',
        roman: 'Nayi technology, AI ya research seekhna',
        en: 'Learning new technology, AI, or research',
      },
      {
        key: 'C',
        roman: 'Naye logon se milna aur projects/deals chalana',
        en: 'Meeting new people and managing deals/projects',
      },
    ],
  },
  {
    id: 's4_q03_achievement',
    number: 2, code: 'Q02',
    prompt: {
      roman: '3. Kis qisam ki kamyabi aapko sab se zyada khushi aur energy deti hai?',
      en: '3. What kind of achievement gives you the biggest happiness and energy?',
    },
    options: [
      {
        key: 'A',
        roman: 'Meri takhleeq (content/design) ko log pasand karein',
        en: 'When people love my creative content or design',
      },
      {
        key: 'B',
        roman: 'Main kisi mushkil technical masle ka hal nikaloon',
        en: 'When I solve a complex technical problem',
      },
      {
        key: 'C',
        roman: 'Meri wajah se kisi ka karobar barhay ya bara project chale',
        en: 'When I help grow a business or lead a big project',
      },
    ],
  },
  {
    id: 's4_q04_priority',
    number: 4,
    code: 'Q04',
    prompt: {
      roman: '4. Naya field ya skill chunte waqt aapki pehli tarjeeh kya hoti hai?',
      en: '4. What is your top priority when choosing a new field or skill?',
    },
    options: [
      {
        key: 'A',
        roman: 'Jis mein meri qudrati dilchaspi aur creativity ho',
        en: 'One that matches my natural creativity and interest',
      },
      {
        key: 'B',
        roman: 'Jis mein aane wale waqt (AI/Digital) ki bari demand ho',
        en: 'One with high future demand in AI and digital tech',
      },
      {
        key: 'C',
        roman: 'Jis se jaldi aamdani aur apna karobar shuru ho sake',
        en: 'One that brings fast income and business launch',
      },
    ],
  },
  {
    id: 's4_q05_long_run',
    number: 5,
    code: 'Q05',
    prompt: {
      roman: '5. Zindagi bhar ke liye kaunsa buniyadi kaam aapko zyada mutmain karega?',
      en: '5. Which core work role would satisfy you most in the long run?',
    },
    options: [
      {
        key: 'A',
        roman: 'Apna personal brand aur creative content banana',
        en: 'Building my personal brand and creative media',
      },
      {
        key: 'B',
        roman: 'Smart AI systems, websites ya digital tools banana',
        en: 'Building smart AI systems, websites, or digital tools',
      },
      {
        key: 'C',
        roman: 'Apna online business, agency ya team lead karna',
        en: 'Running my online business, agency, or leading a team',
      },
    ],
  },
];

export const SUBMIT_05_QUESTIONS: Submit05SubQuestion[] = [
  {
    id: 's5_q01_three_paths',
    number: 1,
    code: 'Q01',
    kind: 'image',
    prompt: {
      roman:
        '1. Teen Raastay, Ek Intikhab: Zindagi mein aagay barhne ke liye aap kaunsa raasta chunenge?',
      en: '1. Three Paths, One Choice: Which path will you choose to move forward in life?',
    },
    imageOptions: [
      {
        key: 'A',
        imageSrc: '/images/q1-a.jpg',
        hiddenBackendValue: 'A — Mehfooz aur seedha raasta (Safe & Steady Path)',
      },
      {
        key: 'B',
        imageSrc: '/images/q1-b.jpg',
        hiddenBackendValue:
          'B — Tez raftar aur high-reward raasta (Fast & High-Reward Path)',
      },
      {
        key: 'C',
        imageSrc: '/images/q1-c.jpg',
        hiddenBackendValue:
          'C — Kayi raaston ki talash aur creative freedom (Multi-Path Exploration & Freedom)',
      },
    ],
  },
  {
    id: 's5_q02_two_hours',
    number: 1, code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '2. Farz karein aapke paas sirf 2 ghante (120 mins) hain—aap pehle kya mukammal karenge?',
      en: '2. Imagine you only have 2 hours (120 mins)—what will you prioritize first?',
    },
    options: [
      {
        key: 'A',
        roman: 'Pehle aaj ki deadline wala zaroori kaam hal karunga',
        en: "Solve today's urgent deadline task first",
      },
      {
        key: 'B',
        roman: 'Mustaqbil ke naye mauqe par kaam karunga',
        en: 'Work on a new future growth opportunity',
      },
      {
        key: 'C',
        roman: 'Nayi skill seekhne par waqt lagaunga',
        en: 'Invest time in learning a new skill',
      },
    ],
  },
  {
    id: 's5_q03_work_environment',
    number: 2, code: 'Q02',
    kind: 'image',
    prompt: {
      roman:
        '3. Bina zyada soche woh kaam ka mahaul chunein jahan aap khud ko kaam karte dekh sakte hain:',
      en: '3. Without overthinking, pick the work environment where you see yourself thriving:',
    },
    imageOptions: [
      {
        key: 'A',
        imageSrc: '/images/q3-a.jpg',
        hiddenBackendValue: 'A — Tech, AI Agents, Coding & Automation Systems',
      },
      {
        key: 'B',
        imageSrc: '/images/q3-b.jpg',
        hiddenBackendValue:
          'B — Business, Sales, Presentations & Client Deals',
      },
      {
        key: 'C',
        imageSrc: '/images/q3-c.jpg',
        hiddenBackendValue:
          'C — Content Creation, Video Editing & Graphic Design',
      },
    ],
  },
  {
    id: 's5_q04_thirty_days',
    number: 4,
    code: 'Q04',
    kind: 'text',
    prompt: {
      roman:
        '4. Naya kaam shuru kiye 30 din ho gaye lekin abhi result nahi aaya—ab aapka agla qadam kya hoga?',
      en: '4. You started something new 30 days ago with no results yet—what is your next move?',
    },
    options: [
      {
        key: 'A',
        roman: 'Sabar ke saath mazeed waqt aur mehnat dunga',
        en: 'Give more patience, time, and hard work',
      },
      {
        key: 'B',
        roman: 'Apni strategy ka jaiza le kar tareeqa badlunga',
        en: 'Review my strategy and change my approach',
      },
      {
        key: 'C',
        roman: 'Kisi tajurbakar mentor se mashwara lunga',
        en: 'Seek guidance from an experienced mentor',
      },
    ],
  },
  {
    id: 's5_q05_strategy_change',
    number: 5,
    code: 'Q05',
    kind: 'text',
    prompt: {
      roman:
        '5. Aapne apni strategy tabdeel ki, lekin phir bhi masla barqarar hai—ab aap kya karenge?',
      en: '5. You changed your strategy, yet the problem still remains—what will you do now?',
    },
    options: [
      {
        key: 'A',
        roman: 'Naye experiments aazma kar alag rasta nikalunga',
        en: 'Test new bold experiments to find a breakthrough',
      },
      {
        key: 'B',
        roman: 'Masle ki buniyadi wajah (root cause) talash karunga',
        en: 'Dig deep to find and fix the root cause',
      },
      {
        key: 'C',
        roman: 'Kisi partner ke saath mil kar hal nikalunga',
        en: 'Collaborate with someone to solve it together',
      },
    ],
  },
];

export const SUBMIT_06_QUESTIONS: Submit06SubQuestion[] = [
  {
    id: 's6_q01_new_task',
    number: 1,
    code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '1. Farz karein aapko ek aisa naya kaam diya gaya hai jo aapne pehle kabhi nahi kiya—aap sab se pehle kya karenge?',
      en: '1. Suppose you are given a new task you have never done before—what will you do first?',
    },
    options: [
      {
        key: 'A',
        roman: 'Naye ideas sochunga ke isay alag andaaz mein kaise karein',
        en: 'Brainstorm new ideas on how to do it differently',
      },
      {
        key: 'B',
        roman: 'Pehle iske bare mein research aur maloomat jama karunga',
        en: 'Research and gather information about it first',
      },
      {
        key: 'C',
        roman: 'Kisi tajurbakar shakhs se mashwara le kar shuru karunga',
        en: 'Consult someone experienced before starting',
      },
    ],
  },
  {
    id: 's6_q02_logic_series',
    number: 1, code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '2. Apni logic aazmayein—is number series mein agla number kya aana chahiye: 2 — 4 — 8 — 16 — ?',
      en: '2. Test your logic—what number comes next in this sequence: 2 — 4 — 8 — 16 — ?',
    },
    options: [
      {
        key: 'A',
        roman: '24',
        en: '24',
      },
      {
        key: 'B',
        roman: '30',
        en: '30',
      },
      {
        key: 'C',
        roman: '32',
        en: '32',
      },
    ],
  },
  {
    id: 's6_q03_client_pressure',
    number: 2, code: 'Q02',
    kind: 'text',
    prompt: {
      roman:
        "3. Agar ek client aakar kahe ke 'Mujhe aapki service se woh result nahi mila jo chahiye tha'—to aap foran kya karenge?",
      en: "3. If a client says 'I didn't get the expected result from your service'—what will you do first?",
    },
    options: [
      {
        key: 'A',
        roman: 'Pehle uski poori baat sununga aur masle ki asli wajah janchoonga',
        en: 'Listen fully first and investigate the root cause',
      },
      {
        key: 'B',
        roman: 'Foran koi behtar hal ya mutabadil (alternative) pesh karunga',
        en: 'Immediately offer a better solution or alternative',
      },
      {
        key: 'C',
        roman: 'Apni service ki khubiyan aur saboot dikha kar mutmain karunga',
        en: 'Show service strengths and proof to reassure them',
      },
    ],
  },
  {
    id: 's6_q04_talent_visual',
    number: 4,
    code: 'Q04',
    kind: 'image',
    prompt: {
      roman:
        '4. In 3 tasveeron mein se woh salahiyat chunein jo aapki sab se bari taqat hai:',
      en: '4. From these 3 visuals, tap the ability that represents your strongest talent:',
    },
    imageOptions: [
      {
        key: 'A',
        imageSrc: '/images/s6-q4-a.jpg',
        hiddenBackendValue: 'A — Analytical, Data & AI Systems Mastery',
      },
      {
        key: 'B',
        imageSrc: '/images/s6-q4-b.jpg',
        hiddenBackendValue: 'B — Creative Design & Visual Art',
      },
      {
        key: 'C',
        imageSrc: '/images/s6-q4-c.jpg',
        hiddenBackendValue: 'C — Leadership, Speaking & Communication',
      },
    ],
  },
];

export const SUBMIT_07_QUESTIONS: Submit07SubQuestion[] = [
  {
    id: 's7_q01_device',
    number: 1,
    code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '1. Training shuru karne se pehle batayein—is waqt aapke paas kaunsi device maujood hai?',
      en: '1. Before we pick your training roadmap—which device do you currently have?',
    },
    options: [
      {
        key: 'A',
        roman: 'Mere paas Laptop/PC aur Mobile dono maujood hain',
        en: 'I have both a Laptop/PC and a Mobile phone',
      },
      {
        key: 'B',
        roman: 'Mere paas sirf Mobile phone hai (Laptop nahi hai)',
        en: 'I only have a Mobile phone (no Laptop)',
      },
      {
        key: 'C',
        roman: 'Mere paas Laptop/PC hai ya jald arrange kar lunga',
        en: 'I have a Laptop/PC or will arrange one soon',
      },
    ],
  },
  {
    id: 's7_q02_fruits_puzzle',
    number: 1, code: 'Q01',
    kind: 'text',
    puzzleImageSrc: '/images/s7-q2-fruits.jpg',
    prompt: {
      roman:
        '2. Apni nazar ki tezi check karein—is tasveer ko ghaur se dekhein aur batayein is mein kul kitne phal (fruits) maujood hain?',
      en: '2. Test your observation—look closely at this image and count how many fruits are shown:',
    },
    options: [
      {
        key: 'A',
        roman: '2',
        en: '2',
      },
      {
        key: 'B',
        roman: '3',
        en: '3',
      },
      {
        key: 'C',
        roman: '4',
        en: '4',
      },
    ],
  },
  {
    id: 's7_q03_crisis_project',
    number: 2, code: 'Q02',
    kind: 'text',
    prompt: {
      roman:
        '3. Farz karein aapne ek dost ke saath mil kar ek zaroori project shuru kiya, lekin aakhri waqt par woh kaam chhor kar chala gaya—ab aap sab se pehle kya karenge?',
      en: '3. Suppose you started an important project with a friend, and they quit at the last minute—what will you do first?',
    },
    options: [
      {
        key: 'A',
        roman: 'Kaam ko chhotay hisson mein taqseem karke khud shuru karunga',
        en: 'Break the work into small parts and start doing it myself',
      },
      {
        key: 'B',
        roman: 'Pehle dekhunga ke kitna waqt aur kitna kaam baqi hai',
        en: 'First assess how much time and work is remaining',
      },
      {
        key: 'C',
        roman: 'Kisi doosre qabil shakhs se madad le kar mukammal karunga',
        en: 'Get help from another capable person to finish it',
      },
    ],
  },
  {
    id: 's7_q04_shop_value',
    number: 4,
    code: 'Q04',
    kind: 'text',
    prompt: {
      roman:
        '4. Aap ek dukan par jate hain jahan do cheezein hain: ek achhi lekin mehangi, doosri sasti lekin kamzor quality—aap kya faisla karenge?',
      en: '4. You visit a shop with two options: one is high quality but expensive, the other is cheap but low quality—what will you choose?',
    },
    options: [
      {
        key: 'A',
        roman: 'Achhi quality wali cheez lunga, chahe qeemat zyada ho',
        en: 'Buy the high-quality item even if it costs more',
      },
      {
        key: 'B',
        roman: 'Sasti cheez lunga taake paise bach jayein',
        en: 'Buy the cheaper item to save money',
      },
      {
        key: 'C',
        roman: 'Dono ka muwazna (compare) karke darmiyana behtar option dhundunga',
        en: 'Compare both and look for a balanced third option',
      },
    ],
  },
  {
    id: 's7_q05_game_visual',
    number: 5,
    code: 'Q05',
    kind: 'image',
    prompt: {
      roman:
        '5. Tasawwur karein aapko ek naya mobile game khelne ko milta hai—in 3 tasveeron mein se aapki tawajjo sab se pehle kis taraf jayegi?',
      en: '5. Imagine trying a brand-new mobile game—from these 3 visuals, what catches your attention first?',
    },
    imageOptions: [
      {
        key: 'A',
        imageSrc: '/images/s7-q5-a.jpg',
        hiddenBackendValue:
          'A — Game Design, Visual Art & Colors (Creative Eye)',
      },
      {
        key: 'B',
        imageSrc: '/images/s7-q5-b.jpg',
        hiddenBackendValue:
          'B — Winning, Trophy & Top Leaderboard Rank (Competitive Drive)',
      },
      {
        key: 'C',
        imageSrc: '/images/s7-q5-c.jpg',
        hiddenBackendValue:
          'C — Playing Together & Social Connection (Teamwork & People)',
      },
    ],
  },
];

export const SUBMIT_08_QUESTIONS: Submit08SubQuestion[] = [
  {
    id: 's8_q01_work_fit',
    number: 1,
    code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '1. Agar aapko apni pasand ka kaam chunne ka mauqa mile to aap kis qisam ka kaam sab se behtar kar sakte hain?',
      en: '1. If you get to choose your ideal work, what kind of work can you perform best?',
    },
    options: [
      {
        key: 'A',
        roman: 'Computer, AI, aur digital tools ke saath technical kaam',
        en: 'Technical work with computers, AI, and digital tools',
      },
      {
        key: 'B',
        roman: 'Design, video editing, likhai ya creative content banana',
        en: 'Design, video editing, writing, or creating content',
      },
      {
        key: 'C',
        roman: 'Logon se milna, dealing, sales ya karobar chalana',
        en: 'Meeting people, dealing, sales, or running a business',
      },
    ],
  },
  {
    id: 's8_q02_work_environment',
    number: 1, code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '2. Aapke liye kaam karne ka kaunsa mahaul sab se zyada munasib hai?',
      en: '2. Which work environment suits you best?',
    },
    options: [
      {
        key: 'A',
        roman: 'Ghar baith kar online/remote kaam (apni marzi ka waqt)',
        en: 'Working online/remotely from home with flexible hours',
      },
      {
        key: 'B',
        roman: 'Kisi achhi company ya office mein baqaida system ke saath kaam',
        en: 'Working in a structured company or office environment',
      },
      {
        key: 'C',
        roman: 'Apna karobar, agency ya field mein team lead karna',
        en: 'Running my own business, agency, or leading a team in the field',
      },
    ],
  },
  {
    id: 's8_q03_career_path',
    number: 2, code: 'Q02',
    kind: 'text',
    prompt: {
      roman:
        '3. Mustaqbil mein aap kaunsa pesha-warana raasta (career path) ikhtiyar karna chahte hain?',
      en: '3. Which professional path do you want to pursue in the future?',
    },
    options: [
      {
        key: 'A',
        roman: 'Freelancing ya online digital services se kamai karna',
        en: 'Earning through freelancing or online digital services',
      },
      {
        key: 'B',
        roman: 'Kisi mustahkam company mein achhi job aur taraqqi karna',
        en: 'Securing a stable job and growing inside a good company',
      },
      {
        key: 'C',
        roman: 'Apna brand, e-commerce store ya company khari karna',
        en: 'Building my own brand, e-commerce store, or company',
      },
    ],
  },
  {
    id: 's8_q04_daily_time',
    number: 4,
    code: 'Q04',
    kind: 'text',
    prompt: {
      roman:
        '4. Is waqt aap rozana kitna waqt nayi skill seekhne ya career ki tayyari ko de sakte hain?',
      en: '4. How much time can you realistically give daily to learning a skill or building your career?',
    },
    options: [
      {
        key: 'A',
        roman: 'Rozana 1 se 2 ghante (parhai ya job ke saath)',
        en: '1 to 2 hours daily (alongside studies or a job)',
      },
      {
        key: 'B',
        roman: 'Rozana 3 se 4+ ghante (tez raftari se results chahiye)',
        en: '3 to 4+ hours daily (want fast-track results)',
      },
      {
        key: 'C',
        roman: 'Abhi waqt kam hai—sirf weekends ya 1 ghante se kam',
        en: 'Limited time right now—only weekends or under 1 hour daily',
      },
    ],
  },
  {
    id: 's8_q05_primary_hurdle',
    number: 5,
    code: 'Q05',
    kind: 'text',
    prompt: {
      roman:
        '5. Aapke liye nayi skill seekhne ya career mein aagay barhne mein sab se bari rukawat kya hai?',
      en: '5. What is your biggest hurdle in learning a new skill or growing your career?',
    },
    options: [
      {
        key: 'A',
        roman: 'Sahi guidance aur step-by-step roadmap ka na hona',
        en: 'Lack of proper guidance and a step-by-step roadmap',
      },
      {
        key: 'B',
        roman: 'Mali wasail (budget) ya waqt ki kami',
        en: 'Lack of financial resources (budget) or time',
      },
      {
        key: 'C',
        roman: 'English, technology ya khud-aitmadi (confidence) ki kami',
        en: 'Lack of English, tech familiarity, or self-confidence',
      },
    ],
  },
];

export const SUBMIT_09_QUESTIONS: Submit09SubQuestion[] = [
  {
    id: 's9_q01_practical_work',
    number: 1,
    code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '1. Ab tak aapne apni zindagi mein kaunsa amli (practical) kaam khud kiya hai?',
      en: '1. Which practical work have you actually done with your own hands so far?',
    },
    options: [
      {
        key: 'A',
        roman: 'Computer, design, video editing ya social media page chalaya hai',
        en: 'Worked on computers, design, video editing, or managed a social page',
      },
      {
        key: 'B',
        roman: 'Logon ko parhaya, team sambhali ya koi cheez/service farokht ki hai',
        en: 'Taught people, managed a team, or sold a product/service',
      },
      {
        key: 'C',
        roman: 'Abhi koi khaas amli tajurba nahi—main bilkul zero se shuru kar raha hoon',
        en: 'No major practical experience yet—starting completely from scratch',
      },
    ],
  },
  {
    id: 's9_q02_work_proof',
    number: 1, code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '2. Kya aapke paas apne kisi kaam ka saboot (sample, design, video, certificate ya page) maujood hai?',
      en: '2. Do you currently have any proof of your work (sample, design, video, certificate, or page)?',
    },
    options: [
      {
        key: 'A',
        roman: 'Haan, mere paas apna banaya hua sample, page ya certificate maujood hai',
        en: 'Yes, I have my own created sample, page, or certificate',
      },
      {
        key: 'B',
        roman: 'Thora bohot kaam kiya hai lekin abhi save ya organize nahi kiya',
        en: "Done a little work, but haven't saved or organized it yet",
      },
      {
        key: 'C',
        roman: 'Abhi nahi—main apna pehla portfolio project ab banaunga',
        en: 'Not yet—I will build my very first portfolio project now',
      },
    ],
  },
  {
    id: 's9_q03_six_month_skill',
    number: 2, code: 'Q02',
    kind: 'text',
    prompt: {
      roman:
        '3. Agle 6 maah mein aap kaunsi amli maharat (skill) seekh kar us se kamai shuru karna chahenge?',
      en: '3. Which practical skill do you want to master and start earning from in the next 6 months?',
    },
    options: [
      {
        key: 'A',
        roman: 'AI Agents, Automation aur smart digital tools ka istemal',
        en: 'AI Agents, Automation, and smart digital tools',
      },
      {
        key: 'B',
        roman: 'Graphic Design, Video Editing aur Social Media Content Creation',
        en: 'Graphic Design, Video Editing, and Social Media Content Creation',
      },
      {
        key: 'C',
        roman: 'Digital Marketing (Meta/TikTok Ads), Sales ya E-commerce store chalana',
        en: 'Digital Marketing (Meta/TikTok Ads), Sales, or running an E-commerce store',
      },
    ],
  },
  {
    id: 's9_q04_proud_achievement',
    number: 4,
    code: 'Q04',
    kind: 'open',
    prompt: {
      roman:
        '4. Apni zindagi ka koi ek aisa kaam ya kamyabi batayein jis par aapko fakhr ho—bas 1–2 line mein likhein ya voice note bhej dein:',
      en: '4. Share one achievement or task in your life that you feel proud of—just write 1–2 lines or send a voice note:',
    },
    placeholder: {
      roman: '1–2 line mein apni kamyabi likhein ya Mic se bolein...',
      en: 'Write 1–2 lines about your achievement or tap the Mic...',
    },
  },
];

export const SUBMIT_10_QUESTIONS: Submit10SubQuestion[] = [
  {
    id: 's10_q01_decision_freedom',
    number: 1,
    code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '1. Jab aap apne career ya kisi naye kaam ka bara faisla lete hain to aapko kitni azaadi aur ghar walon ki kitni razamandi hasil hoti hai?',
      en: '1. When making a major career or work decision, how much freedom and family support do you have?',
    },
    options: [
      {
        key: 'A',
        roman: 'Mujhe mukammal azaadi hai—main apne faislay khud kar sakta hoon',
        en: 'I have complete freedom—I can make my own decisions',
      },
      {
        key: 'B',
        roman: 'Walidain ya ghar walon ki razamandi aur mashwara sab se zaroori hai',
        en: "Parents' or family's approval and advice are most important",
      },
      {
        key: 'C',
        roman: 'Khwahish to hai lekin ghar ki zimmedariyon aur halaat ka dabao zyada hai',
        en: 'I have the desire, but family responsibilities and circumstances create heavy pressure',
      },
    ],
  },
  {
    id: 's10_q02_financial_reality',
    number: 1, code: 'Q01',
    kind: 'text',
    prompt: {
      roman:
        '2. Aapki maujooda mali soorat-e-haal (financial reality) kya kehti hai?',
      en: '2. What does your current financial reality look like?',
    },
    options: [
      {
        key: 'A',
        roman: 'Main apni skill aur tools par munasib sarmaya (invest) kar sakta hoon',
        en: 'I can reasonably invest in my skills and tools',
      },
      {
        key: 'B',
        roman: 'Budget mehdood hai—mujhe kam kharch ya free tools wala raasta chahiye',
        en: 'My budget is limited—I need a low-cost or free-tools path',
      },
      {
        key: 'C',
        roman: 'Mujhe fori aamdani (immediate income) ki zaroorat hai taake ghar ka sahara ban sakoon',
        en: 'I need immediate income so I can financially support my family',
      },
    ],
  },
  {
    id: 's10_q03_location_preference',
    number: 2, code: 'Q02',
    kind: 'text',
    prompt: {
      roman:
        '3. Mustaqbil mein aap kahan reh kar kaam ya apna career banana chahte hain?',
      en: '3. Where do you want to live and build your career in the future?',
    },
    options: [
      {
        key: 'A',
        roman: 'Apne hi shehar ya ghar se online/remote kaam karke kamana chahta hoon',
        en: 'Work online/remotely from my own city or home',
      },
      {
        key: 'B',
        roman: 'Pakistan ke kisi bare shehar (Islamabad, Lahore, Karachi waghera) mein aagay barhna chahta hoon',
        en: 'Move forward in a major city in Pakistan (Islamabad, Lahore, Karachi, etc.)',
      },
      {
        key: 'C',
        roman: 'Bairoon-e-mulk (abroad) ja kar ya international clients ke saath global career banana chahta hoon',
        en: 'Go abroad or build a global career working with international clients',
      },
    ],
  },
  {
    id: 's10_q04_priority_values',
    number: 4,
    code: 'Q04',
    kind: 'text',
    prompt: {
      roman:
        '4. Is waqt aapki zindagi ki sab se bari tarjeeh (priority) aur woh cheez kya hai jis par aap compromise nahi kar sakte?',
      en: '4. What is your #1 life priority right now and the one value you cannot compromise on?',
    },
    options: [
      {
        key: 'A',
        roman: 'Jald az jald aamdani shuru karna aur apne khandan ko mali tahaffuz dena',
        en: 'Start earning as soon as possible and give financial security to my family',
      },
      {
        key: 'B',
        roman: 'Apni parhai mukammal karna aur ek mazboot, ba-izzat pehchan banana',
        en: 'Complete my education and build a strong, respected identity',
      },
      {
        key: 'C',
        roman: 'Apni azaadi, zehni sukoon aur apni pasand ki zindagi jeena',
        en: 'Protect my freedom, mental peace, and live life on my own terms',
      },
    ],
  },
  {
    id: 's10_q05_pressure_response',
    number: 5,
    code: 'Q05',
    kind: 'text',
    prompt: {
      roman:
        '5. Jab zindagi ya kaam mein sakht dabao (stress/pressure) aata hai to aap aam taur par kya karte hain?',
      en: '5. When heavy stress or pressure hits in life or work, how do you usually respond?',
    },
    options: [
      {
        key: 'A',
        roman: 'Thande dimagh se khud masle ka hal nikalne mein lag jata hoon',
        en: 'Stay calm and focus on solving the problem myself',
      },
      {
        key: 'B',
        roman: 'Kisi qabil-e-aitmad dost, ustad ya ghar wale se mashwara karta hoon',
        en: 'Consult a trusted friend, mentor, or family member',
      },
      {
        key: 'C',
        roman: 'Dabao mein aksar ruk jata hoon—mujhe step-by-step guidance ki zaroorat hoti hai',
        en: 'Often freeze under pressure—I need clear step-by-step guidance',
      },
    ],
  },
  {
    id: 's10_q06_real_life_truth',
    number: 6,
    code: 'Q06',
    kind: 'open',
    prompt: {
      roman:
        "6. Aakhri sawal: Apni zindagi ki koi ek aisi haqeeqat ya majboori batayein jo hum abhi tak nahi jaan sakay aur jo aapke faislon par asar dalti hai (bas 1–2 line likhein ya voice note bhej dein — ya 'Koi khaas nahi' likh dein):",
      en: "6. Final question: Share one real-life truth or constraint we haven't learned yet that affects your future decisions (write 1–2 lines, send a voice note, or type 'None'):",
    },
    placeholder: {
      roman: "Apni haqeeqat likhein ya 'Koi khaas nahi' likhein (ya Mic dabayein)...",
      en: "Write 1–2 lines, type 'None', or tap the Mic...",
    },
  },
];

export const INTERVIEW_QUESTIONS: QuestionDefinition[] = [
  {
    id: 'nameAndAge',
    number: 1,
    phase: 'free',
    label: { roman: 'Naam & Umar', en: 'Name & Age' },
    prompt: {
      roman: SUBMIT_01_QUESTIONS[0].prompt.roman,
      en: SUBMIT_01_QUESTIONS[0].prompt.en,
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'city',
    number: 2,
    phase: 'free',
    label: { roman: 'Shehar (City)', en: 'City' },
    prompt: {
      roman:
        'Aap is waqt Pakistan ke kis shehar mein rehte hain? Dil khol kar batayein—chota shehar ho ya bara, har jagah se ghar baithe aur onsite dono tarah ke rastay khul sakte hain.',
      en: 'Which city or town in Pakistan do you call home right now? Whether you are in a major city or a smaller town, we will uncover both local and remote opportunities tailored for you.',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'education',
    number: 3,
    phase: 'free',
    label: { roman: 'Taleem (Education)', en: 'Education' },
    prompt: {
      roman:
        'Ab mujhe apni current education ke bare mein batayein—chahe Matric ho, Inter, University ya koi diploma. Yaad rakhein, degree se zyada aapki lagan aur sahi skill matter karti hai.',
      en: 'Tell me about your current education level—Matric, Inter, University, or a diploma. Remember, there is zero judgment here; practical skills and consistency matter far more than any title.',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'device',
    number: 4,
    phase: 'free',
    label: { roman: 'Device Access', en: 'Device Access' },
    prompt: {
      roman:
        'Yeh ek bohat ahem baat hai taake main aapko koi aisi cheez na suggest karun jo aapke paas maujood hi na ho: Aapke paas seekhne ke liye kaunsi device hai—Mobile ya Laptop?',
      en: 'I want to make sure every step I suggest fits your real life right now: what device do you currently have to learn and work on—only a smartphone or a laptop/PC?',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'dailyHours',
    number: 5,
    phase: 'deep',
    label: { roman: 'Rozana Waqt', en: 'Daily Study Time' },
    prompt: {
      roman:
        'Main bohat khush hoon ke aapne apne career par invest karne ka faisla kiya! Apne dil par bojh liye baghair sach batayein—parhai, ghar ya job ke baad rozana kitne ghante aap sukoon se apni skill ko de sakte hain?',
      en: 'I am so proud of you for taking this step for yourself! Be completely honest about your daily routine—after college, family, or work, how many focused hours can you realistically give each day?',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'experience',
    number: 6,
    phase: 'deep',
    label: { roman: 'Pehla Tajurba', en: 'Prior Experience' },
    prompt: {
      roman:
        'Kya aapne pehle kabhi kisi digital skill ko try kiya hai, ya aap bilkul zero se start kar rahe hain? Agar zero se bhi shuru kar rahe hain toh bilkul ghabrayein nahi—har expert kabhi beginner hi tha.',
      en: 'Have you ever tried any digital skill before, or are you starting completely fresh from day one? Even if you are at absolute zero, please do not worry—every master started right where you are.',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'interest',
    number: 7,
    phase: 'deep',
    label: { roman: 'Dilchaspi (Interest)', en: 'Work Style Interest' },
    prompt: {
      roman:
        'Dil ki baat batayein—kis tarah ka kaam karte hue aapko waqt guzarne ka ehsaas nahi hota ya zyada maza aata hai? Jab kaam pasand ka ho toh kamyabi double speed se milti hai.',
      en: 'From the heart—which kind of creative or technical work genuinely excites you? When your daily work matches your natural personality, earning stops feeling like a burden.',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'englishLevel',
    number: 8,
    phase: 'deep',
    label: { roman: 'English Comfort', en: 'English Comfort' },
    prompt: {
      roman:
        'English ke hawale se dil mein koi jhijhak na rakhein—aap English samajhne aur likhne mein kitne comfortable hain? (Waise Smart Learning ke tamam A-to-Z courses aasan Urdu + English mein hain!).',
      en: 'Be totally candid—how comfortable do you feel reading and writing in English? (Never worry if it is basic—Smart Learning A-to-Z courses teach everything gently in Urdu + English).',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'careerGoal',
    number: 9,
    phase: 'deep',
    label: { roman: 'Asal Maqsad', en: 'Primary Goal' },
    prompt: {
      roman:
        'Apni aankhon ke samne agle 6 mahine dekhein—aap apne aur apni family ke liye kis tarah ki earning aur stability dekhna chahte hain?',
      en: 'Picture your life 6 months from today—what kind of financial independence and career path would bring you and your family the greatest peace of mind?',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
  {
    id: 'biggestFear',
    number: 10,
    phase: 'deep',
    label: { roman: 'Sabse Bari Uljhan', en: 'Biggest Challenge' },
    prompt: {
      roman:
        'Aakhri aur sab se dil ke kareeb sawal: Is waqt aapke dil mein sab se bara dar, pressure ya uljhan kya hai? Mujhe apni friend samajh kar khul kar batayein taake main aapke roadmap mein uska pakka hal likh sakun.',
      en: 'One final heart-to-heart question: what is the biggest fear, family pressure, or worry weighing on your mind right now? Share it openly with me so I can directly solve it inside your blueprint.',
    },
    chips: [],
    placeholder: CAREER_VOICE_OR_TYPE_PLACEHOLDER,
  },
];

export const DEFAULT_DEMO_ANSWERS: StudentAnswers = {
  nameAndAge: 'Zainab Tariq, 21 Years',
  city: 'Lahore',
  education: 'Bachelors / University',
  device: 'Laptop / PC Hai ðŸ’»',
  dailyHours: '3–4 Hours Daily',
  experience: 'Thora Bohat Canva / Office',
  interest: 'AI, Tech & Coding ðŸ¤–',
  englishLevel: 'Samajh Leta Hoon (Intermediate)',
  careerGoal: 'Ghar Baith Kar Dollar Freelancing',
  biggestFear: 'Samajh Nahi Aata Kahan Se Shuru Karun',
};

const INTRO_FILLER_WORDS = new Set([
  'mera',
  'naam',
  'name',
  'my',
  'is',
  'i',
  'am',
  'im',
  'main',
  'me',
  'assalam',
  'o',
  'alaikum',
  'salam',
  'hello',
  'hi',
  'hey',
  'haan',
  'ji',
]);

export function extractFirstName(nameAndAge?: string): string {
  if (!nameAndAge) return 'Dost';
  const cleaned = nameAndAge.split(',')[0].trim();
  const tokens = cleaned
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z]/g, ''))
    .filter(Boolean);
  const candidate = tokens.find((t) => !INTRO_FILLER_WORDS.has(t.toLowerCase()));
  if (candidate) return candidate;
  const fallback = tokens[0];
  return fallback || 'Dost';
}

export function generateUniqueVoucherCode(existingCodes?: Set<string>): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 40; attempt++) {
    let part = '';
    for (let i = 0; i < 4; i++) {
      part += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    const digits = String(Math.floor(100 + Math.random() * 900));
    const candidate = `SV-VIP-${part}-${digits}`;
    if (!existingCodes || !existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `SV-VIP-SV${Date.now().toString(36).toUpperCase().slice(-2)}-${Math.floor(100 + Math.random() * 900)}`;
}

export function generateVoucherCode(_nameAndAge?: string): string {
  return generateUniqueVoucherCode();
}

export function buildEmpatheticFollowUp(
  prevQIndex: number,
  userAnswer: string,
  _updatedAnswers: StudentAnswers,
  nextPrompt: string,
  lang: Language
): string {
  const ans = userAnswer.trim();
  const lower = ans.toLowerCase();

  let ack = '';

  if (prevQIndex === 0) {
    ack =
      lang === 'roman'
        ? 'Bohat shukriya! Aaj se aapke career ki fikr meri zimmedari hai—aap bas relax rahein.'
        : "Thank you for sharing! From this moment on, you don't have to carry this career stress alone.";
  } else if (prevQIndex === 1) {
    ack =
      lang === 'roman'
        ? 'Zabardast! Aapka Submit 02: Education & Learning DNA 100% mukammal ho chuka hai. Ab chalte hain Submit 03: Personality & Behaviour ki taraf:'
        : "Zabardast! Your Submit 02: Education & Learning DNA is 100% complete. Now let's move to Submit 03: Personality & Behaviour:";
  } else if (prevQIndex === 2) {
    ack =
      lang === 'roman'
        ? 'Kamaal Yaar! Aapka Submit 03: Personality & Behaviour 100% mukammal ho chuka hai. Ab chalte hain Submit 04: Natural Interests ki taraf:'
        : "Kamaal Yaar! Your Submit 03: Personality & Behaviour is 100% complete. Now let's move to Submit 04: Natural Interests:";
  } else if (prevQIndex === 3) {
    ack =
      lang === 'roman'
        ? 'Bohot Khoob! Aapka Submit 04: Natural Interests 100% mukammal ho chuka hai. Ab chalte hain Submit 05: Interactive Visual Games ki taraf:'
        : "Bohot Khoob! Your Submit 04: Natural Interests is 100% complete. Now let's move to Submit 05: Interactive Visual Games:";
  } else if (prevQIndex === 4) {
    ack =
      lang === 'roman'
        ? 'Fantastic! Aapka Submit 05: Interactive Visual Games 100% mukammal ho chuka hai. Ab chalte hain Submit 06: Skill Aptitude & Creative Lab ki taraf:'
        : "Fantastic! Your Submit 05: Interactive Visual Games is 100% complete. Now let's move to Submit 06: Skill Aptitude & Creative Lab:";
  } else if (prevQIndex === 5) {
    ack =
      lang === 'roman'
        ? lower.includes('zero')
          ? 'Bilkul fikr na karein! Zero se shuru karne ka sab se bara faida yeh hota hai ke aap bina kisi ghalat aadat ke bilkul sahi buniyad se seekhte hain.'
          : `That's Great! Aapke paas "${ans}" ka jo base hai, woh aapki learning speed ko aur tez kar dega.`
        : lower.includes('zero')
        ? "Please don't worry at all! Starting fresh is actually a superpower because we build your foundation cleanly from day one."
        : `Love that! Having "${ans}" under your belt already gives you a wonderful head start.`;
  } else if (prevQIndex === 6) {
    ack =
      lang === 'roman'
        ? `"${ans}" — aapki natural dilchaspi bilkul clear ho gayi! Jab kaam dil se pasand ho toh mushkil waqt mein bhi insan haar nahi manta.`
        : `"${ans}" is such an exciting fit for you! When your path aligns with what naturally sparks your curiosity, staying consistent feels effortless.`;
  } else if (prevQIndex === 7) {
    ack =
      lang === 'roman'
        ? `Bilkul sahi! "${ans}" ke sath aap aaram se Smart Learning ke Urdu + English classes mein aage barh sakte hain—koi language barrier aapko nahi rokega.`
        : `Thank you for being honest! With "${ans}", Smart Learning's clear bilingual Urdu + English approach will make every lesson click smoothly.`;
  } else if (prevQIndex === 8) {
    ack =
      lang === 'roman'
        ? `Aapka yeh khwab — "${ans}" — dil ko chhoo gaya. Allah aapko is maqsad mein zaroor kamyab karega, aur hum usay haqeeqat banayenge.`
        : `That goal — "${ans}" — is deeply inspiring. Let's turn that dream into a step-by-step reality you and your family can celebrate.`;
  }

  return ack ? `${ack}\n\n${nextPrompt}` : nextPrompt;
}

function buildFearResponse(
  fear?: string,
  lang: Language = 'roman',
  answers?: StudentAnswers
): string {
  const c27 = answers?.career_answers_27;
  const q25Text = c27?.Q25?.textResponse || c27?.Q25?.selectedOption || '';
  const lower = `${fear || ''} ${q25Text}`.toLowerCase();
  const s10Fin = answers?.submit10Details?.s10_q02_financial_reality?.selectedKey;
  const q21Opt = c27?.Q21?.selectedOption;
  const immediateIncomeNeeded = s10Fin === 'C' || q21Opt === 'A';
  const tightBudget = s10Fin === 'B' || q21Opt === 'B';

  const s10Decision = answers?.submit10Details?.s10_q01_decision_freedom?.selectedKey;
  const q04Opt = c27?.Q04?.selectedOption;
  const q25Opt = c27?.Q25?.selectedOption;
  const s10Pressure = answers?.submit10Details?.s10_q05_pressure_response?.selectedKey;
  const q14Opt = c27?.Q14?.selectedOption;
  const realTruth = (
    c27?.Q27?.textResponse ||
    answers?.realLifeConstraint ||
    ''
  ).trim();
  const truthNote =
    realTruth &&
    !/^(koi khaas nahi|none|nothing|n\/a|na|no)$/i.test(realTruth)
      ? lang === 'roman'
        ? ` Saath hi aapki zati haqeeqat ("${realTruth.slice(0, 90)}") ko mad-e-nazar rakh kar zero-pressure milestones set kiye gaye hain.`
        : ` Your real-life constraint ("${realTruth.slice(0, 90)}") is also factored directly into realistic weekly milestones.`
      : '';

  const financeSuffix = immediateIncomeNeeded
    ? lang === 'roman'
      ? ' Mali zaroorat (fori aamdani) ki wajah se fast-cash outreach aur zero-investment tools ko pehle rakha gaya hai.'
      : ' Because immediate income matters right now, zero-cost tools and fast starter outreach are prioritized first.'
    : tightBudget
    ? lang === 'roman'
      ? ' Limited budget aur 6-12 maah ke focus window ke mutabiq 100% free tools aur low-cost high-skill workflows select kiye gaye hain.'
      : ' Aligned with your budget and learning window, 100% free tools and high-skill workflows are prioritized.'
    : '';

  const guidanceSuffix =
    s10Pressure === 'C' || q14Opt === 'C' || q25Opt === 'C'
      ? lang === 'roman'
        ? ' Dabao ya uljhan mein rukaawat se bachne ke liye har hafta chote step-by-step action checklist mein tarteeb diya gaya hai.'
        : ' To prevent overwhelm or confusion, every week is broken down into calm step-by-step checklists.'
      : '';

  if (lower.includes('jaldi') || lower.includes('income') || immediateIncomeNeeded) {
    return (
      (lang === 'roman'
        ? 'Aapki jaldi earning ki zaroorat ko dekhte hue roadmap mein Week 6 se hi paid micro-projects aur local outreach shamil ki gayi hai.'
        : 'Because you prioritized faster income, Week 6 onward focuses on paid starter gigs and local client outreach.') +
      financeSuffix +
      truthNote
    );
  }
  if (lower.includes('ai ki wajah') || lower.includes('job khatam')) {
    return (
      (lang === 'roman'
        ? 'AI jobs khatam nahi kar raha, balkay un logon ko replace kar raha hai jo AI tools use nahi karte. Yeh track aapko AI-powered specialist banata hai.'
        : 'AI replaces manual repetition, not AI-enabled specialists. This track trains you to operate the tools employers pay a premium for.') +
      financeSuffix +
      truthNote
    );
  }
  if (
    lower.includes('parents') ||
    lower.includes('ghar') ||
    s10Decision === 'B' ||
    s10Decision === 'C' ||
    q04Opt === 'B' ||
    q04Opt === 'C' ||
    q25Opt === 'B'
  ) {
    return (
      (lang === 'roman'
        ? 'Ghar walon ki razamandi aur bharosa jeetne ke liye dashboard ke aakhir mein formal "Parents Convincer Brief" tayar kar diya gaya hai.'
        : 'To earn family confidence and clear approval, your dashboard includes a dedicated formal Parents Convincer Brief ready to print or share.') +
      guidanceSuffix +
      truthNote
    );
  }
  return (
    (lang === 'roman'
      ? 'Shuru kahan se karna hai — iska mukammal hal yeh 4-phase checklist hai jahan har hafta Smart Learning ke exact module se jura hai.'
      : 'To eliminate starting paralysis, every week in this blueprint maps to one exact Smart Learning module and deliverable.') +
    financeSuffix +
    guidanceSuffix +
    truthNote
  );
}

function createCourseSet(
  level2Title: string,
  level2Subtitle: string,
  level2Topics: string[],
  level3Title: string,
  level3Subtitle: string
): CareerTrack['courses'] {
  return [
    {
      id: 'sl-level-1',
      levelBadge: 'Level 1 Â· Basic Foundation',
      title: 'Smart Learning: Digital & AI Foundations',
      subtitle: 'Zero se digital literacy, AI productivity prompts aur professional workflow mastery.',
      classesCount: 18,
      duration: '3 Weeks',
      languageNote: 'Urdu + English Â· Certificate Included',
      originalPricePkr: 3500,
      voucherPricePkr: 2500,
      highlights: [
        'Complete beginner-friendly Urdu + English video lessons',
        'AI workflow tools & daily productivity systems',
        'Verified Smart Learning Foundation Certificate',
      ],
      syllabusModules: [
        {
          moduleNumber: 'Module 01',
          title: 'Digital Workspace & Professional Setup',
          topics: ['Cloud workspace organization', 'Professional email & portfolio hygiene', 'Client communication etiquette'],
        },
        {
          moduleNumber: 'Module 02',
          title: 'Applied AI Tools for 3x Speed',
          topics: ['Prompt engineering in Urdu & English', 'Research & content structuring with AI', 'Quality assurance checklists'],
        },
      ],
    },
    {
      id: 'sl-level-2',
      levelBadge: 'Level 2 Â· Core Skill Mastery',
      title: `Smart Learning: ${level2Title}`,
      subtitle: level2Subtitle,
      classesCount: 42,
      duration: '8 Weeks',
      languageNote: 'Urdu + English Â· Live Projects Â· Anti-Skip Verified',
      originalPricePkr: 5500,
      voucherPricePkr: 4500,
      highlights: [
        '42 step-by-step classes from core mechanics to advanced builds',
        '3 real portfolio case studies verified by Smart Learning mentors',
        'Anti-skip practical assignments & verified completion badge',
      ],
      syllabusModules: [
        {
          moduleNumber: 'Module 01',
          title: 'Core Architecture & Tooling',
          topics: level2Topics.slice(0, 3),
        },
        {
          moduleNumber: 'Module 02',
          title: 'Commercial Capstone Execution',
          topics: level2Topics.slice(3, 6).length ? level2Topics.slice(3, 6) : ['Live client simulation project', 'Portfolio packaging', 'Mentor code/work audit'],
        },
      ],
    },
    {
      id: 'sl-level-3',
      levelBadge: 'Level 3 Â· Advance Earning & Clients',
      title: `Smart Learning: ${level3Title}`,
      subtitle: level3Subtitle,
      classesCount: 24,
      duration: '4 Weeks',
      languageNote: 'Urdu + English Â· Scripts & Funnels Â· Certificate',
      originalPricePkr: 4500,
      voucherPricePkr: 3500,
      highlights: [
        'Upwork, Fiverr & LinkedIn profile optimization blueprints',
        'Proven cold outreach scripts for Pakistani & international clients',
        'Pricing, retainers, Payoneer/Raast payment setup & interview prep',
      ],
      syllabusModules: [
        {
          moduleNumber: 'Module 01',
          title: 'Global Profile & Proposal Engineering',
          topics: ['High-converting Upwork & Contra profiles', 'Fiverr gig SEO & thumbnail psychology', 'Winning first 3 five-star reviews'],
        },
        {
          moduleNumber: 'Module 02',
          title: 'Direct Outreach & Local Agency Placement',
          topics: ['Pakistani tech/agency interview playbook', 'Retainer pricing in USD & PKR', 'Long-term client retention scripts'],
        },
      ],
    },
  ];
}

function getMobileTracks(answers: StudentAnswers, lang: Language): CareerTrack[] {
  const fearResp = buildFearResponse(answers.biggestFear, lang, answers);
  return [
    {
      id: 'mobile-content-growth',
      rankLabel: '#1 Best Match',
      matchPercent: 96,
      title: 'Mobile Content Creation, Short-Form Video & Social Media Growth',
      tagline:
        'Sirf smartphone se viral Reels/TikTok hooks, CapCut Pro mobile edits aur business page growth manage karein — aur pehle PKR 35k–60k kama kar laptop lein.',
      deviceCallout:
        '100% Mobile-Executable: Aapke paas sirf mobile hone ki wajah se is track ko #1 choose kiya gaya hai taake bina laptop wait kiye earning shuru ho.',
      fearResponse: fearResp,
      meters: {
        earningSpeed: 94,
        deviceCompatibility: 100,
        remoteDollarPotential: 86,
        pkJobDemand: 92,
      },
      salaryProjection: [
        {
          period: 'Month 1–2',
          stageTitle: 'Foundation & 3 Sample Brand Reels',
          localPkr: 'PKR 0 – 15,000',
          remoteUsd: '$0 – $50',
          remotePkrApprox: 'Starter Gigs',
          milestoneNote: 'Smart Learning Mobile Studio labs complete karein aur 3 demo pages banayein.',
        },
        {
          period: 'Month 3–4',
          stageTitle: 'First Local Brands / Freelance Retainers',
          localPkr: 'PKR 35,000 – 55,000/mo',
          remoteUsd: '$150 – $300/mo',
          remotePkrApprox: 'â‰ˆ PKR 42,000 – 84,000',
          milestoneNote: 'Laptop fund target complete! 2–3 Pakistani boutiques ya coaches ke accounts handle karein.',
        },
        {
          period: 'Month 6+',
          stageTitle: 'Pro Content Strategist & Agency / Remote',
          localPkr: 'PKR 75,000 – 130,000/mo',
          remoteUsd: '$450 – $1,000+/mo',
          remotePkrApprox: 'â‰ˆ PKR 126,000 – 280,000+',
          milestoneNote: 'Laptop upgrade ke sath monthly retainer clients aur team management.',
        },
      ],
      roadmapPhases: [
        {
          id: 'm1',
          phaseLabel: 'Month 1',
          title: 'Core Foundations & Visual Storytelling',
          objective: 'Smartphone camera settings, lighting hacks aur viral 3-second hook writing seekhein.',
          tasks: [
            { id: 'mc-1', weekLabel: 'Week 1', title: 'Mobile Camera, Audio & Natural Lighting Setup', smartLearningModule: 'Smart Learning Level 1 Â· Mod 01', deliverable: '2 clean talking-head test clips' },
            { id: 'mc-2', weekLabel: 'Week 2', title: 'Short-Form Hook Psychology (Urdu & English)', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: '15 viral hook scripts document' },
            { id: 'mc-3', weekLabel: 'Week 3', title: 'Mobile Timeline Editing, Pacing & Captions', smartLearningModule: 'Smart Learning Level 2 Â· Mod 02', deliverable: '3 edited 45-sec commercial reels' },
            { id: 'mc-4', weekLabel: 'Week 4', title: 'Content Calendar & Instagram/TikTok Algorithm', smartLearningModule: 'Smart Learning Level 2 Â· Mod 03', deliverable: '30-day sample brand calendar' },
          ],
        },
        {
          id: 'm2',
          phaseLabel: 'Month 2',
          title: 'Practical Tools & Live Brand Portfolio',
          objective: '3 Pakistani businesses (clothing, restaurant, real estate) ke liye spec portfolio reels banayein.',
          tasks: [
            { id: 'mc-5', weekLabel: 'Week 5', title: 'Canva Mobile Carousel & Cover Architecture', smartLearningModule: 'Smart Learning Level 2 Â· Mod 04', deliverable: '5 branded carousel templates' },
            { id: 'mc-6', weekLabel: 'Week 6', title: 'Spec Portfolio Case Study #1 (E-Commerce Brand)', smartLearningModule: 'Smart Learning Level 2 Â· Lab 01', deliverable: 'Complete 4-reel brand revamp' },
            { id: 'mc-7', weekLabel: 'Week 7', title: 'Spec Portfolio Case Study #2 (Coach / Education)', smartLearningModule: 'Smart Learning Level 2 Â· Lab 02', deliverable: '4 educational authority clips' },
            { id: 'mc-8', weekLabel: 'Week 8', title: 'Mobile Portfolio Linktree / Notion Showcase', smartLearningModule: 'Smart Learning Level 2 Â· Capstone', deliverable: 'Live shareable portfolio link' },
          ],
        },
        {
          id: 'm3',
          phaseLabel: 'Month 3',
          title: 'Portfolio & Client Hunting (Laptop Fund Milestone)',
          objective: 'Local businesses aur Fiverr/Upwork se pehle 2 retainer clients close karein.',
          tasks: [
            { id: 'mc-9', weekLabel: 'Week 9', title: 'Fiverr & Upwork Mobile Video Editor Profile Setup', smartLearningModule: 'Smart Learning Level 3 Â· Mod 01', deliverable: '3 optimized service gigs' },
            { id: 'mc-10', weekLabel: 'Week 10', title: 'Instagram DM & WhatsApp Pitching to Local Brands', smartLearningModule: 'Smart Learning Level 3 Â· Mod 02', deliverable: '50 tailored brand audits sent' },
            { id: 'mc-11', weekLabel: 'Week 11', title: 'Closing Your First PKR 20,000–35,000 Retainer', smartLearningModule: 'Smart Learning Level 3 Â· Mod 03', deliverable: 'First signed monthly client' },
            { id: 'mc-12', weekLabel: 'Week 12', title: 'Delivering Weekly Analytics & Retention Reports', smartLearningModule: 'Smart Learning Level 3 Â· Mod 04', deliverable: 'Month-end growth report' },
          ],
        },
        {
          id: 'm4',
          phaseLabel: 'Months 4–6',
          title: 'Scaling Income & Laptop Upgrade',
          objective: 'PKR 60k+ monthly savings se laptop le kar high-ticket international retainers par scale karein.',
          tasks: [
            { id: 'mc-13', weekLabel: 'Month 4', title: 'Stacking 3 Concurrent Monthly Retainers', smartLearningModule: 'Smart Learning Level 3 Â· Scale Lab', deliverable: 'PKR 55,000+ monthly baseline' },
            { id: 'mc-14', weekLabel: 'Month 5', title: 'Upgrading to Laptop & Batch Content Workflows', smartLearningModule: 'Smart Learning Growth Track', deliverable: '2x faster production speed' },
            { id: 'mc-15', weekLabel: 'Month 6', title: 'Transitioning into International $400–$800 Retainers', smartLearningModule: 'Smart Learning Agency Track', deliverable: 'USD global retainer client' },
          ],
        },
      ],
      courses: createCourseSet(
        'Mobile Content & Social Growth A-to-Z Bootcamp',
        'Smartphone se high-retention reels, brand storytelling aur social media growth systems seekhein.',
        [
          'Mobile framing, sound & hook scripting',
          'High-retention mobile editing & kinetic captions',
          'Instagram & TikTok organic growth loops',
          'Canva mobile carousel design systems',
          'Local business content audits',
          'Client retainer deliverables & reporting',
        ],
        'Freelancing, Upwork & Local Brand Retainer Blueprint',
        'Fiverr, Upwork aur Pakistani D2C brands se PKR 40k–120k monthly retainers close karne ka proven system.'
      ),
      hiringTargets: [
        { name: 'Local D2C Clothing & Food Brands', category: 'Pakistani Company', locationOrScope: answers.city || 'Lahore / Karachi', applicationTip: 'Unke Instagram page ke liye 1 sample reel edit kar ke DM aur WhatsApp par bhejein.' },
        { name: 'Digital Media & Creator Agencies', category: 'Pakistani Company', locationOrScope: 'Lahore Â· Karachi Â· Islamabad', applicationTip: 'Retention-focused short-form portfolio link ke sath Junior Content Producer apply karein.' },
        { name: 'Fiverr & Upwork', category: 'Global Platform', locationOrScope: 'Remote Worldwide (USD)', applicationTip: '"TikTok / Instagram Reels Editor for Coaches & E-Commerce" niche gigs banayein.' },
        { name: 'LinkedIn & Contra', category: 'Global Platform', locationOrScope: 'Remote Contract', applicationTip: 'Founders ki podcasts se 45-second vertical clips bana kar pitch karein.' },
      ],
    },
    {
      id: 'canva-brand-design',
      rankLabel: '#2 Backup Option',
      matchPercent: 89,
      title: 'Canva Brand Identity & Social Design',
      tagline:
        'Mobile aur tablet par Canva Pro ke zariye social media kits, pitch decks, thumbnails aur brand templates design kar ke kamaein.',
      deviceCallout: 'Mobile-Friendly: Canva mobile app se 90% commercial social kits aur brand templates deliver ho jate hain.',
      fearResponse: fearResp,
      meters: { earningSpeed: 90, deviceCompatibility: 96, remoteDollarPotential: 80, pkJobDemand: 87 },
      salaryProjection: [
        { period: 'Month 1–2', stageTitle: 'Design Rules & 4 Brand Kits', localPkr: 'PKR 0 – 12,000', remoteUsd: '$0 – $40', remotePkrApprox: 'Starter Packs', milestoneNote: 'Typography, contrast aur grid layout mastery.' },
        { period: 'Month 3–4', stageTitle: 'Social Kits & Template Packs', localPkr: 'PKR 30,000 – 50,000/mo', remoteUsd: '$140 – $260/mo', remotePkrApprox: 'â‰ˆ PKR 39,000 – 73,000', milestoneNote: 'Regular social design retainers + template sales.' },
        { period: 'Month 6+', stageTitle: 'Brand Identity & Agency Designer', localPkr: 'PKR 65,000 – 115,000/mo', remoteUsd: '$400 – $850/mo', remotePkrApprox: 'â‰ˆ PKR 112,000 – 238,000', milestoneNote: 'Full brand guidelines, pitch decks aur global packages.' },
      ],
      roadmapPhases: [
        {
          id: 'cb1',
          phaseLabel: 'Month 1',
          title: 'Visual Hierarchy & Typography Foundations',
          objective: 'Design ke basic principles (alignment, spacing, contrast) aur Canva mobile mastery.',
          tasks: [
            { id: 'cb-1', weekLabel: 'Week 1', title: 'Color Theory, Pairing & Grid Alignment', smartLearningModule: 'Smart Learning Level 1', deliverable: '5 cohesive color palettes' },
            { id: 'cb-2', weekLabel: 'Week 2', title: 'Social Carousel & Ad Creative Layouts', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: '10 ad creative templates' },
            { id: 'cb-3', weekLabel: 'Week 3', title: 'Packaging, Menus & Print Flyers', smartLearningModule: 'Smart Learning Level 2 Â· Mod 02', deliverable: '3 local business print kits' },
            { id: 'cb-4', weekLabel: 'Week 4', title: 'Brand Style Guides & Logo Systems', smartLearningModule: 'Smart Learning Level 2 Â· Mod 03', deliverable: '2 complete brand kits' },
          ],
        },
        {
          id: 'cb2',
          phaseLabel: 'Month 2',
          title: 'Commercial Portfolio & Mockups',
          objective: 'Real estate, clinics aur salons ke liye high-converting social media packs tayar karein.',
          tasks: [
            { id: 'cb-5', weekLabel: 'Week 5', title: '3D Mockups & Client Presentation Decks', smartLearningModule: 'Smart Learning Level 2 Â· Mod 04', deliverable: 'Behance-ready mockup deck' },
            { id: 'cb-6', weekLabel: 'Week 6', title: 'High-CTR Thumbnail & Ad Hook Graphics', smartLearningModule: 'Smart Learning Level 2 Â· Lab 01', deliverable: '8 conversion-tested covers' },
            { id: 'cb-7', weekLabel: 'Week 7', title: 'Reusable Canva Template Links for Clients', smartLearningModule: 'Smart Learning Level 2 Â· Lab 02', deliverable: '30-post editable pack' },
            { id: 'cb-8', weekLabel: 'Week 8', title: 'Portfolio Packaging & Pricing Sheet', smartLearningModule: 'Smart Learning Level 2 Â· Capstone', deliverable: 'PDF service rate card' },
          ],
        },
        {
          id: 'cb3',
          phaseLabel: 'Month 3',
          title: 'Freelance Marketplaces & Local Retainers',
          objective: 'Fiverr template gigs aur local monthly design retainers se income start karein.',
          tasks: [
            { id: 'cb-9', weekLabel: 'Week 9', title: 'Fiverr Canva Template & Brand Kit Gigs', smartLearningModule: 'Smart Learning Level 3 Â· Mod 01', deliverable: '3 live marketplace gigs' },
            { id: 'cb-10', weekLabel: 'Week 10', title: 'Local SME Outreach (Clinics, Salons, Cafes)', smartLearningModule: 'Smart Learning Level 3 Â· Mod 02', deliverable: '40 pitches with 2 free samples' },
            { id: 'cb-11', weekLabel: 'Week 11', title: 'First Paid Monthly Design Retainer', smartLearningModule: 'Smart Learning Level 3 Â· Mod 03', deliverable: 'PKR 25,000+ client closed' },
            { id: 'cb-12', weekLabel: 'Week 12', title: 'Revision Workflow & Asset Handover', smartLearningModule: 'Smart Learning Level 3 Â· Mod 04', deliverable: '5-star testimonial' },
          ],
        },
        {
          id: 'cb4',
          phaseLabel: 'Months 4–6',
          title: 'Template Store & Agency Scaling',
          objective: 'Passive template bundles aur international monthly design retainers build karein.',
          tasks: [
            { id: 'cb-13', weekLabel: 'Month 4', title: 'Launching Niche Social Media Template Packs', smartLearningModule: 'Smart Learning Level 3 Â· Scale', deliverable: 'Digital product storefront' },
            { id: 'cb-14', weekLabel: 'Month 5', title: 'Partnering with Marketing Agencies as Design Support', smartLearningModule: 'Smart Learning Agency Bridge', deliverable: '2 agency sub-contracts' },
            { id: 'cb-15', weekLabel: 'Month 6', title: 'Upgrading Gear & Expanding to Full Brand Systems', smartLearningModule: 'Smart Learning Pro Track', deliverable: 'PKR 75,000+ monthly run rate' },
          ],
        },
      ],
      courses: createCourseSet(
        'Canva Brand Identity & Commercial Design A-to-Z',
        'Mobile se international standard brand kits, social templates aur client pitch decks design karein.',
        ['Visual hierarchy & grid systems', 'Brand identity & typography pairing', 'Social ad creatives & carousels', 'Presentation decks & mockups', 'Editable client template systems', 'Print-ready packaging basics'],
        'Design Freelancing & Monthly Retainer Blueprint',
        'Local businesses aur global Fiverr/Upwork clients se monthly design retainers hasil karne ka complete system.'
      ),
      hiringTargets: [
        { name: 'Pakistani Real Estate & Retail Agencies', category: 'Pakistani Company', locationOrScope: answers.city || 'Nationwide', applicationTip: 'Unki purani posts ka clean Canva redesign sample dikha kar monthly package offer karein.' },
        { name: 'Fiverr & Etsy Digital Templates', category: 'Global Platform', locationOrScope: 'Global USD', applicationTip: 'Real estate, fitness coach aur salon Canva template bundles list karein.' },
        { name: 'Upwork Design Projects', category: 'Global Platform', locationOrScope: 'Remote Worldwide', applicationTip: 'Pitch deck redesign aur social media kit jobs par tailored portfolio bhejein.' },
      ],
    },
    {
      id: 'whatsapp-social-commerce',
      rankLabel: '#3 Backup Option',
      matchPercent: 84,
      title: 'WhatsApp & Social Commerce Management',
      tagline:
        'Pakistani online businesses ke WhatsApp Business catalogs, DM sales closing aur customer retention systems mobile se manage karein.',
      deviceCallout: '100% Phone-First: Businesses ko WhatsApp Business aur Instagram DM sales managers ki sakht zaroorat hoti hai.',
      fearResponse: fearResp,
      meters: { earningSpeed: 92, deviceCompatibility: 100, remoteDollarPotential: 72, pkJobDemand: 90 },
      salaryProjection: [
        { period: 'Month 1–2', stageTitle: 'Sales Scripting & Catalog Setup', localPkr: 'PKR 10,000 – 20,000', remoteUsd: '$40 – $80', remotePkrApprox: 'Commission + Base', milestoneNote: 'WhatsApp Business automation & catalog mastery.' },
        { period: 'Month 3–4', stageTitle: 'Dedicated Social Commerce Manager', localPkr: 'PKR 35,000 – 55,000/mo', remoteUsd: '$150 – $250/mo', remotePkrApprox: 'â‰ˆ PKR 42,000 – 70,000', milestoneNote: 'Base salary + order conversion bonus.' },
        { period: 'Month 6+', stageTitle: 'Lead Sales Operations & Multi-Brand', localPkr: 'PKR 65,000 – 110,000/mo', remoteUsd: '$350 – $700/mo', remotePkrApprox: 'â‰ˆ PKR 98,000 – 196,000', milestoneNote: 'Team lead managing 2–3 D2C store sales funnels.' },
      ],
      roadmapPhases: [
        {
          id: 'ws1',
          phaseLabel: 'Month 1',
          title: 'WhatsApp Business & Conversational Sales',
          objective: 'Catalog setup, quick replies, labels aur trust-building sales scripts seekhein.',
          tasks: [
            { id: 'ws-1', weekLabel: 'Week 1', title: 'WhatsApp Business Catalogs & Labels Setup', smartLearningModule: 'Smart Learning Level 1', deliverable: 'Demo store catalog configured' },
            { id: 'ws-2', weekLabel: 'Week 2', title: 'Urdu/English DM Sales Objection Scripts', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: '20-scenario reply playbook' },
            { id: 'ws-3', weekLabel: 'Week 3', title: 'COD Verification & Return Reduction Flows', smartLearningModule: 'Smart Learning Level 2 Â· Mod 02', deliverable: 'Order confirmation checklist' },
            { id: 'ws-4', weekLabel: 'Week 4', title: 'Broadcast Lists & Repeat Customer Offers', smartLearningModule: 'Smart Learning Level 2 Â· Mod 03', deliverable: 'Retention campaign calendar' },
          ],
        },
        {
          id: 'ws2',
          phaseLabel: 'Month 2–3',
          title: 'Live D2C Store Placement & Commission Scaling',
          objective: 'Pakistani clothing, cosmetics aur electronics pages ke sath base + commission par kaam karein.',
          tasks: [
            { id: 'ws-5', weekLabel: 'Week 5–6', title: 'Applying to Active Instagram/TikTok Sellers', smartLearningModule: 'Smart Learning Level 3 Â· Mod 01', deliverable: '30 store pitches sent' },
            { id: 'ws-6', weekLabel: 'Week 7–8', title: 'Tracking Conversion Rates & Upselling', smartLearningModule: 'Smart Learning Level 3 Â· Mod 02', deliverable: '15%+ DM conversion rate' },
            { id: 'ws-7', weekLabel: 'Week 9–12', title: 'Managing 2 Brands Simultaneously', smartLearningModule: 'Smart Learning Level 3 Â· Mod 03', deliverable: 'PKR 45,000+ combined income' },
          ],
        },
      ],
      courses: createCourseSet(
        'WhatsApp & Social Commerce Sales Mastery',
        'Instagram DM aur WhatsApp Business ke zariye D2C brands ki daily sales double karna seekhein.',
        ['WhatsApp Business API & Catalogs', 'Consultative Urdu/English sales scripts', 'COD return reduction systems', 'Broadcast retention funnels', 'Order tracking sheets on mobile', 'Upsell & cross-sell playbooks'],
        'Remote Customer Success & Sales Retainer Blueprint',
        'Local aur overseas e-commerce stores ke sath fixed + commission partnerships hasil karein.'
      ),
      hiringTargets: [
        { name: 'Pakistani D2C E-Commerce Brands', category: 'Pakistani Company', locationOrScope: 'Lahore Â· Karachi Â· Faisalabad', applicationTip: 'TikTok Shop / Instagram sellers ko DM response audit bhej kar trial week offer karein.' },
        { name: 'Ibex & Remote Support Teams', category: 'Pakistani Company', locationOrScope: 'Onsite & Remote', applicationTip: 'Structured CRM aur customer handling portfolio highlight karein.' },
        { name: 'Upwork Chat & CRM Support', category: 'Global Platform', locationOrScope: 'Remote Worldwide', applicationTip: 'Shopify customer support & WhatsApp concierge roles par apply karein.' },
      ],
    },
  ];
}

function getLaptopTechTracks(answers: StudentAnswers, lang: Language): CareerTrack[] {
  const fearResp = buildFearResponse(answers.biggestFear, lang, answers);
  return [
    {
      id: 'ai-agents-automation',
      rankLabel: '#1 Best Match',
      matchPercent: 96,
      title: 'AI Agents, Chatbots & No-Code/Full-Stack Automation',
      tagline:
        'Businesses ke liye custom AI chatbots, Make/n8n workflow agents aur automated lead-qualification systems banayein jo $500–$1,500 per project par sell hote hain.',
      deviceCallout:
        'Laptop-Optimized High-Leverage Track: Aapke Laptop aur tech interest ki wajah se yeh Pakistan aur global market ka fastest-growing skill match hai.',
      fearResponse: fearResp,
      meters: {
        earningSpeed: 88,
        deviceCompatibility: 98,
        remoteDollarPotential: 97,
        pkJobDemand: 94,
      },
      salaryProjection: [
        {
          period: 'Month 1–2',
          stageTitle: 'Automation Architecture & 3 Live Bots',
          localPkr: 'PKR 0 – 20,000',
          remoteUsd: '$0 – $80',
          remotePkrApprox: 'Starter Builds',
          milestoneNote: 'APIs, webhooks, AI prompt chains aur 3 working demo agents tayar karein.',
        },
        {
          period: 'Month 3–4',
          stageTitle: 'Junior AI Automation Specialist',
          localPkr: 'PKR 45,000 – 75,000/mo',
          remoteUsd: '$250 – $500/mo',
          remotePkrApprox: 'â‰ˆ PKR 70,000 – 140,000',
          milestoneNote: 'Local agencies ya international Upwork clients ke liye lead bots deploy karein.',
        },
        {
          period: 'Month 6+',
          stageTitle: 'AI Solutions Architect / Global Freelancer',
          localPkr: 'PKR 110,000 – 190,000/mo',
          remoteUsd: '$700 – $1,500+/mo',
          remotePkrApprox: 'â‰ˆ PKR 196,000 – 420,000+',
          milestoneNote: 'High-ticket monthly automation retainers aur Pakistani software house roles.',
        },
      ],
      roadmapPhases: [
        {
          id: 'ai1',
          phaseLabel: 'Month 1',
          title: 'Core Foundations: AI Prompts, JSON & Webhooks',
          objective: 'AI models ko business workflows se jorne ke basic building blocks samjhein.',
          tasks: [
            { id: 'ai-1', weekLabel: 'Week 1', title: 'Structured Prompt Engineering & System Roles', smartLearningModule: 'Smart Learning Level 1 Â· Mod 01', deliverable: '5 tested business prompt templates' },
            { id: 'ai-2', weekLabel: 'Week 2', title: 'APIs, JSON Payloads & Webhooks Explained Simply', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: 'First webhook data flow' },
            { id: 'ai-3', weekLabel: 'Week 3', title: 'No-Code Automation Pipelines (n8n / Make Flows)', smartLearningModule: 'Smart Learning Level 2 Â· Mod 02', deliverable: 'Automated Google Sheets + Email bot' },
            { id: 'ai-4', weekLabel: 'Week 4', title: 'Knowledge-Base RAG Chatbots for Websites', smartLearningModule: 'Smart Learning Level 2 Â· Mod 03', deliverable: 'Live FAQ AI assistant demo' },
          ],
        },
        {
          id: 'ai2',
          phaseLabel: 'Month 2',
          title: 'Practical Tools & 3 Commercial AI Agents',
          objective: 'Real estate, clinics aur e-commerce brands ke liye live demo agents deploy karein.',
          tasks: [
            { id: 'ai-5', weekLabel: 'Week 5', title: 'WhatsApp & CRM Lead Qualification AI Agent', smartLearningModule: 'Smart Learning Level 2 Â· Lab 01', deliverable: 'Working WhatsApp booking bot' },
            { id: 'ai-6', weekLabel: 'Week 6', title: 'E-Commerce Order & Support AI Assistant', smartLearningModule: 'Smart Learning Level 2 Â· Lab 02', deliverable: 'Store support agent case study' },
            { id: 'ai-7', weekLabel: 'Week 7', title: 'Content & Social Research Automation System', smartLearningModule: 'Smart Learning Level 2 Â· Lab 03', deliverable: 'Automated content brief pipeline' },
            { id: 'ai-8', weekLabel: 'Week 8', title: 'Interactive Demo Portfolio & Loom Walkthroughs', smartLearningModule: 'Smart Learning Level 2 Â· Capstone', deliverable: '3 video walkthrough case studies' },
          ],
        },
        {
          id: 'ai3',
          phaseLabel: 'Month 3',
          title: 'Portfolio & Client Hunting (USD + PKR)',
          objective: 'Upwork, LinkedIn aur Pakistani tech agencies mein AI automation pitches bhejein.',
          tasks: [
            { id: 'ai-9', weekLabel: 'Week 9', title: 'Upwork Specialized AI Automation Profile', smartLearningModule: 'Smart Learning Level 3 Â· Mod 01', deliverable: '2 project catalog listings' },
            { id: 'ai-10', weekLabel: 'Week 10', title: 'Cold Outreach to US/UK/UAE Agency Founders', smartLearningModule: 'Smart Learning Level 3 Â· Mod 02', deliverable: '40 personalized demo Looms sent' },
            { id: 'ai-11', weekLabel: 'Week 11', title: 'Pakistani Software House Interview Prep', smartLearningModule: 'Smart Learning Level 3 Â· Mod 03', deliverable: 'Technical + architecture mock test' },
            { id: 'ai-12', weekLabel: 'Week 12', title: 'Closing Your First $250–$500 Automation Project', smartLearningModule: 'Smart Learning Level 3 Â· Mod 04', deliverable: 'First paid deployment' },
          ],
        },
        {
          id: 'ai4',
          phaseLabel: 'Months 4–6',
          title: 'Scaling Income & Monthly Retainers',
          objective: 'One-time builds ko monthly AI maintenance retainers aur full-time senior roles mein badlein.',
          tasks: [
            { id: 'ai-13', weekLabel: 'Month 4', title: 'Adding Custom TypeScript / Python Helper Scripts', smartLearningModule: 'Smart Learning Level 3 Â· Pro', deliverable: 'Custom API connector built' },
            { id: 'ai-14', weekLabel: 'Month 5', title: 'Structuring $300–$600/mo Support Retainers', smartLearningModule: 'Smart Learning Agency Track', deliverable: '2 recurring retainer clients' },
            { id: 'ai-15', weekLabel: 'Month 6', title: 'Scaling to PKR 150k+ / $1,000+ Monthly Run Rate', smartLearningModule: 'Smart Learning Pro Track', deliverable: 'Verified pro portfolio' },
          ],
        },
      ],
      courses: createCourseSet(
        'AI Agents, Chatbots & Automation A-to-Z Bootcamp',
        'Zero coding se lekar production AI chatbots, APIs aur business workflow automation tak complete practical mastery.',
        ['Structured prompting & AI APIs', 'Webhook & JSON architecture', 'n8n & visual workflow pipelines', 'WhatsApp & web RAG chatbots', 'CRM & e-commerce automation labs', 'Production testing & error handling'],
        'AI Freelancing, Upwork & High-Ticket Agency Blueprint',
        'Global clients ko $400–$1,500 AI automation systems pitch aur deliver karne ka proven framework.'
      ),
      hiringTargets: [
        { name: 'Systems Limited & Arbisoft', category: 'Pakistani Company', locationOrScope: 'Lahore Â· Karachi Â· Islamabad', applicationTip: 'AI workflow integration aur automation capstone demos LinkedIn par showcase karein.' },
        { name: 'Devsinc & Motive', category: 'Pakistani Company', locationOrScope: 'Lahore Â· Islamabad Â· Remote', applicationTip: 'Practical problem-solving aur API-driven automation projects highlight karein.' },
        { name: 'Upwork AI & Automation', category: 'Global Platform', locationOrScope: 'Remote Global (USD)', applicationTip: 'Proposals ke sath 60-second screen recording demo bhejein — reply rate 3x barhta hai.' },
        { name: 'LinkedIn & Contra', category: 'Global Platform', locationOrScope: 'US / UK / UAE Startups', applicationTip: 'Founders ko unki manual lead sheet automate karne ka free 1-workflow prototype dikhayein.' },
      ],
    },
    {
      id: 'fullstack-web-dev',
      rankLabel: '#2 Backup Option',
      matchPercent: 89,
      title: 'Full-Stack Web App Development',
      tagline:
        'React, TypeScript, Node.js aur modern databases ke zariye SaaS dashboards aur web applications build karein — Pakistani software houses ki #1 hiring category.',
      deviceCallout: 'Laptop Required: Full-stack coding ke liye aapka laptop ideal hai aur long-term career stability sab se zyada hai.',
      fearResponse: fearResp,
      meters: { earningSpeed: 76, deviceCompatibility: 98, remoteDollarPotential: 96, pkJobDemand: 98 },
      salaryProjection: [
        { period: 'Month 1–2', stageTitle: 'Frontend Core & UI Systems', localPkr: 'PKR 0 – 15,000', remoteUsd: '$0 – $50', remotePkrApprox: 'Learning Phase', milestoneNote: 'HTML, CSS, Tailwind aur TypeScript foundations.' },
        { period: 'Month 3–4', stageTitle: 'Junior Dev / Paid Internship', localPkr: 'PKR 40,000 – 65,000/mo', remoteUsd: '$200 – $400/mo', remotePkrApprox: 'â‰ˆ PKR 56,000 – 112,000', milestoneNote: 'React + Backend API full-stack portfolio apps.' },
        { period: 'Month 6+', stageTitle: 'Associate Software Engineer / Remote Dev', localPkr: 'PKR 95,000 – 160,000/mo', remoteUsd: '$600 – $1,400+/mo', remotePkrApprox: 'â‰ˆ PKR 168,000 – 392,000+', milestoneNote: 'Production SaaS & software house placements.' },
      ],
      roadmapPhases: [
        {
          id: 'fs1',
          phaseLabel: 'Month 1',
          title: 'Web Foundations, Tailwind & Modern JavaScript',
          objective: 'Clean responsive layouts aur JavaScript logic par mazboot grip banayein.',
          tasks: [
            { id: 'fs-1', weekLabel: 'Week 1', title: 'Semantic HTML5 & Responsive Tailwind CSS', smartLearningModule: 'Smart Learning Level 1', deliverable: 'Responsive landing page' },
            { id: 'fs-2', weekLabel: 'Week 2', title: 'JavaScript Logic, Arrays, Async/Await & Fetch', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: 'Interactive task & API app' },
            { id: 'fs-3', weekLabel: 'Week 3', title: 'Git, GitHub & Clean Code Architecture', smartLearningModule: 'Smart Learning Level 2 Â· Mod 02', deliverable: 'Clean GitHub profile' },
            { id: 'fs-4', weekLabel: 'Week 4', title: 'TypeScript Essentials for Scalable Apps', smartLearningModule: 'Smart Learning Level 2 Â· Mod 03', deliverable: 'Typed utility module' },
          ],
        },
        {
          id: 'fs2',
          phaseLabel: 'Month 2–3',
          title: 'React, Backend APIs & Database Deployment',
          objective: '2 complete full-stack applications build aur deploy karein.',
          tasks: [
            { id: 'fs-5', weekLabel: 'Week 5–6', title: 'React Components, Hooks & State Architecture', smartLearningModule: 'Smart Learning Level 2 Â· Mod 04', deliverable: 'SaaS analytics frontend' },
            { id: 'fs-6', weekLabel: 'Week 7–8', title: 'Express / Node.js REST APIs & Auth', smartLearningModule: 'Smart Learning Level 2 Â· Lab 01', deliverable: 'Authenticated backend API' },
            { id: 'fs-7', weekLabel: 'Week 9–10', title: 'Database Modeling & Full-Stack Capstone', smartLearningModule: 'Smart Learning Level 2 Â· Capstone', deliverable: 'Live deployed web product' },
            { id: 'fs-8', weekLabel: 'Week 11–12', title: 'Technical Resume, Upwork & Software House Applications', smartLearningModule: 'Smart Learning Level 3', deliverable: '25 targeted applications' },
          ],
        },
        {
          id: 'fs3',
          phaseLabel: 'Months 4–6',
          title: 'Interview Mastery & Remote Scaling',
          objective: 'Technical interviews clear kar ke PKR 95k+ job ya international remote contract secure karein.',
          tasks: [
            { id: 'fs-9', weekLabel: 'Month 4', title: 'Data Structures & Live Coding Practice', smartLearningModule: 'Smart Learning Level 3 Â· Tech Prep', deliverable: '3 mock interviews passed' },
            { id: 'fs-10', weekLabel: 'Month 5–6', title: 'Production Optimization & Remote Client Delivery', smartLearningModule: 'Smart Learning Pro Track', deliverable: 'Full-time / remote offer' },
          ],
        },
      ],
      courses: createCourseSet(
        'Full-Stack Web App Development A-to-Z Bootcamp',
        'React, TypeScript, Node.js aur databases ke sath real production web applications build karna seekhein.',
        ['Responsive UI & Tailwind architecture', 'TypeScript & modern JS patterns', 'React state & component systems', 'Node.js & Express API engineering', 'Database schema & authentication', 'Cloud deployment & CI basics'],
        'Software House Placement & Remote Dev Blueprint',
        'Pakistani software houses aur global remote startups ke technical interviews crack karne ki complete tayari.'
      ),
      hiringTargets: [
        { name: 'Netsol, Arbisoft & Systems Ltd', category: 'Pakistani Company', locationOrScope: 'Lahore Â· Karachi Â· Islamabad', applicationTip: 'Deployed live project links aur clean GitHub README ke sath apply karein.' },
        { name: '10Pearls & Contour Software', category: 'Pakistani Company', locationOrScope: 'Karachi Â· Lahore Â· Hybrid', applicationTip: 'TypeScript + React + API architecture par focus karein.' },
        { name: 'Upwork & LinkedIn Remote', category: 'Global Platform', locationOrScope: 'Remote Global', applicationTip: 'MVP web apps aur custom dashboard development projects par pitch karein.' },
      ],
    },
    {
      id: 'shopify-tech-setup',
      rankLabel: '#3 Backup Option',
      matchPercent: 84,
      title: 'Shopify & E-Commerce Tech Setup',
      tagline:
        'Brands ke liye high-converting Shopify storefronts, speed optimization aur payment/courier integrations setup karein.',
      deviceCallout: 'Fast Tech Earning: Coding heavy na hone ke bawajood strong commercial demand hai.',
      fearResponse: fearResp,
      meters: { earningSpeed: 91, deviceCompatibility: 98, remoteDollarPotential: 89, pkJobDemand: 91 },
      salaryProjection: [
        { period: 'Month 1–2', stageTitle: 'Store Setup & Theme Customization', localPkr: 'PKR 15,000 – 25,000', remoteUsd: '$60 – $120', remotePkrApprox: 'Starter Stores', milestoneNote: '2 demo Shopify stores tayar.' },
        { period: 'Month 3–4', stageTitle: 'Shopify Developer / Store Builder', localPkr: 'PKR 45,000 – 75,000/mo', remoteUsd: '$250 – $450/mo', remotePkrApprox: 'â‰ˆ PKR 70,000 – 126,000', milestoneNote: '3–4 store builds per month.' },
        { period: 'Month 6+', stageTitle: 'CRO & E-Commerce Tech Lead', localPkr: 'PKR 90,000 – 160,000/mo', remoteUsd: '$600 – $1,200+/mo', remotePkrApprox: 'â‰ˆ PKR 168,000 – 335,000+', milestoneNote: 'Monthly store retainers & CRO audits.' },
      ],
      roadmapPhases: [
        {
          id: 'st1',
          phaseLabel: 'Month 1',
          title: 'Shopify Architecture & Store Engineering',
          objective: 'Store setup, collections, checkout optimization aur Pakistani/global payment gateways.',
          tasks: [
            { id: 'st-1', weekLabel: 'Week 1–2', title: 'Theme Architecture, Liquid Basics & Page Speed', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: 'Fast mobile-first store' },
            { id: 'st-2', weekLabel: 'Week 3–4', title: 'Tracking Pixels, Courier Apps & Upsells', smartLearningModule: 'Smart Learning Level 2 Â· Mod 02', deliverable: 'Conversion-ready demo store' },
          ],
        },
        {
          id: 'st2',
          phaseLabel: 'Month 2–6',
          title: 'Client Acquisition & CRO Retainers',
          objective: 'Local D2C brands aur international Shopify merchants ke liye conversion upgrades deliver karein.',
          tasks: [
            { id: 'st-3', weekLabel: 'Month 2–3', title: 'Fiverr/Upwork Shopify Store Optimization Gigs', smartLearningModule: 'Smart Learning Level 3', deliverable: 'First 2 store clients' },
            { id: 'st-4', weekLabel: 'Month 4–6', title: 'Conversion Rate Audits & Retainer Scaling', smartLearningModule: 'Smart Learning Pro Track', deliverable: 'Monthly recurring retainers' },
          ],
        },
      ],
      courses: createCourseSet(
        'Shopify & E-Commerce Tech Setup A-to-Z',
        'Complete Shopify storefront engineering, speed tuning aur conversion optimization seekhein.',
        ['Store architecture & collections', 'Theme customization & Liquid basics', 'Local COD & international gateways', 'Meta/TikTok Pixel & CAPI setup', 'Cart upsells & speed tuning', 'Store migration & security'],
        'Shopify Freelancing & Brand Retainer Blueprint',
        'High-paying Shopify store design aur monthly maintenance retainers close karne ka roadmap.'
      ),
      hiringTargets: [
        { name: 'Pakistani D2C Fashion & Beauty Brands', category: 'Pakistani Company', locationOrScope: 'Lahore Â· Karachi Â· Faisalabad', applicationTip: 'Mobile checkout speed audit dikha kar store revamp pitch karein.' },
        { name: 'Upwork & Fiverr Shopify', category: 'Global Platform', locationOrScope: 'Remote USD', applicationTip: 'Store speed + product page conversion optimization gigs launch karein.' },
      ],
    },
  ];
}

function getMarketingTracks(answers: StudentAnswers, lang: Language): CareerTrack[] {
  const fearResp = buildFearResponse(answers.biggestFear, lang, answers);
  return [
    {
      id: 'performance-ads-mastery',
      rankLabel: '#1 Best Match',
      matchPercent: 96,
      title: 'Performance Marketing (Meta & TikTok Ads Mastery)',
      tagline:
        'Businesses ke liye profitable Facebook, Instagram aur TikTok ad campaigns chalayein — har business ko sales chahiye, isliye yeh fastest-earning skill hai.',
      deviceCallout:
        'Laptop + Marketing Match: Ads Manager, Pixel tracking aur ROAS analytics ke liye aapka setup bilkul perfect hai.',
      fearResponse: fearResp,
      meters: {
        earningSpeed: 93,
        deviceCompatibility: 96,
        remoteDollarPotential: 92,
        pkJobDemand: 96,
      },
      salaryProjection: [
        { period: 'Month 1–2', stageTitle: 'Ad Manager & Creative Testing Labs', localPkr: 'PKR 0 – 18,000', remoteUsd: '$0 – $60', remotePkrApprox: 'Audit Gigs', milestoneNote: 'Pixel, CAPI aur campaign structure mastery.' },
        { period: 'Month 3–4', stageTitle: 'Junior Media Buyer / Agency Role', localPkr: 'PKR 45,000 – 70,000/mo', remoteUsd: '$200 – $400/mo', remotePkrApprox: 'â‰ˆ PKR 56,000 – 112,000', milestoneNote: '2–3 brands ke monthly ad budgets manage karein.' },
        { period: 'Month 6+', stageTitle: 'Senior Performance Marketer', localPkr: 'PKR 95,000 – 175,000/mo', remoteUsd: '$550 – $1,250+/mo', remotePkrApprox: 'â‰ˆ PKR 154,000 – 350,000+', milestoneNote: 'Fixed retainer + % of ad spend / revenue share.' },
      ],
      roadmapPhases: [
        {
          id: 'pm1',
          phaseLabel: 'Month 1',
          title: 'Core Foundations: Funnels, Buyer Psychology & Tracking',
          objective: 'Customer journey, offer positioning aur Meta/TikTok Pixel setup seekhein.',
          tasks: [
            { id: 'pm-1', weekLabel: 'Week 1', title: 'Marketing Funnels (TOF, MOF, BOF) & Offer Design', smartLearningModule: 'Smart Learning Level 1', deliverable: 'Complete funnel map for 1 brand' },
            { id: 'pm-2', weekLabel: 'Week 2', title: 'Business Manager, Pixel & Conversion API Setup', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: 'Verified Pixel test setup' },
            { id: 'pm-3', weekLabel: 'Week 3', title: 'Ad Copywriting & High-Converting Creative Angles', smartLearningModule: 'Smart Learning Level 2 Â· Mod 02', deliverable: '6 ad script & copy variations' },
            { id: 'pm-4', weekLabel: 'Week 4', title: 'Meta Ads Campaign Architecture (CBO vs ABO)', smartLearningModule: 'Smart Learning Level 2 Â· Mod 03', deliverable: 'Launch-ready campaign blueprint' },
          ],
        },
        {
          id: 'pm2',
          phaseLabel: 'Month 2',
          title: 'Practical Tools, TikTok Ads & ROAS Optimization',
          objective: 'Metrics (CPA, CTR, ROAS) read karna aur losing ads ko profitable banana seekhein.',
          tasks: [
            { id: 'pm-5', weekLabel: 'Week 5', title: 'TikTok Ads Manager & Viral Creative Testing', smartLearningModule: 'Smart Learning Level 2 Â· Mod 04', deliverable: 'TikTok testing framework' },
            { id: 'pm-6', weekLabel: 'Week 6', title: 'Reading Ad Metrics: Fixing CTR, CPM & Checkout Drop', smartLearningModule: 'Smart Learning Level 2 Â· Lab 01', deliverable: 'Metric diagnosis sheet' },
            { id: 'pm-7', weekLabel: 'Week 7', title: 'Retargeting & Scaling Winning Ad Sets Safely', smartLearningModule: 'Smart Learning Level 2 Â· Lab 02', deliverable: 'Scaling SOP checklist' },
            { id: 'pm-8', weekLabel: 'Week 8', title: 'Mock Ad Account Audit Case Study', smartLearningModule: 'Smart Learning Level 2 Â· Capstone', deliverable: '10-page brand audit deck' },
          ],
        },
        {
          id: 'pm3',
          phaseLabel: 'Month 3',
          title: 'Agency Jobs & Direct Brand Retainers',
          objective: 'Pakistani performance agencies ya direct e-commerce stores ke sath pehle paid clients close karein.',
          tasks: [
            { id: 'pm-9', weekLabel: 'Week 9', title: 'Recording 3-Min Loom Ad Account Audits for Brands', smartLearningModule: 'Smart Learning Level 3 Â· Mod 01', deliverable: '25 brand audit videos sent' },
            { id: 'pm-10', weekLabel: 'Week 10', title: 'Upwork & LinkedIn Media Buyer Positioning', smartLearningModule: 'Smart Learning Level 3 Â· Mod 02', deliverable: 'Optimized media buyer profile' },
            { id: 'pm-11', weekLabel: 'Week 11', title: 'Closing PKR 30k–50k/mo Ad Management Clients', smartLearningModule: 'Smart Learning Level 3 Â· Mod 03', deliverable: 'First retainer closed' },
            { id: 'pm-12', weekLabel: 'Week 12', title: 'Weekly Client Reporting Dashboards', smartLearningModule: 'Smart Learning Level 3 Â· Mod 04', deliverable: 'Automated client KPI report' },
          ],
        },
        {
          id: 'pm4',
          phaseLabel: 'Months 4–6',
          title: 'Multi-Client Scaling & Agency Building',
          objective: '4–5 recurring clients ya senior agency media buyer role par income PKR 120k+ tak le jayein.',
          tasks: [
            { id: 'pm-13', weekLabel: 'Month 4', title: 'Managing High-Budget Campaigns & Creative Teams', smartLearningModule: 'Smart Learning Level 3 Â· Scale', deliverable: '3+ active brand retainers' },
            { id: 'pm-14', weekLabel: 'Month 5–6', title: 'International E-Com Retainers ($500–$1,200/mo)', smartLearningModule: 'Smart Learning Agency Track', deliverable: 'USD performance retainer' },
          ],
        },
      ],
      courses: createCourseSet(
        'Performance Meta & TikTok Ads A-to-Z Bootcamp',
        'Pixel tracking se lekar high-ROAS Meta aur TikTok ad scaling tak complete media buying training.',
        ['Funnel strategy & irresistible offers', 'Business Manager & CAPI setup', 'Ad creative testing frameworks', 'TikTok Ads for local & global COD', 'ROAS diagnostics & scaling rules', 'Client reporting dashboards'],
        'Media Buyer Agency & Freelance Retainer Blueprint',
        'Pakistani aur global brands ko monthly ad management retainers par onboard karne ka complete playbook.'
      ),
      hiringTargets: [
        { name: 'Performance & Growth Agencies', category: 'Pakistani Company', locationOrScope: 'Lahore Â· Karachi Â· Islamabad', applicationTip: 'Case study audit PDF ke sath Junior Media Buyer ke liye apply karein.' },
        { name: 'Local D2C Apparel & Skincare Brands', category: 'Pakistani Company', locationOrScope: 'Nationwide', applicationTip: 'Unki active Meta Ad Library check kar ke 3 improvement ideas pitch karein.' },
        { name: 'Upwork & LinkedIn', category: 'Global Platform', locationOrScope: 'Remote Global (USD)', applicationTip: '"Meta & TikTok Ads Specialist for Shopify Brands" title use karein.' },
      ],
    },
    {
      id: 'shopify-ecom-dropshipping',
      rankLabel: '#2 Backup Option',
      matchPercent: 89,
      title: 'Shopify E-Commerce & Dropshipping',
      tagline:
        'Winning products research karein, apna Shopify store banayein aur local COD ya international markets mein apna online business scale karein.',
      deviceCallout: 'Entrepreneurial Fit: Agar aap apna online brand chalana chahte hain toh yeh #1 business track hai.',
      fearResponse: fearResp,
      meters: { earningSpeed: 86, deviceCompatibility: 98, remoteDollarPotential: 91, pkJobDemand: 89 },
      salaryProjection: [
        { period: 'Month 1–2', stageTitle: 'Store Build & Product Testing', localPkr: 'PKR 0 – 25,000', remoteUsd: '$0 – $100', remotePkrApprox: 'Test Phase', milestoneNote: 'Winning product validation & store launch.' },
        { period: 'Month 3–4', stageTitle: 'Consistent Daily Orders / Client Stores', localPkr: 'PKR 45,000 – 85,000/mo', remoteUsd: '$200 – $450/mo', remotePkrApprox: 'â‰ˆ PKR 56,000 – 126,000', milestoneNote: '10–25 daily COD orders ya freelance store builds.' },
        { period: 'Month 6+', stageTitle: 'Scaled D2C Brand / E-Com Consultant', localPkr: 'PKR 100,000 – 250,000+/mo', remoteUsd: '$600 – $1,400+/mo', remotePkrApprox: 'â‰ˆ PKR 168,000 – 392,000+', milestoneNote: 'Branded private label + repeat customer base.' },
      ],
      roadmapPhases: [
        {
          id: 'se1',
          phaseLabel: 'Month 1',
          title: 'Product Hunting & High-Converting Store Setup',
          objective: 'Problem-solving products aur mobile-first Shopify store design karna seekhein.',
          tasks: [
            { id: 'se-1', weekLabel: 'Week 1–2', title: 'Winning Product Criteria & Supplier Sourcing', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: '5 validated product sheets' },
            { id: 'se-2', weekLabel: 'Week 3–4', title: 'High-Trust Product Pages & COD App Setup', smartLearningModule: 'Smart Learning Level 2 Â· Mod 02', deliverable: 'Launch-ready Shopify store' },
          ],
        },
        {
          id: 'se2',
          phaseLabel: 'Month 2–6',
          title: 'Paid Traffic Testing, Fulfillment & Brand Scaling',
          objective: 'Orders test karna, courier returns control karna aur profitable SKUs scale karna.',
          tasks: [
            { id: 'se-3', weekLabel: 'Month 2–3', title: 'Creative Video Ads & First 100 Orders', smartLearningModule: 'Smart Learning Level 2 Â· Lab', deliverable: 'Profitable ROAS product' },
            { id: 'se-4', weekLabel: 'Month 4–6', title: 'Private Label Branding & E-Com Service Retainers', smartLearningModule: 'Smart Learning Level 3', deliverable: 'Consistent monthly net profit' },
          ],
        },
      ],
      courses: createCourseSet(
        'Shopify E-Commerce & Brand Scaling A-to-Z',
        'Local COD aur international e-commerce stores zero se launch aur scale karna seekhein.',
        ['Product research frameworks', 'High-converting store design', 'Local courier & COD workflows', 'Video ad creatives that sell', 'Inventory & profit margin math', 'Scaling to private label'],
        'E-Commerce Growth & Store Consulting Blueprint',
        'Apne store ke sath dusre brands ke e-commerce operations manage kar ke dual income banayein.'
      ),
      hiringTargets: [
        { name: 'Self-Owned Pakistani D2C Brand', category: 'Pakistani Company', locationOrScope: 'All Pakistan COD', applicationTip: 'PostEx / Trax / Leopards integration ke sath high-margin niche products test karein.' },
        { name: 'Upwork E-Commerce Management', category: 'Global Platform', locationOrScope: 'Remote Worldwide', applicationTip: 'Store launch + product listing + Meta ads bundle offer karein.' },
      ],
    },
    {
      id: 'b2b-lead-funnels',
      rankLabel: '#3 Backup Option',
      matchPercent: 84,
      title: 'B2B Lead Generation & Sales Funnels',
      tagline:
        'Global B2B companies ke liye targeted prospect lists, automated LinkedIn outreach aur high-converting landing funnels build karein.',
      deviceCallout: 'High-Margin Remote Skill: Zero ad budget ki zaroorat nahi — sirf skill aur outreach se USD clients milte hain.',
      fearResponse: fearResp,
      meters: { earningSpeed: 89, deviceCompatibility: 98, remoteDollarPotential: 90, pkJobDemand: 85 },
      salaryProjection: [
        { period: 'Month 1–2', stageTitle: 'Prospecting & Funnel Tools', localPkr: 'PKR 10,000 – 25,000', remoteUsd: '$50 – $120', remotePkrApprox: 'Lead Lists', milestoneNote: 'Apollo/LinkedIn data & funnel pages.' },
        { period: 'Month 3–4', stageTitle: 'B2B Growth / SDR Specialist', localPkr: 'PKR 45,000 – 75,000/mo', remoteUsd: '$250 – $500/mo', remotePkrApprox: 'â‰ˆ PKR 70,000 – 140,000', milestoneNote: 'Booked meeting retainers + base.' },
        { period: 'Month 6+', stageTitle: 'Outbound Growth Consultant', localPkr: 'PKR 90,000 – 165,000/mo', remoteUsd: '$600 – $1,200+/mo', remotePkrApprox: 'â‰ˆ PKR 168,000 – 335,000+', milestoneNote: 'International B2B agency retainers.' },
      ],
      roadmapPhases: [
        {
          id: 'b2b1',
          phaseLabel: 'Month 1–3',
          title: 'B2B Prospecting, Cold Email & Funnel Pages',
          objective: 'Decision-maker emails verify karna aur high-reply outbound sequences likhna seekhein.',
          tasks: [
            { id: 'b2b-1', weekLabel: 'Month 1', title: 'ICP Research, Data Enrichment & Verification', smartLearningModule: 'Smart Learning Level 2 Â· Mod 01', deliverable: '500 verified B2B leads' },
            { id: 'b2b-2', weekLabel: 'Month 2–3', title: 'Cold Email Deliverability & LinkedIn Funnels', smartLearningModule: 'Smart Learning Level 3', deliverable: 'First international retainer' },
          ],
        },
      ],
      courses: createCourseSet(
        'B2B Lead Generation & Sales Funnels A-to-Z',
        'Global startups aur agencies ke liye qualified B2B meetings book karne ka science seekhein.',
        ['ICP mapping & lead enrichment', 'Email deliverability & warmup', 'Personalized cold outreach copy', 'LinkedIn authority funnels', 'CRM pipeline tracking', 'Appointment setting retainers'],
        'Global B2B Freelancing & SDR Placement Blueprint',
        'US/UK software aur marketing companies ke sath remote SDR ya lead-gen partner ban kar USD kamayein.'
      ),
      hiringTargets: [
        { name: 'Pakistani Software Export Houses', category: 'Pakistani Company', locationOrScope: 'Lahore Â· Islamabad Â· Karachi', applicationTip: 'Business Development / B2B Lead Gen roles ke liye sample prospect campaign dikhayein.' },
        { name: 'Upwork Lead Generation', category: 'Global Platform', locationOrScope: 'Remote USD', applicationTip: 'Verified niche prospect lists + outreach copywriting packages offer karein.' },
      ],
    },
  ];
}

export function generateCareerRecommendations(
  answers: StudentAnswers,
  lang: Language = 'roman'
): CareerTrack[] {
  const device = (answers.device || '').toLowerCase();
  const interest = (answers.interest || '').toLowerCase();
  const skillChoiceKey = answers.submit09Details?.s9_q03_six_month_skill?.selectedKey;

  if (
    device.includes('sirf mobile') ||
    device.includes('only have a mobile') ||
    answers.submit07Details?.s7_q01_device?.selectedKey === 'B'
  ) {
    return getMobileTracks(answers, lang);
  }

  if (
    skillChoiceKey === 'A' ||
    interest.includes('ai') ||
    interest.includes('tech') ||
    interest.includes('coding') ||
    interest.includes('automation')
  ) {
    return getLaptopTechTracks(answers, lang);
  }

  if (
    skillChoiceKey === 'C' ||
    interest.includes('marketing') ||
    interest.includes('ads') ||
    interest.includes('sales') ||
    interest.includes('commerce') ||
    interest.includes('business')
  ) {
    const mkt = getMarketingTracks(answers, lang);
    if (interest.includes('commerce') || interest.includes('business') || interest.includes('e-commerce')) {
      // Promote Shopify E-Commerce to #1 when user explicitly selected E-Commerce & Online Business
      const shopify = { ...mkt[1], rankLabel: '#1 Best Match', matchPercent: 96 };
      const perfAds = { ...mkt[0], rankLabel: '#2 Backup Option', matchPercent: 90 };
      const b2b = { ...mkt[2], rankLabel: '#3 Backup Option', matchPercent: 84 };
      return [shopify, perfAds, b2b];
    }
    return mkt;
  }

  if (
    skillChoiceKey === 'B' ||
    interest.includes('design') ||
    interest.includes('video') ||
    interest.includes('creativity') ||
    interest.includes('content')
  ) {
    const mob = getMobileTracks(answers, lang);
    return [
      {
        ...mob[0],
        title: 'Commercial Video Editing, Motion Hooks & Brand Content',
        deviceCallout:
          'Laptop + Creative Match: Laptop par aap 4K commercial edits, motion graphics aur high-paying brand retainers deliver kar sakte hain.',
      },
      { ...mob[1], matchPercent: 90 },
      getMarketingTracks(answers, lang)[0],
    ];
  }

  // Fallback balanced AI-Powered Digital Marketing & Freelancing Track
  const mktFallback = getMarketingTracks(answers, lang);
  const techFallback = getLaptopTechTracks(answers, lang);
  return [
    {
      ...mktFallback[0],
      title: 'AI-Powered Digital Marketing & Freelancing Track',
      tagline:
        'AI tools, performance ads aur client freelancing ka balanced combination — zero background wale students ke liye sab se safe aur fast launchpad.',
    },
    techFallback[0],
    mktFallback[1],
  ];
}

export function generateDailyTimetable(dailyHours?: string, lang: Language = 'roman'): TimetableSlot[] {
  const hrs = (dailyHours || '').toLowerCase();
  if (
    hrs.includes('1–2') ||
    hrs.includes('1-2') ||
    hrs.includes('1 se 2') ||
    hrs.includes('1 to 2') ||
    hrs.includes('weekend') ||
    hrs.includes('under 1')
  ) {
    return [
      {
        slotName: lang === 'roman' ? 'Slot 1 Â· Focused Lesson' : 'Slot 1 Â· Video Lesson',
        duration: '35 Mins',
        activity: 'Smart Learning A-to-Z Class',
        focusNote: lang === 'roman' ? 'Sirf ek concept dekhein aur Roman Urdu notes banayein.' : 'Watch 1 core lesson and take concise action notes.',
      },
      {
        slotName: lang === 'roman' ? 'Slot 2 Â· Hands-On Lab' : 'Slot 2 Â· Hands-On Practice',
        duration: '40 Mins',
        activity: lang === 'roman' ? 'Practical Tool Execution' : 'Practical Tool Execution',
        focusNote: lang === 'roman' ? 'Jo seekha usay foran real task par apply karein.' : 'Replicate the lesson workflow inside your actual workspace.',
      },
      {
        slotName: lang === 'roman' ? 'Slot 3 Â· Portfolio / Revision' : 'Slot 3 Â· Portfolio & Outreach',
        duration: '20 Mins',
        activity: lang === 'roman' ? 'Sample Save & Progress Check' : 'Deliverable Polish & Checklist',
        focusNote: lang === 'roman' ? 'Rozana apna ek chota output portfolio folder mein save karein.' : 'Save one tangible artifact daily into your portfolio.',
      },
    ];
  }

  if (hrs.includes('6+')) {
    return [
      {
        slotName: lang === 'roman' ? 'Morning Block Â· Deep Learning' : 'Morning Block Â· Video Lessons',
        duration: '2 Hours',
        activity: 'Smart Learning A-to-Z Core Modules',
        focusNote: lang === 'roman' ? '2 se 3 classes complete kar ke core concepts lock karein.' : 'Complete 2–3 structured modules with zero distractions.',
      },
      {
        slotName: lang === 'roman' ? 'Afternoon Block Â· Live Projects' : 'Afternoon Block Â· Hands-On Practice',
        duration: '2.5 Hours',
        activity: lang === 'roman' ? 'Real Portfolio Case Studies' : 'Real Portfolio Case Studies',
        focusNote: lang === 'roman' ? 'Daily client-level projects aur capstone tasks banayein.' : 'Build end-to-end commercial sample projects.',
      },
      {
        slotName: lang === 'roman' ? 'Evening Block Â· Client Hunting' : 'Evening Block Â· Portfolio & Outreach',
        duration: '1.5 Hours',
        activity: lang === 'roman' ? 'Outreach, LinkedIn & Market Research' : 'Outreach, Profiles & Applications',
        focusNote: lang === 'roman' ? 'Week 8 ke baad daily 5 tailored client proposals bhejein.' : 'Send 5 tailored proposals or agency applications daily.',
      },
    ];
  }

  // Default 3-4 Hours Daily
  return [
    {
      slotName: lang === 'roman' ? 'Block 1 Â· Smart Learning Class' : 'Block 1 Â· Video Lesson',
      duration: '1 Hour',
      activity: 'Smart Learning A-to-Z Module',
      focusNote: lang === 'roman' ? 'Aasan Urdu+English lecture dekhein aur workflow samjhein.' : 'Complete 1–2 focused lessons with structured notes.',
    },
    {
      slotName: lang === 'roman' ? 'Block 2 Â· Hands-On Practice' : 'Block 2 Â· Hands-On Practice',
      duration: '1.5 Hours',
      activity: lang === 'roman' ? 'Practical Tool & Assignment Build' : 'Practical Assignment Execution',
      focusNote: lang === 'roman' ? 'Bina pause kiye practical assignment mukammal karein.' : 'Execute the module assignment inside real tools.',
    },
    {
      slotName: lang === 'roman' ? 'Block 3 Â· Portfolio & Outreach' : 'Block 3 Â· Portfolio & Outreach',
      duration: '45 Mins',
      activity: lang === 'roman' ? 'Portfolio Polish & Client Prep' : 'Portfolio Documentation & Outreach',
      focusNote: lang === 'roman' ? 'Har hafte ek verified portfolio case study tayar karein.' : 'Package work into clean portfolio proof and outreach.',
    },
  ];
}

// Post-payment deal matching & SL-VIP voucher logic lives in src/data/smartLearningDeals.ts



