/**
 * Career alignment scoring - single documented source for the dossier display.
 *
 * Dimensions and ranges
 * ---------------------
 *  I  Interest            0..25   RIASEC blend (65% primary + 35% secondary). No catalogue influence.
 *  S  Capability          0..20   Practical activity evidence only, mapped per career. Not a skill test.
 *  C  Constraints         6..18   Starts at 18 and only deducts. Floor 6.
 *  A  Access              0..15   Device / task pair.
 *  F  Adaptability        0..10   Fixed career-category prior.
 *
 * Ranked maximum = 25 + 20 + 18 + 15 + 10 = 88.
 * Alignment (%)  = round(raw / 88 * 100), bounded to 0..100. No hidden "96" cap.
 * M  Catalogue alignment 0..10   Display context only. Never used for ranking.
 *
 * Constraints deductions (from 18)
 * --------------------------------
 *  mobile-only device                         -2
 *  mobile-only device AND PC-heavy career      -7   (stacks with the -2 above => -9)
 *  daily available time unknown               -2
 *  internet unavailable                       -3
 *  floor                                     6
 *
 * Missing data: unknown is never treated as unavailable or as negative ability.
 *
 * Capability mapping (career-specific, max 20)
 * --------------------------------------------
 *  Evidence class                                   Points        Scope
 *  self-reported learning (Q08 Canva/Instagram)       1            creative/social media only
 *  self-reported practical project (Q20 posters +
 *    Instagram content calendar)                      6            creative/social media only
 *  general planning/organisation (Q16 timetable)     2            every career (NOT scheduling)
 *  project outcome (attendance increase)             1            creative/social media only; never analytics
 *  basic analytics                                   0            unless metrics + analysis are described
 *  platform scheduling                               0            unless scheduling tool/execution is evidenced
 *  verified portfolio                                0            none captured
 *  demonstrated professional competency              0            none captured
 *
 *  A single project is counted once per evidence class; it is never counted as
 *  several independent demonstrations. Capability is capped at 20. A career with
 *  no domain-specific evidence gets status "not established" - which means there
 *  is no proof yet, not that the person lacks ability.
 *
 * Reuse: evidence used for capability is never reused for interest (interest uses
 * RIASEC signals only). M is never reused in the ranked total.
 */

export type CareerDomain =
  | 'creative_social'
  | 'ai_automation'
  | 'brand_consulting'
  | 'sales_closing'
  | 'video_strategy'
  | 'general';

export interface ActivityEvidence {
  learning: boolean;
  planning: boolean;
  creativeProject: boolean;
  attendanceOutcome: boolean;
  analyticsDescribed: boolean;
  schedulingEvidence: boolean;
  verifiedPortfolio: boolean;
  demonstratedCompetency: boolean;
}

export interface CareerScoreBreakdown {
  interest: number;
  strengths: number;
  constraints: number;
  skill_access: number;
  market: number;
  future: number;
}

export const SCORE_RANGES = {
  interest: { min: 0, max: 25 },
  capability: { min: 0, max: 20 },
  constraints: { min: 6, max: 18 },
  access: { min: 0, max: 15 },
  adaptability: { min: 0, max: 10 },
  catalogue: { min: 0, max: 10 },
} as const;

export const RANKED_MAX = 88;

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function careerDomain(title: string): CareerDomain {
  const low = String(title || '').toLowerCase();
  if (/video|content creator|authority strategist|script/.test(low)) return 'video_strategy';
  if (/ai\b|automation|lead-system|implementer/.test(low)) return 'ai_automation';
  if (/brand|funnel|positioning|consult/.test(low)) return 'brand_consulting';
  if (/closing|sales|communication specialist|high-ticket client/.test(low)) return 'sales_closing';
  if (/social media|freelance service|content|creative|design|media/.test(low)) return 'creative_social';
  return 'general';
}

export interface CapabilityResult {
  score: number;
  status: 'established' | 'not established';
  basis: string[];
}

