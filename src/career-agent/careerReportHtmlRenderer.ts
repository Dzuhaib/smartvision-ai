/**
 * Smart Vision Career Agent - Magazine-Style 4-Page White PDF Renderer
 * Step 3: Generates print-ready A4 HTML/CSS with editorial white-paper aesthetic
 */

import type {
  FullCareerDiagnosticReport,
  Page1PersonalityAndNLP,
  Page2PositiveStrengthsAndCognitiveDNA,
  Page3CareerFitVsMismatch,
  Page4SixMonthRoadmapAndEarning,
  MasterRevelationFiveParts,
  TopCareer,
  StrengthItem,
  MasterRevelationPart3Item,
  MasterRevelationPart4Item,
} from './careerAgentTypes';
import {
  extractCleanShortName,
  formatReportSessionId,
  sanitizeCareerReportForDisplay,
} from '../services/reportDisplaySanitizer';

// ============================================================================
// SECTION 1: HTML ESCAPE & FORMATTING UTILITIES
// ============================================================================

/** Safely escape HTML special characters to prevent injection */
function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Escape and preserve line breaks as <br> */
function escapeHtmlWithBreaks(str: string): string {
  return escapeHtml(str).replace(/\n/g, '<br>');
}

/** Normalize session IDs to the same uppercase REP_XXXX format across all pages */
function formatConsistentSessionId(rawId?: string): string {
  return formatReportSessionId(rawId);
}

