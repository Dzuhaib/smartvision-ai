/**
 * Smart Vision Career Agent - Official 7-Submit, 27-Question Career Discovery Assessment Bank
 * Step 3: Complete verbatim question bank with formatting utilities for LLM agents
 */

import type { QuestionId, CareerAssessmentInput } from './careerSchema';

// ============================================================================
// SECTION 1: TYPE DEFINITIONS
// ============================================================================

export type SubmitNumber = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type InputType = 'voice_text' | 'mcq_with_other' | 'visual_choice_with_other';
export type MCQOptionKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'OTHER';

export interface MCQOption {
  key: MCQOptionKey;
  label: string;
  isOtherCustomInput?: boolean;
}

export interface CareerQuestion {
  questionId: QuestionId;
  submitNumber: SubmitNumber;
  submitTitleUrdu: string;
  inputType: InputType;
  diagnosticTag: string;
  promptText: string;
  options?: MCQOption[];
}

export interface CareerSubmit {
  submitNumber: SubmitNumber;
  titleUrdu: string;
  questionIds: QuestionId[];
}

export interface FormattedAssessmentTranscript {
  sessionId: string;
  userName: string;
  city: string;
  preferredLanguage: string;
  submits: Array<{
    submitNumber: SubmitNumber;
    submitTitleUrdu: string;
    questions: Array<{
      questionId: QuestionId;
      diagnosticTag: string;
      fullPrompt: string;
      selectedOptionKey: MCQOptionKey | 'UNANSWERED';
      selectedOptionLabel: string;
      textResponse: string;
      responseTimeSeconds: number;
    }>;
  }>;
  generatedAt: string;
}

// ============================================================================
// SECTION 2: 7 SUBMIT DEFINITIONS
// ============================================================================

export const CAREER_SUBMITS: readonly CareerSubmit[] = [
  {
    submitNumber: 1,
    titleUrdu: 'بنیادی پہچان، روح کی تسکین اور اصل محرک',
    questionIds: ['Q01', 'Q02', 'Q03', 'Q04']
  },
  {
    submitNumber: 2,
    titleUrdu: 'ذہنی ساخت اور سیکھنے کا DNA',
    questionIds: ['Q05', 'Q06', 'Q07', 'Q08']
  },
  {
    submitNumber: 3,
    titleUrdu: 'فطری رجحان اور روح کی گہرائی',
    questionIds: ['Q09', 'Q10', 'Q11', 'Q12']
  },
  {
    submitNumber: 4,
    titleUrdu: 'شخصیت، ڈسپلن اور دباؤ کا ردِعمل',
    questionIds: ['Q13', 'Q14', 'Q15', 'Q16']
  },
  {
    submitNumber: 5,
    titleUrdu: 'عملی مہارت اور مسئلہ حل کرنے کی صلاحیت',
    questionIds: ['Q17', 'Q18', 'Q19', 'Q20']
  },
  {
    submitNumber: 6,
    titleUrdu: 'مالی حقیقت، وسائل اور کمانے کی ٹائم لائن',
    questionIds: ['Q21', 'Q22', 'Q23', 'Q24']
  },
  {
    submitNumber: 7,
    titleUrdu: 'پوشیدہ رکاوٹیں اور حتمی عزم',
    questionIds: ['Q25', 'Q26', 'Q27']
  }
] as const;

// ============================================================================
// SECTION 3: COMPLETE 27-QUESTION BANK (VERBATIM)
// ============================================================================

