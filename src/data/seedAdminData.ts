import {
  AdminStudentRecord,
  CourseClickRecord,
  IdeaAnalysisRecord,
  InputMethod,
  LeadStatus,
  MeetingStatus,
  PaymentTransactionRecord,
  PhysicalMeetingRecord,
  QuestionAnswerRecord,
  TelemetryActivityLog,
  ViralTelemetryRecord,
} from '../types/telemetry';
import {
  CounselorMode,
  IdeaAnswers,
  Language,
  PaymentMethod,
  StudentAnswers,
} from '../types/career';
import {
  INTERVIEW_QUESTIONS,
  generateCareerRecommendations,
  generateUniqueVoucherCode,
} from './careerData';
import {
  IDEA_QUESTIONS,
  extractCityFromIdeaQ1,
  generateIdeaBlueprint,
} from './ideaData';

interface SeedProfileSpec {
  sessionId: string;
  counselorMode: CounselorMode;
  nameAndAge: string;
  city: string;
  education: string;
  device: string;
  dailyHours?: string;
  experience?: string;
  interest?: string;
  englishLevel?: string;
  careerGoal?: string;
  biggestFear?: string;
  ideaAnswers?: IdeaAnswers;
  status: LeadStatus;
  paymentMethod?: PaymentMethod;
  transactionId?: string;
  deviceBrowser: string;
  language: Language;
  hoursAgo: number;
  voucherCopied: boolean;
  voucherRedeemed: boolean;
  checkedCount: number;
  courseAction?: CourseClickRecord['action'];
  courseIndex?: number;
  inputMix: InputMethod[];
  adminNotes: string;
  viral?: Partial<ViralTelemetryRecord>;
  meeting?: {
    bookingId: string;
    phoneWhatsApp: string;
    daysFromNow: number;
    timeSlot: string;
    campus: string;
    bringingParents: boolean;
    status: MeetingStatus;
  };
}

export function calculateGatewayFee(method: PaymentMethod, gross: number): number {
  const m = String(method || '').toLowerCase();
  if (m === 'raast') return Math.round(gross * 0.0095);
  if (m === 'jazzcash' || m === 'easypaisa') return Math.round(gross * 0.015);
  if (m === 'card') return Math.round(gross * 0.029 + 30);
  return 0;
}

function makeIsoOffset(hoursAgo: number, extraMins = 0): string {
  const d = new Date(Date.now() - hoursAgo * 3600_000 + extraMins * 60_000);
  return d.toISOString();
}

function makeFutureWeekdayDate(daysAhead: number): string {
  const d = new Date(Date.now() + daysAhead * 86400_000);
  if (d.getDay() === 0) {
    d.setDate(d.getDate() + 1);
  }
  return d.toISOString().split('T')[0];
}

