import type {
  DeterministicPsychometricDossier,
  FullCareerDiagnosticReport,
} from '../career-agent';

const NAME_FILLER_WORDS = new Set([
  'hi',
  'hello',
  'hey',
  'salam',
  'assalam',
  'assalamualaikum',
  'alaikum',
  'o',
  'my',
  'name',
  'is',
  'i',
  'am',
  'im',
  'mera',
  'meri',
  'naam',
  'nam',
  'ha',
  'hai',
  'he',
  'hain',
  'hn',
  'hoon',
  'hun',
  'aur',
  'main',
  'ma',
  'mein',
  'me',
  'from',
  'se',
  'sy',
  'ki',
  'ka',
  'ke',
  'age',
  'years',
  'year',
  'old',
  'saal',
  'student',
  'sir',
  'madam',
  'fatima',
  'zara',
  'please',
  'karna',
  'chahta',
  'chahti',
]);

const STOP_AFTER_NAME_WORDS = new Set([
  'ha',
  'hai',
  'he',
  'hain',
  'hn',
  'hoon',
  'hun',
  'aur',
  'and',
  'from',
  'se',
  'sy',
  'ki',
  'ka',
  'ke',
  'age',
  'years',
  'year',
  'old',
  'saal',
  'city',
  'live',
  'living',
  'rehta',
  'rehti',
  'fsc',
  'ics',
  'matric',
  'inter',
  'bs',
  'ba',
  'bcom',
  'bba',
  'currently',
  'studying',
]);

function toTitleCase(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

/**
 * Extracts a clean 1-2 word short display name from a user's raw intro input.
 * Safely handles long conversational sentences like
 * "Mera name Atta Muhammad ha aur ma lahore se hn..." -> "Atta Muhammad".
 */
export function extractCleanShortName(rawName?: string | null): string {
  const raw = String(rawName ?? '').trim();
  if (!raw) return 'Candidate';

  const explicitMatch = raw.match(
    /(?:mera\s+na+m|meri\s+na+m|my\s+name\s+is|name\s+is|i\s+am|i'm|im|this\s+is)\s+([a-zA-Z\s]{2,40})/i
  );

  const sourceSegment = explicitMatch?.[1] || raw.split(/[,\n.|;!?]/)[0] || raw;
  const tokens = sourceSegment
    .split(/\s+/)
    .map((t) => t.replace(/[^a-zA-Z]/g, ''))
    .filter((t) => t.length >= 2);

  const picked: string[] = [];
  for (const token of tokens) {
    const lower = token.toLowerCase();
    if (picked.length === 0 && NAME_FILLER_WORDS.has(lower)) {
      continue;
    }
    if (
      picked.length > 0 &&
      (STOP_AFTER_NAME_WORDS.has(lower) || NAME_FILLER_WORDS.has(lower))
    ) {
      break;
    }
    picked.push(toTitleCase(token));
    if (picked.length >= 2) break;
  }

  if (picked.length === 0) {
    return 'Candidate';
  }

  const joined = picked.join(' ');
  if (joined.length > 25) {
    return picked[0].slice(0, 24);
  }
  return joined;
}

export function formatReportSessionId(rawId?: string | null): string {
  const cleaned = String(rawId ?? '')
    .trim()
    .toUpperCase()
    .replace(/^REP[_\s-]*/, '')
    .replace(/[^A-Z0-9]/g, '');
  return `REP_${(cleaned.slice(-4) || 'SV01').padStart(4, '0')}`;
}

export function sanitizeReportOutput<T>(value: T): T;
export function sanitizeReportOutput(value: unknown): unknown {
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
        /^(?:session|dossier|report)_?id$/i.test(key) && typeof item === 'string'
          ? formatReportSessionId(item)
          : sanitizeReportOutput(item),
      ])
    );
  }
  return value;
}

/**
 * Strips raw internal question codes with grammar-safe contextual replacements,
 * converts bracketed/parenthesized hesitation timings, removes internal device
 * slugs, eliminates duplicate consecutive words, raw MCQ "Option A-D" labels,
 * unreplaced template placeholders, and internal "Agent" architecture mentions.
 */
