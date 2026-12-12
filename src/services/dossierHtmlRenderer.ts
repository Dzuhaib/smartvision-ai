import type { FullCareerDiagnosticReport } from '../career-agent/careerAgentTypes';
import type {
  CareerEightModuleLangContent,
  IdeaEightModuleLangContent,
} from '../types/intelligenceReport';

type AnyRecord = Record<string, any>;

export interface DossierDimension {
  score?: number;
  label?: { en?: string; roman?: string };
  note?: { en?: string; roman?: string };
}

export type DossierDimensions = Record<string, DossierDimension>;

export interface DossierMeta {
  userName: string;
  city: string;
  generatedAt?: string;
  sessionId?: string;
  edition?: string;
  dimensions?: DossierDimensions;
}

export const DOSSIER_CSS = String.raw`
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #FFFFFF; }
body {
  font-family: "Segoe UI", Arial, Helvetica, sans-serif;
  font-size: 8.9pt;
  line-height: 1.42;
  color: #1F2937;
  background: #FFFFFF;
}
p { margin: 0 0 7px; }
strong { color: #111827; }
.dossier-page {
  width: 210mm;
  height: 297mm;
  padding: 12mm 11mm;
  background: #FFFFFF;
  overflow: hidden;
  position: relative;
  page-break-after: always;
  break-after: page;
}
.dossier-page:last-child { page-break-after: auto; break-after: auto; }
.page-header, .page-footer {
  position: absolute;
  left: 11mm;
  right: 11mm;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  font-family: Arial, Helvetica, sans-serif;
  font-size: 6.4pt;
  letter-spacing: 0.45px;
}
.page-header { top: 5mm; color: #9CA3AF; }
.page-footer { bottom: 5mm; color: #6B7280; }
.dossier-page.first .card { padding: 10px 12px; margin: 6px 0; }
.dossier-page.first .hero { padding: 14px 18px 12px; }
.dossier-page.first .hero h1 { font-size: 24pt; }
.dossier-page.first .hero .meta { margin-bottom: 8px; }
.dossier-page.first .module-title { font-size: 12.6pt; }
.dossier-page.first table { font-size: 6.7pt; }
.dossier-page.first td { padding: 4px 5px; }
.dossier-page.first th { padding: 4px 5px; }
.dossier-page.first .bullet-list li { margin: 2px 0; }
.card {
  background: #FFFFFF;
  border: 1px solid #E6E1D6;
  border-radius: 10px;
  padding: 12px 14px;
  margin: 8px 0;
  break-inside: avoid;
}
.card.tight { padding: 10px 12px; margin: 7px 0; }
.eyebrow {
  font-size: 6.7pt;
  letter-spacing: 1.65px;
  text-transform: uppercase;
  color: #B45309;
  font-weight: 800;
  margin-bottom: 3px;
}
.eyebrow.navy { color: #334155; }
.module-title {
  font-size: 13.4pt;
  line-height: 1.22;
  color: #0E1B2E;
  font-weight: 800;
  letter-spacing: -0.2px;
  margin: 0 0 7px;
}
.module-title.small { font-size: 12.6pt; }
.serif-h {
  font-family: Georgia, "Times New Roman", serif;
  color: #C2410C;
  font-size: 12.6pt;
  font-weight: 700;
  line-height: 1.25;
  margin: 0 0 7px;
}
.serif-h.lg { font-size: 16pt; }
.serif-h.xl { font-size: 22pt; line-height: 1.12; }
.muted { color: #6B7280; }
.tiny { font-size: 6.8pt; line-height: 1.35; }
.small { font-size: 7.8pt; line-height: 1.4; }
.pill {
  display: inline-block;
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 6.6pt;
  line-height: 1.1;
  font-weight: 800;
  letter-spacing: 0.55px;
  text-transform: uppercase;
  vertical-align: middle;
}
.pill-green { background: #E8F7EE; color: #166534; border: 1px solid #BFE8CD; }
.pill-orange { background: #FFF1DF; color: #9A3412; border: 1px solid #F7C994; }
.pill-red { background: #FEE2E2; color: #991B1B; border: 1px solid #F5B5B5; }
.pill-navy { background: #E8EDF5; color: #14263E; border: 1px solid #C8D3E2; }
.pill-gold { background: #FDF3D8; color: #8A5A00; border: 1px solid #EBD08A; }
.pill-grey { background: #F1F3F5; color: #374151; border: 1px solid #D9DEE5; }
.row { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.grid3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 10px; }
.grid4 { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 9px; }
.soft-green { background: #F2FBF5; border: 1px solid #CDEBD8; border-radius: 8px; padding: 10px 12px; }
.soft-amber { background: #FFFAEC; border: 1px solid #F5DFA8; border-radius: 8px; padding: 10px 12px; }
.soft-yellow { background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 10px 12px; }
.soft-pink { background: #FEF2F2; border: 1px solid #F6C9C9; border-radius: 8px; padding: 10px 12px; }
.soft-grey { background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; padding: 10px 12px; }
.soft-cream { background: #FBF7EE; border: 1px solid #E9DFC9; border-radius: 8px; padding: 10px 12px; }
.soft-olive { background: #F3F6EE; border: 1px solid #DCE6D0; border-radius: 8px; padding: 10px 12px; }
.bullet-list { margin: 0; padding-left: 14px; }
.bullet-list li { margin: 4px 0; }
.bullet-list.tight li { margin: 2px 0; }
.hero {
  background: #0E1B2E;
  color: #FFFFFF;
  border-radius: 12px;
  padding: 17px 20px 15px;
  border: 1px solid #1E3553;
}
.hero .meta {
  font-size: 6.3pt;
  letter-spacing: 0.55px;
  color: #9FB0C8;
  text-transform: uppercase;
  margin-bottom: 11px;
}
.hero .kicker {
  font-size: 7pt;
  letter-spacing: 2.2px;
  color: #D9A441;
  text-transform: uppercase;
  font-weight: 700;
  margin-bottom: 6px;
}
.hero h1 {
  font-size: 26pt;
  line-height: 1.02;
  letter-spacing: -0.8px;
  font-weight: 800;
  margin: 0 0 6px;
}
.hero .name {
  font-family: Georgia, "Times New Roman", serif;
  font-size: 12pt;
  color: #F4D48A;
  margin-bottom: 3px;
}
.hero .sub {
  font-size: 7.9pt;
  color: #CBD5E1;
  max-width: 155mm;
  margin-bottom: 9px;
}
.hero .stats { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 8px; }
.stat {
  border: 1px solid #2B4363;
  background: rgba(255,255,255,0.035);
  border-radius: 8px;
  padding: 7px 8px;
}
.stat .label {
  font-size: 5.8pt;
  letter-spacing: 1.1px;
  text-transform: uppercase;
  color: #D9A441;
  font-weight: 700;
  margin-bottom: 2px;
}
.stat .value { font-size: 14pt; font-weight: 800; color: #FFFFFF; line-height: 1.05; }
.stat .sub { font-size: 6.2pt; color: #B8C5D8; line-height: 1.3; margin-top: 2px; }
.bar-row { display: grid; grid-template-columns: 90px 1fr 34px; gap: 8px; align-items: center; margin: 6px 0; }
.bar-label { font-size: 7.2pt; color: #374151; font-weight: 600; }
.bar-track { height: 7px; background: #EEF1F5; border-radius: 99px; overflow: hidden; }
.bar-fill { height: 7px; border-radius: 99px; }
.bar-value { font-size: 7.2pt; font-weight: 800; color: #0E1B2E; text-align: right; }
.snapshot-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; }
.note { background: #FBF7EE; border: 1px solid #E6DFCF; border-radius: 8px; padding: 9px 11px; font-size: 7.2pt; color: #4B5563; line-height: 1.42; }
table { width: 100%; border-collapse: collapse; font-size: 7.1pt; line-height: 1.33; }
th {
  background: #12233B;
  color: #FFFFFF;
  font-size: 6.3pt;
  letter-spacing: 0.8px;
  text-transform: uppercase;
  text-align: left;
  padding: 5px 6px;
  border: 1px solid #12233B;
}
td { padding: 5px 6px; border: 1px solid #E8E3D8; vertical-align: top; color: #374151; }
tr:nth-child(even) td { background: #FCFBF8; }
tr.highlight td { background: #F0FBF4; }
tr.highlight td:first-child { font-weight: 800; color: #14532D; }
.chip { display: inline-block; padding: 2px 6px; border-radius: 999px; font-size: 6.2pt; font-weight: 800; letter-spacing: 0.4px; text-transform: uppercase; }
.chip-green { background: #DCFCE7; color: #166534; }
.chip-amber { background: #FEF3C7; color: #92400E; }
.chip-red { background: #FEE2E2; color: #991B1B; }
.track-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.track { border: 1px solid #E6E1D6; border-radius: 8px; padding: 9px 10px; background: #FFFFFF; }
.track.primary { border-left: 4px solid #C2661B; background: #FFFDF9; }
.track.backup { border-left: 4px solid #1E3A5F; }
.track .tag { font-size: 6.4pt; letter-spacing: 1.1px; text-transform: uppercase; font-weight: 800; color: #B45309; }
.track.backup .tag { color: #1E3A5F; }
.track h3 { font-size: 10.6pt; line-height: 1.18; color: #0E1B2E; margin: 3px 0 4px; }
.track .match { font-size: 8pt; font-weight: 800; color: #C2410C; }
.trap-card { background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 8px; padding: 10px 11px; break-inside: avoid; }
.trap-card .n { font-size: 6.2pt; letter-spacing: 1.1px; color: #B45309; font-weight: 800; text-transform: uppercase; }
.trap-card h4 { font-size: 8.4pt; color: #111827; margin: 3px 0 4px; line-height: 1.3; }
.phase { border-left: 3px solid #C2661B; border-top: 1px solid #EDE7DA; border-right: 1px solid #EDE7DA; border-bottom: 1px solid #EDE7DA; border-radius: 7px; padding: 7px 8px; background: #FFFDF9; }
.phase .h { font-size: 8.6pt; font-weight: 800; color: #0E1B2E; margin-bottom: 2px; }
.routine { background: #FFFDF7; border: 1px solid #F1E3C6; border-radius: 8px; padding: 7px; }
.routine .time { font-size: 6.1pt; letter-spacing: 1.1px; text-transform: uppercase; color: #B45309; font-weight: 800; }
.routine .dur { font-size: 8pt; font-weight: 800; color: #0E1B2E; margin: 2px 0 2px; }
.routine .focus { font-size: 6.6pt; color: #4B5563; line-height: 1.32; }
.family-bullet li { margin: 3px 0; }
.gold-header { display: flex; justify-content: space-between; align-items: flex-end; gap: 12px; border-bottom: 1px solid #E6E1D6; padding-bottom: 8px; margin-bottom: 10px; }
.gold-header .brand { font-size: 9.2pt; font-weight: 800; color: #0E1B2E; }
.gold-header .kicker { font-size: 6.4pt; letter-spacing: 1.5px; text-transform: uppercase; color: #B45309; margin-top: 2px; }
.gold-header .who { text-align: right; font-size: 6.4pt; color: #6B7280; line-height: 1.4; }
.quote {
  background: #FEF3C7;
  border-left: 5px solid #D9A441;
  border-radius: 8px;
  padding: 12px 14px 12px 30px;
  position: relative;
  color: #7C2D12;
  font-style: italic;
  font-size: 8.4pt;
  line-height: 1.48;
}
.quote::before { content: "\201C"; position: absolute; left: 10px; top: 5px; font-family: Georgia, serif; font-size: 30pt; color: #D9A441; line-height: 1; }
.num-title { display: flex; gap: 9px; align-items: flex-start; }
.num {
  flex: none;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  background: #C2661B;
  color: #FFFFFF;
  font-size: 8.2pt;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 1px;
}
.num.small { width: 18px; height: 18px; font-size: 7pt; }
.strength { border: 1px solid #E6E1D6; border-left: 4px solid #C2661B; border-radius: 7px; padding: 8px 9px; background: #FFFFFF; }
.strength h4 { font-size: 8.5pt; line-height: 1.25; color: #0E1B2E; margin: 0 0 3px; }
.strength p { font-size: 6.9pt; line-height: 1.38; color: #4B5563; margin: 0; }
.path-card { border: 1px solid #E6E1D6; border-radius: 8px; padding: 8px 10px; background: #FFFFFF; break-inside: avoid; }
.path-card .head { display: flex; justify-content: space-between; gap: 10px; align-items: flex-start; }
.path-card h3 { font-size: 11pt; line-height: 1.2; color: #0E1B2E; margin: 0 0 3px; }
.path-card .meta { font-size: 6.6pt; color: #B45309; font-weight: 800; letter-spacing: 0.6px; text-transform: uppercase; }
.path-card .block { margin-top: 6px; }
.path-card .block .lbl { font-size: 6.4pt; color: #6B7280; letter-spacing: 0.8px; text-transform: uppercase; font-weight: 800; margin-bottom: 1px; }
.path-card .block .val { font-size: 7.5pt; color: #374151; line-height: 1.4; }
.avoid-card { background: #FEF2F2; border: 1px solid #F6C9C9; border-radius: 9px; padding: 12px 14px; }
.avoid-card h3 { font-size: 10.6pt; color: #991B1B; margin: 0 0 6px; }
.avoid-card .lbl { font-size: 6.5pt; color: #B91C1C; letter-spacing: 0.8px; text-transform: uppercase; font-weight: 800; margin-bottom: 3px; }
.avoid-card .txt { font-size: 7.4pt; color: #4B5563; line-height: 1.4; }
.tagcloud { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 5px; }
.tag {
  display: inline-block;
  background: #FFF4E5;
  color: #9A3412;
  border: 1px solid #FED7AA;
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 6.4pt;
  font-weight: 700;
}
.deal-card { border: 1px solid #E6E1D6; border-radius: 10px; padding: 13px 15px; background: #FFFFFF; break-inside: avoid; }
.deal-card h3 { font-size: 13pt; color: #0E1B2E; margin: 0 0 4px; line-height: 1.2; }
.deal-card .next { background: #FFF1DF; border: 1px solid #F7C994; border-left: 4px solid #C2661B; border-radius: 7px; padding: 9px 10px; font-size: 7.5pt; color: #7C2D12; }
.channel { display: flex; gap: 7px; align-items: flex-start; border: 1px solid #E6E1D6; border-radius: 7px; padding: 7px 8px; background: #FFFFFF; }
.channel .txt { font-size: 7.2pt; line-height: 1.3; color: #374151; }
.cta {
  background: #0E1B2E;
  border-radius: 12px;
  padding: 17px 20px;
  color: #FFFFFF;
  border: 1px solid #1E3553;
}
.cta .kicker { color: #F4D48A; font-size: 7pt; letter-spacing: 1.6px; text-transform: uppercase; font-weight: 800; }
.cta h2 { font-family: Georgia, serif; color: #F4D48A; font-size: 18pt; line-height: 1.15; margin: 6px 0 8px; }
.cta p { color: #CBD5E1; font-size: 8.2pt; }
.btn { display: inline-block; background: #C2661B; color: #FFFFFF; padding: 8px 14px; border-radius: 7px; font-size: 8pt; font-weight: 800; letter-spacing: 0.4px; margin-top: 6px; }
.rev-title { font-family: Georgia, serif; color: #C2410C; font-size: 26pt; line-height: 1.05; margin: 0 0 4px; letter-spacing: -0.5px; }
.rev-sub { font-size: 7.6pt; color: #6B7280; margin-bottom: 12px; }
.rev-section { margin: 12px 0; }
.rev-section h3 { font-family: Georgia, serif; color: #C2410C; font-size: 13pt; margin: 0 0 6px; }
.footer-note { font-size: 6.4pt; color: #6B7280; line-height: 1.4; }
.kicker-line { font-size: 6.4pt; letter-spacing: 1.4px; text-transform: uppercase; color: #B45309; font-weight: 800; }
`;

