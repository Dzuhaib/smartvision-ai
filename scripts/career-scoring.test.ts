import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  RANKED_MAX,
  SCORE_RANGES,
  type ActivityEvidence,
  type CareerDomain,
  catalogueDoesNotAffectRanking,
  competitionRanks,
  computeAlignment,
  computeCapability,
  normalizeBreakdown,
  normalizeConstraints,
  repairExcerpt,
} from '../src/career-agent/careerScoring';

const DOMAINS: CareerDomain[] = [
  'creative_social',
  'ai_automation',
  'brand_consulting',
  'sales_closing',
  'video_strategy',
  'general',
];

const none: ActivityEvidence = {
  learning: false,
  planning: false,
  creativeProject: false,
  attendanceOutcome: false,
  analyticsDescribed: false,
  schedulingEvidence: false,
  verifiedPortfolio: false,
  demonstratedCompetency: false,
};
const socialProject: ActivityEvidence = {
  ...none,
  learning: true,
  planning: true,
  creativeProject: true,
  attendanceOutcome: true,
};

const tests: Array<[string, () => void]> = [
  ['1. social media project does not produce full capability for unrelated careers', () => {
    const ai = computeCapability('ai_automation', socialProject);
    const sales = computeCapability('sales_closing', socialProject);
    const brand = computeCapability('brand_consulting', socialProject);
    const video = computeCapability('video_strategy', socialProject);
    const creative = computeCapability('creative_social', socialProject);
    for (const r of [ai, sales, brand, video]) {
      assert.ok(r.score < SCORE_RANGES.capability.max, `unrelated career got ${r.score}`);
    }
    assert.ok(creative.score > ai.score, 'creative career should score higher than AI automation');
  }],

  ['2. no capability score exceeds its documented maximum', () => {
    const all: ActivityEvidence = {
      learning: true, planning: true, creativeProject: true, attendanceOutcome: true,
      analyticsDescribed: true, schedulingEvidence: true, verifiedPortfolio: true, demonstratedCompetency: true,
    };
    for (const domain of DOMAINS) {
      const r = computeCapability(domain, all);
      assert.ok(r.score <= SCORE_RANGES.capability.max, `${domain} = ${r.score}`);
    }
  }],

  ['3. constraints never exceed its actual maximum (18) or go below the floor (6)', () => {
    assert.equal(normalizeConstraints(18), 18);
    assert.equal(normalizeConstraints(25), 18);
    assert.equal(normalizeConstraints(3), 6);
    assert.equal(normalizeConstraints(-1), 6);
  }],

  ['4. every career percentage reproduces from the same documented formula', () => {
    const b = normalizeBreakdown(
      { interest: 25, constraints: 18, skill_access: 12, market: 9, future: 8 },
      10
    );
    const raw = b.interest + b.strengths + b.constraints + b.skill_access + b.future;
    assert.equal(computeAlignment(b), Math.round((raw * 100) / RANKED_MAX));
    assert.equal(RANKED_MAX, 88);
  }],

  ['5. catalogue availability never changes career ranking', () => {
    const b = normalizeBreakdown({ interest: 20, constraints: 18, skill_access: 11, market: 2, future: 8 }, 6);
    assert.equal(catalogueDoesNotAffectRanking(b), computeAlignment(b));
  }],

  ['6. attendance improvement is not automatically analytics competency', () => {
    const creative = computeCapability('creative_social', {
      ...none,
      attendanceOutcome: true,
    });
    assert.ok(creative.basis.some((line) => /not analytics/i.test(line)));
    const ai = computeCapability('ai_automation', { ...none, attendanceOutcome: true });
    assert.equal(ai.score, 0);
  }],

  ['7. missing practical evidence is not treated as proof of inability', () => {
    const r = computeCapability('brand_consulting', none);
    assert.equal(r.score, 0);
    assert.equal(r.status, 'not established');
  }],

  ['8. no answer excerpt is unintentionally truncated', () => {
    const full = 'Maine university society ke liye 2 event posters aur ek Instagram content calendar banaya, jis se event attendance noticeably barh gayi.';
    const cut = 'Maine university society ke liye 2 event posters aur ek Instagram content calendar banaya, jis se event attend';
    assert.equal(repairExcerpt(cut, full), full);
    const orphan = repairExcerpt('Maine Canva aur Instagram ko khud explore karke seekha, YouTube tutorials se basic design aur captions likhna ');
    assert.ok(orphan.endsWith('…'), 'unterminated excerpt should be marked with an ellipsis');
    assert.equal(repairExcerpt('Already complete.'), 'Already complete.');
  }],

  ['9. all five rendered career cards: ALIGN matches components and ranking is sorted', () => {
    const file = path.join(process.cwd(), 'reports', 'pdf', 'Smart Vision Career Backtest - Faiza Noor (Updated).html');
    if (!fs.existsSync(file)) return; // integration check runs when the report exists
    const plain = fs
      .readFileSync(file, 'utf8')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ');
    const cards = plain
      .split('ALIGN ')
      .slice(1, 6)
      .map((seg) => {
        const m = seg.match(/I(\d+)\/25 · Cap(\d+)\/20(?: \(not established\))? · C(\d+)\/18 · A(\d+)\/15 · F(\d+)\/10/);
        if (!m) return null;
        const raw = m.slice(1).reduce((sum, value) => sum + (parseInt(value, 10) || 0), 0);
        return { align: parseInt(seg, 10), raw };
      })
      .filter((card): card is { align: number; raw: number } => card !== null);
    assert.equal(cards.length, 5, 'expected five career cards');
    for (const card of cards) {
      assert.equal(card.align, Math.round((card.raw * 100) / RANKED_MAX), `ALIGN ${card.align} != components ${card.raw}`);
    }
    for (let i = 1; i < cards.length; i += 1) {
      assert.ok(cards[i - 1].align >= cards[i].align, 'career cards are not sorted by ALIGN');
    }
  }],

  ['10. career ranking handles ties with equal ranks', () => {
    assert.deepEqual(competitionRanks([83, 70, 69, 69, 69]), [1, 2, 3, 3, 3]);
    assert.deepEqual(competitionRanks([70, 70, 60]), [1, 1, 3]);
    assert.deepEqual(competitionRanks([90]), [1]);
  }],
];

let failed = 0;
for (const [name, fn] of tests) {
  try {
    fn();
    console.log(`PASS ${name}`);
  } catch (error) {
    failed += 1;
    console.error(`FAIL ${name}`);
    console.error(error instanceof Error ? error.message : error);
  }
}
console.log(`${tests.length - failed}/${tests.length} passed`);
if (failed) process.exit(1);
