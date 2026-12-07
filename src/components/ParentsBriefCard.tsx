import React, { useState } from 'react';
import { Check, Copy, Printer, Shield } from 'lucide-react';
import {
  CareerTrack,
  CounselorMode,
  Language,
  StudentAnswers,
} from '../types/career';
import {
  extractCleanShortName,
  stripInternalQuestionCodes,
} from '../services/directPdfDownloader';

import { telemetryStore } from '../services/telemetryStore';

interface ParentsBriefCardProps {
  language: Language;
  counselorMode?: CounselorMode;
  ideaTitle?: string;
  viabilityScore?: number;
  answers: StudentAnswers;
  track: CareerTrack;
  customTrackTitle?: string;
  recommendedDealTitle?: string;
  onPrint: () => void;
}

export const ParentsBriefCard: React.FC<ParentsBriefCardProps> = ({
  language,
  counselorMode = 'career',
  ideaTitle,
  viabilityScore,
  answers,
  track,
  customTrackTitle,
  recommendedDealTitle,
  onPrint,
}) => {
  const [copied, setCopied] = useState(false);
  const firstName = extractCleanShortName(
    answers.nameAndAge || answers.career_answers_27?.Q01?.textResponse
  );
  const city = stripInternalQuestionCodes(answers.city) || 'Pakistan';
  const education = stripInternalQuestionCodes(answers.education) || 'Student';
  const trackDisplayTitle =
    stripInternalQuestionCodes(customTrackTitle || track.title) ||
    'Digital & Commercial Career Track';
  const dealDisplayTitle = stripInternalQuestionCodes(recommendedDealTitle);
  const proSalary = track.salaryProjection[2]?.localPkr || 'PKR 80,000 – 150,000/mo';
  const financialReality = stripInternalQuestionCodes(
    answers.submit10SubAnswers?.s10_q02_financial_reality
  );
  const locationGoal = stripInternalQuestionCodes(
    answers.submit10SubAnswers?.s10_q03_location_preference
  );
  const proudMoment = stripInternalQuestionCodes(answers.proudAchievement || '');
  const extraRealityNoteRoman = financialReality
    ? `\n\n4. Mali & Zati Halaat Ke Mutabiq Plan: Aapki financial haqeeqat ("${financialReality}")${locationGoal ? ` aur work preference ("${locationGoal}")` : ''} ko samne rakhte hue kam kharch / free-tools aur tez earning steps ko priority di gayi hai.${proudMoment ? ` (${firstName} ki pichli kamyabi: "${proudMoment}".)` : ''}`
    : '';
  const extraRealityNoteEn = financialReality
    ? `\n\n4. Practical Household & Budget Fit: Respecting your financial reality ("${financialReality}")${locationGoal ? ` and location preference ("${locationGoal}")` : ''}, the plan prioritizes low-cost/free tools and steady early milestones.${proudMoment ? ` (Backed by prior achievement: "${proudMoment}".)` : ''}`
    : '';

  const rawBriefText =
    counselorMode === 'idea' && ideaTitle
      ? language === 'roman'
        ? `Muhtaram Walidain / Guardian,\n\nAssalam-o-Alaikum. Yeh briefing ${firstName} (${city}) ke business/startup idea "${ideaTitle}" ke liye Smart Vision AI Counselor (Counselor Fatima Zara) ki janib se tayar ki gayi hai.\n\n1. Zero-Loss Feasibility Audit (${viabilityScore || 78}% Viable): Fatima Zara ne is idea ko bina kisi baray financial risk ya heavy stock ke 7-Day Zero-Risk Test aur Lean MVP approach par design kiya hai.\n\n2. Skill & Safety Net: Saath hi "${track.title}" ki Smart Learning A-to-Z training aur 45-Day Plan B Shield shamil hai taake ${firstName} ka waqt aur sarmaya 100% mehfooz rahe.`
        : `Respected Parents / Guardians,\n\nAssalam-o-Alaikum. This formal venture briefing has been prepared for ${firstName} (${city}) regarding "${ideaTitle}" by Smart Vision AI Counselor (Counselor Fatima Zara).\n\n1. Zero-Loss Feasibility Audit (${viabilityScore || 78}% Viable): The launch plan strictly avoids heavy upfront capital or inventory risk through a 7-Day Zero-Risk Validation Test.\n\n2. Dual Skill & Plan B Shield: Backed by Smart Learning's structured "${track.title}" A-to-Z curriculum and a 45-Day Plan B fallback so time and savings remain protected.`
      : language === 'roman'
      ? `Muhtaram Walidain / Guardian,\n\nAssalam-o-Alaikum. Yeh career briefing ${firstName} (${education}, ${city}) ke liye Smart Vision AI Counselor (Counselor Fatima Zara) ki janib se tayar ki gayi hai.\n\n1. Safe & High-Demand Skill: "${trackDisplayTitle}" aaj ke daur ki ek verified, respectable aur fast-growing digital skill hai jiski Pakistani software houses aur global remote market mein shadeed demand hai.\n\n2. Clear 3-to-6 Month Timeline: Rozana ${answers.dailyHours || '3–4 Hours'} ki structured practice ke sath ${firstName} agle 3 se 6 mahino mein portfolio aur Month-3 Smart Learning Internship complete kar ke ${proSalary} (aur international freelance projects) tak pohnch sakte hain.\n\n3. Accountability & Structured Learning: ${dealDisplayTitle ? `Smart Learning Institute (Wah Cantt) ki "${dealDisplayTitle}" aur Urdu + English A-to-Z training` : 'Smart Learning ke Urdu + English A-to-Z courses'} mein har class ke sath practical assignments, progress tracking aur verified certificate shamil hai taake waqt bilkul zaya na ho.${extraRealityNoteRoman}`
      : `Respected Parents / Guardians,\n\nAssalam-o-Alaikum. This formal career brief has been prepared for ${firstName} (${education}, ${city}) by Smart Vision AI Counselor (Counselor Fatima Zara).\n\n1. Safe & High-Demand Career Path: "${trackDisplayTitle}" is a respected, verified commercial skill actively sought by Pakistani technology companies and international remote employers.\n\n2. Structured 3-to-6 Month Timeline: With ${answers.dailyHours || '3–4 hours'} of disciplined daily study, ${firstName} is projected to progress through practical training and a Month-3 Smart Learning Internship to commercial readiness within 3–6 months (${proSalary} local benchmark).\n\n3. Guided Accountability: ${dealDisplayTitle ? `Smart Learning Institute (Wah Cantt)'s "${dealDisplayTitle}" program and bilingual Urdu + English curriculum` : "Smart Learning's structured A-to-Z curriculum"} includes verified assignments, hands-on mentorship, and measurable milestones so learning remains focused and productive.${extraRealityNoteEn}`;

  const briefText = stripInternalQuestionCodes(rawBriefText);

  const handleCopy = async () => {
    void telemetryStore.recordReportExported('Parents Brief Copied', language);
    try {
      await navigator.clipboard.writeText(briefText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <section className="beam-jade-gold beam-thick beam-slow sv-surface-card print-surface print-break-inside-avoid rounded-2xl p-4 sm:p-8">
      <div className="flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <Shield className="mt-1 h-5 w-5 shrink-0 text-[#A5B4FC]" />
          <div>
            <p className="text-xs font-semibold text-[#A5B4FC]">
              {language === 'roman'
                ? 'Walidain Ke Liye Official Briefing'
                : 'Guardian Assurance Summary'}
            </p>
            <h3 className="font-display text-xl font-extrabold text-white print-text-dark">
              {language === 'roman'
                ? 'Formal Parents Convincer Brief'
                : 'Formal Parents Convincer Brief'}
            </h3>
          </div>
        </div>

        <div className="no-print flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="btn-jade-dark no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#A5B4FC]" />
                <span>{language === 'roman' ? 'Message Copied!' : 'Copied!'}</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[#A5B4FC]" />
                <span>Copy Message for Parents</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold"
          >
            <Printer className="h-3.5 w-3.5 text-[#A5B4FC]" />
            <span>Print Formal Brief</span>
          </button>
        </div>
      </div>

      <div className="mt-5 whitespace-pre-line text-sm sm:text-[15px] leading-relaxed text-[#E2E8F0] print-text-dark break-words">
        {briefText}
      </div>
    </section>
  );
};