const SEED_SPECS: SeedProfileSpec[] = [
  // 1. Career Mode
  {
    sessionId: 'SL-PK-1041',
    counselorMode: 'career',
    nameAndAge: 'Hamza Tariq, 21 Years',
    city: 'Lahore',
    education: 'Bachelors / University',
    device: 'Laptop / PC Hai 💻',
    dailyHours: '3–4 Hours Daily',
    experience: 'Basic Coding',
    interest: 'AI, Tech & Coding 🤖',
    englishLevel: 'Fluent English',
    careerGoal: 'Ghar Baith Kar Dollar Freelancing',
    biggestFear: 'AI Ki Wajah Se Job Khatam Hone Ka Dar',
    status: 'Paid (PKR 99)',
    paymentMethod: 'raast',
    transactionId: 'TXN-PK-849201',
    deviceBrowser: 'Desktop · Chrome 131',
    language: 'roman',
    hoursAgo: 2,
    voucherCopied: true,
    voucherRedeemed: true,
    checkedCount: 7,
    courseAction: 'Enroll Clicked',
    courseIndex: 1,
    inputMix: ['Typed', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'Enrolled in Level 2 AI Agents Bootcamp using unique SV-VIP voucher.',
    viral: { pollsCreated: 1, dnaCardsShared: 1, dailyCheckinsCount: 5, referredCount: 4, actionKitCopiedCount: 2 },
    meeting: {
      bookingId: 'MTG-4091',
      phoneWhatsApp: '0301-4428190',
      daysFromNow: 2,
      timeSlot: '01:30 PM',
      campus: 'Smart Vision Main Career Hub — Gulberg III, Lahore',
      bringingParents: true,
      status: 'Confirmed',
    },
  },
  // 2. Idea Mode — E-Commerce Clothing Brand (Lahore)
  {
    sessionId: 'SL-PK-1042',
    counselorMode: 'idea',
    nameAndAge: 'Zainab Humayun, 23, Lahore',
    city: 'Lahore',
    education: 'Bachelors / University',
    device: 'Laptop / PC Hai 💻',
    ideaAnswers: {
      nameAndAge: 'Zainab Humayun, 23, Lahore',
      ideaSummary: 'University girls ke liye breathable cotton modest co-ord & hoodie brand online launch karna',
      ideaCategory: 'E-Commerce & Online Brand',
      budget: 'PKR 10k – 50k',
      customerProblem: 'Better Quality / Trust',
      targetMarket: 'Poora Pakistan',
      currentSkills: 'Marketing / Sales Aati Hai',
      dailyTimeTimeline: '4–6 Hrs (3–6 Months Target)',
      biggestFear: 'Paisa Aur Time Doobne Ka Dar',
    },
    status: 'Paid (PKR 99)',
    paymentMethod: 'jazzcash',
    transactionId: 'TXN-PK-849195',
    deviceBrowser: 'Mobile · Safari iOS',
    language: 'roman',
    hoursAgo: 3,
    voucherCopied: true,
    voucherRedeemed: false,
    checkedCount: 6,
    courseAction: 'Enroll Clicked',
    courseIndex: 1,
    inputMix: ['Typed', 'Voice Mic', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'Mode B Founder: Adopted Zero-Inventory Pre-Order MVP before stitching batch.',
    viral: { pollsCreated: 2, dnaCardsShared: 1, dailyCheckinsCount: 6, referredCount: 6, actionKitCopiedCount: 3 },
    meeting: {
      bookingId: 'MTG-4092',
      phoneWhatsApp: '0321-8892014',
      daysFromNow: 3,
      timeSlot: '03:30 PM',
      campus: 'Smart Vision Main Career Hub — Gulberg III, Lahore',
      bringingParents: true,
      status: 'Pending',
    },
  },
  // 3. Idea Mode — AI Automation Agency (Islamabad)
  {
    sessionId: 'SL-PK-1043',
    counselorMode: 'idea',
    nameAndAge: 'Usman Farooq, 24, Islamabad',
    city: 'Islamabad / Rawalpindi',
    education: 'Bachelors / University',
    device: 'Laptop / PC Hai 💻',
    ideaAnswers: {
      nameAndAge: 'Usman Farooq, 24, Islamabad',
      ideaSummary: 'Dental clinics aur real estate agencies ke liye WhatsApp AI Appointment Automation Agency start karna',
      ideaCategory: 'IT, App & AI Tech',
      budget: 'PKR 10k – 50k',
      customerProblem: 'Saves Time / Convenience',
      targetMarket: 'International / Dollar Clients',
      currentSkills: 'Tech / Design Aata Hai',
      dailyTimeTimeline: 'Full-Time Focus',
      biggestFear: 'Customers Kaise Milenge',
    },
    status: 'Paid (PKR 99)',
    paymentMethod: 'raast',
    transactionId: 'TXN-PK-849180',
    deviceBrowser: 'Desktop · Chrome 131',
    language: 'en',
    hoursAgo: 4,
    voucherCopied: true,
    voucherRedeemed: true,
    checkedCount: 8,
    courseAction: 'Enroll Clicked',
    courseIndex: 1,
    inputMix: ['Typed', 'Typed', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'High-viability B2B AI agency idea; booked Blue Area hub review.',
    viral: { pollsCreated: 1, dnaCardsShared: 1, dailyCheckinsCount: 7, referredCount: 5, actionKitCopiedCount: 4 },
    meeting: {
      bookingId: 'MTG-4094',
      phoneWhatsApp: '0334-5519022',
      daysFromNow: 4,
      timeSlot: '05:30 PM',
      campus: 'Smart Vision Blue Area Center — Islamabad',
      bringingParents: false,
      status: 'Confirmed',
    },
  },
  // 4. Career Mode
  {
    sessionId: 'SL-PK-1044',
    counselorMode: 'career',
    nameAndAge: 'Ayesha Siddiqui, 19 Years',
    city: 'Karachi',
    education: 'Inter (FSc / ICS / ICom / FA)',
    device: 'Sirf Mobile Hai 📱',
    dailyHours: '3–4 Hours Daily',
    experience: 'Thora Bohat Canva / Office',
    interest: 'Design, Video & Creativity 🎨',
    englishLevel: 'Samajh Leta Hoon (Intermediate)',
    careerGoal: 'Ghar Baith Kar Dollar Freelancing',
    biggestFear: 'Parents Ko Convince Karna Hai',
    status: 'Paid (PKR 99)',
    paymentMethod: 'jazzcash',
    transactionId: 'TXN-PK-849172',
    deviceBrowser: 'Mobile · Safari iOS',
    language: 'roman',
    hoursAgo: 5,
    voucherCopied: true,
    voucherRedeemed: false,
    checkedCount: 5,
    courseAction: 'WhatsApp Advisor',
    courseIndex: 1,
    inputMix: ['Voice Mic', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Voice Mic'],
    adminNotes: 'Used Voice Mic on Q1 and Q10. Sent Parents Brief to father.',
    viral: { pollsCreated: 1, dnaCardsShared: 1, dailyCheckinsCount: 4, referredCount: 3, actionKitCopiedCount: 1 },
  },
  // 5. Idea Mode — Mobile Repair & Accessories Shop (Faisalabad)
  {
    sessionId: 'SL-PK-1045',
    counselorMode: 'idea',
    nameAndAge: 'Bilal Raza, 21, Faisalabad',
    city: 'Faisalabad',
    education: 'Diploma / Other',
    device: 'Sirf Mobile Hai 📱',
    ideaAnswers: {
      nameAndAge: 'Bilal Raza, 21, Faisalabad',
      ideaSummary: 'Faisalabad mein doorstep mobile screen repair aur verified phone accessories service start karna',
      ideaCategory: 'Physical / Local Business',
      budget: 'PKR 10k – 50k',
      customerProblem: 'Saves Time / Convenience',
      targetMarket: 'Apne Shehar Ke Log',
      currentSkills: 'Business Experience Hai',
      dailyTimeTimeline: 'Full-Time Focus',
      biggestFear: 'Paisa Aur Time Doobne Ka Dar',
    },
    status: 'Paid (PKR 99)',
    paymentMethod: 'easypaisa',
    transactionId: 'TXN-PK-849160',
    deviceBrowser: 'Mobile · Chrome Android',
    language: 'roman',
    hoursAgo: 6,
    voucherCopied: true,
    voucherRedeemed: false,
    checkedCount: 4,
    courseAction: 'Syllabus Viewed',
    courseIndex: 0,
    inputMix: ['Voice Mic', 'Voice Mic', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'Lean pivot: Home-service WhatsApp booking instead of renting expensive market shop.',
    viral: { pollsCreated: 1, dnaCardsShared: 0, dailyCheckinsCount: 3, referredCount: 2, actionKitCopiedCount: 2 },
  },
  // 6. Idea Mode — Spoken English & IELTS Online Coaching (Karachi)
  {
    sessionId: 'SL-PK-1046',
    counselorMode: 'idea',
    nameAndAge: 'Hira Mansoor, 25, Karachi',
    city: 'Karachi',
    education: 'Bachelors / University',
    device: 'Laptop / PC Hai 💻',
    ideaAnswers: {
      nameAndAge: 'Hira Mansoor, 25, Karachi',
      ideaSummary: 'Working professionals aur graduates ke liye WhatsApp + Zoom Spoken English & Interview Coaching',
      ideaCategory: 'Agency / Freelance Service',
      budget: 'Zero / Sirf Mehnat',
      customerProblem: 'Better Quality / Trust',
      targetMarket: 'Poora Pakistan',
      currentSkills: 'Marketing / Sales Aati Hai',
      dailyTimeTimeline: '2–3 Hrs (1–3 Months Target)',
      biggestFear: 'Customers Kaise Milenge',
    },
    status: 'Paid (PKR 99)',
    paymentMethod: 'card',
    transactionId: 'TXN-PK-849149',
    deviceBrowser: 'Desktop · Chrome 131',
    language: 'en',
    hoursAgo: 8,
    voucherCopied: true,
    voucherRedeemed: true,
    checkedCount: 7,
    courseAction: 'Enroll Clicked',
    courseIndex: 2,
    inputMix: ['Typed', 'Typed', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: '83% Viability — zero capital risk, launching 7-day free trial batch.',
    viral: { pollsCreated: 2, dnaCardsShared: 1, dailyCheckinsCount: 5, referredCount: 7, actionKitCopiedCount: 3 },
  },
  // 7. Career Mode
  {
    sessionId: 'SL-PK-1047',
    counselorMode: 'career',
    nameAndAge: 'Saad Mehmood, 20 Years',
    city: 'Wah Cantt',
    education: 'Inter (FSc / ICS / ICom / FA)',
    device: 'Jald Laptop Lunga 🔄',
    dailyHours: '3–4 Hours Daily',
    experience: 'Bilkul Zero (Beginner)',
    interest: 'AI, Tech & Coding 🤖',
    englishLevel: 'Samajh Leta Hoon (Intermediate)',
    careerGoal: 'Ghar Baith Kar Dollar Freelancing',
    biggestFear: 'Samajh Nahi Aata Kahan Se Shuru Karun',
    status: 'Paid (PKR 99)',
    paymentMethod: 'raast',
    transactionId: 'TXN-PK-849119',
    deviceBrowser: 'Mobile · Chrome Android',
    language: 'roman',
    hoursAgo: 10,
    voucherCopied: true,
    voucherRedeemed: false,
    checkedCount: 3,
    courseAction: 'WhatsApp Advisor',
    courseIndex: 0,
    inputMix: ['Voice Mic', 'Typed', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'Buying laptop next week, starting Level 1 Foundation first.',
    viral: { pollsCreated: 0, dnaCardsShared: 1, dailyCheckinsCount: 2, referredCount: 1, actionKitCopiedCount: 1 },
  },
  // 8. Idea Mode — Frozen Homemade Food Cloud Kitchen (Multan - Paywall Unpaid)
  {
    sessionId: 'SL-PK-1048',
    counselorMode: 'idea',
    nameAndAge: 'Sadia Nawaz, 27, Multan',
    city: 'Multan',
    education: 'Bachelors / University',
    device: 'Sirf Mobile Hai 📱',
    ideaAnswers: {
      nameAndAge: 'Sadia Nawaz, 27, Multan',
      ideaSummary: 'Hostel students aur working couples ke liye hygienic frozen meals cloud kitchen',
      ideaCategory: 'Physical / Local Business',
      budget: 'PKR 10k – 50k',
      customerProblem: 'Better Quality / Trust',
      targetMarket: 'Apne Shehar Ke Log',
    },
    status: 'Paywall Reached - Unpaid',
    paymentMethod: 'easypaisa',
    deviceBrowser: 'Mobile · Chrome Android',
    language: 'roman',
    hoursAgo: 11,
    voucherCopied: false,
    voucherRedeemed: false,
    checkedCount: 0,
    inputMix: ['Typed', 'Voice Mic', 'Chip', 'Chip'],
    adminNotes: 'Mode B Unpaid lead — clicked Easypaisa, high-intent Multan food brand.',
  },
  // 9. Career Mode
  {
    sessionId: 'SL-PK-1049',
    counselorMode: 'career',
    nameAndAge: 'Mahnoor Khalid, 21 Years',
    city: 'Lahore',
    education: 'Bachelors / University',
    device: 'Laptop / PC Hai 💻',
    dailyHours: '3–4 Hours Daily',
    experience: 'Thora Bohat Canva / Office',
    interest: 'Design, Video & Creativity 🎨',
    englishLevel: 'Samajh Leta Hoon (Intermediate)',
    careerGoal: 'Ghar Baith Kar Dollar Freelancing',
    biggestFear: 'Parents Ko Convince Karna Hai',
    status: 'Paid (PKR 99)',
    paymentMethod: 'jazzcash',
    transactionId: 'TXN-PK-849062',
    deviceBrowser: 'Desktop · Chrome 131',
    language: 'roman',
    hoursAgo: 14,
    voucherCopied: true,
    voucherRedeemed: true,
    checkedCount: 8,
    courseAction: 'Enroll Clicked',
    courseIndex: 1,
    inputMix: ['Typed', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'Printed PDF report + Parents Brief.',
    viral: { pollsCreated: 1, dnaCardsShared: 1, dailyCheckinsCount: 6, referredCount: 3, actionKitCopiedCount: 2 },
    meeting: {
      bookingId: 'MTG-4085',
      phoneWhatsApp: '0333-4190772',
      daysFromNow: 1,
      timeSlot: '11:00 AM',
      campus: 'Smart Vision Main Career Hub — Gulberg III, Lahore',
      bringingParents: false,
      status: 'Completed',
    },
  },
  // 10. Idea Mode — Custom Shopify & Meta Ads Studio (Lahore)
  {
    sessionId: 'SL-PK-1050',
    counselorMode: 'idea',
    nameAndAge: 'Daniyal Qureshi, 26, Lahore',
    city: 'Lahore',
    education: 'Bachelors / University',
    device: 'Laptop / PC Hai 💻',
    ideaAnswers: {
      nameAndAge: 'Daniyal Qureshi, 26, Lahore',
      ideaSummary: 'Pakistani textile exporters ke liye D2C Shopify + Meta Ads growth studio',
      ideaCategory: 'Agency / Freelance Service',
      budget: 'PKR 50k – 3 Lakh',
      customerProblem: 'Saves Time / Convenience',
      targetMarket: 'International / Dollar Clients',
      currentSkills: 'Marketing / Sales Aati Hai',
      dailyTimeTimeline: 'Full-Time Focus',
      biggestFear: 'Technical / Website Samajh Nahi Aati',
    },
    status: 'Paid (PKR 99)',
    paymentMethod: 'raast',
    transactionId: 'TXN-PK-849048',
    deviceBrowser: 'Desktop · Firefox 132',
    language: 'en',
    hoursAgo: 17,
    voucherCopied: true,
    voucherRedeemed: false,
    checkedCount: 5,
    courseAction: 'Syllabus Viewed',
    courseIndex: 1,
    inputMix: ['Typed', 'Typed', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: '88% Viability Score — high budget + international market fit.',
    viral: { pollsCreated: 1, dnaCardsShared: 1, dailyCheckinsCount: 4, referredCount: 2, actionKitCopiedCount: 2 },
  },
  // 11. Career Mode
  {
    sessionId: 'SL-PK-1051',
    counselorMode: 'career',
    nameAndAge: 'Fahad Raza, 17 Years',
    city: 'Multan',
    education: 'Matric',
    device: 'Sirf Mobile Hai 📱',
    status: 'Paywall Reached - Unpaid',
    paymentMethod: 'jazzcash',
    deviceBrowser: 'Mobile · Chrome Android',
    language: 'roman',
    hoursAgo: 20,
    voucherCopied: false,
    voucherRedeemed: false,
    checkedCount: 0,
    inputMix: ['Typed', 'Typed', 'Chip', 'Chip'],
    adminNotes: 'High-intent Matric student on mobile-only mode.',
  },
  // 12. Career Mode
  {
    sessionId: 'SL-PK-1052',
    counselorMode: 'career',
    nameAndAge: 'Sanaullah Khan, 19 Years',
    city: 'Rawalpindi',
    education: 'Inter (FSc / ICS / ICom / FA)',
    device: 'Sirf Mobile Hai 📱',
    dailyHours: '6+ Hours Full Focus',
    experience: 'Bilkul Zero (Beginner)',
    interest: 'Marketing, Ads & Sales 📈',
    englishLevel: 'Basic / Urdu Behtar Hai',
    careerGoal: 'Apna Online Brand / Business',
    biggestFear: 'Samajh Nahi Aata Kahan Se Shuru Karun',
    status: 'Paid (PKR 99)',
    paymentMethod: 'easypaisa',
    transactionId: 'TXN-PK-849021',
    deviceBrowser: 'Mobile · Samsung Internet',
    language: 'roman',
    hoursAgo: 25,
    voucherCopied: true,
    voucherRedeemed: false,
    checkedCount: 4,
    courseAction: 'Syllabus Viewed',
    courseIndex: 0,
    inputMix: ['Voice Mic', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Voice Mic'],
    adminNotes: 'Very active voice mic user in Roman Urdu mode.',
    viral: { pollsCreated: 0, dnaCardsShared: 1, dailyCheckinsCount: 3, referredCount: 2, actionKitCopiedCount: 1 },
  },
  // 13. Career Mode
  {
    sessionId: 'SL-PK-1053',
    counselorMode: 'career',
    nameAndAge: 'Eman Fatima, 22 Years',
    city: 'Lahore',
    education: 'Bachelors / University',
    device: 'Laptop / PC Hai 💻',
    dailyHours: '3–4 Hours Daily',
    experience: 'Basic Coding',
    interest: 'AI, Tech & Coding 🤖',
    englishLevel: 'Fluent English',
    careerGoal: 'Bari Company Mein High-Paying Job',
    biggestFear: 'AI Ki Wajah Se Job Khatam Hone Ka Dar',
    status: 'Paid (PKR 99)',
    paymentMethod: 'raast',
    transactionId: 'TXN-PK-848994',
    deviceBrowser: 'Desktop · Chrome 131',
    language: 'en',
    hoursAgo: 31,
    voucherCopied: true,
    voucherRedeemed: true,
    checkedCount: 10,
    courseAction: 'Enroll Clicked',
    courseIndex: 1,
    inputMix: ['Typed', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'Completed 100% of Month 1 & 2 milestones.',
    viral: { pollsCreated: 1, dnaCardsShared: 1, dailyCheckinsCount: 7, referredCount: 5, actionKitCopiedCount: 3 },
  },
  // 14. Career Mode
  {
    sessionId: 'SL-PK-1054',
    counselorMode: 'career',
    nameAndAge: 'Taimoor Hassan, 20 Years',
    city: 'Faisalabad',
    education: 'Inter (FSc / ICS / ICom / FA)',
    device: 'Laptop / PC Hai 💻',
    status: 'Paywall Reached - Unpaid',
    paymentMethod: 'raast',
    deviceBrowser: 'Tablet · Chrome',
    language: 'roman',
    hoursAgo: 38,
    voucherCopied: false,
    voucherRedeemed: false,
    checkedCount: 0,
    inputMix: ['Typed', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'Ideal candidate for Raast recovery follow-up.',
  },
  // 15. Career Mode
  {
    sessionId: 'SL-PK-1055',
    counselorMode: 'career',
    nameAndAge: 'Zara Nawaz, 23 Years',
    city: 'Islamabad / Rawalpindi',
    education: 'Bachelors / University',
    device: 'Laptop / PC Hai 💻',
    dailyHours: '1–2 Hours Daily',
    experience: 'Basic Marketing / Design',
    interest: 'Marketing, Ads & Sales 📈',
    englishLevel: 'Fluent English',
    careerGoal: 'Ghar Baith Kar Dollar Freelancing',
    biggestFear: 'Jaldi Earning Karni Hai',
    status: 'Paid (PKR 99)',
    paymentMethod: 'raast',
    transactionId: 'TXN-PK-848963',
    deviceBrowser: 'Desktop · Safari macOS',
    language: 'en',
    hoursAgo: 44,
    voucherCopied: false,
    voucherRedeemed: false,
    checkedCount: 6,
    courseAction: 'Enroll Clicked',
    courseIndex: 1,
    inputMix: ['Typed', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip', 'Chip'],
    adminNotes: 'Requested Meta & TikTok Ads bootcamp syllabus.',
    viral: { pollsCreated: 0, dnaCardsShared: 1, dailyCheckinsCount: 2, referredCount: 1, actionKitCopiedCount: 1 },
  },
  // 16. Career Mode (Live In Progress)
  {
    sessionId: 'SL-PK-1056',
    counselorMode: 'career',
    nameAndAge: 'Alishba Javed, 18 Years',
    city: 'Multan',
    education: 'Inter (FSc / ICS / ICom / FA)',
    device: 'Sirf Mobile Hai 📱',
    status: 'In Progress',
    deviceBrowser: 'Mobile · Chrome Android',
    language: 'roman',
    hoursAgo: 1,
    voucherCopied: false,
    voucherRedeemed: false,
    checkedCount: 0,
    inputMix: ['Typed', 'Chip'],
    adminNotes: 'Currently active in free Q1–Q4 chat phase.',
  },
];

export function buildSeedDataset(): {
  students: AdminStudentRecord[];
  logs: TelemetryActivityLog[];
} {
  const students: AdminStudentRecord[] = [];
  const logs: TelemetryActivityLog[] = [];
  const usedVouchers = new Set<string>();

  SEED_SPECS.forEach((spec, idx) => {
    const isIdea = spec.counselorMode === 'idea';

    const answers: StudentAnswers = {
      nameAndAge: spec.nameAndAge,
      city: spec.city,
      education: spec.education,
      device: spec.device,
      dailyHours: spec.dailyHours,
      experience: spec.experience,
      interest: spec.interest,
      englishLevel: spec.englishLevel,
      careerGoal: spec.careerGoal,
      biggestFear: spec.biggestFear,
    };

    const ideaBlueprint = isIdea && spec.ideaAnswers
      ? generateIdeaBlueprint(spec.ideaAnswers, spec.language)
      : null;

    const tracks = ideaBlueprint
      ? [ideaBlueprint.matchedTrack]
      : generateCareerRecommendations(answers, spec.language);
    const primaryTrack = tracks[0];
    const allTasks = primaryTrack.roadmapPhases.flatMap((p) => p.tasks);
    const checkedTaskIds = allTasks.slice(0, spec.checkedCount).map((t) => t.id);
    const roadmapCompletionPercent =
      spec.status === 'Paid (PKR 99)' && allTasks.length > 0
        ? Math.round((checkedTaskIds.length / allTasks.length) * 100)
        : 0;

    const cleanName = spec.nameAndAge.split(',')[0].trim();
    const firstName = cleanName.charAt(0).toUpperCase() + cleanName.slice(1);
    const ageGroup = spec.nameAndAge.split(',')[1]?.trim() || '21 Years';
    const voucherCode = generateUniqueVoucherCode(usedVouchers);
    usedVouchers.add(voucherCode);

    const qaTranscript: QuestionAnswerRecord[] = [];
    if (isIdea && spec.ideaAnswers) {
      const maxQ = spec.status === 'Paid (PKR 99)' ? 9 : 4;
      for (let i = 0; i < maxQ; i++) {
        const q = IDEA_QUESTIONS[i];
        const ans =
          spec.ideaAnswers[q.id] ||
          q.chips[0] ||
          q.options?.[0]?.roman ||
          q.placeholder.roman ||
          'Completed';
        const inputMethod = spec.inputMix[i] || 'Chip';
        const ts = makeIsoOffset(spec.hoursAgo, i * 2);

        qaTranscript.push({
          questionNumber: q.number,
          questionId: q.id,
          questionText: q.prompt[spec.language],
          answerText: ans,
          inputMethod,
          timestamp: ts,
        });

        if (inputMethod === 'Voice Mic') {
          logs.push({
            id: `log-mic-${spec.sessionId}-${i}`,
            sessionId: spec.sessionId,
            studentName: firstName,
            eventType: 'VOICE_MIC_USED',
            description: `Used Urdu/English voice mic on Idea Q${q.number} (${q.label.en})`,
            devicePlatform: spec.deviceBrowser,
            timestamp: ts,
          });
        }

        logs.push({
          id: `log-qa-${spec.sessionId}-${i}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'QUESTION_ANSWERED',
          description: `Answered Idea Q${q.number} (${q.label.en}): "${ans}" [${inputMethod}]`,
          devicePlatform: spec.deviceBrowser,
          timestamp: ts,
        });
      }
    } else {
      const maxQ =
        spec.status === 'Paid (PKR 99)'
          ? 10
          : spec.status === 'Paywall Reached - Unpaid'
          ? 4
          : 2;

      for (let i = 0; i < maxQ; i++) {
        const q = INTERVIEW_QUESTIONS[i];
        const ans = answers[q.id] || q.chips[0] || '';
        const inputMethod = spec.inputMix[i] || 'Chip';
        const ts = makeIsoOffset(spec.hoursAgo, i * 2);

        qaTranscript.push({
          questionNumber: q.number,
          questionId: q.id,
          questionText: q.prompt[spec.language],
          answerText: ans,
          inputMethod,
          timestamp: ts,
        });

        if (inputMethod === 'Voice Mic') {
          logs.push({
            id: `log-mic-${spec.sessionId}-${i}`,
            sessionId: spec.sessionId,
            studentName: firstName,
            eventType: 'VOICE_MIC_USED',
            description: `Used Urdu/English voice mic on Q${q.number} (${q.label.en})`,
            devicePlatform: spec.deviceBrowser,
            timestamp: ts,
          });
        }

        logs.push({
          id: `log-qa-${spec.sessionId}-${i}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'QUESTION_ANSWERED',
          description: `Answered Q${q.number} (${q.label.en}): "${ans}" [${inputMethod}]`,
          devicePlatform: spec.deviceBrowser,
          timestamp: ts,
        });
      }
    }

    logs.push({
      id: `log-sess-${spec.sessionId}`,
      sessionId: spec.sessionId,
      studentName: firstName,
      eventType: 'SESSION_STARTED',
      description: `Started session from ${spec.city} (${spec.deviceBrowser})`,
      devicePlatform: spec.deviceBrowser,
      timestamp: makeIsoOffset(spec.hoursAgo, -3),
    });

    logs.push({
      id: `log-mode-${spec.sessionId}`,
      sessionId: spec.sessionId,
      studentName: firstName,
      eventType: 'MODE_SELECTED',
      description: `Selected ${isIdea ? 'Mode B — Idea Validator & Blueprint' : 'Mode A — Career & Skill Roadmap'}`,
      devicePlatform: spec.deviceBrowser,
      timestamp: makeIsoOffset(spec.hoursAgo, -2),
    });

    logs.push({
      id: `log-chat-${spec.sessionId}`,
      sessionId: spec.sessionId,
      studentName: firstName,
      eventType: 'CHAT_STARTED',
      description: `Entered Fatima Zara AI Counselor chat (${spec.language === 'roman' ? 'Roman Urdu' : 'English'})`,
      devicePlatform: spec.deviceBrowser,
      timestamp: makeIsoOffset(spec.hoursAgo, -1),
    });

    let payment: PaymentTransactionRecord | undefined;
    const courseClicks: CourseClickRecord[] = [];
    let ideaAnalysis: IdeaAnalysisRecord | undefined;

    if (isIdea && spec.ideaAnswers && ideaBlueprint) {
      ideaAnalysis = {
        ideaTitle: ideaBlueprint.ideaTitle,
        ideaCategory: ideaBlueprint.ideaCategory,
        ideaDescription: spec.ideaAnswers.ideaSummary || ideaBlueprint.ideaTitle,
        budgetTier: ideaBlueprint.budgetTier,
        viabilityScore: ideaBlueprint.viabilityScore,
        pivotNeeded: ideaBlueprint.pivotNeeded,
        pivotSummary: ideaBlueprint.pivotSummary,
      };
      logs.push({
        id: `log-idea-${spec.sessionId}`,
        sessionId: spec.sessionId,
        studentName: firstName,
        eventType: 'IDEA_SUBMITTED',
        description: `Submitted Idea (${ideaAnalysis.ideaCategory}): "${ideaAnalysis.ideaTitle}" · Viability ${ideaAnalysis.viabilityScore}%`,
        devicePlatform: spec.deviceBrowser,
        timestamp: makeIsoOffset(spec.hoursAgo, 6),
      });
    }

    if (spec.status !== 'In Progress') {
      logs.push({
        id: `log-pw-${spec.sessionId}`,
        sessionId: spec.sessionId,
        studentName: firstName,
        eventType: 'PAYWALL_REACHED',
        description: `Completed Q4 (${isIdea ? spec.ideaAnswers?.budget || 'Idea' : spec.device}) and triggered PKR 99 Paywall`,
        devicePlatform: spec.deviceBrowser,
        timestamp: makeIsoOffset(spec.hoursAgo, 8),
      });

      if (spec.paymentMethod) {
        logs.push({
          id: `log-pm-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'PAYMENT_METHOD_SELECTED',
          description: `Selected ${spec.paymentMethod.toUpperCase()} tab in PKR 99 Paywall`,
          devicePlatform: spec.deviceBrowser,
          timestamp: makeIsoOffset(spec.hoursAgo, 9),
        });
      }
    }

    if (spec.status === 'Paid (PKR 99)' && spec.paymentMethod) {
      const fee = calculateGatewayFee(spec.paymentMethod, 99);
      payment = {
        transactionId: spec.transactionId || `TXN-PK-${849000 + idx}`,
        method: spec.paymentMethod,
        grossAmountPkr: 99,
        gatewayFeePkr: fee,
        netAmountPkr: 99 - fee,
        timestamp: makeIsoOffset(spec.hoursAgo, 10),
        status: 'Verified',
      };

      logs.push({
        id: `log-paid-${spec.sessionId}`,
        sessionId: spec.sessionId,
        studentName: firstName,
        eventType: 'PAYMENT_VERIFIED',
        description: `Verified PKR 99 via ${spec.paymentMethod.toUpperCase()} (${payment.transactionId}) · Net PKR ${payment.netAmountPkr}`,
        devicePlatform: spec.deviceBrowser,
        timestamp: payment.timestamp,
      });

      logs.push({
        id: `log-rm-${spec.sessionId}`,
        sessionId: spec.sessionId,
        studentName: firstName,
        eventType: 'ROADMAP_GENERATED',
        description: isIdea
          ? `Generated Idea Blueprint (${ideaAnalysis?.viabilityScore}% Viability) · Matched ${primaryTrack.title}`
          : `Matched #1 Skill: ${primaryTrack.title} · Voucher ${voucherCode}`,
        devicePlatform: spec.deviceBrowser,
        timestamp: makeIsoOffset(spec.hoursAgo, 21),
      });

      if (spec.voucherCopied) {
        logs.push({
          id: `log-vc-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'VOUCHER_COPIED',
          description: `Copied VIP Smart Learning voucher ${voucherCode} (PKR 1,000 Off)`,
          devicePlatform: spec.deviceBrowser,
          timestamp: makeIsoOffset(spec.hoursAgo, 23),
        });
      }

      if (spec.checkedCount > 0 && allTasks[0]) {
        logs.push({
          id: `log-task-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'ROADMAP_TASK_CHECKED',
          description: `Ticked ${spec.checkedCount} tasks (Latest: ${allTasks[Math.min(spec.checkedCount - 1, allTasks.length - 1)].title}) — ${roadmapCompletionPercent}%`,
          devicePlatform: spec.deviceBrowser,
          timestamp: makeIsoOffset(spec.hoursAgo, 25),
        });
      }

      if (spec.courseAction && primaryTrack.courses[spec.courseIndex ?? 1]) {
        const course = primaryTrack.courses[spec.courseIndex ?? 1];
        const clickTs = makeIsoOffset(spec.hoursAgo, 28);
        courseClicks.push({
          action: spec.courseAction,
          courseName: course.title,
          timestamp: clickTs,
        });
        logs.push({
          id: `log-course-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'COURSE_FUNNEL_CLICKED',
          description: `${spec.courseAction}: "${course.title}"`,
          devicePlatform: spec.deviceBrowser,
          timestamp: clickTs,
        });
      }

      // Seed Viral Growth Logs
      if (spec.viral?.pollsCreated) {
        logs.push({
          id: `log-poll-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'POLL_CREATED',
          description: `Generated Anonymous Friend Poll (smartvision.pk/poll/${spec.sessionId.slice(-4)})`,
          devicePlatform: spec.deviceBrowser,
          timestamp: makeIsoOffset(spec.hoursAgo, 29),
        });
      }
      if (spec.viral?.dnaCardsShared) {
        logs.push({
          id: `log-dna-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'DNA_CARD_SHARED',
          description: `Shared Verified ${isIdea ? 'Founder' : 'Career'} DNA Badge Card`,
          devicePlatform: spec.deviceBrowser,
          timestamp: makeIsoOffset(spec.hoursAgo, 30),
        });
      }
      if (spec.viral?.dailyCheckinsCount) {
        logs.push({
          id: `log-chk-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'DAILY_CHECKIN_COMPLETED',
          description: `Completed Day ${spec.viral.dailyCheckinsCount} Accountability Streak Check-In`,
          devicePlatform: spec.deviceBrowser,
          timestamp: makeIsoOffset(spec.hoursAgo, 31),
        });
      }
      if (spec.viral?.actionKitCopiedCount) {
        logs.push({
          id: `log-kit-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'ACTION_KIT_COPIED',
          description: `Copied Day-1 Action Kit script for outreach`,
          devicePlatform: spec.deviceBrowser,
          timestamp: makeIsoOffset(spec.hoursAgo, 31),
        });
      }
      if ((spec.viral?.referredCount || 0) >= 3) {
        logs.push({
          id: `log-ref-${spec.sessionId}`,
          sessionId: spec.sessionId,
          studentName: firstName,
          eventType: 'REFERRAL_LINK_COPIED',
          description: `Copied Referral Link · ${spec.viral?.referredCount} friends joined`,
          devicePlatform: spec.deviceBrowser,
          timestamp: makeIsoOffset(spec.hoursAgo, 32),
        });
      }
    }

    let physicalMeeting: PhysicalMeetingRecord | undefined;
    if (spec.meeting) {
      const dateStr = makeFutureWeekdayDate(spec.meeting.daysFromNow);
      const bookedAt = makeIsoOffset(spec.hoursAgo, 33);
      physicalMeeting = {
        bookingId: spec.meeting.bookingId,
        studentName: firstName,
        phoneWhatsApp: spec.meeting.phoneWhatsApp,
        date: dateStr,
        timeSlot: spec.meeting.timeSlot,
        campus: spec.meeting.campus,
        bringingParents: spec.meeting.bringingParents,
        recommendedSkill: primaryTrack.title,
        status: spec.meeting.status,
        bookedAt,
      };
      logs.push({
        id: `log-mtg-${spec.sessionId}`,
        sessionId: spec.sessionId,
        studentName: firstName,
        eventType: 'MEETING_BOOKED',
        description: `Booked 1-on-1 Physical Meeting (${spec.meeting.bookingId}) for ${dateStr} at ${spec.meeting.timeSlot} · Parents: ${spec.meeting.bringingParents ? 'Yes' : 'No'}`,
        devicePlatform: spec.deviceBrowser,
        timestamp: bookedAt,
      });
    }

    const viralTelemetry: ViralTelemetryRecord = {
      pollsCreated: spec.viral?.pollsCreated || 0,
      dnaCardsShared: spec.viral?.dnaCardsShared || 0,
      dailyCheckinsCount: spec.viral?.dailyCheckinsCount || 0,
      referralCode: `SV-${firstName.toUpperCase().slice(0, 4)}-${spec.sessionId.slice(-3)}`,
      referredCount: spec.viral?.referredCount || 0,
      actionKitCopiedCount: spec.viral?.actionKitCopiedCount || 0,
    };

    students.push({
      sessionId: spec.sessionId,
      counselorMode: spec.counselorMode,
      name: firstName,
      ageGroup,
      city: isIdea && spec.ideaAnswers ? extractCityFromIdeaQ1(spec.ideaAnswers.nameAndAge) : spec.city,
      education: spec.education,
      device: spec.device,
      deviceBrowser: spec.deviceBrowser,
      language: spec.language,
      status: spec.status,
      answers,
      ideaAnswers: spec.ideaAnswers,
      ideaAnalysis,
      viralTelemetry,
      qaTranscript,
      recommendedSkill:
        spec.status === 'In Progress' ? 'Pending Q4 Completion' : primaryTrack.title,
      backupSkills:
        spec.status === 'In Progress' ? [] : tracks.slice(1).map((t) => t.title),
      voucherCode,
      voucherCopied: spec.voucherCopied,
      voucherRedeemed: spec.voucherRedeemed,
      roadmapCompletionPercent,
      checkedTaskIds,
      courseClicks,
      payment,
      lastPaymentMethodSelected: spec.paymentMethod,
      physicalMeeting,
      adminNotes: spec.adminNotes,
      createdAt: makeIsoOffset(spec.hoursAgo, -3),
      lastActiveAt: makeIsoOffset(spec.hoursAgo, 35),
    });
  });

  logs.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  students.sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));

  return { students, logs };
}