export const CAREER_QUESTIONS_27: readonly CareerQuestion[] = [
  // SUBMIT 01: بنیادی پہچان، روح کی تسکین اور اصل محرک
  {
    questionId: 'Q01',
    submitNumber: 1,
    submitTitleUrdu: 'بنیادی پہچان، روح کی تسکین اور اصل محرک',
    inputType: 'voice_text',
    diagnosticTag: 'Identity & Core Fulfillment',
    promptText: 'Apna mukhtasir taaruf karwaiye (umar, taleem aur maujooda masroofiyat) — aur saath hi apni zindagi ka koi ek aisa lamha ya kaam batayein jisay mukammal karne ke baad aapko andar se sacha fakhr aur sukoon mehsoos hua ho?'
  },
  {
    questionId: 'Q02',
    submitNumber: 1,
    submitTitleUrdu: 'بنیادی پہچان، روح کی تسکین اور اصل محرک',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Flow State Test',
    promptText: 'Jab aap kisi kaam mein itnay magan ho jayein ke waqt guzarne ka ehsaas hi na rahe, to woh kaam kis noiyat ka hota hai?',
    options: [
      { key: 'A', label: 'Kisi uljhay hue maslay ki teh tak pahunchna, tehqeeq (research) karna ya kisi cheez ko theek karna (Doctor / Engineer / Analyst)' },
      { key: 'B', label: 'Apne khayalat ko alfaaz, awaaz, design ya kisi hunar ke zariye bayan karna (Writer / Singer / Designer)' },
      { key: 'C', label: 'Logon ko qail (convince) karna, kisi team ki qayadat karna ya koi nayi deal/plan banana (Lawyer / Sales / Entrepreneur)' },
      { key: 'D', label: 'Kisi insaan ki takleef kam karna, usay samajhna ya uski behtari ke liye kaam karna (Psychologist / Doctor / Educator)' },
      { key: 'E', label: 'Other: (Agar aapki kaifiyat is se mukhtalif hai to yahan khud likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q03',
    submitNumber: 1,
    submitTitleUrdu: 'بنیادی پہچان، روح کی تسکین اور اصل محرک',
    inputType: 'voice_text',
    diagnosticTag: '5-Year Unconstrained Vision',
    promptText: 'Agar agle 5 saal aap par kisi maali majboori ya logon ke taano ka koi dabao na ho, to aap kis mahaul mein aur kis tarah ka kaam karte hue khud ko dekhte hain? Woh kaunsa khwab hai jo aapke andar abhi tak zinda hai?'
  },
  {
    questionId: 'Q04',
    submitNumber: 1,
    submitTitleUrdu: 'بنیادی پہچان، روح کی تسکین اور اصل محرک',
    inputType: 'mcq_with_other',
    diagnosticTag: 'NLP Locus of Control',
    promptText: 'Zindagi ke baray faislon mein aapke dil aur dimagh ka asal pattern kya hai?',
    options: [
      { key: 'A', label: 'Main apni andaruni awaaz aur tehqeeq par faisla karta/karti hoon, phir ghar walon ko aetamad mein leta/leti hoon' },
      { key: 'B', label: 'Mere liye khandan ki khushi aur unka mashwara sab se pehle hota hai, main unki marzi mein raasta talash karta/karti hoon' },
      { key: 'C', label: 'Mere andar baray khwab hain lekin nakami ya muashray ke dar se main aksar qadam rok leta/leti hoon' },
      { key: 'OTHER', label: 'Other: (Apna asli ehsaas yahan likhein)', isOtherCustomInput: true }
    ]
  },

  // SUBMIT 02: ذہنی ساخت اور سیکھنے کا DNA
  {
    questionId: 'Q05',
    submitNumber: 2,
    submitTitleUrdu: 'ذہنی ساخت اور سیکھنے کا DNA',
    inputType: 'mcq_with_other',
    diagnosticTag: 'NLP VAK & Processing',
    promptText: 'Jab aapke saamne koi bilkul nayi aur mushkil cheez aati hai, to aapka dimagh usay sab se pehle kaise pakarta hai?',
    options: [
      { key: 'A', label: 'Main uski mukammal tasveer aur nateeja (Big Picture) dekhta/dekhti hoon ke is se kya ban sakta hai' },
      { key: 'B', label: 'Main uski barikiyon, usoolon aur step-by-step logic ko samajhne ki koshish karta/karti hoon' },
      { key: 'C', label: 'Main kitaab ya lecture ke bajaye khud haath se kar ke (Practical trial) sab se jaldi seekhta/seekhti hoon' },
      { key: 'OTHER', label: 'Other: (Aapka seekhne ka apna andaaz kya hai?)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q06',
    submitNumber: 2,
    submitTitleUrdu: 'ذہنی ساخت اور سیکھنے کا DNA',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Root Aptitude',
    promptText: 'Farz karein ek shehar mein kisi waba ya baray maslay ki wajah se log pareshan hain—aapka qudrati dimagh sab se pehle kis taraf jayega?',
    options: [
      { key: 'A', label: 'Is maslay ki asal wajah (root cause) aur ilaj ya hal dhoondne ki taraf' },
      { key: 'B', label: 'Logon ki awaaz ban\'ne, unka haq dilwane ya unhein mutahid karne ki taraf' },
      { key: 'C', label: 'Ek aisa nizam (system) ya karobari hal banane ki taraf jis se logon ko sahulat mile' },
      { key: 'D', label: 'Logon ke jazbaat aur kahani ko likh kar ya suna kar unhein hosla dene ki taraf' },
      { key: 'E', label: 'Other: (Aapka pehla rad-e-amal kya hoga?)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q07',
    submitNumber: 2,
    submitTitleUrdu: 'ذہنی ساخت اور سیکھنے کا DNA',
    inputType: 'mcq_with_other',
    diagnosticTag: 'NLP Options vs. Procedures',
    promptText: 'Kaam karne ke tareeqay mein aapki rooh kis cheez se ghabrati hai aur kis se khilti hai?',
    options: [
      { key: 'A', label: 'Mujhe wazeh usool, fixed routine aur step-by-step system mein kaam karna sukoon deta hai' },
      { key: 'B', label: 'Mujhe azaadi chahiye—jahan naye tajurbay aur apni marzi ke tareeqay aazmane ka mauqa ho' },
      { key: 'C', label: 'Mujhe logon ke darmiyan reh kar baat-cheet aur mashwaray se kaam karna energy deta hai' },
      { key: 'OTHER', label: 'Other: (Apni pasand yahan likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q08',
    submitNumber: 2,
    submitTitleUrdu: 'ذہنی ساخت اور سیکھنے کا DNA',
    inputType: 'voice_text',
    diagnosticTag: 'Self-Taught & Resourcefulness Proof',
    promptText: 'Apni zindagi ka koi ek aisa waqia batayein jab aapne baghair kisi ki madad ke khud se koi hunar seekha ho ya kisi mushkil maslay ka hal nikala ho—aapne woh kaise kiya tha?'
  },

  // SUBMIT 03: فطری رجحان اور روح کی گہرائی
  {
    questionId: 'Q09',
    submitNumber: 3,
    submitTitleUrdu: 'فطری رجحان اور روح کی گہرائی',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Core Expression Medium',
    promptText: 'Agar aapko kisi mushkil baat ko samjhana ho ya logon ke dilon par asar dalna ho, to kaunsa zariya aapke liye sab se qudrati hai?',
    options: [
      { key: 'A', label: 'Tehreer, shayari ya kahani likh kar (Writer / Content Creator)' },
      { key: 'B', label: 'Zubani dalail, taqreer ya aamne-saamne guftagu se (Lawyer / Sales / Speaker)' },
      { key: 'C', label: 'Awaaz, music, design ya kisi visual art ke zariye (Singer / Designer / Artist)' },
      { key: 'D', label: 'Data, numbers, technology ya logical model dikha kar (IT / Engineer / Analyst)' },
      { key: 'E', label: 'Other: (Apna qudrati andaaz khud likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q10',
    submitNumber: 3,
    submitTitleUrdu: 'فطری رجحان اور روح کی گہرائی',
    inputType: 'mcq_with_other',
    diagnosticTag: 'People vs. Systems vs. Ideas',
    promptText: 'Kis mahaul mein kaam karte hue aapko lagta hai ke aap apni asal salahiyat istemal kar rahe hain?',
    options: [
      { key: 'A', label: 'Jahan insanon ki madad, ilaaj, tarbiyat ya unke masail hal karne ka kaam ho (Doctor / Psychologist / Teacher)' },
      { key: 'B', label: 'Jahan software, machines, coding ya kisi technical cheez ko banana aur theek karna ho (Tech / Engineering)' },
      { key: 'C', label: 'Jahan naye ideas, karobar ya team ko lead karne ka challenge ho (Entrepreneur / Manager)' },
      { key: 'OTHER', label: 'Other: (Apni pasandida jagah khud likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q11',
    submitNumber: 3,
    submitTitleUrdu: 'فطری رجحان اور روح کی گہرائی',
    inputType: 'visual_choice_with_other',
    diagnosticTag: 'Archetype Identification',
    promptText: 'Farz karein aapke paas mukammal azaadi aur wasail hain—in 3 tasveeron/kirdaron mein se aapki rooh kis mein sab se zyada khush rahegi?',
    options: [
      { key: 'A', label: 'The Healer & Researcher: Jo khamoshi se kisi baray maslay ya bimari ka hal dhoondta hai' },
      { key: 'B', label: 'The Creator & Performer: Jo apne fun, awaaz ya alfaaz se duniya ko mutasir karta hai' },
      { key: 'C', label: 'The Builder & Commander: Jo ek naya karobar, nizam ya team khari kar ke aagay barhta hai' },
      { key: 'OTHER', label: 'Other: (Apna kirdar khud bayan karein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q12',
    submitNumber: 3,
    submitTitleUrdu: 'فطری رجحان اور روح کی گہرائی',
    inputType: 'voice_text',
    diagnosticTag: 'Intrinsic Joy & Energy Audit',
    promptText: 'Aisa kaunsa kaam hai jo agar aap se rozana baghair paison ke bhi karwaya jaye, to aap thakawat ke bajaye andar se khushi aur taazgi mehsoos karenge—aur kyun?'
  },

  // SUBMIT 04: شخصیت، ڈسپلن اور دباؤ کا ردِعمل
  {
    questionId: 'Q13',
    submitNumber: 4,
    submitTitleUrdu: 'شخصیت، ڈسپلن اور دباؤ کا ردِعمل',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Self-Discipline & Routine',
    promptText: 'Jab aap koi naya kaam ya course shuru karte hain, to 2 haftay baad aapki asal aadat kya hoti hai?',
    options: [
      { key: 'A', label: 'Main apna banaya hua schedule har haal mein poora karta/karti hoon, chahe mood ho ya na ho' },
      { key: 'B', label: 'Shuru mein josh hota hai, lekin agar foran result ya naya excitement na mile to dil uchat ho jata hai' },
      { key: 'C', label: 'Jab tak koi deadline ya kisi ki nigrani (accountability) na ho, kaam talta rehta hai' },
      { key: 'OTHER', label: 'Other: (Apni asli aadat yahan likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q14',
    submitNumber: 4,
    submitTitleUrdu: 'شخصیت، ڈسپلن اور دباؤ کا ردِعمل',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Crisis & Failure Response',
    promptText: 'Farz karein kisi ahem kaam ya imtihan mein achanak sab kuch plan ke khilaf ho jaye—aapka pehla rad-e-amal kya hota hai?',
    options: [
      { key: 'A', label: 'Thanday dimagh se ghalti pakarta/pakarti hoon aur naya plan bana kar foran action leta/leti hoon' },
      { key: 'B', label: 'Pehle thora stress hota hai, lekin kisi qareebi shakhs se mashwara kar ke sambhal jata/jati hoon' },
      { key: 'C', label: 'Dil toot sa jata hai aur main kuch arsay ke liye us kaam se peechay hat jata/jati hoon' },
      { key: 'OTHER', label: 'Other: (Aap is halat mein kya karte hain?)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q15',
    submitNumber: 4,
    submitTitleUrdu: 'شخصیت، ڈسپلن اور دباؤ کا ردِعمل',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Rejection & Criticism Resilience',
    promptText: 'Agar koi client ya shakhs aapke kaam par sakht tanqeed kare ya aapki baat rad kar de, to aap kya karte hain?',
    options: [
      { key: 'A', label: 'Main uski wajah samajh kar apni baat ko behtar tareeqay se dobara pesh karta/karti hoon' },
      { key: 'B', label: 'Main us tanqeed ko seekhne ka mauqa samajh kar apne kaam ki quality mazeed behtar banata/banati hoon' },
      { key: 'C', label: 'Mujhe is se gehri takleef hoti hai aur main behes ke bajaye khamosh ho jata/jati hoon' },
      { key: 'OTHER', label: 'Other: (Apna rad-e-amal likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q16',
    submitNumber: 4,
    submitTitleUrdu: 'شخصیت، ڈسپلن اور دباؤ کا ردِعمل',
    inputType: 'voice_text',
    diagnosticTag: 'Grit Evidence',
    promptText: 'Apni zindagi ka koi aisa waqt batayein jab aap par sakht zehni ya maali dabao tha, phir bhi aapne haar nahi maani—us waqt kis cheez ne aapko khara rakha tha?'
  },

  // SUBMIT 05: عملی مہارت اور مسئلہ حل کرنے کی صلاحیت
  {
    questionId: 'Q17',
    submitNumber: 5,
    submitTitleUrdu: 'عملی مہارت اور مسئلہ حل کرنے کی صلاحیت',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Execution & Resourcefulness',
    promptText: 'Farz karein aapko ek aisa naya task ya project diya gaya hai jo aapne pehle kabhi nahi kiya—aapka pehla qadam kya hoga?',
    options: [
      { key: 'A', label: 'Internet, books ya research ke zariye uski mukammal maloomat jama kar ke step-by-step plan banaunga/banaungi' },
      { key: 'B', label: 'Kisi tajurbakar ustad, mentor ya dost se mashwara le kar unke tajarbay se seekhunga/seekhungi' },
      { key: 'C', label: 'Foran practical shuru kar dunga/dungi aur ghaltiyan kar ke khud hi raasta nikal lunga/lungi' },
      { key: 'OTHER', label: 'Other: (Apna tareeqa khud likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q18',
    submitNumber: 5,
    submitTitleUrdu: 'عملی مہارت اور مسئلہ حل کرنے کی صلاحیت',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Conflict & Human Handling',
    promptText: 'Agar koi client ya shakhs naraz ho kar kahe ke \'Mujhe aapke kaam ya mashwaray se woh nateeja nahi mila jo chahiye tha\'—to aapka pehla rad-e-amal kya hoga?',
    options: [
      { key: 'A', label: 'Thanday dimagh se uski poori baat sununga/sunungi taake maslay ki asal jarr (root cause) samajh sakoon (Counselor / Doctor / Support)' },
      { key: 'B', label: 'Logic aur saboot ke saath wazahat dunga/dungi ke mera tareeqa usoolan kyun durust tha (Lawyer / Analyst / Manager)' },
      { key: 'C', label: 'Foran ek naya aur behtar hal (alternative) pesh kar ke uska aetamad jeetne ki koshish karunga/karungi (Sales / Entrepreneur / Creator)' },
      { key: 'OTHER', label: 'Other: (Aap is halat mein kya karenge?)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q19',
    submitNumber: 5,
    submitTitleUrdu: 'عملی مہارت اور مسئلہ حل کرنے کی صلاحیت',
    inputType: 'visual_choice_with_other',
    diagnosticTag: 'Practical Core Strength',
    promptText: 'In 3 amli maharaton (skills) mein se woh kaunsa kaam hai jo aap baqi logon ke muqablay mein zyada aasani se kar sakte hain?',
    options: [
      { key: 'A', label: 'Alfazon aur Awaaz ka Asar: Likhnay, bolnay, samjhanay ya logon ko qail karne ka hunar' },
      { key: 'B', label: 'Logic aur Tech ka Dimagh: Computer, data, design ya kisi technical system ko samajhne aur chalane ka hunar' },
      { key: 'C', label: 'Intizam aur Karobari Soch: Logon ko jorne, cheezon ko manage karne ya koi cheez bechne ka hunar' },
      { key: 'OTHER', label: 'Other: (Apni sab se bari amli taqat likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q20',
    submitNumber: 5,
    submitTitleUrdu: 'عملی مہارت اور مسئلہ حل کرنے کی صلاحیت',
    inputType: 'voice_text',
    diagnosticTag: 'Real-World Execution Evidence',
    promptText: 'Apni zindagi mein ab tak aapne kaunsa amli (practical) kaam khud kiya hai—chahe woh kisi event ko manage karna ho, koi cheez bechna, kisi ko parhana, ya koi hunar aazmana—aur us tajarbay se aapne apne bare mein kya seekha?'
  },

  // SUBMIT 06: مالی حقیقت، وسائل اور کمانے کی ٹائم لائن
  {
    questionId: 'Q21',
    submitNumber: 6,
    submitTitleUrdu: 'مالی حقیقت، وسائل اور کمانے کی ٹائم لائن',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Financial Urgency & Timeline',
    promptText: 'Aapki maujooda maali soorat-e-haal aur kamai shuru karne ki zaroorat kis darjay par hai?',
    options: [
      { key: 'A', label: 'Mujhe agle 1 se 3 maah ke andar foran kamai shuru karni hai taake ghar ya apne ikhrajat utha sakoon' },
      { key: 'B', label: 'Mere paas 6 se 12 maah ka waqt hai—main ek mazboot aur high-income hunar seekhne par waqt laga sakta/sakti hoon' },
      { key: 'C', label: 'Mujhe fori paison ka dabao nahi, main long-term apna karobar ya bara career build karna chahta/chahti hoon' },
      { key: 'OTHER', label: 'Other: (Apni maali haqeeqat yahan likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q22',
    submitNumber: 6,
    submitTitleUrdu: 'مالی حقیقت، وسائل اور کمانے کی ٹائم لائن',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Risk vs. Stability',
    promptText: 'Agar aapko aaj 3 lakh rupay aur 6 maah ka waqt milay, to aapka qudrati dimagh kis faislay par mutmain hoga?',
    options: [
      { key: 'A', label: 'Ek mustahkam aur mehfooz mulazmat (job) ke liye zaroori qualification ya professional course mukammal karna' },
      { key: 'B', label: 'Koi high-demand digital ya technical skill seekh kar ghar baithay freelancing ya remote work shuru karna' },
      { key: 'C', label: 'Koi chhota karobar, e-commerce ya apna brand shuru kar ke risk lena' },
      { key: 'OTHER', label: 'Other: (Aap is sarmaye ka kya karenge?)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q23',
    submitNumber: 6,
    submitTitleUrdu: 'مالی حقیقت، وسائل اور کمانے کی ٹائم لائن',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Daily Time Bandwidth',
    promptText: 'Apni maujooda masroofiyat ke saath aap rozana kitna waqt poori tawajjo (focus) ke saath naye hunar ya career ki tayyari ko de sakte hain?',
    options: [
      { key: 'A', label: 'Rozana 1 se 2 ghantay' },
      { key: 'B', label: 'Rozana 3 se 5 ghantay' },
      { key: 'C', label: 'Rozana 6 ghantay ya is se zyada' },
      { key: 'OTHER', label: 'Other: (Apna waqt khud likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q24',
    submitNumber: 6,
    submitTitleUrdu: 'مالی حقیقت، وسائل اور کمانے کی ٹائم لائن',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Device & Environment Readiness',
    promptText: 'Aapke paas is waqt seekhne aur kaam karne ke liye kaunse wasail (resources) maujood hain?',
    options: [
      { key: 'A', label: 'Laptop/PC aur acha internet maujood hai—main online/remote ya tech field mein kaam kar sakta/sakti hoon' },
      { key: 'B', label: 'Sirf mobile phone maujood hai, lekin main field work, local business ya mobile-based skills se shuruat kar sakta/sakti hoon' },
      { key: 'C', label: 'Mere paas abhi digital wasail mehdood hain, mujhe aisa raasta chahiye jo kam wasail mein ground par shuru ho sake' },
      { key: 'OTHER', label: 'Other: (Apne wasail aur mahaul ki tafseel likhein)', isOtherCustomInput: true }
    ]
  },

  // SUBMIT 07: پوشیدہ رکاوٹیں اور حتمی عزم
  {
    questionId: 'Q25',
    submitNumber: 7,
    submitTitleUrdu: 'پوشیدہ رکاوٹیں اور حتمی عزم',
    inputType: 'mcq_with_other',
    diagnosticTag: 'NLP Limiting Belief Detector',
    promptText: 'Jab aap apne mustaqbil ke baray khwab dekhte hain, to aapke andar ki kaunsi awaaz aksar aapke qadam rok leti hai?',
    options: [
      { key: 'A', label: '\'Mujh mein shayad itni qabliyat nahi ya main doosron se peechay reh gaya/gayi hoon\'' },
      { key: 'B', label: '\'Agar nakam ho gaya/gayi to ghar walay aur log kya kahenge?\'' },
      { key: 'C', label: '\'Mujhe samajh hi nahi aata ke shuruat kahan se karoon, raastay bohat zyada hain\'' },
      { key: 'OTHER', label: 'Other: (Apni sab se bari andaruni rukawat khud likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q26',
    submitNumber: 7,
    submitTitleUrdu: 'پوشیدہ رکاوٹیں اور حتمی عزم',
    inputType: 'mcq_with_other',
    diagnosticTag: 'Non-Negotiable Boundary',
    promptText: 'Apne mustaqbil ke career mein woh kaunsi ek cheez hai jis par aap kabhi samjhota (compromise) nahi kar sakte?',
    options: [
      { key: 'A', label: 'Halal aur izat-dar kamai, chahe shuru mein kam ho' },
      { key: 'B', label: 'Apni azaadi aur waqt ka ikhtiyar (kisi ki sakht pabandi na ho)' },
      { key: 'C', label: 'Tez taraqqi aur behtareen maali munafa (high income growth)' },
      { key: 'OTHER', label: 'Other: (Apna usool yahan likhein)', isOtherCustomInput: true }
    ]
  },
  {
    questionId: 'Q27',
    submitNumber: 7,
    submitTitleUrdu: 'پوشیدہ رکاوٹیں اور حتمی عزم',
    inputType: 'voice_text',
    diagnosticTag: 'The Final Unspoken Truth',
    promptText: 'Aakhri aur sab se ahem sawal: Apni zindagi, sehat, ghar ke halaat ya maazi ki koi ek aisi haqeeqat batayein jo hum abhi tak nahi jaan sakay aur jo aapke career ke faislay par asar dal sakti hai—taake hum aapke liye bilkul haqeeqat par mabni report banayein?'
  }
] as const;

// ============================================================================
// SECTION 4: LOOKUP UTILITIES
// ============================================================================

/** Quick lookup: questionId -> CareerQuestion */
export const QUESTIONS_BY_ID: Readonly<Record<QuestionId, CareerQuestion>> = Object.fromEntries(
  CAREER_QUESTIONS_27.map(q => [q.questionId, q])
) as Record<QuestionId, CareerQuestion>;

/** Get question by ID with type safety */
export function getQuestionById(questionId: QuestionId): CareerQuestion | undefined {
  return QUESTIONS_BY_ID[questionId];
}

/** Get all questions for a submit */
export function getQuestionsBySubmit(submitNumber: SubmitNumber): readonly CareerQuestion[] {
  return CAREER_QUESTIONS_27.filter(q => q.submitNumber === submitNumber);
}

/** Get submit title by number */
export function getSubmitTitleUrdu(submitNumber: SubmitNumber): string {
  const submit = CAREER_SUBMITS.find(s => s.submitNumber === submitNumber);
  return submit?.titleUrdu ?? '';
}

// ============================================================================
// SECTION 5: TRANSCRIPT FORMATTER FOR AGENTS
// ============================================================================

/**
 * Formats the complete 27-question assessment transcript for LLM agents.
 * Maps each Q01–Q27 answer to its full question text, selected option label,
 * any custom text response, and response time.
 */
export function formatAssessmentTranscriptForAgents(input: CareerAssessmentInput): string {
  const lines: string[] = [];
  const generatedAt = new Date().toISOString();

  lines.push('═══════════════════════════════════════════════════════════════');
  lines.push('SMART VISION CAREER AGENT — FULL 27-QUESTION ASSESSMENT TRANSCRIPT');
  lines.push('═══════════════════════════════════════════════════════════════');
  lines.push(`Session: ${input.sessionId} | User: ${input.userName} | City: ${input.city}`);
  lines.push(`Language: ${input.preferredLanguage} | Generated: ${generatedAt}`);
  lines.push('═══════════════════════════════════════════════════════════════');
  lines.push('');

  for (const submit of CAREER_SUBMITS) {
    lines.push(`┌─ SUBMIT ${submit.submitNumber.toString().padStart(2, '0')}: ${submit.titleUrdu} ─┐`);
    lines.push('');

    for (const questionId of submit.questionIds) {
      const question = QUESTIONS_BY_ID[questionId];
      const answer = input.answers[questionId];

      if (!question) continue;

      const selectedKey = answer?.selectedOption ?? 'UNANSWERED';
      let selectedLabel = 'No answer provided';

      if (selectedKey !== 'UNANSWERED' && question.options) {
        const opt = question.options.find(o => o.key === selectedKey);
        if (opt) {
          selectedLabel = opt.label;
        }
      }

      const textResponse = answer?.textResponse?.trim() ?? '(No text response)';
      const responseTime = answer?.responseTimeSeconds ?? 0;

      lines.push(`▶ ${question.questionId} [${question.diagnosticTag}] (${question.inputType})`);
      lines.push(`   Q: ${question.promptText}`);
      lines.push(`   Selected: ${selectedKey} — ${selectedLabel}`);
      if (textResponse !== '(No text response)') {
        lines.push(`   Response: ${textResponse}`);
      }
      lines.push(`   Time: ${responseTime}s`);
      lines.push('');
    }

    lines.push(`└────────────────────────────────────────────────────────────┘`);
    lines.push('');
  }

  lines.push('═══════════════════════════════════════════════════════════════');
  lines.push('END OF TRANSCRIPT');
  lines.push('═══════════════════════════════════════════════════════════════');

  return lines.join('\n');
}

// ============================================================================
// SECTION 6: EXPORTS
// ============================================================================

export { formatAssessmentTranscriptForAgents as default };