export function computeCapability(
  domain: CareerDomain,
  evidence: ActivityEvidence
): CapabilityResult {
  const basis: string[] = [];
  let score = 0;
  const creativeSocial = domain === 'creative_social';

  if (evidence.planning) {
    score += 2;
    basis.push('general planning/organisation (Q16 timetable) +2; not platform scheduling');
  }
  if (creativeSocial && evidence.learning) {
    score += 1;
    basis.push('self-reported learning (Q08 Canva/Instagram) +1');
  }
  if (creativeSocial && evidence.creativeProject) {
    score += 6;
    basis.push('self-reported practical project (Q20 posters + Instagram calendar) +6');
  }
  if (creativeSocial && evidence.attendanceOutcome) {
    score += 1;
    basis.push('self-reported project outcome (attendance increase; measurement method unknown) +1; not analytics');
  }
  if (evidence.analyticsDescribed) {
    score = Math.min(20, score + 2);
    basis.push('analytics described with metrics +2');
  }
  if (evidence.schedulingEvidence) {
    score = Math.min(20, score + 2);
    basis.push('scheduling tool/execution evidenced +2');
  }
  if (evidence.verifiedPortfolio) {
    score = Math.min(20, score + 3);
    basis.push('verified portfolio evidence +3');
  }
  if (evidence.demonstratedCompetency) {
    score = Math.min(20, score + 4);
    basis.push('demonstrated professional competency +4');
  }

  score = clamp(score, 0, SCORE_RANGES.capability.max);
  const domainSpecific = creativeSocial
    ? evidence.learning || evidence.creativeProject
    : evidence.analyticsDescribed || evidence.schedulingEvidence || evidence.verifiedPortfolio || evidence.demonstratedCompetency;
  return {
    score,
    status: domainSpecific ? 'established' : 'not established',
    basis: basis.length ? basis : ['no career-specific practical evidence captured'],
  };
}

export function normalizeConstraints(raw: number): number {
  return clamp(Math.round(Number.isFinite(raw) ? raw : 18), SCORE_RANGES.constraints.min, SCORE_RANGES.constraints.max);
}

export function normalizeBreakdown(b: Partial<CareerScoreBreakdown>, capability: number): CareerScoreBreakdown {
  return {
    interest: clamp(Math.round(Number(b.interest) || 0), SCORE_RANGES.interest.min, SCORE_RANGES.interest.max),
    strengths: clamp(Math.round(capability) || 0, SCORE_RANGES.capability.min, SCORE_RANGES.capability.max),
    constraints: normalizeConstraints(Number(b.constraints)),
    skill_access: clamp(Math.round(Number(b.skill_access) || 0), SCORE_RANGES.access.min, SCORE_RANGES.access.max),
    market: clamp(Math.round(Number(b.market) || 0), SCORE_RANGES.catalogue.min, SCORE_RANGES.catalogue.max),
    future: clamp(Math.round(Number(b.future) || 0), SCORE_RANGES.adaptability.min, SCORE_RANGES.adaptability.max),
  };
}

export function rankedRaw(b: CareerScoreBreakdown): number {
  return b.interest + b.strengths + b.constraints + b.skill_access + b.future;
}

export function computeAlignment(b: CareerScoreBreakdown): number {
  return clamp(Math.round((rankedRaw(b) * 100) / RANKED_MAX), 0, 100);
}

/**
 * Competition ranking: equal scores share the rank of the first item in their
 * group (1, 2, 3, 3, 3). Input must already be sorted descending.
 */
export function competitionRanks(scores: number[]): number[] {
  return scores.map((score, index) => {
    let rank = index + 1;
    for (let j = index - 1; j >= 0; j -= 1) {
      if (scores[j] === score) rank = j + 1;
      else break;
    }
    return rank;
  });
}

/** Evidence reused nowhere else: kept as a pure helper so tests can assert it. */
export function catalogueDoesNotAffectRanking(b: CareerScoreBreakdown): number {
  const withoutMarket = computeAlignment({ ...b, market: 0 });
  const withMaxMarket = computeAlignment({ ...b, market: 10 });
  return withoutMarket === withMaxMarket ? withoutMarket : NaN;
}

/**
 * Repair a stored excerpt. If the full answer is known and the excerpt is a
 * prefix of it, return the full answer. Otherwise keep the text and add an
 * ellipsis (intentional shortening) so no incomplete phrase is shown bare.
 */
export function repairExcerpt(excerpt: string, fullAnswer?: string): string {
  const ex = String(excerpt || '').trim();
  if (!ex) return '';
  const full = String(fullAnswer || '').trim();
  if (full && full.length > ex.length && full.startsWith(ex.replace(/[.…\s]+$/, ''))) return full;
  if (/[.!?…]$/.test(ex)) return ex;
  return `${ex}…`;
}