function asRecord(value: unknown): AnyRecord {
  return value && typeof value === 'object' ? (value as AnyRecord) : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function esc(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function para(value: unknown): string {
  return esc(value).replace(/\n/g, '<br>');
}

function clip(value: unknown, limit = 340): string {
  const text = String(value ?? '').trim();
  if (text.length <= limit) return text;
  const cut = text.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  return `${lastSpace > 0 ? cut.slice(0, lastSpace) : cut}…`;
}

function ul(items: unknown[], cls = ''): string {
  return `<ul class="bullet-list ${cls}">${items
    .map((item) => `<li>${para(item)}</li>`)
    .join('')}</ul>`;
}

function leadLi(text: unknown): string {
  const raw = String(text ?? '');
  const colon = raw.indexOf(':');
  if (colon > 0 && colon <= 90) {
    const lead = raw.slice(0, colon);
    const rest = raw.slice(colon + 1).trim();
    if (rest) return `<li><strong>${esc(lead)}:</strong> ${para(rest)}</li>`;
  }
  return `<li>${para(raw)}</li>`;
}

function leadPara(text: unknown): string {
  const raw = String(text ?? '');
  const colon = raw.indexOf(':');
  if (colon > 0 && colon <= 90) {
    const lead = raw.slice(0, colon);
    const rest = raw.slice(colon + 1).trim();
    if (rest) return `<p><strong>${esc(lead)}:</strong> ${para(rest)}</p>`;
  }
  return `<p>${para(raw)}</p>`;
}

function intValue(value: unknown): number {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value);
  const parsed = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(parsed) ? Math.round(parsed) : 0;
}

function num(value: unknown): string {
  return intValue(value).toLocaleString('en-US');
}

function prettyDate(value?: string): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(0, 10);
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function statusChip(status: unknown): string {
  const value = String(status ?? '').trim().toLowerCase();
  if (['aligned', 'strong', 'high'].includes(value)) {
    return `<span class="chip chip-green">${esc(status)}</span>`;
  }
  if (['gap', 'watch', 'medium', 'caution'].includes(value)) {
    return `<span class="chip chip-amber">${esc(status)}</span>`;
  }
  return `<span class="chip chip-red">${esc(status)}</span>`;
}

function bars(dimensions: DossierDimensions): string {
  return Object.entries(dimensions)
    .map(([key, item]) => {
      const score = Math.max(0, Math.min(100, intValue(item.score)));
      const label =
        item.label?.en ||
        key.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
      const color = score >= 70 ? '#C2661B' : score >= 45 ? '#D9A441' : '#B42318';
      return `<div class="bar-row" style="grid-template-columns:104px 1fr 34px">
        <div class="bar-label">${esc(label)}</div>
        <div class="bar-track"><div class="bar-fill" style="width:${score}%;background:${color}"></div></div>
        <div class="bar-value">${score}%</div>
      </div>`;
    })
    .join('');
}

function fallbackIdeaDimensions(
  m1: AnyRecord,
  m2: AnyRecord,
  m4: AnyRecord,
  m5: AnyRecord
): DossierDimensions {
  const rows = asArray(m2.evidenceRows).map(asRecord);
  const alignedScore = rows.length
    ? Math.round(
        (rows.reduce((sum, row) => {
          const status = String(row.status ?? '').toLowerCase();
          return sum + (status === 'aligned' ? 100 : status === 'caution' ? 55 : 20);
        }, 0) /
          rows.length)
      )
    : intValue(m1.scorePercent);
  const consistency = intValue(m2.observedConsistency);
  const unitEconomics = asRecord(m4.unitEconomics);
  const margin = intValue(unitEconomics.grossMarginPercent) || 62;
  const halfLife = intValue(m5.capitalHalfLifeDays);
  const runwayScore = halfLife
    ? Math.max(20, Math.min(94, Math.round(halfLife * 1.6)))
    : 52;

  return {
    customer_proof: {
      score: alignedScore,
      label: { en: 'Customer & Paying Proof', roman: 'Customer aur Paying Proof' },
      note: {
        en: 'Paid buyer evidence matters more than verbal encouragement.',
        roman: 'Zubani haan se zyada paid buyer ka saboot ahem hai.',
      },
    },
    founder_execution: {
      score: consistency,
      label: { en: 'Founder Execution', roman: 'Founder Execution' },
      note: {
        en: 'Observed follow-through is the strongest predictor of execution.',
        roman: 'Observed follow-through hi execution ka asli pata deta hai.',
      },
    },
    market_timing: {
      score: Math.max(45, Math.min(94, intValue(m1.scorePercent) + 5)),
      label: { en: 'Market Timing', roman: 'Market Timing' },
      note: {
        en: 'Demand timing is usable only when paired with fast buyer feedback.',
        roman: 'Demand timing ka faida tab hai jab buyer feedback tez ho.',
      },
    },
    unit_economics: {
      score: Math.min(96, Math.max(25, margin)),
      label: { en: 'Unit Economics', roman: 'Unit Economics' },
      note: {
        en: 'Margin must survive acquisition cost and refunds.',
        roman: 'Margin ko acquisition cost aur returns ke baad bachna chahiye.',
      },
    },
    capital_runway: {
      score: runwayScore,
      label: { en: 'Capital & Runway', roman: 'Capital aur Runway' },
      note: {
        en: 'Capital and runway decide whether the idea survives long enough to prove demand.',
        roman: 'Capital aur runway decide karte hain ke idea demand prove karne tak zinda rahega ya nahi.',
      },
    },
  };
}

function goldHeader(meta: DossierMeta): string {
  const generatedAt = meta.generatedAt || new Date().toISOString();
  const session = meta.sessionId || generatedAt.slice(0, 10);
  const generated = prettyDate(generatedAt);
  return `
    <div class="gold-header">
      <div>
        <div class="brand">Smart Vision AI <span style="color:#B45309">—</span> Smart Learning Institute</div>
        <div class="kicker">Executive AI Systems &amp; Growth Blueprint</div>
      </div>
      <div class="who">
        <strong style="color:#0E1B2E">${esc(meta.userName)}</strong> · ${esc(meta.city)}<br>
        Session: ${esc(session)}<br>
        Generated: ${esc(generated)}
      </div>
    </div>
  `;
}

function pageShell(
  content: string,
  pageNum: number,
  totalPages: number,
  meta: DossierMeta,
  mode: 'career' | 'idea',
  extraClass = ''
): string {
  const headerLeft =
    mode === 'career'
      ? 'SMART VISION AI · MASTER DIAGNOSTIC SYSTEM 2026'
      : 'SMART VISION AI · IDEA VALIDATION SYSTEM 2026';
  const footerLeft =
    mode === 'career'
      ? 'Smart Vision AI · Confidential Career Dossier'
      : 'Smart Vision AI · Confidential Idea Validation Dossier';
  return `<section class="dossier-page ${extraClass}">
    <div class="page-header"><span>${headerLeft}</span><span>${esc(meta.userName)} · ${esc(meta.city)}</span></div>
    ${content}
    <div class="page-footer"><span>${footerLeft}</span><span>Page ${pageNum} of ${totalPages}</span></div>
  </section>`;
}

function documentShell(
  title: string,
  pages: string[],
  meta: DossierMeta,
  mode: 'career' | 'idea'
): string {
  const body = pages
    .map((content, index) =>
      pageShell(
        content,
        index + 1,
        pages.length,
        meta,
        mode,
        index === 0 ? 'first' : ''
      )
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>${DOSSIER_CSS}</style></head><body><div class="sv-dossier-root">${body}</div></body></html>`;
}

function careerModule2Rows(rows: unknown[]): string {
  return rows
    .map((raw) => {
      const row = asRecord(raw);
      const alignment = String(row.alignment ?? '').trim().toLowerCase();
      const cls =
        alignment === 'aligned'
          ? 'chip-green'
          : alignment === 'watch'
            ? 'chip-amber'
            : 'chip-red';
      return `<tr><td>${para(clip(row.claim, 210))}</td><td>${para(
        clip(row.observedTrait, 200)
      )}</td><td><span class="chip ${cls}">${esc(
        String(row.alignment || 'Watch').toUpperCase()
      )}</span></td></tr>`;
    })
    .join('');
}

export function buildCareerDossierHtml(
  fullReport: FullCareerDiagnosticReport,
  modules: CareerEightModuleLangContent,
  meta: DossierMeta
): string {
  const fr = asRecord(fullReport);
  const report = asRecord(modules);
  const m1 = asRecord(report.module1);
  const m2 = asRecord(report.module2);
  const m3 = asRecord(report.module3);
  const m4 = asRecord(report.module4);
  const m5 = asRecord(report.module5);
  const m6 = asRecord(report.module6);
  const m7 = asRecord(report.module7);
  const m8 = asRecord(report.module8);
  const p1 = asRecord(fr.page_1_personality_and_nlp);
  const p2 = asRecord(fr.page_2_positive_strengths_and_cognitive_dna);
  const p3 = asRecord(fr.page_3_career_fit_vs_mismatch);
  const p4 = asRecord(fr.page_4_six_month_roadmap_and_earning);
  const rev = asRecord(fr.master_revelation_five_parts);

  const name = meta.userName || 'Student';
  const city = meta.city || '';
  const first = name.split(' ')[0] || name;
  const generatedAt = meta.generatedAt || new Date().toISOString();
  const session = meta.sessionId || generatedAt.slice(0, 10);
  const generated = prettyDate(generatedAt);
  const edition = meta.edition || 'ENGLISH EDITION';
  const isRoman = /roman|urdu/i.test(edition) || String(fr.language || '').toLowerCase().includes('roman');

  const clarity = intValue(m1.clarityScore);
  const gap = intValue(m2.gapPercent);
  const selfScore = intValue(m2.selfImageScore);
  const observed = intValue(m2.observedBehavioralScore);
  const primaryMatch = intValue(m3.primaryMatchPercent);
  const backupMatch = intValue(m3.backupMatchPercent);
  const risk = m5.riskLevel || 'Trap Risk';
  const trapTitle = m5.trapTitle || 'The Explorer Trap';
  const device = m1.deviceCalibrationNote || m6.deviceCalibration || '';
  const mobile = /limited|mobile/i.test(String(device))
    ? 'MOBILE-FIRST'
    : 'LAPTOP / PC ACCESS';
  const primary = m3.primaryTrackTitle || '';
  const backup = m3.backupTrackTitle || '';
  const rec = asRecord(p4.smart_learning_recommendation);
  const tags = asArray(rec.specific_courses_to_focus)
    .filter(Boolean)
    .slice(0, 5) as string[];
  const cta = p4.physical_visit_cta || '';
  const deals = asArray(m8.deals).map(asRecord);
  const svNotice = deals[0]?.svVipNotice || '';

  const heroStats = `
    <div class="stats">
      <div class="stat"><div class="label">Clarity Score</div><div class="value">${clarity}/100</div><div class="sub">Baseline ${esc(m1.baselineSpeedSeconds)}s response, steady pacing</div></div>
      <div class="stat"><div class="label">Primary Match</div><div class="value">${primaryMatch}%</div><div class="sub">${esc(clip(primary, 52))}</div></div>
      <div class="stat"><div class="label">Self-Image Gap</div><div class="value">${gap}%</div><div class="sub">Self ${selfScore} vs observed ${observed}</div></div>
      <div class="stat"><div class="label">Daily Capacity</div><div class="value" style="font-size:12.5pt">${esc(m6.dailyHoursLabel)}</div><div class="sub">${esc(risk)}</div></div>
    </div>
  `;

  const strengths = asArray(m1.coreStrengths)
    .slice(0, 4)
    .map((item) => `<li>${para(clip(item, 250))}</li>`)
    .join('');
  const blind = asArray(m1.blindSpots)
    .slice(0, 4)
    .map((item) => `<li>${para(clip(item, 250))}</li>`)
    .join('');

  const snapshot = `
    <div class="card tight">
      <div class="snapshot-head">
        <div>
          <div class="eyebrow">Executive Snapshot</div>
          <div class="module-title small" style="margin-bottom:2px">Speed, Self-Image &amp; Observed Behavior Calibration</div>
          <div class="tiny muted">Response speed, self-report vs observed evidence, and clarity baseline. Gap: <strong>${gap}%</strong>.</div>
        </div>
        <div style="text-align:right">
          <span class="pill pill-navy">${esc(mobile)}</span><br>
          <span class="tiny muted">${esc(clip(device, 70))}</span>
        </div>
      </div>
      <div class="grid2" style="margin-top:8px;align-items:start">
        <div>
          <div class="bar-row"><div class="bar-label">Self-image</div><div class="bar-track"><div class="bar-fill" style="width:${selfScore}%;background:#D9A441"></div></div><div class="bar-value">${selfScore}%</div></div>
          <div class="bar-row"><div class="bar-label">Observed</div><div class="bar-track"><div class="bar-fill" style="width:${observed}%;background:#1E3A5F"></div></div><div class="bar-value">${observed}%</div></div>
          <div class="bar-row"><div class="bar-label">Clarity</div><div class="bar-track"><div class="bar-fill" style="width:${clarity}%;background:#C2661B"></div></div><div class="bar-value">${clarity}%</div></div>
        </div>
        <div class="note">
          <strong>Calibration note.</strong> ${para(clip(m1.temporalDecayCurveSummary, 170))}<br><br>
          ${para(clip(device, 90))}
        </div>
      </div>
    </div>
  `;

  const module1 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 01 · Clarity &amp; Strengths</div><span class="pill pill-green">Clarity ${clarity}/100</span></div>
      <div class="module-title">What Your Answers Prove — Core Strengths &amp; Blind Spots</div>
      <div class="grid2" style="align-items:start">
        <div class="soft-green">
          <div class="kicker-line" style="color:#166534">Proven Strengths</div>
          <ul class="bullet-list tight">${strengths}</ul>
        </div>
        <div class="soft-amber">
          <div class="kicker-line" style="color:#92400E">Inner Friction &amp; Blind Spots</div>
          <ul class="bullet-list tight">${blind}</ul>
        </div>
      </div>
    </div>
  `;

  const module2 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 02 · Self-Image vs Observed Behavior</div><span class="pill pill-orange">Gap ${gap}%</span></div>
      <div class="module-title small">Where Your Story and Psychometric Evidence Agree or Separate</div>
      <div class="tiny muted" style="margin-bottom:6px">Self-image <strong>${selfScore}</strong> → Observed behavior <strong>${observed}</strong> → Gap <strong>${gap}%</strong></div>
      <table>
        <thead><tr><th style="width:36%">What You Stated (Claim)</th><th style="width:48%">What Evidence Shows (Observed)</th><th style="width:16%">Status</th></tr></thead>
        <tbody>${careerModule2Rows(asArray(m2.evidenceRows))}</tbody>
      </table>
    </div>
  `;

  const module3 = `
    <div class="card">
      <div class="eyebrow">Module 03 · Best-Fit Direction</div>
      <div class="module-title">One Primary Route, One Strategic Backup &amp; 30-Day Decision Checkpoint</div>
      <div class="track-grid">
        <div class="track primary">
          <div class="tag">#1 Primary Track · ${primaryMatch}% Match</div>
          <h3>${esc(primary)}</h3>
          <div class="match">PRIMARY MATCH · ${primaryMatch}%</div>
          <p class="small" style="margin-top:5px">${para(clip(m3.primaryCognitiveReasoning, 300))}</p>
          <p class="small muted" style="margin:0">${para(clip(m3.primaryTrajectory2026_2027, 300))}</p>
        </div>
        <div class="track backup">
          <div class="tag">#2 Backup Track · ${backupMatch}% Match</div>
          <h3>${esc(backup)}</h3>
          <div class="match" style="color:#1E3A5F">BACKUP MATCH · ${backupMatch}%</div>
          <p class="small" style="margin-top:5px">${para(clip(m3.backupReasoning, 300))}</p>
          <p class="small muted" style="margin:0">${para(clip(m3.backupTrajectory, 300))}</p>
        </div>
      </div>
      <div class="grid3" style="margin-top:9px">
        <div class="soft-cream"><div class="kicker-line">Commit 30 Days</div><div class="tiny" style="margin-top:3px">Hold <strong>${esc(primary)}</strong> for 30 days and ship one visible portfolio proof before judging fit.</div></div>
        <div class="soft-cream"><div class="kicker-line">Switch Only If</div><div class="tiny" style="margin-top:3px">Two real buyer or mentor reviews reject the primary offer after a completed deliverable — then test <strong>${esc(backup)}</strong>.</div></div>
        <div class="soft-cream"><div class="kicker-line">Protect Against</div><div class="tiny" style="margin-top:3px"><strong>${esc(trapTitle)}</strong>: never restart from zero when the first excitement dips.</div></div>
      </div>
    </div>
  `;

  const rowsHtml = asArray(m4.rows)
    .map((raw) => {
      const row = asRecord(raw);
      const pathway = String(row.pathway ?? '');
      const highlight = /Digital|AI/i.test(pathway);
      return `<tr class="${highlight ? 'highlight' : ''}">
        <td><strong>${esc(pathway)}</strong></td>
        <td>${para(row.fiveYearTimeline)}</td>
        <td>${para(row.estimatedCost)}</td>
        <td>${para(row.incomeGrowthTrajectory)}<br><span class="muted">Skill gap: ${para(row.skillGap)}</span></td>
        <td>${para(row.fitVerdict)}</td>
      </tr>`;
    })
    .join('');

  const module4 = `
    <div class="card">
      <div class="eyebrow">Module 04 · Pathway Comparison</div>
      <div class="module-title small">Why the Primary Route Wins for Your 5-Year Reality</div>
      <table>
        <thead><tr><th style="width:15%">Pathway</th><th style="width:17%">Timeline</th><th style="width:14%">Est. Cost</th><th style="width:31%">Income Trajectory &amp; Skill Gap</th><th style="width:23%">Fit Verdict</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>
  `;

  const traps = asArray(m5.trapsToAvoid)
    .slice(0, 3)
    .map((raw, index) => {
      const trap = asRecord(raw);
      return `<div class="trap-card"><div class="n">Trap ${String(index + 1).padStart(2, '0')}</div><h4>${esc(trap.pathName)}</h4><div class="small">${para(trap.whyWastes24Months)}</div></div>`;
    })
    .join('');

  const module5 = `
    <div class="card tight">
      <div class="row"><div class="eyebrow">Module 05 · Trap Risk Analysis</div><span class="pill pill-red">${esc(risk)}</span></div>
      <div class="module-title small">${esc(trapTitle)} — Patterns That Quietly Cost 24 Months</div>
      <div class="grid3">${traps}</div>
    </div>
  `;

  const phases = asArray(m6.months)
    .slice(0, 3)
    .map((raw) => {
      const month = asRecord(raw);
      return `<div class="phase"><div class="h">${esc(month.horizon)}</div><div class="tiny" style="color:#B45309;font-weight:700">${esc(month.goal)}</div>${ul(asArray(month.milestones).slice(0, 4).map((item) => clip(item, 170)), 'tight')}</div>`;
    })
    .join('');

  const routineItems = asArray(m6.dailyRoutine).map(asRecord);
  const routine: Array<[string, string, string]> = [];
  if (routineItems[0]) {
    routine.push([
      'SUBAH · MORNING',
      String(routineItems[0].duration || '60 min'),
      String(routineItems[0].focus || 'Core lesson and practice'),
    ]);
  } else {
    routine.push(['SUBAH · MORNING', '60 min', 'Core lesson and practice for your #1 skill']);
  }
  routine.push([
    'DOPAHAR · PORTFOLIO BUILD',
    '45-60 min',
    'Practical exercises, samples, and client-ready deliverables.',
  ]);
  routine.push([
    'DOPAHAR · MARKET FEEDBACK',
    '45 min',
    'Outreach, mentor review, or one real buyer conversation.',
  ]);
  if (routineItems[1]) {
    routine.push([
      'SHAAM · EVENING',
      String(routineItems[1].duration || '30 min'),
      String(routineItems[1].focus || 'One outreach message or portfolio update'),
    ]);
  } else {
    routine.push(['SHAAM · EVENING', '30 min', 'One outreach message or portfolio update']);
  }
  const routineHtml = routine
    .map(
      ([label, duration, focus]) =>
        `<div class="routine"><div class="time">${esc(label)}</div><div class="dur">${esc(duration)}</div><div class="focus">${esc(focus)}</div></div>`
    )
    .join('');

  const module6 = `
    <div class="card">
      <div class="eyebrow">Module 06 · 6-Month Earning Blueprint</div>
      <div class="module-title">Execution Phases &amp; Repeatable Daily Routine (${esc(m6.dailyHoursLabel)})</div>
      <div class="grid3">${phases}</div>
      <div class="grid4" style="margin-top:9px">${routineHtml}</div>
    </div>
  `;

  const familyBullets = asArray(m7.summaryBullets)
    .slice(0, 3)
    .map(leadLi)
    .join('');

  const module7 = `
    <div class="card">
      <div class="eyebrow">Module 07 · Counselor Summary &amp; Family Brief</div>
      <div class="module-title small">Muhtaram Walidain / Guardian of ${esc(first)}</div>
      <p class="small">${para(m7.greetingHeader)}</p>
      <ul class="bullet-list family-bullet">${familyBullets}</ul>
      <div class="soft-grey" style="margin-top:6px"><strong>Closing assurance.</strong> ${para(m7.closingAssurance)}</div>
    </div>
  `;

  const primaryDeal = deals[0] || {};
  const compDeal = deals[1] || {};
  const outcomes = asArray(m8.outcomes)
    .slice(0, 3)
    .map((item) => `<li>${para(item)}</li>`)
    .join('');

  const module8 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 08 · Smart Learning Prescription</div><span class="pill pill-gold">SV-VIP Code · SV-VIP-2000</span></div>
      <div class="module-title small">Primary Deal, Complementary Skill Layer &amp; Physical Counseling</div>
      <div class="grid2" style="align-items:start">
        <div class="soft-cream">
          <div class="kicker-line">Primary Recommendation</div>
          <div style="font-size:10.5pt;font-weight:800;color:#0E1B2E;margin:3px 0 4px">${esc(m8.recommendedTrackTitle)}</div>
          <p class="small">${para(clip(m8.whyBestFit, 260))}</p>
          <ul class="bullet-list tight">${outcomes}</ul>
          <div class="tiny muted" style="margin-top:4px">${esc(m8.certificateNote)}</div>
        </div>
        <div>
          <div class="soft-grey">
            <div class="kicker-line">Complementary Layer &amp; Next 7 Days</div>
            <div style="font-size:9.6pt;font-weight:800;color:#0E1B2E;margin:3px 0 4px">${esc(compDeal.title || rec.secondary_deal)}</div>
            <p class="small">${para(clip(rec.why_this_matches_you, 220))}</p>
            <div class="tiny" style="margin-top:4px"><strong>Next 7 days:</strong> ${para(clip(rec.recommended_next_step, 220))}</div>
          </div>
          <div class="soft-yellow" style="margin-top:8px">
            <div class="kicker-line" style="color:#92400E">Campus Counseling</div>
            <div class="tiny" style="margin-top:3px">${para(svNotice || cta)}</div>
            <div class="tiny" style="margin-top:3px"><strong>WhatsApp:</strong> 0317-5897243</div>
          </div>
        </div>
      </div>
      <div class="footer-note" style="margin-top:7px">Reality-check sources: World Economic Forum Future of Jobs Report · Pakistan Economic Survey (IT &amp; Digital Exports) · Smart Vision AI 2026 Psychometric Engine.</div>
    </div>
  `;

  const hero = `
    <div class="hero">
      <div class="meta">Licensed Personal Blueprint · ${esc(name)} · Session ${esc(session)} · Unauthorized Resale Prohibited</div>
      <div class="kicker">Smart Vision AI · Master Diagnostic System 2026</div>
      <h1>Career Diagnostic<br>Report</h1>
      <div class="name">${esc(name)} · ${esc(city)}</div>
      <div class="sub">A 27-answer career architecture dossier built from psychometric evidence, market context, and your next practical move.</div>
      <div class="tiny muted" style="margin:-4px 0 10px">Session: ${esc(session)} · Generated: ${esc(generated)}</div>
      <div style="margin-bottom:10px"><span class="pill pill-orange">${esc(edition)}</span></div>
      ${heroStats}
    </div>
  `;

  const goldHead = goldHeader({ ...meta, edition });
  const quote = `<div class="quote">${para(p1.motivational_banner)}</div>`;

  const cover = `
    ${goldHead}
    <div style="min-height:210mm;display:flex;flex-direction:column;justify-content:center;align-items:flex-start;padding:30mm 10mm 20mm">
      <div class="kicker" style="margin-bottom:10px">Smart Vision AI × Smart Learning Institute</div>
      <div style="font-family:'Playfair Display',Georgia,serif;font-size:28pt;font-weight:800;color:#0E1B2E;line-height:1.1;margin-bottom:10px">Verified Executive<br>Career Dossier</div>
      <div style="font-size:12pt;color:#7A2E1B;font-weight:700;margin-bottom:6px">${esc(name)} (${esc(session)})</div>
      <div class="small muted">${esc(generated)}</div>
      <div style="margin-top:18px;width:64px;height:4px;background:#D4A853"></div>
    </div>
  `;

  const clusterD = `
    ${goldHead}
    ${quote}
    <div class="card">
      <div class="serif-h">NLP Personality Type</div>
      <div style="font-size:13pt;font-weight:800;color:#0E1B2E;margin-bottom:6px">${esc(p1.nlp_personality_type)}</div>
      <p class="small">${para(p1.archetype_three_line_summary)}</p>
    </div>
    <div class="card">
      <div class="serif-h">Archetype Summary</div>
      <p class="small" style="margin:0">${para(p1.archetype_three_line_summary)}</p>
    </div>
    <div class="card">
      <div class="serif-h">Deep Temperament Analysis</div>
      <p class="small" style="margin:0">${para(p1.deep_temperament_analysis)}</p>
    </div>
  `;

  const metaPrograms = asRecord(p1.meta_programs_breakdown);
  const vak = asRecord(p1.vak_sensory_profile);
  const clusterE = `
    ${goldHead}
    <div class="card">
      <div class="serif-h">Meta-Programs Breakdown</div>
      <div class="grid4">
        <div class="soft-cream"><div class="kicker-line">Motivation</div><div class="tiny" style="font-weight:700">${esc(metaPrograms.motivation)}</div></div>
        <div class="soft-cream"><div class="kicker-line">Reference</div><div class="tiny" style="font-weight:700">${esc(metaPrograms.reference)}</div></div>
        <div class="soft-cream"><div class="kicker-line">Focus</div><div class="tiny" style="font-weight:700">${esc(metaPrograms.focus)}</div></div>
        <div class="soft-cream"><div class="kicker-line">Style</div><div class="tiny" style="font-weight:700">${esc(metaPrograms.style)}</div></div>
      </div>
    </div>
    <div class="card">
      <div class="serif-h">VAK Sensory Profile</div>
      <div style="font-size:11pt;font-weight:800;color:#0E1B2E;margin-bottom:4px">${esc(vak.dominant_channel)}</div>
      <p class="small" style="margin:0">${para(vak.learning_and_work_implication)}</p>
    </div>
  `;

  const strengthCards = asArray(p2.what_you_are_made_for)
    .slice(0, 4)
    .map((raw) => {
      const item = asRecord(raw);
      return `<div class="strength"><h4>${esc(item.strength_title)}</h4><p>${para(clip(item.proof_from_answers, 330))}</p></div>`;
    })
    .join('');
  const dna = asRecord(p2.cognitive_dna);
  const clusterF = `
    ${goldHead}
    <div class="soft-yellow card">
      <div class="serif-h">Zero-Negativity Framing</div>
      <p class="small" style="margin:0">${para(p2.zero_negativity_framing_note)}</p>
    </div>
    <div class="card">
      <div class="serif-h">What You Are Made For</div>
      <div class="grid2">${strengthCards}</div>
    </div>
    <div class="card">
      <div class="serif-h">Cognitive DNA</div>
      <div class="grid3">
        <div><div class="kicker-line">Thinking Style</div><div class="tiny">${para(dna.thinking_style)}</div></div>
        <div><div class="kicker-line">Discipline Audit</div><div class="tiny">${para(dna.discipline_score_and_audit)}</div></div>
        <div><div class="kicker-line">Resilience &amp; Grit</div><div class="tiny">${para(dna.emotional_resilience_and_grit)}</div></div>
      </div>
    </div>
  `;

  const topCards = asArray(p3.top_3_careers)
    .slice(0, 3)
    .map((raw) => {
      const career = asRecord(raw);
      return `
        <div class="path-card">
          <div class="head">
            <div class="num-title"><div class="num">${esc(career.rank)}</div><div><h3>${esc(career.career_title)}</h3><div class="meta">Match ${esc(career.match_percentage)}</div></div></div>
            <span class="pill pill-orange">#${esc(career.rank)} Fit</span>
          </div>
          <div class="block"><div class="lbl">Why it fits your soul</div><div class="val">${para(career.why_it_fits_your_soul)}</div></div>
          <div class="grid2" style="margin-top:5px">
            <div class="block"><div class="lbl">Earning timeline</div><div class="val">${para(career.earning_timeline)}</div></div>
            <div class="block"><div class="lbl">Pakistani market scope</div><div class="val">${para(career.pakistani_market_scope)}</div></div>
          </div>
        </div>
      `;
    })
    .join('');

  const clusterG = `
    ${goldHead}
    <div class="card">
      <div class="serif-h lg">Top 3 Hyper-Aligned Career Paths</div>
      <div class="tiny muted" style="margin-bottom:8px">Ranked by psychometric fit, market demand, and your real constraints.</div>
      ${topCards}
    </div>
  `;

  const wnt = asRecord(p3.what_not_to_do);
  const avoidTags = asArray(wnt.avoid_jobs_and_fields)
    .map((item) => `<span class="tag">${esc(item)}</span>`)
    .join('');
  const clusterH = `
    ${goldHead}
    <div class="avoid-card">
      <h3>What NOT To Do</h3>
      <div class="grid3">
        <div><div class="lbl">Avoid these job fields</div><div class="tagcloud">${avoidTags}</div></div>
        <div><div class="lbl">Avoid these degrees / colleges</div><div class="txt">${para(wnt.avoid_degrees_and_colleges)}</div></div>
        <div><div class="lbl">Why they drain you</div><div class="txt">${para(wnt.why_they_drain_you)}</div></div>
      </div>
    </div>
  `;

  const ik = asRecord(p4.ikigai_and_learning_strategy);
  const mb = asRecord(p4.mental_block_breaker);
  const deal = `
    <div class="deal-card">
      <div class="row"><span class="pill pill-orange">${esc(rec.recommendation_type)}</span><span class="tiny muted">${esc(edition)}</span></div>
      <h3>${esc(rec.primary_deal)}</h3>
      <div class="tagcloud">${tags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join('')}</div>
      <p class="small" style="margin-top:6px">${para(rec.why_this_matches_you)}</p>
      <div class="soft-pink" style="margin-top:5px"><strong>Challenges &amp; Fix.</strong> ${para(rec.potential_challenges_and_fix)}</div>
      <div class="next" style="margin-top:6px"><strong>Next step.</strong> ${para(rec.recommended_next_step)}</div>
    </div>
  `;
  const clusterI = `
    ${goldHead}
    <div class="soft-grey card">
      <div class="serif-h">AI &amp; Skill Reality Check</div>
      <p class="small" style="margin:0">${para(p4.ai_and_skill_reality_note)}</p>
    </div>
    <div class="card">
      <div class="serif-h">IKIGAI &amp; Strategic Leverage</div>
      <div class="grid2">
        <div class="soft-cream"><div class="kicker-line">Missing IKIGAI Piece</div><div class="small" style="font-weight:700">${para(ik.missing_ikigai_piece)}</div></div>
        <div class="soft-amber"><div class="kicker-line">Drop-off Risk &amp; Fix</div><div class="small">${para(ik.drop_off_risk_and_fix)}</div></div>
      </div>
    </div>
    <div class="card soft-green">
      <div class="serif-h">Mental Block Breaker</div>
      <div class="grid3">
        <div><div class="kicker-line">Identified Fear</div><div class="tiny">${para(mb.identified_fear)}</div></div>
        <div><div class="kicker-line">NLP Reframe</div><div class="tiny">${para(mb.nlp_reframe)}</div></div>
        <div><div class="kicker-line">48-Hour Micro-Step</div><div class="tiny">${para(mb.first_small_step_48h)}</div></div>
      </div>
    </div>
    ${deal}
  `;

  const plan = asRecord(p4.six_month_action_plan);
  const planCards = `
    <div class="grid3">
      <div class="phase"><div class="h">Months 1-2</div><span class="pill pill-orange">Foundation</span><div class="tiny" style="margin-top:4px">${para(clip(plan.months_1_to_2_learning, 330))}</div></div>
      <div class="phase"><div class="h">Month 3</div><span class="pill pill-orange">Internship</span><div class="tiny" style="margin-top:4px">${para(clip(plan.month_3_internship, 260))}</div></div>
      <div class="phase"><div class="h">Months 4-6</div><span class="pill pill-orange">Launch</span><div class="tiny" style="margin-top:4px">${para(clip(plan.months_4_to_6_launch, 300))}</div></div>
    </div>
  `;

  const channels = asArray(p4.seven_earning_channels)
    .slice(0, 7)
    .map((raw, index) => {
      const text = String(raw ?? '');
      const clean = text.includes('. ') ? text.split('. ').slice(1).join('. ') : text;
      return `<div class="channel"><div class="num small">${index + 1}</div><div class="txt">${esc(clean)}</div></div>`;
    })
    .join('');

  const clusterJ = `
    ${goldHead}
    <div class="card" style="margin-top:9px">
      <div class="serif-h">6-Month Executive Scaling Plan</div>
      ${planCards}
    </div>
    <div class="card">
      <div class="serif-h">7 High-Leverage Revenue Streams</div>
      <div class="grid2">${channels}</div>
    </div>
    <div class="soft-yellow card">
      <div class="kicker-line">90-Day Revenue &amp; Scaling Milestone</div>
      <p class="small" style="margin:3px 0 0">${para(p4.earning_milestone_timeline)}</p>
    </div>
  `;

  const clusterEnd = `
    ${goldHead}
    <div class="cta">
      <div class="kicker">Smart Learning Institute × Smart Vision AI</div>
      <h2>Book Your 1-on-1 Executive Systems &amp; Growth Strategy Session</h2>
      <p class="small" style="margin:0 0 8px;color:#E2E8F0">Meet with our AI Systems Architects for B2B automation mapping, team SOPs, and agency scaling.</p>
      <div class="btn">Book Strategy Audit</div>
      <p class="tiny" style="margin-top:10px;color:#94A3B8">Wah Cantt, Barrier No. 3, Ahmad Nagar Stop · WhatsApp 0317-5897243 · Bring this dossier and ask for the SV-VIP diagnostic review.</p>
    </div>
  `;

  const mirrorBlock = (text: unknown): string => {
    const lines = String(text ?? '')
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    if (!lines.length) return '';
    const intro = lines[0];
    const bullets = lines.slice(1).filter((line) => /^[•\-]/.test(line));
    const rest = lines.slice(1).filter((line) => !/^[•\-]/.test(line));
    let out = `<p>${para(intro)}</p>`;
    if (bullets.length) {
      out += `<ul class="bullet-list">${bullets.map((line) => leadLi(line.replace(/^[•\-]\s*/, ''))).join('')}</ul>`;
    }
    if (rest.length) {
      out += rest.map((line) => `<p>${para(line)}</p>`).join('');
    }
    return out;
  };

  const r1 = isRoman ? '1 Deep Psychological Mirror · Aap Ki Asal Shakhsiyat Ka Aaina' : '01 · Deep Psychological Mirror';
  const r2 = isRoman ? '2 Friction Forensics · Maazi Ki Rukawat Aur Asal Wajah' : '02 · Friction Forensics';
  const r3 = isRoman ? '3 Blind Spots & Self-Sabotage · Kamzoriyan Aur Andhay Goshay' : '03 · Blind Spots & Self-Sabotage';
  const r4 = isRoman ? '4 Hyper-Aligned Paths · Aap Ke Liye Behtareen Career Raastay' : '04 · Hyper-Aligned Paths';
  const r5 = isRoman ? '5 90-Day Ignition Roadmap · Agle 90 Din Ka Amli Naqsha' : '05 · 90-Day Ignition Roadmap';

  const rev13 = `
    ${goldHead}
    <div class="rev-title">5-Part Master Revelation</div>
    <div class="rev-sub">The full psychological dossier behind your scores — and the exact leverage points that change the next 24 months.</div>
    <div class="rev-section"><h3>${esc(r1)}</h3>${mirrorBlock(rev.part_1_deep_psychological_mirror)}</div>
    <div class="rev-section"><h3>${esc(r2)}</h3>${leadPara(rev.part_2_friction_forensics)}</div>
  `;

  const revTraps = asArray(rev.part_3_blind_spots_and_self_sabotage)
    .slice(0, 3)
    .map((raw) => {
      const trap = asRecord(raw);
      return `<div class="trap-card"><div class="n">${esc(trap.trap_title)}</div><div class="small" style="margin-top:3px"><strong>Honest diagnosis.</strong> ${para(trap.honest_diagnosis)}</div><div class="small" style="margin-top:3px"><strong>How to break it.</strong> ${para(trap.how_to_break_it)}</div></div>`;
    })
    .join('');

  const revPaths = asArray(rev.part_4_hyper_aligned_paths)
    .slice(0, 3)
    .map((raw) => {
      const path = asRecord(raw);
      return `<div class="path-card"><div class="head"><div><h3>${esc(path.path_title)}</h3><div class="meta">Match ${esc(path.match_score)}</div></div><span class="pill pill-orange">Aligned</span></div><div class="block"><div class="lbl">Psychological price tag</div><div class="val">${para(path.psychological_price_tag)}</div></div><div class="block"><div class="lbl">Why you will outperform</div><div class="val">${para(path.why_you_will_outperform)}</div></div></div>`;
    })
    .join('');

  const rev14 = `
    ${goldHead}
    <div class="rev-section"><h3>${esc(r3)}</h3><div class="grid3">${revTraps}</div></div>
    <div class="rev-section"><h3>${esc(r4)}</h3>${revPaths}</div>
  `;

  const part5 = asRecord(rev.part_5_ninety_day_ignition_roadmap);
  const rev15 = `
    ${goldHead}
    <div class="rev-section"><h3>${esc(r5)}</h3>
      <div class="grid3">
        <div class="phase"><div class="h">Days 1-30</div><span class="pill pill-orange">Foundation</span><div class="tiny" style="margin-top:4px">${para(part5.days_1_to_30_foundation)}</div></div>
        <div class="phase"><div class="h">Days 31-60</div><span class="pill pill-orange">Proof</span><div class="tiny" style="margin-top:4px">${para(part5.days_31_to_60_real_world_proof)}</div></div>
        <div class="phase"><div class="h">Days 61-90</div><span class="pill pill-orange">Momentum</span><div class="tiny" style="margin-top:4px">${para(part5.days_61_to_90_positioning_momentum)}</div></div>
      </div>
    </div>
    <div class="soft-grey card"><div class="footer-note">This dossier is a decision tool, not a guarantee. Validate every claim with real buyer feedback, mentor review, and current fee schedules. Smart Vision AI · 2026.</div></div>
  `;

  const pages = [
    hero + snapshot + module1 + module2,  // p1
    module3 + module4 + module5,           // p2
    module6 + module7 + module8,           // p3
    cover,                                 // p4
    clusterD,                              // p5 NLP
    clusterE,                              // p6 Meta-Programs + VAK
    clusterF,                              // p7 Zero-Neg + Made For + DNA
    clusterG,                              // p8 Top 3
    clusterH,                              // p9 What NOT To Do
    clusterI,                              // p10 AI Reality + IKIGAI + Mental Block + Deal
    clusterJ,                              // p11 Scaling + Revenue + Milestone
    clusterEnd,                            // p12 CTA
    rev13,                                 // p13 Revelation 1-2
    rev14,                                 // p14 Revelation 3-4
    rev15,                                 // p15 Revelation 5
  ];

  return documentShell(`${name} Career Diagnostic Dossier`, pages, meta, 'career');
}

export function buildIdeaDossierHtml(
  modules: IdeaEightModuleLangContent,
  meta: DossierMeta
): string {
  const report = asRecord(modules);
  const m1 = asRecord(report.module1);
  const m2 = asRecord(report.module2);
  const m3 = asRecord(report.module3);
  const m4 = asRecord(report.module4);
  const m5 = asRecord(report.module5);
  const m6 = asRecord(report.module6);
  const m7 = asRecord(report.module7);
  const m8 = asRecord(report.module8);

  const name = meta.userName || 'Founder';
  const city = meta.city || '';
  const generatedAt = meta.generatedAt || new Date().toISOString();
  const session = generatedAt.slice(0, 10);
  const generated = prettyDate(generatedAt);
  const edition = meta.edition || 'ENGLISH EDITION';

  const score = intValue(m1.scorePercent);
  const status = m1.statusBadge || 'TESTABLE';
  const gap = intValue(m2.gapPercent);
  const confidence = intValue(m2.selfReportedConfidence);
  const consistency = intValue(m2.observedConsistency);
  const capital = intValue(m5.startingCapitalPkr);
  const burn = intValue(m5.estimatedMonthlyBurnPkr);
  const runway = m5.currentExpiryLabel || '';
  const pivoted = m5.pivotedRunwayLabel || '';
  const halfLife = m5.capitalHalfLifeDays || '';
  const pivotedHalf = m5.pivotedHalfLifeDays || '';
  const testBudget = m6.maxTestBudgetPkr || '';
  const headline = m1.verdictHeadline || '';
  const dimensions =
    meta.dimensions ||
    fallbackIdeaDimensions(m1, m2, m4, m5);

  const heroStats = `
    <div class="stats">
      <div class="stat"><div class="label">Validation Score</div><div class="value">${score}/100</div><div class="sub">${esc(status)}</div></div>
      <div class="stat"><div class="label">Self-Report Gap</div><div class="value">${gap}%</div><div class="sub">Confidence ${confidence} vs observed ${consistency}</div></div>
      <div class="stat"><div class="label">Current Runway</div><div class="value" style="font-size:10pt">${esc(runway)}</div><div class="sub">At PKR ${num(burn)}/month burn</div></div>
      <div class="stat"><div class="label">First Test Budget</div><div class="value" style="font-size:10pt">${esc(testBudget)}</div><div class="sub">Hard cap before proof</div></div>
    </div>
  `;

  const snapshot = `
    <div class="card tight">
      <div class="snapshot-head">
        <div>
          <div class="eyebrow">Executive Snapshot</div>
          <div class="module-title small" style="margin-bottom:2px">What the Evidence Supports — and What It Does Not</div>
          <div class="tiny muted">Five evidence dimensions. The weakest score is the constraint that decides the next 45 days.</div>
        </div>
        <div style="text-align:right"><span class="pill pill-orange">${esc(status)}</span><br><span class="tiny muted">Starting capital PKR ${num(capital)}</span></div>
      </div>
      <div class="grid2" style="margin-top:7px;align-items:start">
        <div>${bars(dimensions)}</div>
        <div class="note">
          <strong>Verdict.</strong> ${para(clip(headline, 220))}<br><br>
          <strong>Constraint.</strong> Capital &amp; runway is the weakest dimension. Validate with the smallest paid proof before touching the rest of the capital.
        </div>
      </div>
    </div>
  `;

  const verdictLines = asArray(m1.verdictLines)
    .slice(0, 3)
    .map((line) => `<li>${para(clip(line, 210))}</li>`)
    .join('');
  const module1 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 01 · Verdict &amp; Evidence</div><span class="pill pill-green">${score}/100</span></div>
      <div class="module-title small">Is This a Real Opportunity or an Expensive Guess?</div>
      <p class="small"><strong>${esc(status)}.</strong> ${para(clip(headline, 260))}</p>
      <ul class="bullet-list tight">${verdictLines}</ul>
    </div>
  `;

  const allRows = asArray(m2.evidenceRows).map(asRecord);
  const alignedRows = allRows.filter((row) =>
    ['aligned', 'strong'].includes(String(row.status ?? '').trim().toLowerCase())
  );
  const gapRows = allRows.filter((row) => !alignedRows.includes(row));
  const selectedRows = gapRows.length
    ? [...alignedRows.slice(0, 2), ...gapRows.slice(0, 1)].slice(0, 3)
    : allRows.slice(0, 3);
  const evidenceRows = selectedRows
    .map(
      (row) =>
        `<tr><td>${para(clip(row.claim, 155))}</td><td>${para(clip(row.observedBehavior, 165))}</td><td>${statusChip(row.status)}</td></tr>`
    )
    .join('');

  const module2 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 02 · Confidence vs Consistency</div><span class="pill pill-orange">Gap ${gap}%</span></div>
      <div class="module-title small">Where Your Story and Buyer Evidence Agree or Separate</div>
      <div class="bar-row" style="grid-template-columns:90px 1fr 34px"><div class="bar-label">Confidence</div><div class="bar-track"><div class="bar-fill" style="width:${confidence}%;background:#D9A441"></div></div><div class="bar-value">${confidence}%</div></div>
      <div class="bar-row" style="grid-template-columns:90px 1fr 34px"><div class="bar-label">Observed</div><div class="bar-track"><div class="bar-fill" style="width:${consistency}%;background:#1E3A5F"></div></div><div class="bar-value">${consistency}%</div></div>
      <div class="tiny muted" style="margin:4px 0 6px">${para(clip(m2.temporalDecaySummary, 130))}</div>
      <table><thead><tr><th style="width:35%">Claim</th><th style="width:50%">Observed Buyer Evidence</th><th style="width:15%">Status</th></tr></thead><tbody>${evidenceRows}</tbody></table>
    </div>
  `;

  const flaws = asArray(m3.flaws).map(asRecord);
  const flawCards = flaws
    .map(
      (flaw) =>
        `<div class="trap-card" style="background:#FEF2F2;border-color:#F6C9C9"><div class="n" style="color:#B91C1C">${esc(flaw.severity || 'Risk')}</div><h4>${esc(flaw.title)}</h4><div class="small"><strong>Evidence.</strong> ${para(flaw.sourceEvidence)}</div><div class="small" style="margin-top:3px"><strong>45-day damage.</strong> ${para(flaw.day45Damage)}</div></div>`
    )
    .join('');
  const module3 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 03 · Model Flaws</div><span class="pill pill-red">45-Day Damage</span></div>
      <div class="module-title small">The Structural Flaws That Burn Capital Before Proof</div>
      <div class="${flaws.length > 1 ? 'grid2' : ''}">${flawCards}</div>
    </div>
  `;

  const unitEconomics = asRecord(m4.unitEconomics);
  const unitTiles = `
    <div class="grid4" style="margin-top:6px">
      <div class="soft-cream"><div class="kicker-line">Selling Price</div><div class="tiny" style="font-weight:800">${esc(unitEconomics.sellingPricePkr)}</div></div>
      <div class="soft-cream"><div class="kicker-line">Unit Cost</div><div class="tiny" style="font-weight:800">${esc(unitEconomics.unitCostPkr)}</div></div>
      <div class="soft-cream"><div class="kicker-line">Gross Margin</div><div class="tiny" style="font-weight:800">${esc(unitEconomics.grossMarginPercent)}</div></div>
      <div class="soft-cream"><div class="kicker-line">Target CAC</div><div class="tiny" style="font-weight:800">${esc(unitEconomics.targetCacPkr)}</div></div>
    </div>
  `;
  const module4 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 04 · Re-Engineered Model</div><span class="pill pill-gold">${esc(m4.stepsBadge)}</span></div>
      <div class="module-title small">${esc(m4.reEngineeredModel)}</div>
      <div class="grid2">
        <div class="soft-grey"><div class="kicker-line">Original Raw Model</div><div class="tiny" style="margin-top:3px">${para(clip(m4.originalRawModel, 260))}</div></div>
        <div class="soft-green"><div class="kicker-line" style="color:#166534">Re-Engineered Model</div><div class="tiny" style="margin-top:3px">${para(clip(m4.modelShiftSummary, 260))}</div></div>
      </div>
      ${unitTiles}
      <div class="soft-yellow" style="margin-top:6px"><strong>Pre-order structure.</strong> ${para(unitEconomics.preOrderStructure)}</div>
    </div>
  `;

  const module5 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 05 · Capital Runway Simulator</div><span class="pill pill-navy">Burn PKR ${num(burn)}/mo</span></div>
      <div class="module-title small">How Long Your Money Survives — Before and After the Rebuild</div>
      <div class="grid4">
        <div class="soft-cream"><div class="kicker-line">Starting Capital</div><div class="tiny" style="font-weight:800">PKR ${num(capital)}</div></div>
        <div class="soft-cream"><div class="kicker-line">Monthly Burn</div><div class="tiny" style="font-weight:800">PKR ${num(burn)}</div></div>
        <div class="soft-pink"><div class="kicker-line" style="color:#B91C1C">Current Runway</div><div class="tiny" style="font-weight:800">${esc(runway)}</div></div>
        <div class="soft-green"><div class="kicker-line" style="color:#166534">Pivoted Runway</div><div class="tiny" style="font-weight:800">${esc(pivoted)}</div></div>
      </div>
      <div class="tiny muted" style="margin-top:5px">Capital half-life: ${esc(halfLife)} days → ${esc(pivotedHalf)} days after the lean rebuild.</div>
      <div class="soft-grey" style="margin-top:5px"><strong>Simulator note.</strong> ${para(m5.simulatorNote)}</div>
    </div>
  `;

  const testSteps = asArray(m6.steps)
    .slice(0, 3)
    .map((raw) => {
      const step = asRecord(raw);
      return `<div class="phase"><div class="h">${esc(step.dayRange)}</div>${ul([clip(step.action, 180), `Pass: ${String(step.passSignal ?? '')}`], 'tight')}</div>`;
    })
    .join('');
  const module6 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 06 · The 14-Day Smoke Test</div><span class="pill pill-orange">${esc(testBudget)}</span></div>
      <div class="module-title small">${esc(m6.experimentTitle)}</div>
      <div class="soft-amber" style="margin-bottom:6px"><strong>Budget cap.</strong> ${para(m6.budgetCapNote)}</div>
      <div class="grid3">${testSteps}</div>
    </div>
  `;

  const phaseCards = asArray(m7.phases)
    .slice(0, 3)
    .map((raw) => {
      const phase = asRecord(raw);
      return `<div class="phase"><div class="h">${esc(phase.phaseLabel)}</div><div class="tiny" style="color:#B45309;font-weight:700;margin-bottom:2px">${para(clip(phase.focus, 120))}</div>${ul(asArray(phase.tasks).slice(0, 4).map((task) => clip(task, 120)), 'tight')}</div>`;
    })
    .join('');
  const redFlags = asArray(m7.stopLossRedFlags)
    .map((flag) => `<li>${para(flag)}</li>`)
    .join('');
  const module7 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 07 · 90-Day Scale or Stop</div><span class="pill pill-red">Stop-Loss Active</span></div>
      <div class="module-title small">Proof → Delivery → Scale, With a Hard Stop Rule</div>
      <div class="grid3">${phaseCards}</div>
      <div class="soft-pink" style="margin-top:7px"><div class="kicker-line" style="color:#B91C1C">Stop-Loss Red Flags</div><ul class="bullet-list tight">${redFlags}</ul><div class="tiny" style="margin-top:3px"><strong>Trigger rule.</strong> ${para(m7.stopLossTriggerRule)}</div></div>
    </div>
  `;

  const deals = asArray(m8.deals).map(asRecord);
  const primaryDeal = deals[0] || {};
  const compDeal = deals[1] || {};
  const outcomes = asArray(m8.outcomes)
    .slice(0, 3)
    .map((item) => `<li>${para(item)}</li>`)
    .join('');
  const module8 = `
    <div class="card">
      <div class="row"><div class="eyebrow">Module 08 · Smart Learning Prescription</div><span class="pill pill-gold">SV-VIP Code · SV-VIP-2000</span></div>
      <div class="module-title small">The Skill Layer That Stops the Leakage</div>
      <div class="grid2" style="align-items:start">
        <div class="soft-cream"><div class="kicker-line">Primary Recommendation</div><div style="font-size:10.5pt;font-weight:800;color:#0E1B2E;margin:3px 0 4px">${esc(m8.recommendedTrackTitle)}</div><p class="small">${para(clip(m8.whyThisStopsLoss, 220))}</p><ul class="bullet-list tight">${outcomes}</ul><div class="tiny muted" style="margin-top:4px">${esc(m8.certificateNote)}</div></div>
        <div>
          <div class="soft-grey"><div class="kicker-line">Complementary Layer</div><div style="font-size:9.6pt;font-weight:800;color:#0E1B2E;margin:3px 0 4px">${esc(compDeal.title)}</div><div class="tiny">${para(clip(asArray(compDeal.essentialReasons).join(' '), 240))}</div></div>
          <div class="soft-yellow" style="margin-top:7px"><div class="kicker-line" style="color:#92400E">Campus Counseling</div><div class="tiny" style="margin-top:3px">${para(primaryDeal.svVipNotice)}</div><div class="tiny" style="margin-top:3px"><strong>WhatsApp:</strong> 0317-5897243</div></div>
        </div>
      </div>
      <div class="footer-note" style="margin-top:6px">Reality-check sources: World Economic Forum Future of Jobs Report · Pakistan Economic Survey (IT &amp; Digital Exports) · Smart Vision AI 2026 Psychometric Engine.</div>
    </div>
  `;

  const hero = `
    <div class="hero">
      <div class="meta">Licensed Personal Blueprint · ${esc(name)} · Session ${esc(session)} · Unauthorized Resale Prohibited</div>
      <div class="kicker">Smart Vision AI · Master Diagnostic System 2026</div>
      <h1>Idea Validation<br>Report</h1>
      <div class="name">${esc(name)} · ${esc(city)}</div>
      <div class="sub">A 25-answer business diagnostic built from buyer evidence, unit economics, and a 45-day proof contract.</div>
      <div style="margin-bottom:9px"><span class="pill pill-orange">${esc(edition)}</span> <span class="pill pill-navy">Generated ${esc(generated)}</span></div>
      ${heroStats}
    </div>
  `;

  const goldHead = goldHeader({ ...meta, edition });
  const capitalDimension = asRecord(
    (dimensions as AnyRecord).capital_runway
  );
  const dimensionNote = asRecord(capitalDimension.note).en ||
    'Capital and runway decide whether the idea survives long enough to prove demand.';

  const gold = `
    ${goldHead}
    <div class="quote">${para(headline)}</div>
    <div class="card">
      <div class="serif-h">Founder Evidence Scorecard</div>
      ${bars(dimensions)}
      <div class="tiny muted" style="margin-top:4px">Scores are evidence-based, not motivational. The weakest dimension is the first thing to fix.</div>
    </div>
    <div class="grid2">
      <div class="soft-pink card" style="margin:8px 0">
        <div class="serif-h" style="color:#B91C1C">The One Constraint</div>
        <p class="small">${para(dimensionNote)}</p>
        <div class="tiny"><strong>Current runway:</strong> ${esc(runway)} → <strong>Pivoted:</strong> ${esc(pivoted)}</div>
      </div>
      <div class="soft-green card" style="margin:8px 0">
        <div class="serif-h" style="color:#166534">Your 45-Day Proof Contract</div>
        <p class="small">Cap spend at <strong>${esc(testBudget)}</strong>. Do not unlock the remaining capital until paid orders clear.</p>
        <div class="tagcloud">${asArray(m6.steps)
          .slice(0, 3)
          .map((raw) => `<span class="tag">${esc(asRecord(raw).dayRange)}</span>`)
          .join('')}</div>
      </div>
    </div>
    <div class="cta">
      <div class="kicker">Validate with buyers, not with more planning</div>
      <h2>Book Your 1-on-1 Business Counseling Session</h2>
      <p>Bring this dossier, your unit economics, and your first 10 customer objections. Leave with a 14-day test plan and a hard stop-loss rule.</p>
      <div class="btn">Smart Learning Institute · Wah Cantt</div>
      <p class="tiny" style="margin-top:8px;color:#94A3B8">Barrier No. 3, Ahmad Nagar Stop · WhatsApp 0317-5897243 · Ask for the SV-VIP founder review.</p>
    </div>
  `;

  const pages = [
    hero + snapshot + module1 + module2,
    module3 + module4 + module5,
    module6 + module7 + module8,
    gold,
  ];

  return documentShell(`${name} Idea Validation Dossier`, pages, meta, 'idea');
}