/** Detect whether the generated report belongs to an Experienced Builder / Founder */
function isFounderOrBuilderReport(report: FullCareerDiagnosticReport): boolean {
  const combined = [
    report.page_1_personality_and_nlp?.nlp_personality_type,
    report.page_1_personality_and_nlp?.archetype_three_line_summary,
    report.page_3_career_fit_vs_mismatch?.top_3_careers?.[0]?.career_title,
    report.page_4_six_month_roadmap_and_earning?.smart_learning_recommendation?.primary_deal,
    report.page_4_six_month_roadmap_and_earning?.earning_milestone_timeline,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  return /\b(founder|agency|alixora|systems?\s+architect|ai\s+automation|b2b\s+scaling|team\s+building|ceo|entrepreneur)\b/.test(
    combined
  );
}

/** Format a date string for display */
function formatGeneratedAt(dateStr?: string): string {
  if (!dateStr) {
    return new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
  try {
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return new Date().toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }
}

// ============================================================================
// SECTION 2: CSS STYLES (EMBEDDED)
// ============================================================================

const EMBEDDED_CSS = `
/* ============================================================================
   SMART VISION CAREER AGENT — MAGAZINE STYLE PDF
   A4 @media print, white paper editorial aesthetic
   ============================================================================ */

@page {
  size: A4;
  margin: 14mm;
}

* {
  box-sizing: border-box;
}

.pdf-page,
.pdf-page * {
  max-width: 100%;
  overflow-wrap: anywhere;
  word-break: break-word;
}

.pdf-page .section-card,
.pdf-page .strength-card,
.pdf-page .career-card,
.pdf-page .avoidance-box,
.pdf-page .block-breaker,
.pdf-page .sl-recommendation,
.pdf-page .action-phase,
.pdf-page .earning-channel,
.pdf-page .revelation-item,
.pdf-page .cta-box,
.pdf-page .motivational-banner {
  box-sizing: border-box;
  height: auto;
  min-height: 0;
  break-inside: avoid;
  page-break-inside: avoid;
}

html, body {
  margin: 0;
  padding: 0;
  font-family: 'Inter', 'Segoe UI', 'Noto Nastaliq Urdu', 'Arial', sans-serif;
  font-size: 11pt;
  line-height: 1.6;
  color: #0F172A; /* Slate-900 - primary ink */
  background: #FFFFFF;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

/* Urdu/Roman Urdu font stack */
.urdu-text {
  font-family: 'Noto Nastaliq Urdu', 'Jameel Noori Nastaleeq', 'Urdu Typesetting', 'Segoe UI', 'Arial', sans-serif;
  direction: rtl;
  text-align: right;
  line-height: 1.8;
}

.roman-urdu {
  font-family: 'Inter', 'Segoe UI', 'Arial', sans-serif;
  direction: ltr;
  text-align: left;
}

/* ============================================================================
   PAGE STRUCTURE
   ============================================================================ */

.pdf-page {
  position: relative;
  width: 210mm;
  min-height: 297mm;
  padding: 0;
  page-break-after: always;
  background: #FFFFFF;
}

.pdf-page:last-child {
  page-break-after: avoid;
}

.page-content {
  padding: 20mm 18mm 18mm 18mm;
  min-height: calc(297mm - 38mm);
}

.section-card,
.strength-card,
.career-card,
.avoidance-box,
.block-breaker,
.sl-recommendation,
.action-phase,
.earning-channel,
.revelation-item,
.cta-box,
.motivational-banner {
  height: auto;
  min-height: 0;
  overflow: visible;
  word-wrap: break-word;
  overflow-wrap: anywhere;
  break-inside: avoid;
  page-break-inside: avoid;
}

/* ============================================================================
   TYPOGRAPHY & HEADINGS
   ============================================================================ */

h1, h2, h3, h4, h5, h6 {
  margin: 0 0 8px 0;
  font-weight: 700;
  color: #0F172A;
  line-height: 1.3;
}

h1 { font-size: 28pt; letter-spacing: -0.5px; }
h2 { font-size: 20pt; letter-spacing: -0.3px; border-bottom: 2px solid #4338CA; padding-bottom: 4px; }
h3 { font-size: 14pt; color: #1E293B; }
h4 { font-size: 12pt; color: #334155; }

p { margin: 0 0 10px 0; text-align: justify; }

strong { font-weight: 700; color: #0F172A; }
em { font-style: italic; color: #1E293B; }

/* Gold accent color: #4338CA (Amber-700) */
.accent-gold { color: #4338CA; }
.bg-gold { background: #4338CA; color: #FFFFFF; }
.border-gold { border-color: #4338CA; }

/* ============================================================================
   BRAND HEADER
   ============================================================================ */

.brand-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 14mm 18mm 12px 18mm;
  border-bottom: 1px solid #E2E8F0;
  margin-bottom: 4px;
}

.brand-title {
  font-size: 16pt;
  font-weight: 800;
  color: #0F172A;
  letter-spacing: -0.5px;
}

.brand-subtitle {
  font-size: 8.5pt;
  color: #64748B;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
}

.session-meta {
  font-size: 8pt;
  color: #64748B;
  text-align: right;
  line-height: 1.5;
}

/* ============================================================================
   MOTIVATIONAL BANNER
   ============================================================================ */

.motivational-banner {
  background: linear-gradient(135deg, #C7D2FE 0%, #C7D2FE 100%);
  border: 1px solid #FCD34D;
  border-radius: 8px;
  padding: 16px 20px;
  margin-bottom: 20px;
  font-size: 11pt;
  font-style: italic;
  line-height: 1.7;
  color: #78350F;
  position: relative;
  overflow: visible;
}

.motivational-banner::before {
  content: '"';
  position: absolute;
  top: 8px;
  left: 16px;
  font-size: 40pt;
  color: #FCD34D;
  opacity: 0.5;
  font-family: Georgia, serif;
  line-height: 1;
}

.motivational-banner .banner-text {
  position: relative;
  z-index: 1;
  padding-left: 10px;
}

/* ============================================================================
   SECTION CARDS
   ============================================================================ */

.section-card {
  background: #FAFAFA;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.section-card h3 {
  margin-top: 0;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #E2E8F0;
}

.section-card:last-child { margin-bottom: 0; }

/* ============================================================================
   GRID & LAYOUT UTILITIES
   ============================================================================ */

.grid-2 {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}

.grid-3 {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 12px;
}

.flex { display: flex; }
.flex-col { flex-direction: column; }
.items-center { align-items: center; }
.justify-between { justify-content: space-between; }
.gap-8 { gap: 8px; }
.gap-12 { gap: 12px; }
.gap-16 { gap: 16px; }

.mt-8 { margin-top: 8px; }
.mt-12 { margin-top: 12px; }
.mt-16 { margin-top: 16px; }
.mb-8 { margin-bottom: 8px; }
.mb-12 { margin-bottom: 12px; }
.mb-16 { margin-bottom: 16px; }

/* ============================================================================
   STRENGTH CARDS
   ============================================================================ */

.strength-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.strength-card {
  background: #FFFFFF;
  border: 1px solid #E2E8F0;
  border-left: 4px solid #4338CA;
  border-radius: 6px;
  padding: 14px;
  transition: box-shadow 0.2s;
}

.strength-card:hover { box-shadow: 0 4px 12px rgba(67,56,202, 0.15); }

.strength-title {
  font-size: 11pt;
  font-weight: 700;
  color: #0F172A;
  margin-bottom: 6px;
}

.strength-proof {
  font-size: 9pt;
  color: #475569;
  line-height: 1.5;
}

/* ============================================================================
   CAREER CARDS (Page 3)
   ============================================================================ */

.career-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
}

.career-card {
  background: #FFFFFF;
  border: 1px solid #E2E8F0;
  border-radius: 10px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow-wrap: anywhere;
}

.career-rank {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #4338CA;
  color: #FFFFFF;
  font-weight: 800;
  font-size: 11pt;
  margin-bottom: 10px;
  align-self: flex-start;
}

.career-title {
  font-size: 13pt;
  font-weight: 700;
  color: #0F172A;
  margin-bottom: 6px;
}

.career-match {
  font-size: 10pt;
  font-weight: 600;
  color: #4338CA;
  margin-bottom: 10px;
}

.career-detail {
  font-size: 9pt;
  color: #475569;
  line-height: 1.5;
  margin-bottom: 8px;
}

.career-detail strong { color: #1E293B; }

/* ============================================================================
   WHAT NOT TO DO BOX
   ============================================================================ */

.avoidance-box {
  background: #FEF2F2;
  border: 1px solid #FECACA;
  border-left: 4px solid #EF4444;
  border-radius: 8px;
  padding: 16px;
  margin-top: 16px;
}

.avoidance-title {
  font-size: 11pt;
  font-weight: 700;
  color: #991B1B;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.avoidance-list {
  font-size: 9pt;
  color: #7F1D1D;
  line-height: 1.7;
}

.avoidance-list ul { margin: 0; padding-left: 18px; }
.avoidance-list li { margin-bottom: 4px; }

.avoidance-why {
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #FECACA;
  font-size: 9pt;
  color: #991B1B;
  font-style: italic;
}

/* ============================================================================
   MENTAL BLOCK BREAKER
   ============================================================================ */

.block-breaker {
  background: #F0FDF4;
  border: 1px solid #BBF7D0;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.block-row {
  display: flex;
  gap: 12px;
  margin-bottom: 10px;
  flex-wrap: wrap;
}

.block-item {
  flex: 1;
  min-width: 140px;
}

.block-label {
  font-size: 8pt;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #166534;
  margin-bottom: 4px;
}

.block-value {
  font-size: 9pt;
  color: #14532D;
  line-height: 1.5;
}

/* ============================================================================
   SMART LEARNING RECOMMENDATION
   ============================================================================ */

.sl-recommendation {
  background: #FAFAFA;
  border: 1px solid #E2E8F0;
  border-radius: 8px;
  padding: 16px;
  margin-bottom: 16px;
}

.sl-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 10px;
  border-bottom: 1px solid #E2E8F0;
}

.sl-deal-name {
  font-size: 12pt;
  font-weight: 700;
  color: #0F172A;
}

.sl-type-badge {
  font-size: 8pt;
  font-weight: 600;
  padding: 4px 10px;
  border-radius: 999px;
  background: #4338CA;
  color: #FFFFFF;
  text-transform: uppercase;
}

.sl-courses {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}

.sl-course-tag {
  font-size: 8pt;
  padding: 4px 10px;
  border-radius: 999px;
  background: #E2E8F0;
  color: #334155;
  font-weight: 500;
}

.sl-course-tag.primary {
  background: #C7D2FE;
  color: #4338CA;
  border: 1px solid #FCD34D;
}

.sl-secondary {
  font-size: 9pt;
  color: #64748B;
  margin-bottom: 8px;
}

.sl-why {
  font-size: 9pt;
  color: #334155;
  line-height: 1.6;
  margin-bottom: 8px;
}

.sl-challenges {
  font-size: 9pt;
  color: #7F1D1D;
  background: #FEF2F2;
  border-radius: 6px;
  padding: 10px;
  margin-bottom: 8px;
}

.sl-next-step {
  font-size: 9pt;
  font-weight: 600;
  color: #4338CA;
}

/* ============================================================================
   ACTION PLAN TIMELINE
   ============================================================================ */

.action-timeline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.action-phase {
  background: #FFFFFF;
  border: 1px solid #E2E8F0;
  border-left: 4px solid #4338CA;
  border-radius: 6px;
  padding: 14px;
}

.action-phase-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.action-phase-title {
  font-size: 10pt;
  font-weight: 700;
  color: #0F172A;
}

.action-phase-duration {
  font-size: 8pt;
  font-weight: 600;
  color: #4338CA;
  background: #C7D2FE;
  padding: 2px 8px;
  border-radius: 999px;
}

.action-phase-desc {
  font-size: 9pt;
  color: #475569;
  line-height: 1.6;
}

/* ============================================================================
   EARNING CHANNELS
   ============================================================================ */

.earning-channels {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
}

.earning-channel {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px;
  background: #FAFAFA;
  border: 1px solid #E2E8F0;
  border-radius: 6px;
  font-size: 9pt;
}

.earning-number {
  flex-shrink: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #4338CA;
  color: #FFFFFF;
  font-weight: 700;
  font-size: 8pt;
  border-radius: 50%;
}

.earning-text { color: #334155; line-height: 1.5; }

/* ============================================================================
   MASTER REVELATION PARTS
   ============================================================================ */

.revelation-part {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px dashed #E2E8F0;
}

.revelation-part:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.revelation-title {
  font-size: 12pt;
  font-weight: 700;
  color: #0F172A;
  margin-bottom: 10px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.revelation-title .part-number {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #4338CA;
  color: #FFFFFF;
  font-weight: 800;
  border-radius: 50%;
  font-size: 10pt;
}

.revelation-content {
  font-size: 10pt;
  line-height: 1.7;
  color: #334155;
}

.revelation-item {
  margin-bottom: 12px;
  padding: 12px;
  background: #FAFAFA;
  border: 1px solid #E2E8F0;
  border-radius: 6px;
}

.revelation-item-title {
  font-size: 10pt;
  font-weight: 700;
  color: #0F172A;
  margin-bottom: 6px;
}

.revelation-item-body {
  font-size: 9pt;
  color: #475569;
  line-height: 1.6;
}

/* ============================================================================
   CTA BOX
   ============================================================================ */

.cta-box {
  background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%);
  color: #FFFFFF;
  border-radius: 12px;
  padding: 24px;
  text-align: center;
  margin-top: 16px;
}

.cta-title {
  font-size: 14pt;
  font-weight: 800;
  margin-bottom: 8px;
  color: #C7D2FE;
}

.cta-address {
  font-size: 11pt;
  line-height: 1.7;
  margin-bottom: 12px;
  color: #E2E8F0;
}

.cta-button {
  display: inline-block;
  background: #4338CA;
  color: #FFFFFF;
  font-weight: 700;
  font-size: 10pt;
  padding: 10px 28px;
  border-radius: 8px;
  text-decoration: none;
  transition: background 0.2s;
}

.cta-button:hover { background: #92400E; }

/* ============================================================================
   FOOTER
   ============================================================================ */

.page-footer {
  position: absolute;
  bottom: 12mm;
  left: 18mm;
  right: 18mm;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 7pt;
  color: #94A3B8;
  border-top: 1px solid #E2E8F0;
  padding-top: 6px;
}

.footer-left { }
.footer-center { text-align: center; }
.footer-right { text-align: right; }

/* ============================================================================
   PRINT MEDIA QUERIES
   ============================================================================ */

@media print {
  .pdf-page {
    page-break-after: always;
  }
  .pdf-page:last-child {
    page-break-after: avoid;
  }
  .section-card, .strength-card, .career-card, .action-phase,
  .avoidance-box, .block-breaker, .sl-recommendation,
  .earning-channel, .revelation-item, .revelation-part {
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .page-footer {
    position: fixed;
    bottom: 10mm;
  }
}
`;

// ============================================================================
// SECTION 3: COMPONENT RENDERERS
// ============================================================================

function renderBrandHeader(meta: {
  cleanName: string;
  city: string;
  formattedSessionId: string;
  generatedAt?: string;
  isFounder: boolean;
}): string {
  const subtitle = meta.isFounder
    ? 'Executive AI Systems & Growth Blueprint'
    : 'Psychometric Career Diagnostic Report';
  return `
    <div class="brand-header">
      <div>
        <div class="brand-title">Smart Vision AI × Smart Learning Institute</div>
        <div class="brand-subtitle">${subtitle}</div>
      </div>
      <div class="session-meta">
        <div><strong>${escapeHtml(meta.cleanName)}</strong> · ${escapeHtml(meta.city)}</div>
        <div>Session: ${escapeHtml(meta.formattedSessionId)}</div>
        <div>Generated: ${formatGeneratedAt(meta.generatedAt)}</div>
      </div>
    </div>
  `;
}

function renderMotivationalBanner(banner: string, isUrduScript: boolean): string {
  const cssClass = isUrduScript ? 'urdu-text' : 'roman-urdu';
  return `
    <div class="motivational-banner">
      <div class="banner-text ${cssClass}">${escapeHtmlWithBreaks(banner)}</div>
    </div>
  `;
}

function renderPage1(report: Page1PersonalityAndNLP, isUrduScript: boolean): string {
  const cssClass = isUrduScript ? 'urdu-text' : 'roman-urdu';
  return `
    <div class="page-content">
      ${renderMotivationalBanner(report.motivational_banner, isUrduScript)}

      <div class="section-card">
        <h3 class="accent-gold">NLP Personality Type</h3>
        <p class="${cssClass}" style="font-size: 13pt; font-weight: 600; color: #4338CA; margin: 0;">${escapeHtml(report.nlp_personality_type)}</p>
      </div>

      <div class="section-card">
        <h3 class="accent-gold">Archetype Summary</h3>
        <p class="${cssClass}" style="font-size: 11pt; line-height: 1.8; margin: 0;">${escapeHtmlWithBreaks(report.archetype_three_line_summary)}</p>
      </div>

      <div class="section-card">
        <h3 class="accent-gold">Deep Temperament Analysis</h3>
        <div class="${cssClass}">${escapeHtmlWithBreaks(report.deep_temperament_analysis)}</div>
      </div>

      <div class="grid-2">
        <div class="section-card">
          <h3 class="accent-gold">Meta-Programs Breakdown</h3>
          <div style="font-size: 10pt; line-height: 1.8;">
            <p><strong>Motivation:</strong> ${escapeHtml(report.meta_programs_breakdown.motivation)}</p>
            <p><strong>Reference:</strong> ${escapeHtml(report.meta_programs_breakdown.reference)}</p>
            <p><strong>Focus:</strong> ${escapeHtml(report.meta_programs_breakdown.focus)}</p>
            <p><strong>Style:</strong> ${escapeHtml(report.meta_programs_breakdown.style)}</p>
          </div>
        </div>

        <div class="section-card">
          <h3 class="accent-gold">VAK Sensory Profile</h3>
          <div style="font-size: 10pt; line-height: 1.8;">
            <p><strong>Dominant Channel:</strong> <span class="accent-gold">${escapeHtml(report.vak_sensory_profile.dominant_channel)}</span></p>
            <p>${escapeHtml(report.vak_sensory_profile.learning_and_work_implication)}</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPage2(report: Page2PositiveStrengthsAndCognitiveDNA, isUrduScript: boolean): string {
  const cssClass = isUrduScript ? 'urdu-text' : 'roman-urdu';

  const strengthsHtml = report.what_you_are_made_for.map((s: StrengthItem) => `
    <div class="strength-card">
      <div class="strength-title">${escapeHtml(s.strength_title)}</div>
      <div class="strength-proof">${escapeHtml(s.proof_from_answers)}</div>
    </div>
  `).join('');

  return `
    <div class="page-content">
      <div class="section-card" style="background: #C7D2FE; border-color: #FCD34D;">
        <h3 class="accent-gold" style="margin: 0;">Zero-Negativity Framing</h3>
        <p class="${cssClass}" style="margin: 8px 0 0 0; font-size: 10pt;">${escapeHtml(report.zero_negativity_framing_note)}</p>
      </div>

      <div class="section-card">
        <h3 class="accent-gold">What You Are Made For</h3>
        <div class="strength-grid">
          ${strengthsHtml}
        </div>
      </div>

      <div class="section-card">
        <h3 class="accent-gold">Cognitive DNA</h3>
        <div class="grid-3">
          <div>
            <p style="font-size: 9pt; font-weight: 700; color: #4338CA; margin-bottom: 6px;">Thinking Style</p>
            <p class="${cssClass}" style="font-size: 9pt; line-height: 1.6;">${escapeHtml(report.cognitive_dna.thinking_style)}</p>
          </div>
          <div>
            <p style="font-size: 9pt; font-weight: 700; color: #4338CA; margin-bottom: 6px;">Discipline Audit</p>
            <p class="${cssClass}" style="font-size: 9pt; line-height: 1.6;">${escapeHtml(report.cognitive_dna.discipline_score_and_audit)}</p>
          </div>
          <div>
            <p style="font-size: 9pt; font-weight: 700; color: #4338CA; margin-bottom: 6px;">Emotional Resilience & Grit</p>
            <p class="${cssClass}" style="font-size: 9pt; line-height: 1.6;">${escapeHtml(report.cognitive_dna.emotional_resilience_and_grit)}</p>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPage3(report: Page3CareerFitVsMismatch, isUrduScript: boolean): string {
  const careersHtml = report.top_3_careers.map((c: TopCareer) => `
    <div class="career-card">
      <div class="career-rank">${c.rank}</div>
      <div class="career-title">${escapeHtml(c.career_title)}</div>
      <div class="career-match">Match: ${escapeHtml(c.match_percentage)}</div>
      <div class="career-detail"><strong>Why it fits your soul:</strong> ${escapeHtml(c.why_it_fits_your_soul)}</div>
      <div class="career-detail"><strong>Earning Timeline:</strong> ${escapeHtml(c.earning_timeline)}</div>
      <div class="career-detail"><strong>Pakistani Market Scope:</strong> ${escapeHtml(c.pakistani_market_scope)}</div>
    </div>
  `).join('');

  const avoidJobsHtml = report.what_not_to_do.avoid_jobs_and_fields.map((j: string) => `<li>${escapeHtml(j)}</li>`).join('');
  const avoidDegreesHtml = escapeHtml(report.what_not_to_do.avoid_degrees_and_colleges);
  const avoidWhyHtml = escapeHtml(report.what_not_to_do.why_they_drain_you);
  const _langClass = isUrduScript ? 'urdu-text' : 'roman-urdu';

  return `
    <div class="page-content">
      <div class="section-card">
        <h3 class="accent-gold">Top 3 Hyper-Aligned Career Paths</h3>
        <div class="career-grid">
          ${careersHtml}
        </div>
      </div>

      <div class="avoidance-box ${_langClass}">
        <div class="avoidance-title">⚠ What NOT To Do</div>
        <div class="avoidance-list">
          <p style="font-weight: 700; margin-bottom: 6px;">Avoid Jobs & Fields:</p>
          <ul>${avoidJobsHtml}</ul>
          <p style="font-weight: 700; margin: 10px 0 6px 0;">Avoid Degrees & Traps:</p>
          <p>${avoidDegreesHtml}</p>
          <div class="avoidance-why"><strong>Why they drain you:</strong> ${avoidWhyHtml}</div>
        </div>
      </div>
    </div>
  `;
}

function renderPage4(
  report: Page4SixMonthRoadmapAndEarning,
  isUrduScript: boolean,
  isFounder: boolean
): string {
  const cssClass = isUrduScript ? 'urdu-text' : 'roman-urdu';

  // Mental Block Breaker
  const blockBreakerHtml = `
    <div class="block-breaker">
      <h4 class="accent-gold" style="margin: 0 0 12px 0; font-size: 11pt;">Mental Block Breaker</h4>
      <div class="block-row">
        <div class="block-item">
          <div class="block-label">Identified Fear</div>
          <div class="block-value">${escapeHtml(report.mental_block_breaker.identified_fear)}</div>
        </div>
        <div class="block-item">
          <div class="block-label">NLP Reframe</div>
          <div class="block-value">${escapeHtml(report.mental_block_breaker.nlp_reframe)}</div>
        </div>
        <div class="block-item">
          <div class="block-label">48-Hour Micro-Step</div>
          <div class="block-value">${escapeHtml(report.mental_block_breaker.first_small_step_48h)}</div>
        </div>
      </div>
    </div>
  `;

  // IKIGAI & Learning Strategy
  const ikigaiHtml = `
    <div class="section-card" style="margin-bottom: 16px;">
      <h3 class="accent-gold">${isFounder ? 'IKIGAI & Strategic Leverage' : 'IKIGAI & Learning Strategy'}</h3>
      <div class="grid-2">
        <div>
          <p style="font-size: 9pt; font-weight: 700; color: #4338CA; margin-bottom: 6px;">Missing IKIGAI Piece</p>
          <p class="${cssClass}" style="font-size: 9pt; line-height: 1.6;">${escapeHtml(report.ikigai_and_learning_strategy.missing_ikigai_piece)}</p>
        </div>
        <div>
          <p style="font-size: 9pt; font-weight: 700; color: #4338CA; margin-bottom: 6px;">Drop-off Risk & Fix</p>
          <p class="${cssClass}" style="font-size: 9pt; line-height: 1.6;">${escapeHtml(report.ikigai_and_learning_strategy.drop_off_risk_and_fix)}</p>
        </div>
      </div>
    </div>
  `;

  // Smart Learning Recommendation
  const sl = report.smart_learning_recommendation;
  const coursesHtml = sl.specific_courses_to_focus.map((c: string, i: number) => `
    <span class="sl-course-tag ${i < 3 ? 'primary' : ''}">${escapeHtml(c)}</span>
  `).join('');

  const slHtml = `
    <div class="sl-recommendation">
      <div class="sl-header">
        <div class="sl-deal-name">${escapeHtml(sl.primary_deal)}</div>
        <span class="sl-type-badge">${escapeHtml(sl.recommendation_type.replace('_', ' '))}</span>
      </div>
      <p class="${cssClass}" style="font-size: 9pt; margin-bottom: 10px; color: #64748B;">Secondary: ${escapeHtml(sl.secondary_deal)}</p>
      <div class="sl-courses">${coursesHtml}</div>
      <p class="sl-why">${escapeHtml(sl.why_this_matches_you)}</p>
      ${sl.potential_challenges_and_fix ? `<div class="sl-challenges"><strong>Challenges & Fix:</strong> ${escapeHtml(sl.potential_challenges_and_fix)}</div>` : ''}
      <div class="sl-next-step">▶ Next Step: ${escapeHtml(sl.recommended_next_step)}</div>
    </div>
  `;

  // 6-Month Action Plan (Track-Aware Phase Titles)
  const ap = report.six_month_action_plan;
  const phase1Title = isFounder
    ? 'Months 1–2: System Architecture & SOP Audit'
    : 'Months 1–2: Practical Training';
  const phase2Title = isFounder
    ? 'Month 3: AI Automation & Team Delegation'
    : 'Month 3: Hands-On Internship';
  const phase3Title = isFounder
    ? 'Months 4–6: High-Ticket B2B Retainers & Scale'
    : 'Months 4–6: Sales & Marketing Launch';

  const actionPlanHtml = `
    <div class="section-card">
      <h3 class="accent-gold">${isFounder ? '6-Month Executive Scaling Plan' : '6-Month Action Plan'}</h3>
      <div class="action-timeline">
        <div class="action-phase">
          <div class="action-phase-header">
            <div class="action-phase-title">${phase1Title}</div>
            <span class="action-phase-duration">8 Weeks</span>
          </div>
          <div class="action-phase-desc">${escapeHtml(ap.months_1_to_2_learning)}</div>
        </div>
        <div class="action-phase">
          <div class="action-phase-header">
            <div class="action-phase-title">${phase2Title}</div>
            <span class="action-phase-duration">4 Weeks</span>
          </div>
          <div class="action-phase-desc">${escapeHtml(ap.month_3_internship)}</div>
        </div>
        <div class="action-phase">
          <div class="action-phase-header">
            <div class="action-phase-title">${phase3Title}</div>
            <span class="action-phase-duration">12 Weeks</span>
          </div>
          <div class="action-phase-desc">${escapeHtml(ap.months_4_to_6_launch)}</div>
        </div>
      </div>
    </div>
  `;

  // 7 Earning Channels
  const earningHtml = report.seven_earning_channels.map((channel: string, i: number) => `
    <div class="earning-channel">
      <div class="earning-number">${i + 1}</div>
      <div class="earning-text">${escapeHtml(channel)}</div>
    </div>
  `).join('');

  const earningChannelsHtml = `
    <div class="section-card">
      <h3 class="accent-gold">${isFounder ? '7 High-Leverage Revenue Streams' : '7 Earning Channels'}</h3>
      <div class="earning-channels">
        ${earningHtml}
      </div>
    </div>
  `;

  // Earning Milestone & AI Reality (Track-Aware Milestone Header)
  const milestoneHeading = isFounder
    ? '🎯 90-Day Revenue & Scaling Milestone'
    : '🎯 First Stable Earning Milestone';

  const milestoneHtml = `
    <div class="section-card" style="background: #C7D2FE; border-color: #FCD34D;">
      <h3 class="accent-gold" style="margin: 0 0 8px 0;">${milestoneHeading}</h3>
      <p class="${cssClass}" style="margin: 0; font-size: 10pt;">${escapeHtml(report.earning_milestone_timeline)}</p>
    </div>
  `;

  const aiRealityHtml = `
    <div class="section-card" style="margin-bottom: 16px;">
      <h3 class="accent-gold">AI & Skill Reality Check</h3>
      <p class="${cssClass}" style="margin: 0; font-size: 9pt; line-height: 1.6;">${escapeHtml(report.ai_and_skill_reality_note)}</p>
    </div>
  `;

  // Dynamic CTA (Founder Strategy Call vs Student Counseling Visit)
  const ctaTitle = isFounder
    ? 'Book Your 1-on-1 Executive Systems & Growth Strategy Session'
    : 'Book Your Physical Counseling Session';
  const ctaSubtext = isFounder
    ? 'Meet with our AI Systems Architects for B2B automation mapping, team SOPs, and agency scaling.'
    : 'Walk in for personalized career mapping, course demos, and enrollment.';
  const ctaBtnText = isFounder ? 'Book Strategy Audit' : 'Schedule Visit';

  const ctaHtml = `
    <div class="cta-box">
      <div class="cta-title">${ctaTitle}</div>
      <div class="cta-address">
        <strong>Smart Learning Institute × Smart Vision AI</strong><br>
        Wah Cantt, Barrier No. 3, Ahmad Nagar Stop<br>
        <span style="font-size: 9pt; opacity: 0.8;">${ctaSubtext}</span>
      </div>
      <a href="#" class="cta-button">${ctaBtnText}</a>
    </div>
  `;

  return `
    <div class="page-content">
      ${aiRealityHtml}
      ${ikigaiHtml}
      ${blockBreakerHtml}
      ${slHtml}
      ${actionPlanHtml}
      ${earningChannelsHtml}
      ${milestoneHtml}
      ${ctaHtml}
    </div>
  `;
}

function renderMasterRevelation(revelation: MasterRevelationFiveParts, isUrduScript: boolean): string {
  const cssClass = isUrduScript ? 'urdu-text' : 'roman-urdu';

  // Part 1
  const part1 = `
    <div class="revelation-part">
      <div class="revelation-title"><span class="part-number">1</span> Deep Psychological Mirror (آپ کی اصل شخصیت کا آئینہ)</div>
      <div class="revelation-content ${cssClass}">${escapeHtmlWithBreaks(revelation.part_1_deep_psychological_mirror)}</div>
    </div>
  `;

  // Part 2
  const part2 = `
    <div class="revelation-part">
      <div class="revelation-title"><span class="part-number">2</span> Friction Forensics (ماضی کی جدوجہد اور رکاوٹ کی اصل وجہ)</div>
      <div class="revelation-content ${cssClass}">${escapeHtmlWithBreaks(revelation.part_2_friction_forensics)}</div>
    </div>
  `;

  // Part 3
  const part3Items = revelation.part_3_blind_spots_and_self_sabotage.map((item: MasterRevelationPart3Item) => `
    <div class="revelation-item">
      <div class="revelation-item-title">${escapeHtml(item.trap_title)}</div>
      <div class="revelation-item-body ${cssClass}"><strong>Honest Diagnosis:</strong> ${escapeHtml(item.honest_diagnosis)}<br><strong>How to Break It:</strong> ${escapeHtml(item.how_to_break_it)}</div>
    </div>
  `).join('');

  const part3 = `
    <div class="revelation-part">
      <div class="revelation-title"><span class="part-number">3</span> Blind Spots & Self-Sabotage (آپ کی کمزوریاں اور اندھے گوشے)</div>
      ${part3Items}
    </div>
  `;

  // Part 4
  const part4Items = revelation.part_4_hyper_aligned_paths.map((item: MasterRevelationPart4Item) => `
    <div class="revelation-item">
      <div class="revelation-item-title">${escapeHtml(item.path_title)} <span class="accent-gold" style="font-weight: 600;">(${escapeHtml(item.match_score)})</span></div>
      <div class="revelation-item-body ${cssClass}"><strong>Psychological Price Tag:</strong> ${escapeHtml(item.psychological_price_tag)}<br><strong>Why You'll Outperform:</strong> ${escapeHtml(item.why_you_will_outperform)}</div>
    </div>
  `).join('');

  const part4 = `
    <div class="revelation-part">
      <div class="revelation-title"><span class="part-number">4</span> Hyper-Aligned Paths (آپ کے لیے بہترین اور ہم آہنگ راستے)</div>
      ${part4Items}
    </div>
  `;

  // Part 5
  const roadmap = revelation.part_5_ninety_day_ignition_roadmap;
  const part5 = `
    <div class="revelation-part">
      <div class="revelation-title"><span class="part-number">5</span> 90-Day Ignition Roadmap (اگلے 90 دن کا عملی نقشہ)</div>
      <div class="action-timeline">
        <div class="action-phase">
          <div class="action-phase-header">
            <div class="action-phase-title">Days 1–30: Foundation</div>
          </div>
          <div class="action-phase-desc ${cssClass}">${escapeHtml(roadmap.days_1_to_30_foundation)}</div>
        </div>
        <div class="action-phase">
          <div class="action-phase-header">
            <div class="action-phase-title">Days 31–60: Real World Proof</div>
          </div>
          <div class="action-phase-desc ${cssClass}">${escapeHtml(roadmap.days_31_to_60_real_world_proof)}</div>
        </div>
        <div class="action-phase">
          <div class="action-phase-header">
            <div class="action-phase-title">Days 61–90: Positioning & Momentum</div>
          </div>
          <div class="action-phase-desc ${cssClass}">${escapeHtml(roadmap.days_61_to_90_positioning_momentum)}</div>
        </div>
      </div>
    </div>
  `;

  return part1 + part2 + part3 + part4 + part5;
}

function renderFooter(meta: {
  cleanName: string;
  city: string;
  formattedSessionId: string;
  generatedAt?: string;
}): string {
  return `
    <div class="page-footer">
      <div class="footer-left">Smart Vision AI × Smart Learning Institute</div>
      <div class="footer-center">Diagnostic Report · ${escapeHtml(meta.cleanName)}</div>
      <div class="footer-right">Session: ${escapeHtml(meta.formattedSessionId)} · ${formatGeneratedAt(meta.generatedAt)}</div>
    </div>
  `;
}

// ============================================================================
// SECTION 4: MAIN RENDERER FUNCTION
// ============================================================================

/**
 * Renders a complete, print-ready A4 HTML document for the Career Diagnostic Report.
 * Includes 4 structured pages + 5-Part Master Revelation with magazine-style white-paper aesthetic.
 */
export function renderCareerReportHtml(
  report: FullCareerDiagnosticReport,
  meta: { userName: string; city: string; sessionId: string; generatedAt?: string }
): string {
  // Always sanitize report text before rendering PDF/HTML so zero raw tags, typos, or duplicates leak
  const cleanReport = sanitizeCareerReportForDisplay(report);
  const isUrduScript = cleanReport.language === 'urdu_script';
  const htmlLang = isUrduScript ? 'ur' : 'en';
  const dir = isUrduScript ? 'rtl' : 'ltr';
  const generatedAt = meta.generatedAt ?? new Date().toISOString();
  const isFounder = isFounderOrBuilderReport(cleanReport);

  const normalizedMeta = {
    cleanName: extractCleanShortName(meta.userName),
    city: meta.city || 'Pakistan',
    formattedSessionId: formatConsistentSessionId(meta.sessionId),
    generatedAt,
    isFounder,
  };

  // Build all pages
  const page1 = `
    <div class="pdf-page" data-page="1">
      ${renderBrandHeader(normalizedMeta)}
      ${renderPage1(cleanReport.page_1_personality_and_nlp, isUrduScript)}
      ${renderFooter(normalizedMeta)}
    </div>
  `;

  const page2 = `
    <div class="pdf-page" data-page="2">
      ${renderBrandHeader(normalizedMeta)}
      ${renderPage2(cleanReport.page_2_positive_strengths_and_cognitive_dna, isUrduScript)}
      ${renderFooter(normalizedMeta)}
    </div>
  `;

  const page3 = `
    <div class="pdf-page" data-page="3">
      ${renderBrandHeader(normalizedMeta)}
      ${renderPage3(cleanReport.page_3_career_fit_vs_mismatch, isUrduScript)}
      ${renderFooter(normalizedMeta)}
    </div>
  `;

  const page4 = `
    <div class="pdf-page" data-page="4">
      ${renderBrandHeader(normalizedMeta)}
      ${renderPage4(cleanReport.page_4_six_month_roadmap_and_earning, isUrduScript, isFounder)}
      ${renderFooter(normalizedMeta)}
    </div>
  `;

  // Master Revelation pages
  const revelationHtml = `
    <div class="pdf-page" data-page="5">
      ${renderBrandHeader(normalizedMeta)}
      <div class="page-content">
        <h2 class="accent-gold" style="text-align: center; margin-bottom: 24px; font-size: 22pt;">5-Part Master Revelation</h2>
        ${renderMasterRevelation(cleanReport.master_revelation_five_parts, isUrduScript)}
      </div>
      ${renderFooter(normalizedMeta)}
    </div>
  `;

  return `<!DOCTYPE html>
<html lang="${htmlLang}" dir="${dir}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Smart Vision Diagnostic Report - ${escapeHtml(normalizedMeta.cleanName)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Noto+Nastaliq+Urdu:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>${EMBEDDED_CSS}</style>
</head>
<body>
  ${page1}
  ${page2}
  ${page3}
  ${page4}
  ${revelationHtml}
</body>
</html>`;
}

// ============================================================================
// SECTION 5: EXPORTS
// ============================================================================

export { renderCareerReportHtml as default };