export function sanitizeReportText(text?: string | null): string {
  const input = String(text ?? '');
  if (!input) return '';

  return (
    input
      // 1. Replace internal device enum token
      .replace(/\bmobile_pc\b/gi, 'mobile/basic setup')
      .replace(/\bMode\s*A\b/gi, 'career assessment')
      .replace(/\bMode\s*B\b/gi, 'business idea assessment')
      .replace(/\bCATEGORY_1_BEGINNER\b|\bCATEGORY_1\b/gi, 'beginner skill-building pathway')
      .replace(/\bCATEGORY_2_STUCK_HUSTLER\b|\bCATEGORY_2\b/gi, 'experienced learner growth pathway')
      .replace(/\bCATEGORY_3_BUSINESS_OWNER_PIVOT\b|\bCATEGORY_3\b/gi, 'strategic business growth pathway')
      .replace(/\bOption\s+[A-D]\b/gi, 'your selected response')
      // 2. Replace accidental "3-Agent" / "AI Agent" / "Pipeline" architecture mentions
      .replace(
        /\b(?:live\s+)?(?:3[\s-]*agent|multi[\s-]*agent|ai\s+agent|forensics\s+agent|price\s+tag\s+agent|master\s+report\s+agent)(?:\s+(?:nlp\s+brain|pipeline|system))?\b/gi,
        'Smart Vision Diagnostic System'
      )
      .replace(
        /\bpsychometric\s+career\s+engine\b/gi,
        'Smart Vision Diagnostic System'
      )
      // 3. Remove unreplaced mustache/bracket template placeholders (e.g. {{var}}, [Counselor Name], [INSERT_...])
      .replace(/\{\{\s*[a-zA-Z0-9_.-]+\s*\}\}/g, '')
      .replace(
        /\[\s*(?:insert|placeholder|counselor|advisor|session|name|city|date)[a-zA-Z0-9_\s-]*\]/gi,
        ''
      )
      // 4. Remove parenthesized/bracketed raw question code lists e.g. (Q02=D, Q11=A), [Q25-C], (Q01-Q27)
      .replace(
        /\s*[\[(]\s*(?:see\s+|per\s+|via\s+|from\s+)?Q\d{2}(?:\s*[-–—]\s*Q\d{2})?(?:\s*[=:\-]\s*[A-Za-z0-9_.]+)?(?:\s*[,;&/+]\s*Q\d{2}(?:\s*[=:\-]\s*[A-Za-z0-9_.]+)?)*\s*[\])]/gi,
        ''
      )
      // 5. Replace raw hesitation timing parentheses like (349.9s hesitation) -> (gehra waqfa)
      .replace(/\(\s*\d+(?:\.\d+)?\s*s(?:\s+[^)]*)?\)/gi, ' (gehra waqfa)')
      .replace(
        /\bQ\d{2}(?:[-=][A-D])?\s*[:=]\s*\d+(?:\.\d+)?\s*s(?:ec(?:onds?)?)?\b/gi,
        '(gehra waqfa)'
      )
      // 6. Contextual grammar-safe question-code replacements BEFORE standalone stripping
      .replace(
        /\bQ\d{2}(?:[-=][A-D])?(?:\s*,\s*Q\d{2}(?:[-=][A-D])?)*\s+aur\s+Q\d{2}(?:[-=][A-D])?\s+ke\s+mutabiq\b/gi,
        'Aap ke jawabat ke mutabiq'
      )
      .replace(
        /\bAap\s+Q\d{2}(?:[-=][A-D])?\s+mein\b/gi,
        'Aap ne apne jawab mein'
      )
      .replace(
        /\bQ\d{2}(?:[-=][A-D])?\s+mein\b/gi,
        'Ek ahem sawal mein'
      )
      .replace(/\bQ\d{2}(?:[-=][A-D])?\s+wali\b/gi, 'aap ki fitri')
      .replace(/\bQ\d{2}(?:[-=][A-D])?\s+ki\b/gi, 'aap ki')
      .replace(/\bQ\d{2}(?:[-=][A-D])?\s+ka\b/gi, 'aap ka')
      .replace(
        /\bQ\d{2}(?:[-=][A-D])?\s+ke\s+mutabiq\b/gi,
        'aap ke jawab ke mutabiq'
      )
      .replace(/\bQ\d{2}(?:[-=][A-D])?\s+ke\b/gi, 'aap ke')
      .replace(
        /\bQ\d{2}(?:[-=][A-D])?\s+(?:se|to|and)\s+Q\d{2}(?:[-=][A-D])?\b/gi,
        'aap ke jawabat'
      )
      .replace(/\bQ\d{2}(?:[-=][A-D])?\s+se\b/gi, 'aap ke jawab se')
      .replace(/\bQ\d{2}(?:[-=][A-D])?\s+par\b/gi, 'aap ke jawab par')
      .replace(
        /\b(?:evidenced\s+in|backed\s+by|seen\s+in|from)\s+Q\d{2}(?:[-=][A-D])?\b\s*[:\-]?/gi,
        'from your response'
      )
      // 7. Replace any remaining standalone question codes with natural phrasing + safe trailing space
      .replace(/\bQ\d{2}(?:[-=][A-D])?\b\s*[:\-]?/gi, 'aap ke jawab ')
      // 8. Repair glued words after replacement (e.g. "jawabaur", "jawabatke", "jawabmein")
      .replace(/\b(jawabat|jawab)(aur|par|mein|ko|se|ki|ka|ke|hai|hain|ne)\b/gi, '$1 $2')
      .replace(/\b(aap|ap)(ke|ki|ka|ko|se|mein|par|hain|hai|ne)\b/gi, '$1 $2')
      .replace(/\b([a-z]{3,})(aur)\b/gi, '$1 $2')
      // 9. Replace raw MCQ option labels ("Option A" - "Option D") with human-readable career psychology phrasing
      .replace(
        /^\s*['"‘“]?Option\s+[A-D]['"’”]?\s*$/gi,
        'Ghalat track par waqt aur mehnat zaya hone ka khauf'
      )
      .replace(
        /\b(?:aap\s+ke\s+jawab\s+)?['"‘“]?Option\s+[A-D]['"’”]?\s*[:\-–]\s*/gi,
        ''
      )
      .replace(
        /\(\s*aap\s+ke\s+jawab\s+['"‘“]?Option\s+[A-D]['"’”]?\s*\)/gi,
        '(aap ke jawab ke mutabiq)'
      )
      .replace(
        /['"‘“]?Option\s+[A-D]['"’”]?\s+jaisi\s+soch/gi,
        'Over-thinking aur hesitation jaisi soch'
      )
      .replace(
        /['"‘“]?Option\s+[A-D]['"’”]?/gi,
        'aap ke chune hue option'
      )
      // 10. Polish common raw Roman Urdu user-input typos when quoted in narrative
      .replace(/\b0\s+se\s+bulid\s+kiya\b/gi, 'zero se dobara build kiya')
      .replace(/\bbulid\b/gi, 'build')
      .replace(/\bsystem\s+sata\b/gi, 'system mutasir hota hai')
      .replace(/\bmore\s+time\s+huwa\b/gi, 'kaafi waqt guzra')
      // 11. Remove stray CJK/box glyphs like (曰) that render as corrupted characters
      .replace(/\(\s*[\u4e00-\u9fff]\s*\)/g, '')
      // 12. Remove consecutive duplicate words (case-insensitive, e.g. "rozana Rozana" or "rozana, rozana" -> "rozana")
      .replace(/\b([a-zA-Z]{2,})(?:\s*[,/-]\s*|\s+)\1\b/gi, '$1')
      // 13. Repair legacy broken phrasing & clean punctuation/whitespace artifacts
      .replace(/\bAap\s+mein\s+(['"‘“])/gi, 'Aap ne apne jawab mein $1')
      .replace(/\baur\s+ke\s+mutabiq\b/gi, 'aap ke jawabat ke mutabiq')
      .replace(/\(\s*[,;&/\-:]?\s*\)/g, '')
      .replace(/\[\s*[,;&/\-:]?\s*\]/g, '')
      .replace(/[\[\]]/g, '')
      .replace(/\(\s*[,;&]\s*/g, '(')
      .replace(/\s*[,;&]\s*\)/g, ')')
      .replace(/(?:,\s*){2,}/g, ', ')
      .replace(/(^|[.!?]\s*),\s*/g, '$1')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/[ \t]+([,.;:!?])/g, '$1')
      .replace(/([(:])\s+([,.;!?])/g, '$1$2')
      .trim()
  );
}

/**
 * Backward-compatible alias used across Career components.
 */
export const stripInternalQuestionCodes = sanitizeReportText;

function isBlankOrPlaceholder(val?: string | null): boolean {
  const cleaned = sanitizeReportText(val).trim();
  if (!cleaned) return true;
  const lower = cleaned.toLowerCase();
  return (
    lower === 'n/a' ||
    lower === 'na' ||
    lower === 'none' ||
    lower === 'tbd' ||
    lower === 'unknown' ||
    lower === '-' ||
    lower === '--'
  );
}

export interface SanitizedMetaAndVakDefaults {
  motivation: string;
  reference: string;
  focus: string;
  style: string;
  dominantChannel: string;
  learningAndWorkImplication: string;
}

export function deriveMetaProgramFallbacks(
  report: FullCareerDiagnosticReport,
  dossier?: DeterministicPsychometricDossier | null
): SanitizedMetaAndVakDefaults {
  const isEnglish = String(report.language) === 'english';
  const topRiasec = dossier?.riasecProfile?.topTwoCode || 'IA';
  const primaryLetter = topRiasec.charAt(0).toUpperCase();
  const secondaryLetter = topRiasec.charAt(1).toUpperCase();
  const meta = dossier?.metaPrograms;
  const metaValue = (key: string): string | undefined => {
    const raw = meta
      ? Object.getOwnPropertyDescriptor(meta, key)?.value
      : undefined;
    return typeof raw === 'string' ? raw : undefined;
  };
  const vak = dossier?.vakSensoryChannel;

  let motivation = 'Toward Growth & Mastery';
  const motivationDirection = metaValue('motivationDirection');
  if (
    motivationDirection === 'Away_From_Urgency' ||
    motivationDirection === 'AwayFrom'
  ) {
    motivation = isEnglish
      ? 'Away From Risk & Stability Protection'
      : 'Risk Se Bachao & Financial Security';
  } else if (motivationDirection === 'Balanced') {
    motivation = isEnglish
      ? 'Balanced Ambition & Stability'
      : 'Growth + Security Balance';
  } else if (
    motivationDirection === 'Towards_Vision' ||
    motivationDirection === 'Toward'
  ) {
    motivation = isEnglish
      ? 'Toward Growth & Achievement'
      : 'Taraqqi aur Mastery ki Taraf';
  } else if (primaryLetter === 'E' || primaryLetter === 'S') {
    motivation = isEnglish
      ? 'Toward Impact & Recognition'
      : 'Impact aur Qayadat ki Taraf';
  }

  let reference = isEnglish
    ? 'Balanced Self & Market Proof'
    : 'Khud-Aetamadi + Market Saboot';
  const referenceFrame =
    metaValue('referenceFrame') || metaValue('decisionFrameReference');
  if (
    referenceFrame === 'Internal_Self_Driven' ||
    referenceFrame === 'Internal'
  ) {
    reference = isEnglish
      ? 'Internal Conviction & Standards'
      : 'Androoni Yaqeen aur Apna Standard';
  } else if (
    referenceFrame === 'External_Validation_Needed' ||
    referenceFrame === 'External'
  ) {
    reference = isEnglish
      ? 'External Feedback & Mentor Proof'
      : 'Mentor aur Family Feedback Guided';
  }

  let focus = isEnglish
    ? 'Big Picture + Practical Execution'
    : 'Big Picture + Amli Nateeja';
  const chunkSize = metaValue('chunkSize') || metaValue('informationChunkSize');
  if (chunkSize === 'Big_Picture_Global' || chunkSize === 'Global') {
    focus = isEnglish
      ? 'Big-Picture Strategy & Vision'
      : 'Bara Vision aur Strategy First';
  } else if (chunkSize === 'Detail_Analytical' || chunkSize === 'Detail') {
    focus = isEnglish
      ? 'Detail-Focused Precision & Systems'
      : 'Bariki aur Step-by-Step Perfection';
  }

  let style = isEnglish
    ? 'Practical Systems & Action'
    : 'Amli Systems aur Saboot';
  const decisionStyle =
    metaValue('decisionStyle') || metaValue('changeRelationship');
  if (
    decisionStyle === 'Options_Explorer' ||
    decisionStyle === 'Difference'
  ) {
    style = isEnglish
      ? 'Creative Options & Innovation'
      : 'Naye Raaste aur Creative Solutions';
  } else if (
    decisionStyle === 'Procedures_Follower' ||
    decisionStyle === 'Sameness'
  ) {
    style = isEnglish
      ? 'Structured Proven Frameworks'
      : 'Azmooda aur Clear Frameworks';
  } else if (primaryLetter === 'I' || secondaryLetter === 'R') {
    style = isEnglish
      ? 'Analytical Problem-Solving'
      : 'Tehqeeq aur Masail ka Hal';
  }

  const rawVak = vak?.primary || '';
  const dominantChannel = rawVak
    ? toTitleCase(rawVak.replace(/_/g, ' '))
    : primaryLetter === 'A' || primaryLetter === 'C'
    ? 'Visual-Reading'
    : 'Visual-Kinesthetic';

  const learningAndWorkImplication = isEnglish
    ? `Learns fastest through visual demonstrations, real client case studies, and immediate hands-on execution rather than passive theory.`
    : `Aap live demonstrations, visual examples aur khud haath se project bana kar sab se tezi se seekhte hain — sirf kitaabi theory aapki energy kam karti hai.`;

  return {
    motivation,
    reference,
    focus,
    style,
    dominantChannel,
    learningAndWorkImplication,
  };
}

function stripLeadingIndex(text: string): string {
  return text.replace(/^\s*\d+[\.\)\-:]\s*/, '').trim();
}

/**
 * Returns a fully sanitized, stealth-safe display copy of FullCareerDiagnosticReport
 * with zero internal question codes, zero agent/telemetry mentions, and guaranteed
 * non-empty Meta-Programs & VAK fields. Never mutates the original report object.
 */
export function sanitizeCareerReportForDisplay(
  report: FullCareerDiagnosticReport,
  dossier?: DeterministicPsychometricDossier | null
): FullCareerDiagnosticReport {
  const defaults = deriveMetaProgramFallbacks(report, dossier);
  const s = (val?: string | null) => sanitizeReportText(val);

  const p1 = report.page_1_personality_and_nlp;
  const p2 = report.page_2_positive_strengths_and_cognitive_dna;
  const p3 = report.page_3_career_fit_vs_mismatch;
  const p4 = report.page_4_six_month_roadmap_and_earning;
  const rev = report.master_revelation_five_parts;

  return sanitizeReportOutput({
    ...report,
    page_1_personality_and_nlp: {
      motivational_banner: s(p1.motivational_banner),
      nlp_personality_type: s(p1.nlp_personality_type),
      archetype_three_line_summary: s(p1.archetype_three_line_summary),
      deep_temperament_analysis: s(p1.deep_temperament_analysis),
      meta_programs_breakdown: {
        motivation: isBlankOrPlaceholder(p1.meta_programs_breakdown?.motivation)
          ? defaults.motivation
          : s(p1.meta_programs_breakdown?.motivation),
        reference: isBlankOrPlaceholder(p1.meta_programs_breakdown?.reference)
          ? defaults.reference
          : s(p1.meta_programs_breakdown?.reference),
        focus: isBlankOrPlaceholder(p1.meta_programs_breakdown?.focus)
          ? defaults.focus
          : s(p1.meta_programs_breakdown?.focus),
        style: isBlankOrPlaceholder(p1.meta_programs_breakdown?.style)
          ? defaults.style
          : s(p1.meta_programs_breakdown?.style),
      },
      vak_sensory_profile: {
        dominant_channel: isBlankOrPlaceholder(
          p1.vak_sensory_profile?.dominant_channel
        )
          ? defaults.dominantChannel
          : s(p1.vak_sensory_profile?.dominant_channel),
        learning_and_work_implication: isBlankOrPlaceholder(
          p1.vak_sensory_profile?.learning_and_work_implication
        )
          ? defaults.learningAndWorkImplication
          : s(p1.vak_sensory_profile?.learning_and_work_implication),
      },
    },
    page_2_positive_strengths_and_cognitive_dna: {
      zero_negativity_framing_note: s(p2.zero_negativity_framing_note),
      what_you_are_made_for: (p2.what_you_are_made_for || []).map((item) => ({
        strength_title: s(item.strength_title),
        proof_from_answers: s(item.proof_from_answers),
      })),
      cognitive_dna: {
        thinking_style: s(p2.cognitive_dna?.thinking_style),
        discipline_score_and_audit: s(
          p2.cognitive_dna?.discipline_score_and_audit
        ),
        emotional_resilience_and_grit: s(
          p2.cognitive_dna?.emotional_resilience_and_grit
        ),
      },
    },
    page_3_career_fit_vs_mismatch: {
      ...p3,
      top_3_careers: (p3.top_3_careers || []).map((c) => ({
        ...c,
        career_title: s(c.career_title),
        match_percentage: s(c.match_percentage),
        why_it_fits_your_soul: s(c.why_it_fits_your_soul),
        earning_timeline: s(c.earning_timeline),
        pakistani_market_scope: s(c.pakistani_market_scope),
      })),
      careers_to_reconsider: (p3.careers_to_reconsider || []).map((c) => ({
        ...c,
        career_title: s(c.career_title),
        why_not_now: s(c.why_not_now),
        when_viable: s(c.when_viable),
      })),
      what_not_to_do: {
        avoid_jobs_and_fields: (
          p3.what_not_to_do?.avoid_jobs_and_fields || []
        ).map((x) => s(x)),
        avoid_degrees_and_colleges: s(
          p3.what_not_to_do?.avoid_degrees_and_colleges
        ),
        why_they_drain_you: s(p3.what_not_to_do?.why_they_drain_you),
      },
    },
    page_4_six_month_roadmap_and_earning: {
      ...p4,
      ai_and_skill_reality_note: s(p4.ai_and_skill_reality_note),
      ikigai_and_learning_strategy: {
        ...p4.ikigai_and_learning_strategy,
        missing_ikigai_piece: s(
          p4.ikigai_and_learning_strategy?.missing_ikigai_piece
        ),
        drop_off_risk_and_fix: s(
          p4.ikigai_and_learning_strategy?.drop_off_risk_and_fix
        ),
        skill_gap: p4.ikigai_and_learning_strategy?.skill_gap,
      },
      mental_block_breaker: {
        identified_fear: s(p4.mental_block_breaker?.identified_fear),
        nlp_reframe: s(p4.mental_block_breaker?.nlp_reframe),
        first_small_step_48h: s(p4.mental_block_breaker?.first_small_step_48h),
      },
      smart_learning_recommendation: {
        ...p4.smart_learning_recommendation,
        primary_deal: s(p4.smart_learning_recommendation?.primary_deal),
        secondary_deal: s(p4.smart_learning_recommendation?.secondary_deal),
        specific_courses_to_focus: (
          p4.smart_learning_recommendation?.specific_courses_to_focus || []
        ).map((c) => s(c)),
        why_this_matches_you: s(
          p4.smart_learning_recommendation?.why_this_matches_you
        ),
        potential_challenges_and_fix: s(
          p4.smart_learning_recommendation?.potential_challenges_and_fix
        ),
        recommended_next_step: s(
          p4.smart_learning_recommendation?.recommended_next_step
        ),
      },
      six_month_action_plan: {
        months_1_to_2_learning: s(
          p4.six_month_action_plan?.months_1_to_2_learning
        ),
        month_3_internship: s(p4.six_month_action_plan?.month_3_internship),
        months_4_to_6_launch: s(
          p4.six_month_action_plan?.months_4_to_6_launch
        ),
      },
      seven_earning_channels: ((p4.seven_earning_channels || []).map((ch) =>
        stripLeadingIndex(s(ch))
      ) as unknown) as FullCareerDiagnosticReport['page_4_six_month_roadmap_and_earning']['seven_earning_channels'],
      earning_milestone_timeline: s(p4.earning_milestone_timeline),
      physical_visit_cta: s(p4.physical_visit_cta),
    },
    master_revelation_five_parts: {
      part_1_deep_psychological_mirror: s(
        rev.part_1_deep_psychological_mirror
      ),
      part_2_friction_forensics: s(rev.part_2_friction_forensics),
      part_3_blind_spots_and_self_sabotage: (
        rev.part_3_blind_spots_and_self_sabotage || []
      ).map((item) => ({
        trap_title: s(item.trap_title),
        honest_diagnosis: s(item.honest_diagnosis),
        how_to_break_it: s(item.how_to_break_it),
      })),
      part_4_hyper_aligned_paths: (rev.part_4_hyper_aligned_paths || []).map(
        (item) => ({
          path_title: s(item.path_title),
          match_score: s(item.match_score),
          psychological_price_tag: s(item.psychological_price_tag),
          why_you_will_outperform: s(item.why_you_will_outperform),
        })
      ),
      part_5_ninety_day_ignition_roadmap: {
        days_1_to_30_foundation: s(
          rev.part_5_ninety_day_ignition_roadmap?.days_1_to_30_foundation
        ),
        days_31_to_60_real_world_proof: s(
          rev.part_5_ninety_day_ignition_roadmap?.days_31_to_60_real_world_proof
        ),
        days_61_to_90_positioning_momentum: s(
          rev.part_5_ninety_day_ignition_roadmap
            ?.days_61_to_90_positioning_momentum
        ),
      },
    },
  });
}