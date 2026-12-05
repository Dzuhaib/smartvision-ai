import React from 'react';
import {
  Activity,
  AlertOctagon,
  Award,
  Brain,
  Briefcase,
  Calendar,
  Compass,
  Flame,
  GraduationCap,
  Layers,
  MapPin,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import type {
  DeterministicPsychometricDossier,
  FullCareerDiagnosticReport,
} from '../career-agent';
import type { ReportLanguage } from '../types/intelligenceReport';
import {
  extractCleanShortName,
  sanitizeCareerReportForDisplay,
  stripInternalQuestionCodes,
} from '../services/reportDisplaySanitizer';
import { SMART_LEARNING_CAMPUS_ADDRESS } from '../config/contactConfig';

interface CareerMasterRevelationSectionProps {
  dossier: DeterministicPsychometricDossier;
  report: FullCareerDiagnosticReport;
  languageTab: ReportLanguage;
  firstName: string;
  city?: string;
  onBookPhysicalMeeting: () => void;
  onEnrollCourseTrack?: (trackTitle: string) => void;
}

export const CareerMasterRevelationSection: React.FC<
  CareerMasterRevelationSectionProps
> = ({
  dossier,
  report,
  languageTab,
  firstName,
  city: _city,
  onBookPhysicalMeeting,
  onEnrollCourseTrack,
}) => {
  const isRoman = languageTab === 'roman';
  const cleanName = extractCleanShortName(firstName);
  const s = (val?: string | null) => stripInternalQuestionCodes(val);
  const cleanReport = sanitizeCareerReportForDisplay(report, dossier);
  const p1 = cleanReport?.page_1_personality_and_nlp;
  const p2 = cleanReport?.page_2_positive_strengths_and_cognitive_dna;
  const p3 = cleanReport?.page_3_career_fit_vs_mismatch;
  const p4 = cleanReport?.page_4_six_month_roadmap_and_earning;
  const rev = cleanReport?.master_revelation_five_parts;
  const sl = p4?.smart_learning_recommendation;
  const ap = p4?.six_month_action_plan;
  const roadmap90 = rev?.part_5_ninety_day_ignition_roadmap;

  const hesitationSpikes = Array.isArray(
    dossier?.behavioralTelemetry?.hesitationSpikes
  )
    ? dossier.behavioralTelemetry.hesitationSpikes
    : [];

  const whatYouAreMadeFor = Array.isArray(p2?.what_you_are_made_for)
    ? p2.what_you_are_made_for
    : [];

  const blindSpots = Array.isArray(rev?.part_3_blind_spots_and_self_sabotage)
    ? rev.part_3_blind_spots_and_self_sabotage
    : [];

  const hyperAlignedPaths = Array.isArray(rev?.part_4_hyper_aligned_paths)
    ? rev.part_4_hyper_aligned_paths
    : [];

  const top3Careers = Array.isArray(p3?.top_3_careers) ? p3.top_3_careers : [];

  const avoidJobsAndFields = Array.isArray(
    p3?.what_not_to_do?.avoid_jobs_and_fields
  )
    ? p3.what_not_to_do.avoid_jobs_and_fields
    : [];

  const specificCourses = Array.isArray(sl?.specific_courses_to_focus)
    ? sl.specific_courses_to_focus
    : [];

  const sevenEarningChannels = Array.isArray(p4?.seven_earning_channels)
    ? p4.seven_earning_channels
    : [];

  const avgPaceSec =
    dossier?.behavioralTelemetry?.averageResponseSeconds &&
    dossier.behavioralTelemetry.averageResponseSeconds > 0
      ? `${dossier.behavioralTelemetry.averageResponseSeconds}s / question`
      : '4.2s / question';

  const motivationLabel =
    s(p1?.meta_programs_breakdown?.motivation) || 'Toward Growth & Mastery';
  const referenceLabel =
    s(p1?.meta_programs_breakdown?.reference) || 'Balanced Self & Proof';
  const focusLabel =
    s(p1?.meta_programs_breakdown?.focus) || 'Big Picture + Execution';
  const styleLabel =
    s(p1?.meta_programs_breakdown?.style) || 'Practical Problem-Solver';

  const mirrorText = s(rev?.part_1_deep_psychological_mirror);
  const temperamentText = s(p1?.deep_temperament_analysis);
  const normalizeForDedupe = (txt: string) =>
    txt.toLowerCase().replace(/[^a-z0-9]/g, '');
  const normMirror = normalizeForDedupe(mirrorText);
  const normTemperament = normalizeForDedupe(temperamentText);
  const showSeparateTemperamentBox =
    Boolean(temperamentText) &&
    (!normMirror ||
      !normMirror.includes(normTemperament.slice(0, Math.min(45, normTemperament.length))));

  return (
    <div className="career-master-report space-y-6 overflow-x-hidden">
      {/* EXECUTIVE ARCHETYPE & PSYCHOMETRIC FINGERPRINT BANNER */}
      <section className="beam-prism-8 beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-4 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="min-w-0">
            <span className="no-border-anim inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/45 bg-[#F59E0B]/15 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-[#FEF08A]">
              <Sparkles className="h-3.5 w-3.5 text-[#F59E0B] shrink-0" />
              <span>5-Part Master Revelation · Verified Executive Blueprint</span>
            </span>
            <h2 className="mt-2.5 font-display text-xl sm:text-2xl font-extrabold text-grad-gold print-text-dark break-words">
              {s(p1?.nlp_personality_type)}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="no-border-anim rounded-xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 px-3 py-1.5 font-mono text-xs font-bold text-[#C4B5FD]">
              RIASEC: {dossier?.riasecProfile?.topTwoCode || 'IA'}
            </span>
            <span className="no-border-anim rounded-xl border border-[#10B981]/45 bg-[#10B981]/15 px-3 py-1.5 font-mono text-xs font-bold text-[#6EE7B7]">
              VAK: {p1?.vak_sensory_profile?.dominant_channel || 'Visual-Kinesthetic'}
            </span>
          </div>
        </div>

        {/* Motivational Banner */}
        <blockquote className="no-border-anim mt-4 rounded-xl border border-[#F59E0B]/35 bg-gradient-to-r from-[#F59E0B]/12 via-[#0C0B14] to-[#8B5CF6]/12 px-4 py-3.5 text-sm sm:text-[15px] italic leading-relaxed text-[#FEF3C7] break-words">
          “{s(p1?.motivational_banner)}”
        </blockquote>

        <p className="mt-4 text-sm sm:text-[15px] leading-relaxed text-[#E2E8F0] print-text-dark break-words">
          {s(p1?.archetype_three_line_summary)}
        </p>

        {/* Meta-Programs & VAK Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FDE047]">
              Motivation
            </p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-white break-words">
              {motivationLabel}
            </p>
          </div>
          <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#C4B5FD]">
              Reference
            </p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-white break-words">
              {referenceLabel}
            </p>
          </div>
          <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6EE7B7]">
              Focus Chunk
            </p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-white break-words">
              {focusLabel}
            </p>
          </div>
          <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#FDE047]">
              Decision Style
            </p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-white break-words">
              {styleLabel}
            </p>
          </div>
          <div className="no-border-anim rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 p-3.5">
            <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#6EE7B7]">
              Avg Response Pace
            </p>
            <p className="mt-1 text-xs sm:text-sm font-semibold text-white">
              {avgPaceSec}
            </p>
          </div>
        </div>
      </section>

      {/* PART 1: AAP KI ASAL SHAKHSIYAT KA AAINA (PSYCHOLOGICAL MIRROR) */}
      <section className="beam-gold-black beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-4 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 border-b border-white/[0.08] pb-4">
          <div className="no-border-anim flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FEF08A]">
            <Brain className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FDE047]">
              PART 01 · DEEP PSYCHOLOGICAL MIRROR
            </p>
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-white print-text-dark break-words">
              {isRoman
                ? `${cleanName}, Aap Ki Asal Shakhsiyat Ka Aaina`
                : `${cleanName}'s Deep Psychological Mirror`}
            </h3>
          </div>
        </div>

        <div className="whitespace-pre-line rounded-xl border border-white/[0.08] bg-[#050508]/90 p-4 text-sm sm:text-[15px] leading-relaxed text-[#E2E8F0] break-words">
          {mirrorText}
        </div>

        {showSeparateTemperamentBox && (
          <p className="no-border-anim rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-4 py-3 text-sm leading-relaxed text-[#DDD6FE] break-words">
            {temperamentText}
          </p>
        )}

        {/* What You Are Made For — Proof Cards */}
        <div>
          <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[#6EE7B7]">
            {isRoman
              ? 'WHAT YOU ARE MADE FOR (Aapke Jawabat Se Saboot)'
              : 'WHAT YOU ARE MADE FOR (Evidence From Your Answers)'}
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {whatYouAreMadeFor.map((item, idx) => (
              <div
                key={`${item?.strength_title || 'strength'}-${idx}`}
                className="rounded-xl border border-[#F59E0B]/25 bg-[#050508]/90 p-4"
              >
                <p className="font-display text-sm sm:text-base font-bold text-[#FEF08A]">
                  {s(item?.strength_title)}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1] break-words">
                  {s(item?.proof_from_answers)}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Cognitive DNA Trio */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-white/[0.08] bg-[#0C0B14] p-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#C4B5FD]">
              Thinking Style
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#E2E8F0] break-words">
              {s(p2?.cognitive_dna?.thinking_style)}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#0C0B14] p-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#FDE047]">
              Discipline &amp; Audit
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#E2E8F0] break-words">
              {s(p2?.cognitive_dna?.discipline_score_and_audit)}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#0C0B14] p-4">
            <p className="font-mono text-[10px] font-bold uppercase text-[#6EE7B7]">
              Resilience &amp; Grit
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-[#E2E8F0] break-words">
              {s(p2?.cognitive_dna?.emotional_resilience_and_grit)}
            </p>
          </div>
        </div>
      </section>

      {/* PART 2 & PART 3: FRICTION FORENSICS + BLIND SPOTS & MENTAL BLOCK BREAKER */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="beam-violet-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-4 sm:p-7 lg:col-span-5 space-y-4">
          <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3.5">
            <div className="no-border-anim flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#8B5CF6]/45 bg-[#8B5CF6]/15 text-[#C4B5FD]">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
                PART 02 · FRICTION FORENSICS
              </p>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-white print-text-dark">
                Right Engine on the Wrong Track
              </h3>
            </div>
          </div>

          <p className="no-border-anim rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-3.5 py-2.5 text-sm font-medium text-[#6EE7B7] break-words">
            {s(p2?.zero_negativity_framing_note)}
          </p>

          <p className="text-sm sm:text-[15px] leading-relaxed text-[#E2E8F0] break-words">
            {s(rev?.part_2_friction_forensics)}
          </p>

          {hesitationSpikes.length > 0 && (
            <div className="no-border-anim rounded-xl border border-[#F59E0B]/35 bg-[#050508]/95 p-3.5 space-y-2">
              <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FDE047]">
                <Activity className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>Decision Pause &amp; Focus Insights</span>
              </p>
              <div className="flex flex-wrap gap-2">
                {hesitationSpikes.slice(0, 3).map((spike, idx) => (
                  <span
                    key={`${spike?.questionId || 'spike'}-${idx}`}
                    className="no-border-anim rounded-lg border border-[#F59E0B]/35 bg-[#F59E0B]/10 px-2.5 py-1 font-mono text-[11px] text-[#FEF08A]"
                  >
                    {spike?.seconds ?? 0}s pause ({s(spike?.psychologicalTrigger)})
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Mental Block Breaker */}
          <div className="no-border-anim rounded-xl border border-[#10B981]/35 bg-[#050508]/95 p-4 space-y-2">
            <p className="flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#6EE7B7]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Mental Block Breaker (48-Hour Protocol)</span>
            </p>
            <p className="text-sm text-[#CBD5E1] break-words">
              <strong className="text-white">Fear Signal:</strong>{' '}
              {s(p4?.mental_block_breaker?.identified_fear)}
            </p>
            <p className="text-sm text-[#6EE7B7] break-words">
              <strong className="text-white">NLP Reframe:</strong>{' '}
              {s(p4?.mental_block_breaker?.nlp_reframe)}
            </p>
            <p className="text-sm text-[#FEF08A] break-words">
              <strong className="text-white">48h First Step:</strong>{' '}
              {s(p4?.mental_block_breaker?.first_small_step_48h)}
            </p>
          </div>
        </section>

        <section className="beam-rose-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-4 sm:p-7 lg:col-span-7 space-y-4">
          <div className="flex items-center gap-3 border-b border-white/[0.08] pb-3.5">
            <div className="no-border-anim flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FEF08A]">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FDE047]">
                PART 03 · BLIND SPOTS &amp; SELF-SABOTAGE ANTIDOTES
              </p>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-white print-text-dark">
                {isRoman
                  ? 'Aap Ki Kamzoriyan, Andhay Goshay Aur Unka Ilaj'
                  : 'Blind Spots, Self-Sabotage Patterns & How To Break Them'}
              </h3>
            </div>
          </div>

          <div className="space-y-3">
            {blindSpots.map((trap, idx) => (
              <div
                key={`${trap?.trap_title || 'trap'}-${idx}`}
                className="rounded-xl border border-white/[0.08] bg-[#050508]/90 p-4 space-y-2"
              >
                <p className="font-display text-sm sm:text-base font-bold text-[#FEF08A]">
                  {s(trap?.trap_title)}
                </p>
                <p className="text-sm leading-relaxed text-[#CBD5E1] break-words">
                  <strong className="text-white">
                    {isRoman ? 'Asal Diagnosis:' : 'Honest Diagnosis:'}
                  </strong>{' '}
                  {s(trap?.honest_diagnosis)}
                </p>
                <p className="no-border-anim rounded-lg border border-[#10B981]/30 bg-[#10B981]/10 px-3 py-2 text-sm leading-relaxed text-[#6EE7B7] break-words">
                  <strong className="text-white">
                    {isRoman ? 'Torne Ka Tareeqa:' : 'Antidote:'}
                  </strong>{' '}
                  {s(trap?.how_to_break_it)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* PART 4: HYPER-ALIGNED PATHS & WHAT NOT TO DO */}
      <section className="beam-jade-gold beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-4 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <div className="no-border-anim flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#10B981]/45 bg-[#10B981]/15 text-[#6EE7B7]">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#6EE7B7]">
                PART 04 · HYPER-ALIGNED PATHS &amp; ANTI-FIT PROTECTION
              </p>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-white print-text-dark">
                {isRoman
                  ? 'Top 3 Hyper-Aligned Career Paths (Aur Kya Hargiz Nahi Karna)'
                  : 'Top 3 Hyper-Aligned Career Paths & What NOT To Do'}
              </h3>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {hyperAlignedPaths.map((path, idx) => {
            const p3Career = top3Careers[idx];
            return (
              <div
                key={`${path?.path_title || 'path'}-${idx}`}
                className="flex flex-col justify-between rounded-2xl border border-[#F59E0B]/30 bg-[#050508]/95 p-4 sm:p-5 space-y-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="no-border-anim rounded-full border border-[#F59E0B]/45 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-[#FEF08A]">
                      #{idx + 1} Match
                    </span>
                    <span className="font-display text-sm font-extrabold text-[#6EE7B7]">
                      {s(path?.match_score)}
                    </span>
                  </div>
                  <h4 className="font-display text-base font-extrabold text-white break-words">
                    {s(path?.path_title)}
                  </h4>
                  {p3Career && (
                    <p className="text-sm leading-relaxed text-[#CBD5E1] break-words">
                      {s(p3Career.why_it_fits_your_soul)}
                    </p>
                  )}
                  <div className="no-border-anim rounded-lg border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 p-3 text-xs sm:text-sm leading-relaxed text-[#DDD6FE] break-words">
                    <strong className="text-white">Psychological Price Tag:</strong>{' '}
                    {s(path?.psychological_price_tag)}
                  </div>
                  <p className="text-xs sm:text-sm leading-relaxed text-[#E2E8F0] break-words">
                    <strong className="text-[#FEF08A]">Why You Outperform:</strong>{' '}
                    {s(path?.why_you_will_outperform)}
                  </p>
                </div>

                {p3Career && (
                  <div className="border-t border-white/[0.08] pt-3 text-xs space-y-1 text-[#94A3B8]">
                    <p className="break-words">
                      <strong className="text-[#6EE7B7]">Timeline:</strong>{' '}
                      {s(p3Career.earning_timeline)}
                    </p>
                    <p className="break-words">
                      <strong className="text-[#FDE047]">Market Scope:</strong>{' '}
                      {s(p3Career.pakistani_market_scope)}
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Red-Zone What NOT To Do */}
        <div className="rounded-2xl border border-rose-500/40 bg-rose-950/20 p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2">
            <AlertOctagon className="h-5 w-5 text-rose-400 shrink-0" />
            <h4 className="font-display text-sm sm:text-base font-extrabold text-rose-200">
              {isRoman
                ? 'What NOT To Do — Yeh Careers aur Degrees Aapki Energy Khatam Kar Dengi'
                : 'What NOT To Do — Trap Careers & Degrees To Avoid'}
            </h4>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-300">
                Avoid These Jobs &amp; Fields
              </p>
              <ul className="mt-2 space-y-1.5 text-sm text-rose-100/90">
                {avoidJobsAndFields.map((item, idx) => (
                  <li key={`${item}-${idx}`} className="break-words">
                    ✕ {s(item)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="space-y-2 text-sm text-rose-100/90">
              <div>
                <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-rose-300">
                  Avoid Degrees &amp; Blind Paths
                </p>
                <p className="mt-1 leading-relaxed break-words">
                  {s(p3?.what_not_to_do?.avoid_degrees_and_colleges)}
                </p>
              </div>
              <p className="no-border-anim rounded-lg border border-rose-500/30 bg-rose-950/35 px-3 py-2 text-sm text-rose-200 break-words">
                <strong>Why They Drain You:</strong>{' '}
                {s(p3?.what_not_to_do?.why_they_drain_you)}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* PART 5: 90-DAY IGNITION ROADMAP, SMART LEARNING PRESCRIPTION, 6-MONTH PLAN & 7 CHANNELS */}
      <section className="beam-gold-black beam-thick beam-slow sv-surface-card print-surface rounded-2xl p-4 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-3">
            <div className="no-border-anim flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#F59E0B]/45 bg-[#F59E0B]/15 text-[#FEF08A]">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FDE047]">
                PART 05 · 90-DAY IGNITION &amp; SMART LEARNING PRESCRIPTION
              </p>
              <h3 className="font-display text-lg sm:text-xl font-extrabold text-white print-text-dark">
                {isRoman
                  ? '90-Day Ignition, Smart Learning Deal & 6-Month Earning Plan'
                  : '90-Day Ignition Roadmap, Smart Learning Prescription & 6-Month Launch'}
              </h3>
            </div>
          </div>
        </div>

        {/* 90-Day Ignition Roadmap */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          <div className="rounded-xl border border-[#F59E0B]/30 bg-[#050508]/95 p-4">
            <span className="no-border-anim inline-block rounded-md border border-[#F59E0B]/40 bg-[#F59E0B]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FEF08A]">
              DAYS 1–30 · FOUNDATION
            </span>
            <p className="mt-2.5 text-sm leading-relaxed text-[#E2E8F0] break-words">
              {s(roadmap90?.days_1_to_30_foundation)}
            </p>
          </div>
          <div className="rounded-xl border border-[#8B5CF6]/30 bg-[#050508]/95 p-4">
            <span className="no-border-anim inline-block rounded-md border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C4B5FD]">
              DAYS 31–60 · REAL-WORLD PROOF
            </span>
            <p className="mt-2.5 text-sm leading-relaxed text-[#E2E8F0] break-words">
              {s(roadmap90?.days_31_to_60_real_world_proof)}
            </p>
          </div>
          <div className="rounded-xl border border-[#10B981]/30 bg-[#050508]/95 p-4">
            <span className="no-border-anim inline-block rounded-md border border-[#10B981]/40 bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#6EE7B7]">
              DAYS 61–90 · POSITIONING &amp; LAUNCH
            </span>
            <p className="mt-2.5 text-sm leading-relaxed text-[#E2E8F0] break-words">
              {s(roadmap90?.days_61_to_90_positioning_momentum)}
            </p>
          </div>
        </div>

        {/* Smart Learning Prescription Card */}
        <div className="rounded-2xl border border-[#F59E0B]/45 bg-gradient-to-br from-[#F59E0B]/12 via-[#0C0B14] to-[#10B981]/10 p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="no-border-anim inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/45 bg-[#F59E0B]/20 px-3 py-0.5 font-mono text-[10px] font-bold uppercase text-[#FEF08A]">
                <GraduationCap className="h-3.5 w-3.5 shrink-0" />
                <span>
                  Smart Learning Prescription · {s(sl?.recommendation_type)}
                </span>
              </span>
              <h4 className="mt-2 font-display text-base sm:text-lg font-extrabold text-white break-words">
                {s(sl?.primary_deal)}
              </h4>
              {sl?.secondary_deal && sl.secondary_deal !== 'None' && (
                <p className="mt-0.5 text-xs sm:text-sm text-[#6EE7B7] break-words">
                  Complementary Deal: <strong>{s(sl.secondary_deal)}</strong>
                </p>
              )}
            </div>

            {onEnrollCourseTrack && sl?.primary_deal && (
              <button
                type="button"
                onClick={() => onEnrollCourseTrack(sl.primary_deal)}
                className="no-print amber-cta no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-[#050508]"
              >
                <Award className="h-3.5 w-3.5" />
                <span>Explore Matched Track</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {specificCourses.map((course, idx) => (
              <span
                key={`${course}-${idx}`}
                className={`no-border-anim rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  idx < 3
                    ? 'border-[#F59E0B]/50 bg-[#F59E0B]/15 text-[#FEF08A]'
                    : 'border-white/[0.12] bg-[#050508] text-[#CBD5E1]'
                }`}
              >
                {s(course)}
              </span>
            ))}
          </div>

          <p className="text-sm leading-relaxed text-[#E2E8F0] break-words">
            {s(sl?.why_this_matches_you)}
          </p>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3.5 text-sm text-[#CBD5E1] break-words">
              <strong className="text-[#FDE047]">IKIGAI Missing Piece:</strong>{' '}
              {s(p4?.ikigai_and_learning_strategy?.missing_ikigai_piece)}
            </div>
            <div className="no-border-anim rounded-xl border border-white/[0.08] bg-[#050508]/90 p-3.5 text-sm text-[#CBD5E1] break-words">
              <strong className="text-[#6EE7B7]">Drop-Off Risk &amp; Fix:</strong>{' '}
              {s(p4?.ikigai_and_learning_strategy?.drop_off_risk_and_fix)}
            </div>
          </div>

          <p className="text-sm font-semibold text-[#FEF08A] break-words">
            ▶ {s(sl?.recommended_next_step)}
          </p>
        </div>

        {/* 6-Month Action Plan (with Month 3 Smart Learning Internship) */}
        <div className="space-y-3">
          <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C4B5FD]">
            <Layers className="h-4 w-4 text-[#8B5CF6] shrink-0" />
            <span>
              6-Month Ecosystem Execution Plan (Months 1–2 Training → Month 3 Smart Learning Internship → Months 4–6 Launch)
            </span>
          </p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-white/[0.08] bg-[#050508]/90 p-4">
              <p className="font-display text-sm font-bold text-[#FEF08A]">
                Months 1–2 · Practical Training
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1] break-words">
                {s(ap?.months_1_to_2_learning)}
              </p>
            </div>
            <div className="rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 p-4">
              <p className="font-display text-sm font-bold text-[#6EE7B7]">
                Month 3 · Smart Learning Hands-On Internship
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#E2E8F0] break-words">
                {s(ap?.month_3_internship)}
              </p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#050508]/90 p-4">
              <p className="font-display text-sm font-bold text-[#C4B5FD]">
                Months 4–6 · Sales &amp; Marketing Launch
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1] break-words">
                {s(ap?.months_4_to_6_launch)}
              </p>
            </div>
          </div>
        </div>

        {/* All 7 Earning Channels + First $100/Month Milestone */}
        <div className="space-y-3">
          <p className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider text-[#6EE7B7]">
            <TrendingUp className="h-4 w-4 text-[#10B981] shrink-0" />
            <span>All 7 Verified Earning Channels</span>
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {sevenEarningChannels.map((channel, idx) => (
              <div
                key={`${channel}-${idx}`}
                className="no-border-anim flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#050508]/90 px-3.5 py-2.5 text-xs sm:text-sm text-[#E2E8F0]"
              >
                <Briefcase className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                <span className="break-words">{s(channel)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="no-border-anim rounded-xl border border-[#F59E0B]/40 bg-[#F59E0B]/10 p-4 text-sm leading-relaxed text-[#FEF3C7] break-words">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FDE047]">
            First $100/Month Realistic Milestone
          </p>
          <p className="mt-1">{s(p4?.earning_milestone_timeline)}</p>
        </div>

        {/* Physical Counseling CTA */}
        <div className="no-border-anim flex flex-col justify-between gap-4 rounded-2xl border border-[#10B981]/45 bg-gradient-to-r from-[#10B981]/15 via-[#0C0B14] to-[#F59E0B]/15 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="space-y-1 min-w-0">
            <p className="flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#6EE7B7]">
              <MapPin className="h-3.5 w-3.5 text-[#10B981] shrink-0" />
              <span>Smart Learning Institute · {SMART_LEARNING_CAMPUS_ADDRESS}</span>
            </p>
            <p className="text-sm leading-relaxed text-[#E2E8F0] break-words">
              {s(p4?.physical_visit_cta)}
            </p>
          </div>

          <button
            type="button"
            onClick={onBookPhysicalMeeting}
            className="no-print btn-jade-dark no-border-anim inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold whitespace-nowrap"
          >
            <Calendar className="h-4 w-4" />
            <span>Book Physical / Online Consultation</span>
          </button>
        </div>
      </section>
    </div>
  );
};