import html2pdf from 'html2pdf.js';
import type {
  DeterministicPsychometricDossier,
  FullCareerDiagnosticReport,
} from '../career-agent';
import {
  deriveMetaProgramFallbacks,
  extractCleanShortName,
  sanitizeCareerReportForDisplay,
  sanitizeReportText,
  stripInternalQuestionCodes,
} from './reportDisplaySanitizer';
import {
  SMART_LEARNING_CAMPUS_ADDRESS,
  SMART_LEARNING_WHATSAPP_DISPLAY,
  buildSmartLearningWhatsAppLink,
} from '../config/contactConfig';

export { extractCleanShortName, stripInternalQuestionCodes };

export interface DirectPdfDownloadMeta {
  userName: string;
  city: string;
  sessionId: string;
  generatedAt?: string;
  dossier?: DeterministicPsychometricDossier | null;
}

function escapeHtml(str: string): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeHtmlWithBreaks(str: string): string {
  return escapeHtml(str).replace(/\n/g, '<br>');
}

function formatDateLabel(dateStr?: string): string {
  try {
    const d = dateStr ? new Date(dateStr) : new Date();
    if (Number.isNaN(d.getTime())) {
      return new Date().toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
    }
    return d.toLocaleDateString('en-GB', {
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

let cachedPdfLogoDataUrl: string | null = null;

async function loadPdfBrandLogoDataUrl(): Promise<string> {
  if (cachedPdfLogoDataUrl) return cachedPdfLogoDataUrl;
  try {
    const res = await fetch('/smart-vision-logo.png');
    if (!res.ok) return '/smart-vision-logo.png';
    const blob = await res.blob();
    const dataUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(
          typeof reader.result === 'string'
            ? reader.result
            : '/smart-vision-logo.png'
        );
      reader.onerror = () => resolve('/smart-vision-logo.png');
      reader.readAsDataURL(blob);
    });
    if (dataUrl.startsWith('data:image/')) {
      cachedPdfLogoDataUrl = dataUrl;
    }
    return dataUrl;
  } catch {
    return '/smart-vision-logo.png';
  }
}

function renderMasthead(params: {
  cleanName: string;
  cleanCity: string;
  shortSessionId: string;
  dateLabel: string;
  pageBadge: string;
  logoSrc: string;
}): string {
  return `
    <header class="mag-masthead">
      <div class="mag-brand-wrap">
        <img src="${escapeHtml(params.logoSrc)}" alt="Smart Vision AI" class="mag-logo" />
        <div>
          <div class="mag-eyebrow">Smart Vision AI | Smart Learning Institute · Career Diagnostic Dossier</div>
          <div class="mag-title">Executive Career Blueprint</div>
        </div>
      </div>
      <div class="mag-meta">
        <div><strong>${escapeHtml(params.cleanName)}</strong> · ${escapeHtml(params.cleanCity)}</div>
        <div>Session: ${escapeHtml(params.shortSessionId)} · ${escapeHtml(params.dateLabel)}</div>
        <div class="mag-badge">${escapeHtml(params.pageBadge)}</div>
      </div>
    </header>
  `;
}

function renderFooter(params: {
  cleanName: string;
  shortSessionId: string;
  pageNum: number;
}): string {
  return `
    <footer class="page-footer">
      <div>Smart Vision AI | Smart Learning Institute</div>
      <div>Verified Executive Blueprint · ${escapeHtml(params.cleanName)}</div>
      <div>Dossier ${escapeHtml(params.shortSessionId)} · Page ${params.pageNum} of 6</div>
    </footer>
  `;
}

const SIX_PAGE_MAGAZINE_CSS = `
  .sv-pdf-export-root {
    width: 210mm;
    background: #FFFFFF !important;
    color: #0F172A !important;
    font-family: 'Inter', 'Segoe UI', 'Noto Nastaliq Urdu', Arial, sans-serif !important;
    font-size: 8.7pt !important;
    line-height: 1.4 !important;
    margin: 0 !important;
    padding: 0 !important;
    box-sizing: border-box !important;
  }
  .sv-pdf-export-root * {
    box-sizing: border-box !important;
  }
  .sv-pdf-export-root .urdu-text {
    font-family: 'Noto Nastaliq Urdu', 'Segoe UI', Arial, sans-serif !important;
    direction: rtl !important;
    text-align: right !important;
  }
  .sv-pdf-export-root .pdf-page {
    position: relative !important;
    width: 210mm !important;
    height: 296.5mm !important;
    min-height: 296.5mm !important;
    max-height: 296.5mm !important;
    padding: 10mm 13mm 14mm 13mm !important;
    background: #FFFFFF !important;
    overflow: hidden !important;
    page-break-after: always !important;
    break-after: page !important;
  }
  .sv-pdf-export-root .pdf-page:last-child {
    page-break-after: avoid !important;
    break-after: avoid !important;
  }

  /* Deep Midnight Navy & Gold Masthead */
  .sv-pdf-export-root .mag-masthead {
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%) !important;
    color: #FFFFFF !important;
    border-radius: 10px !important;
    border-bottom: 3px solid #D97706 !important;
    padding: 9px 14px !important;
    margin-bottom: 9px !important;
  }
  .sv-pdf-export-root .mag-brand-wrap {
    display: flex !important;
    align-items: center !important;
    gap: 10px !important;
  }
  .sv-pdf-export-root .mag-logo {
    width: 32px !important;
    height: 32px !important;
    border-radius: 9999px !important;
    object-fit: cover !important;
    border: 1.5px solid #F59E0B !important;
    flex-shrink: 0 !important;
    background: #0F172A !important;
  }
  .sv-pdf-export-root .mag-eyebrow {
    font-size: 7.2pt !important;
    font-weight: 700 !important;
    letter-spacing: 0.6px !important;
    text-transform: uppercase !important;
    color: #FDE68A !important;
    margin-bottom: 2px !important;
    line-height: 1.15 !important;
  }
  .sv-pdf-export-root .mag-title {
    font-size: 14pt !important;
    font-weight: 800 !important;
    color: #FFFFFF !important;
    letter-spacing: -0.3px !important;
    line-height: 1.15 !important;
  }
  .sv-pdf-export-root .mag-meta {
    text-align: right !important;
    font-size: 7.4pt !important;
    line-height: 1.35 !important;
    color: #E2E8F0 !important;
  }
  .sv-pdf-export-root .mag-meta strong {
    color: #FFFFFF !important;
  }
  .sv-pdf-export-root .mag-badge {
    display: inline-block !important;
    margin-top: 3px !important;
    padding: 3px 9px !important;
    line-height: 1.1 !important;
    vertical-align: middle !important;
    border-radius: 999px !important;
    background: #B45309 !important;
    color: #FFFFFF !important;
    font-size: 6.9pt !important;
    font-weight: 700 !important;
    letter-spacing: 0.5px !important;
    text-transform: uppercase !important;
  }

  /* Page Section Header */
  .sv-pdf-export-root .page-section-kicker {
    font-size: 7.3pt !important;
    font-weight: 800 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.8px !important;
    color: #B45309 !important;
    margin-bottom: 1px !important;
    line-height: 1.15 !important;
  }
  .sv-pdf-export-root .page-section-heading {
    font-size: 12.6pt !important;
    font-weight: 800 !important;
    color: #0F172A !important;
    margin: 0 0 8px 0 !important;
    padding-bottom: 4px !important;
    border-bottom: 1.5px solid #E2E8F0 !important;
    line-height: 1.2 !important;
  }

  /* Typography & Shared Card Primitives */
  .sv-pdf-export-root p {
    margin: 0 0 5px 0 !important;
    font-size: 8.5pt !important;
    line-height: 1.4 !important;
    color: #1E293B !important;
  }
  .sv-pdf-export-root p:last-child {
    margin-bottom: 0 !important;
  }
  .sv-pdf-export-root .section-card {
    background: #F8FAFC !important;
    border: 1px solid #E2E8F0 !important;
    border-radius: 9px !important;
    padding: 9px 12px !important;
    margin-bottom: 8px !important;
  }
  .sv-pdf-export-root .section-card h3 {
    margin: 0 0 5px 0 !important;
    padding-bottom: 3px !important;
    border-bottom: 1px solid #E2E8F0 !important;
    font-size: 9.2pt !important;
    font-weight: 800 !important;
    color: #B45309 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.4px !important;
    line-height: 1.2 !important;
  }
  .sv-pdf-export-root .grid-2 {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 8px !important;
    margin-bottom: 8px !important;
  }
  .sv-pdf-export-root .grid-3 {
    display: grid !important;
    grid-template-columns: repeat(3, 1fr) !important;
    gap: 8px !important;
    margin-bottom: 8px !important;
  }

  /* Page 1 Specifics */
  .sv-pdf-export-root .rarity-banner {
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    gap: 10px !important;
    background: linear-gradient(90deg, #FEF3C7 0%, #ECFDF5 100%) !important;
    border: 1px solid #F59E0B !important;
    border-left: 4px solid #059669 !important;
    border-radius: 8px !important;
    padding: 7px 11px !important;
    margin-bottom: 9px !important;
  }
  .sv-pdf-export-root .rarity-pill {
    display: inline-block !important;
    background: #065F46 !important;
    color: #FFFFFF !important;
    font-size: 7.2pt !important;
    font-weight: 800 !important;
    letter-spacing: 0.4px !important;
    text-transform: uppercase !important;
    padding: 4px 10px !important;
    line-height: 1.1 !important;
    vertical-align: middle !important;
    border-radius: 999px !important;
    white-space: nowrap !important;
  }
  .sv-pdf-export-root .rarity-note {
    font-size: 8.1pt !important;
    font-weight: 600 !important;
    color: #0F172A !important;
    margin: 0 !important;
  }
  .sv-pdf-export-root .motivational-banner {
    background: linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%) !important;
    border: 1px solid #FCD34D !important;
    border-radius: 8px !important;
    padding: 9px 13px !important;
    margin-bottom: 9px !important;
    font-size: 8.9pt !important;
    font-style: italic !important;
    font-weight: 600 !important;
    color: #78350F !important;
  }
  .sv-pdf-export-root .nlp-type-headline {
    font-size: 11.5pt !important;
    font-weight: 800 !important;
    color: #B45309 !important;
    margin: 0 0 4px 0 !important;
  }

  /* Page 2 Strengths, Cognitive DNA & Friction Forensics */
  .sv-pdf-export-root .gold-callout {
    background: #FEF3C7 !important;
    border: 1px solid #FCD34D !important;
    border-left: 4px solid #B45309 !important;
    border-radius: 8px !important;
    padding: 8px 12px !important;
    margin-bottom: 8px !important;
  }
  .sv-pdf-export-root .strength-card {
    background: #FFFFFF !important;
    border: 1px solid #E2E8F0 !important;
    border-left: 4px solid #B45309 !important;
    border-radius: 7px !important;
    padding: 7px 10px !important;
  }
  .sv-pdf-export-root .strength-title {
    font-size: 8.9pt !important;
    font-weight: 800 !important;
    color: #0F172A !important;
    margin-bottom: 2px !important;
    line-height: 1.25 !important;
  }
  .sv-pdf-export-root .strength-proof {
    font-size: 7.9pt !important;
    color: #334155 !important;
    line-height: 1.35 !important;
  }
  .sv-pdf-export-root .dna-col {
    background: #FFFFFF !important;
    border: 1px solid #E2E8F0 !important;
    border-top: 3px solid #0F172A !important;
    border-radius: 7px !important;
    padding: 7px 10px !important;
  }
  .sv-pdf-export-root .dna-label {
    font-size: 7.8pt !important;
    font-weight: 800 !important;
    color: #B45309 !important;
    text-transform: uppercase !important;
    margin-bottom: 3px !important;
    line-height: 1.15 !important;
  }
  .sv-pdf-export-root .forensics-box {
    background: #F5F3FF !important;
    border: 1px solid #DDD6FE !important;
    border-left: 4px solid #7C3AED !important;
    border-radius: 8px !important;
    padding: 8px 12px !important;
  }
  .sv-pdf-export-root .pause-chip-row {
    display: flex !important;
    flex-wrap: wrap !important;
    gap: 5px !important;
    margin-top: 5px !important;
  }
  .sv-pdf-export-root .pause-chip {
    display: inline-block !important;
    background: #FEF3C7 !important;
    border: 1px solid #F59E0B !important;
    color: #92400E !important;
    font-size: 7.2pt !important;
    font-weight: 700 !important;
    padding: 3px 8px !important;
    line-height: 1.1 !important;
    vertical-align: middle !important;
    border-radius: 6px !important;
  }

  /* Page 3 Top 3 Careers + Danger Zone + Waiting Cost */
  .sv-pdf-export-root .career-grid {
    display: grid !important;
    grid-template-columns: repeat(3, 1fr) !important;
    gap: 8px !important;
    margin-bottom: 8px !important;
  }
  .sv-pdf-export-root .career-card {
    background: #FFFFFF !important;
    border: 1px solid #CBD5E1 !important;
    border-top: 3px solid #B45309 !important;
    border-radius: 8px !important;
    padding: 8px 10px !important;
    display: flex !important;
    flex-direction: column !important;
  }
  .sv-pdf-export-root .career-head {
    display: flex !important;
    align-items: center !important;
    justify-content: space-between !important;
    margin-bottom: 4px !important;
  }
  .sv-pdf-export-root .career-rank {
    display: inline-block !important;
    width: 20px !important;
    height: 20px !important;
    line-height: 20px !important;
    text-align: center !important;
    padding: 0 !important;
    border-radius: 50% !important;
    background: #B45309 !important;
    color: #FFFFFF !important;
    font-size: 8pt !important;
    font-weight: 800 !important;
  }
  .sv-pdf-export-root .career-match {
    display: inline-block !important;
    font-size: 7.6pt !important;
    font-weight: 800 !important;
    color: #065F46 !important;
    background: #ECFDF5 !important;
    border: 1px solid #A7F3D0 !important;
    padding: 3px 8px !important;
    line-height: 1.1 !important;
    vertical-align: middle !important;
    border-radius: 999px !important;
  }
  .sv-pdf-export-root .career-title {
    font-size: 9.2pt !important;
    font-weight: 800 !important;
    color: #0F172A !important;
    margin-bottom: 4px !important;
    line-height: 1.25 !important;
  }
  .sv-pdf-export-root .career-detail {
    font-size: 7.7pt !important;
    line-height: 1.34 !important;
    color: #334155 !important;
    margin-bottom: 4px !important;
  }
  .sv-pdf-export-root .avoidance-box {
    background: #FEF2F2 !important;
    border: 1px solid #FECACA !important;
    border-left: 4px solid #DC2626 !important;
    border-radius: 8px !important;
    padding: 8px 11px !important;
    margin-bottom: 8px !important;
  }
  .sv-pdf-export-root .avoidance-title {
    font-size: 9.2pt !important;
    font-weight: 800 !important;
    color: #991B1B !important;
    margin-bottom: 4px !important;
    line-height: 1.2 !important;
  }
  .sv-pdf-export-root .avoidance-box ul {
    margin: 0 0 5px 0 !important;
    padding-left: 15px !important;
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 2px 10px !important;
  }
  .sv-pdf-export-root .avoidance-box li {
    font-size: 7.8pt !important;
    line-height: 1.3 !important;
    color: #7F1D1D !important;
  }
  .sv-pdf-export-root .loss-warning-box {
    background: linear-gradient(90deg, #7F1D1D 0%, #991B1B 65%, #B45309 100%) !important;
    color: #FFFFFF !important;
    border-radius: 8px !important;
    padding: 8px 12px !important;
  }
  .sv-pdf-export-root .loss-warning-title {
    font-size: 8.4pt !important;
    font-weight: 800 !important;
    text-transform: uppercase !important;
    letter-spacing: 0.4px !important;
    color: #FDE68A !important;
    margin-bottom: 2px !important;
    line-height: 1.2 !important;
  }
  .sv-pdf-export-root .loss-warning-box p {
    font-size: 7.9pt !important;
    line-height: 1.35 !important;
    color: #FFFFFF !important;
  }

  /* Page 4 Blind Spots, Block Breaker & 90-Day Ignition */
  .sv-pdf-export-root .trap-grid {
    display: grid !important;
    grid-template-columns: repeat(3, 1fr) !important;
    gap: 7px !important;
    margin-bottom: 0 !important;
  }
  .sv-pdf-export-root .trap-card {
    background: #FFFFFF !important;
    border: 1px solid #E2E8F0 !important;
    border-top: 3px solid #DC2626 !important;
    border-radius: 7px !important;
    padding: 7px 9px !important;
  }
  .sv-pdf-export-root .trap-title {
    font-size: 8.1pt !important;
    font-weight: 800 !important;
    color: #991B1B !important;
    margin-bottom: 3px !important;
    line-height: 1.2 !important;
  }
  .sv-pdf-export-root .trap-body {
    font-size: 7.5pt !important;
    line-height: 1.32 !important;
    color: #334155 !important;
    margin-bottom: 4px !important;
  }
  .sv-pdf-export-root .trap-fix {
    background: #ECFDF5 !important;
    border: 1px solid #A7F3D0 !important;
    border-radius: 5px !important;
    padding: 4px 6px !important;
    font-size: 7.4pt !important;
    line-height: 1.3 !important;
    color: #065F46 !important;
  }
  .sv-pdf-export-root .block-breaker {
    background: #F0FDF4 !important;
    border: 1px solid #BBF7D0 !important;
    border-left: 4px solid #16A34A !important;
    border-radius: 8px !important;
    padding: 8px 11px !important;
    margin-bottom: 8px !important;
  }
  .sv-pdf-export-root .block-col {
    background: #FFFFFF !important;
    border: 1px solid #DCFCE7 !important;
    border-radius: 6px !important;
    padding: 6px 9px !important;
  }
  .sv-pdf-export-root .block-label {
    font-size: 7.3pt !important;
    font-weight: 800 !important;
    text-transform: uppercase !important;
    color: #166534 !important;
    margin-bottom: 2px !important;
    line-height: 1.15 !important;
  }

  /* Page 5 Smart Learning + 6-Month + 7 Channels */
  .sv-pdf-export-root .sl-box {
    background: #FFFBEB !important;
    border: 1px solid #FCD34D !important;
    border-left: 4px solid #B45309 !important;
    border-radius: 9px !important;
    padding: 10px 13px !important;
    margin-bottom: 9px !important;
  }
  .sv-pdf-export-root .sl-header {
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    border-bottom: 1px solid #FDE68A !important;
    padding-bottom: 5px !important;
    margin-bottom: 6px !important;
  }
  .sv-pdf-export-root .sl-deal-name {
    font-size: 10.8pt !important;
    font-weight: 800 !important;
    color: #0F172A !important;
  }
  .sv-pdf-export-root .sl-badge {
    display: inline-block !important;
    background: #B45309 !important;
    color: #FFFFFF !important;
    font-size: 7.2pt !important;
    font-weight: 800 !important;
    text-transform: uppercase !important;
    padding: 4px 10px !important;
    line-height: 1.1 !important;
    vertical-align: middle !important;
    border-radius: 999px !important;
  }
  .sv-pdf-export-root .sl-tags {
    display: flex !important;
    flex-wrap: wrap !important;
    gap: 5px !important;
    margin: 5px 0 !important;
  }
  .sv-pdf-export-root .sl-tag {
    display: inline-block !important;
    font-size: 7.4pt !important;
    font-weight: 600 !important;
    padding: 3px 9px !important;
    line-height: 1.15 !important;
    vertical-align: middle !important;
    border-radius: 999px !important;
    background: #FFFFFF !important;
    border: 1px solid #FCD34D !important;
    color: #92400E !important;
  }
  .sv-pdf-export-root .action-phase {
    background: #FFFFFF !important;
    border: 1px solid #E2E8F0 !important;
    border-top: 3px solid #B45309 !important;
    border-radius: 7px !important;
    padding: 7px 9px !important;
  }
  .sv-pdf-export-root .action-phase-title {
    font-size: 8.3pt !important;
    font-weight: 800 !important;
    color: #0F172A !important;
    margin-bottom: 3px !important;
    line-height: 1.2 !important;
  }
  .sv-pdf-export-root .earning-grid {
    display: grid !important;
    grid-template-columns: 1fr 1fr !important;
    gap: 5px 9px !important;
  }
  .sv-pdf-export-root .earning-item {
    display: flex !important;
    align-items: center !important;
    gap: 8px !important;
    background: #FFFFFF !important;
    border: 1px solid #E2E8F0 !important;
    border-radius: 7px !important;
    padding: 5px 8px !important;
  }
  .sv-pdf-export-root .earning-num {
    flex-shrink: 0 !important;
    display: inline-block !important;
    width: 18px !important;
    height: 18px !important;
    line-height: 18px !important;
    text-align: center !important;
    padding: 0 !important;
    border-radius: 50% !important;
    background: #B45309 !important;
    color: #FFFFFF !important;
    font-size: 7.5pt !important;
    font-weight: 800 !important;
  }
  .sv-pdf-export-root .earning-text {
    font-size: 8pt !important;
    line-height: 1.3 !important;
    color: #1E293B !important;
    font-weight: 500 !important;
  }

  /* Page 6 Parents, Circle & Official VIP Pass */
  .sv-pdf-export-root .parents-box {
    background: #F8FAFC !important;
    border: 1px solid #CBD5E1 !important;
    border-left: 4px solid #0F172A !important;
    border-radius: 9px !important;
    padding: 10px 13px !important;
    margin-bottom: 9px !important;
  }
  .sv-pdf-export-root .parents-box ul {
    margin: 5px 0 0 0 !important;
    padding-left: 16px !important;
  }
  .sv-pdf-export-root .parents-box li {
    font-size: 8.4pt !important;
    line-height: 1.4 !important;
    color: #1E293B !important;
    margin-bottom: 4px !important;
  }
  .sv-pdf-export-root .circle-box {
    background: linear-gradient(90deg, #F5F3FF 0%, #ECFDF5 100%) !important;
    border: 1px solid #C4B5FD !important;
    border-left: 4px solid #7C3AED !important;
    border-radius: 9px !important;
    padding: 9px 13px !important;
    margin-bottom: 10px !important;
  }
  .sv-pdf-export-root .vip-pass-box {
    background: linear-gradient(135deg, #0F172A 0%, #1E293B 100%) !important;
    border: 2px solid #F59E0B !important;
    border-radius: 11px !important;
    padding: 14px 16px !important;
    text-align: center !important;
    color: #FFFFFF !important;
  }
  .sv-pdf-export-root .vip-pass-seal {
    display: inline-block !important;
    background: rgba(245, 158, 11, 0.2) !important;
    border: 1px solid #FBBF24 !important;
    color: #FDE68A !important;
    font-size: 7.2pt !important;
    font-weight: 800 !important;
    letter-spacing: 0.7px !important;
    text-transform: uppercase !important;
    padding: 4px 11px !important;
    line-height: 1.1 !important;
    vertical-align: middle !important;
    border-radius: 999px !important;
    margin-bottom: 6px !important;
  }
  .sv-pdf-export-root .vip-institute-name {
    font-size: 12.6pt !important;
    font-weight: 800 !important;
    color: #FFFFFF !important;
    margin: 0 0 3px 0 !important;
  }
  .sv-pdf-export-root .vip-address {
    font-size: 9.2pt !important;
    font-weight: 700 !important;
    color: #FDE68A !important;
    margin: 0 0 5px 0 !important;
  }
  .sv-pdf-export-root .vip-note {
    font-size: 8.2pt !important;
    color: #E2E8F0 !important;
    margin: 0 0 10px 0 !important;
  }
  .sv-pdf-export-root .cta-button {
    display: inline-block !important;
    line-height: 1.15 !important;
    vertical-align: middle !important;
    padding: 9px 26px !important;
    background: #B45309 !important;
    color: #FFFFFF !important;
    font-size: 9pt !important;
    font-weight: 800 !important;
    border-radius: 8px !important;
    text-decoration: none !important;
  }

  /* Fixed Page Footer */
  .sv-pdf-export-root .page-footer {
    position: absolute !important;
    bottom: 6.5mm !important;
    left: 13mm !important;
    right: 13mm !important;
    display: flex !important;
    justify-content: space-between !important;
    align-items: center !important;
    border-top: 1px solid #E2E8F0 !important;
    padding-top: 4px !important;
    font-size: 7pt !important;
    color: #64748B !important;
  }
`;

function buildSixPageMagazineHtml(
  report: FullCareerDiagnosticReport,
  meta: DirectPdfDownloadMeta,
  logoSrc = '/smart-vision-logo.png'
): { html: string; dir: 'ltr' | 'rtl'; safeFileSlug: string } {
  const cleanName = extractCleanShortName(meta.userName);
  const safeFileSlug =
    cleanName
      .replace(/[^a-zA-Z0-9\s-]/g, '')
      .trim()
      .replace(/\s+/g, '-') || 'Candidate';
  const cleanCity = sanitizeReportText(meta.city) || 'Pakistan';
  const shortSessionId = (meta.sessionId || 'SV-2026').slice(0, 8).toUpperCase();
  const dateLabel = formatDateLabel(meta.generatedAt);

  const r = sanitizeCareerReportForDisplay(report, meta.dossier);
  const metaVakDefaults = deriveMetaProgramFallbacks(r, meta.dossier);

  const p1 = r.page_1_personality_and_nlp;
  const p2 = r.page_2_positive_strengths_and_cognitive_dna;
  const p3 = r.page_3_career_fit_vs_mismatch;
  const p4 = r.page_4_six_month_roadmap_and_earning;
  const rev = r.master_revelation_five_parts;
  const sl = p4.smart_learning_recommendation;
  const ap = p4.six_month_action_plan;
  const roadmap90 = rev.part_5_ninety_day_ignition_roadmap;

  const isUrduScript = r.language === 'urdu_script';
  const dir: 'ltr' | 'rtl' = isUrduScript ? 'rtl' : 'ltr';
  const rtlClass = isUrduScript ? 'urdu-text' : '';

  const riasecCode = meta.dossier?.riasecProfile?.topTwoCode || 'IA';
  const topCareerTitle =
    p3.top_3_careers[0]?.career_title ||
    rev.part_4_hyper_aligned_paths?.[0]?.path_title ||
    'Digital & Commercial Career Track';

  const hesitationSpikes = Array.isArray(
    meta.dossier?.behavioralTelemetry?.hesitationSpikes
  )
    ? meta.dossier.behavioralTelemetry.hesitationSpikes
    : [];

  const hesitationChipsHtml = hesitationSpikes
    .slice(0, 3)
    .map(
      (spike) =>
        `<span class="pause-chip">${spike.seconds}s pause (${escapeHtml(
          sanitizeReportText(spike.psychologicalTrigger)
        )})</span>`
    )
    .join('');

  const strengthsHtml = (p2.what_you_are_made_for || [])
    .slice(0, 4)
    .map(
      (item) => `
      <div class="strength-card">
        <div class="strength-title">${escapeHtml(item.strength_title)}</div>
        <div class="strength-proof ${rtlClass}">${escapeHtml(item.proof_from_answers)}</div>
      </div>
    `
    )
    .join('');

  const careersHtml = (p3.top_3_careers || [])
    .slice(0, 3)
    .map((c, idx) => {
      const hyperPath = rev.part_4_hyper_aligned_paths?.[idx];
      return `
      <div class="career-card">
        <div class="career-head">
          <span class="career-rank">${c.rank}</span>
          <span class="career-match">${escapeHtml(c.match_percentage)} Fit</span>
        </div>
        <div class="career-title">${escapeHtml(c.career_title)}</div>
        <div class="career-detail ${rtlClass}"><strong>Soul Fit:</strong> ${escapeHtml(c.why_it_fits_your_soul)}</div>
        ${
          hyperPath?.psychological_price_tag
            ? `<div class="career-detail ${rtlClass}"><strong>Price Tag:</strong> ${escapeHtml(hyperPath.psychological_price_tag)}</div>`
            : ''
        }
        <div class="career-detail ${rtlClass}"><strong>Timeline:</strong> ${escapeHtml(c.earning_timeline)}</div>
        <div class="career-detail ${rtlClass}"><strong>Market Scope:</strong> ${escapeHtml(c.pakistani_market_scope)}</div>
      </div>
    `;
    })
    .join('');

  const blindSpotsHtml = (rev.part_3_blind_spots_and_self_sabotage || [])
    .slice(0, 3)
    .map(
      (trap) => `
      <div class="trap-card">
        <div class="trap-title">${escapeHtml(trap.trap_title)}</div>
        <div class="trap-body ${rtlClass}"><strong>Diagnosis:</strong> ${escapeHtml(trap.honest_diagnosis)}</div>
        <div class="trap-fix ${rtlClass}"><strong>Antidote:</strong> ${escapeHtml(trap.how_to_break_it)}</div>
      </div>
    `
    )
    .join('');

  const avoidJobsHtml = (p3.what_not_to_do?.avoid_jobs_and_fields || [])
    .slice(0, 4)
    .map((field) => `<li>${escapeHtml(field)}</li>`)
    .join('');

  const courseTagsHtml = (sl.specific_courses_to_focus || [])
    .map((course) => `<span class="sl-tag">${escapeHtml(course)}</span>`)
    .join('');

  const earningChannelsHtml = (p4.seven_earning_channels || [])
    .slice(0, 7)
    .map((channel, idx) => {
      const cleanChannel = channel.replace(/^\s*\d+[\.\)\-:]\s*/, '').trim();
      return `
        <div class="earning-item">
          <span class="earning-num">${idx + 1}</span>
          <span class="earning-text">${escapeHtml(cleanChannel)}</span>
        </div>
      `;
    })
    .join('');

  const html = `
    <!-- PAGE 1: EXECUTIVE COVER & PSYCHOLOGICAL DNA -->
    <section class="pdf-page" data-page="1">
      ${renderMasthead({ cleanName, cleanCity, shortSessionId, dateLabel, pageBadge: 'Page 1 · Executive Dossier', logoSrc })}
      <div class="rarity-banner">
        <span class="rarity-pill">Top 8% Rare Wiring · High Execution Potential</span>
        <p class="rarity-note">100 mein se sirf 8 students mein yeh structured people-and-systems profile pai jati hai (RIASEC: ${escapeHtml(riasecCode)}).</p>
      </div>

      <div class="motivational-banner ${rtlClass}">
        “${escapeHtmlWithBreaks(p1.motivational_banner)}”
      </div>

      <div class="section-card">
        <h3>Executive Archetype &amp; Personality Type</h3>
        <div class="nlp-type-headline">${escapeHtml(p1.nlp_personality_type)}</div>
        <p class="${rtlClass}">${escapeHtmlWithBreaks(p1.archetype_three_line_summary)}</p>
      </div>

      <div class="section-card">
        <h3>Deep Temperament Analysis</h3>
        <p class="${rtlClass}">${escapeHtmlWithBreaks(p1.deep_temperament_analysis)}</p>
      </div>

      <div class="grid-2" style="margin-bottom:0;">
        <div class="section-card" style="margin-bottom:0;">
          <h3>Meta-Programs Breakdown</h3>
          <p><strong>Motivation:</strong> ${escapeHtml(p1.meta_programs_breakdown?.motivation || metaVakDefaults.motivation)}</p>
          <p><strong>Reference:</strong> ${escapeHtml(p1.meta_programs_breakdown?.reference || metaVakDefaults.reference)}</p>
          <p><strong>Focus:</strong> ${escapeHtml(p1.meta_programs_breakdown?.focus || metaVakDefaults.focus)}</p>
          <p><strong>Style:</strong> ${escapeHtml(p1.meta_programs_breakdown?.style || metaVakDefaults.style)}</p>
        </div>
        <div class="section-card" style="margin-bottom:0;">
          <h3>VAK Sensory Profile</h3>
          <p><strong>Dominant Channel:</strong> <span style="color:#B45309;font-weight:700;">${escapeHtml(p1.vak_sensory_profile?.dominant_channel || metaVakDefaults.dominantChannel)}</span></p>
          <p class="${rtlClass}">${escapeHtml(p1.vak_sensory_profile?.learning_and_work_implication || metaVakDefaults.learningAndWorkImplication)}</p>
        </div>
      </div>
      ${renderFooter({ cleanName, shortSessionId, pageNum: 1 })}
    </section>

    <!-- PAGE 2: STRENGTHS, COGNITIVE DNA & FRICTION FORENSICS -->
    <section class="pdf-page" data-page="2">
      ${renderMasthead({ cleanName, cleanCity, shortSessionId, dateLabel, pageBadge: 'Page 2 · Strengths & Forensics', logoSrc })}
      <div class="page-section-kicker">Part 02 · Positive Evidence, Wiring &amp; Friction Forensics</div>
      <h2 class="page-section-heading">What You Are Made For, Cognitive DNA &amp; Friction Audit</h2>

      <div class="gold-callout">
        <div style="font-size:8pt;font-weight:800;color:#92400E;text-transform:uppercase;margin-bottom:2px;">Zero-Negativity Reframe</div>
        <p class="${rtlClass}" style="font-size:8.2pt;">${escapeHtml(p2.zero_negativity_framing_note)}</p>
      </div>

      <div class="section-card">
        <h3>What You Are Made For (4 Core Strengths)</h3>
        <div class="grid-2" style="margin-bottom:0;">
          ${strengthsHtml}
        </div>
      </div>

      <div class="section-card">
        <h3>Cognitive DNA Profile</h3>
        <div class="grid-3" style="margin-bottom:0;">
          <div class="dna-col">
            <div class="dna-label">Thinking Style</div>
            <p class="${rtlClass}" style="font-size:7.9pt;">${escapeHtml(p2.cognitive_dna?.thinking_style)}</p>
          </div>
          <div class="dna-col">
            <div class="dna-label">Discipline Audit</div>
            <p class="${rtlClass}" style="font-size:7.9pt;">${escapeHtml(p2.cognitive_dna?.discipline_score_and_audit)}</p>
          </div>
          <div class="dna-col">
            <div class="dna-label">Resilience &amp; Grit</div>
            <p class="${rtlClass}" style="font-size:7.9pt;">${escapeHtml(p2.cognitive_dna?.emotional_resilience_and_grit)}</p>
          </div>
        </div>
      </div>

      <div class="forensics-box">
        <div style="font-size:8.6pt;font-weight:800;color:#5B21B6;text-transform:uppercase;margin-bottom:3px;">Friction Forensics · Right Engine on the Wrong Track</div>
        <p class="${rtlClass}" style="font-size:8pt;line-height:1.36;">${escapeHtml(rev.part_2_friction_forensics)}</p>
        ${
          hesitationChipsHtml
            ? `<div class="pause-chip-row">${hesitationChipsHtml}</div>`
            : ''
        }
      </div>
      ${renderFooter({ cleanName, shortSessionId, pageNum: 2 })}
    </section>

    <!-- PAGE 3: TOP 3 HYPER-ALIGNED PATHS & DANGER ZONE -->
    <section class="pdf-page" data-page="3">
      ${renderMasthead({ cleanName, cleanCity, shortSessionId, dateLabel, pageBadge: 'Page 3 · Career Fit & Traps', logoSrc })}
      <div class="page-section-kicker">Part 03 · Hyper-Aligned Selection &amp; Risk Shield</div>
      <h2 class="page-section-heading">Top 3 Career Paths &amp; Career Danger Zone</h2>

      <div class="career-grid">
        ${careersHtml}
      </div>

      <div class="avoidance-box">
        <div class="avoidance-title">What NOT To Do (Trap Careers &amp; Degrees To Avoid)</div>
        <ul>${avoidJobsHtml}</ul>
        <p style="font-size:7.9pt;color:#7F1D1D;"><strong>Avoid Degrees / Blind Paths:</strong> ${escapeHtml(p3.what_not_to_do?.avoid_degrees_and_colleges)}</p>
        <p style="font-size:7.9pt;color:#991B1B;font-style:italic;"><strong>Why They Drain You:</strong> ${escapeHtml(p3.what_not_to_do?.why_they_drain_you)}</p>
      </div>

      <div class="loss-warning-box">
        <div class="loss-warning-title">Cost of Waiting 12 Months (PKR 300,000+ Opportunity Warning)</div>
        <p>Agar aap agle 48 ghanton mein amli qadam nahi uthate aur akele random videos ya passive degree mein waqt lagate hain, to agle 12 mahinay mein PKR 300,000+ ki mumkina kamai, qeemti waqt, aur self-confidence zaya ho sakta hai.</p>
      </div>
      ${renderFooter({ cleanName, shortSessionId, pageNum: 3 })}
    </section>

    <!-- PAGE 4: BLIND SPOTS, IKIGAI STRATEGY, BLOCK BREAKER & 90-DAY IGNITION -->
    <section class="pdf-page" data-page="4">
      ${renderMasthead({ cleanName, cleanCity, shortSessionId, dateLabel, pageBadge: 'Page 4 · Blind Spots & Ignition', logoSrc })}
      <div class="page-section-kicker">Part 04 · Blind Spots Antidotes, Block Removal &amp; 90-Day Ignition</div>
      <h2 class="page-section-heading">Blind Spots, Mental Block Breaker &amp; 90-Day Roadmap</h2>

      <div class="section-card">
        <h3>Blind Spots &amp; Self-Sabotage Antidotes</h3>
        <div class="trap-grid">
          ${blindSpotsHtml}
        </div>
      </div>

      <div class="section-card">
        <h3>AI Reality Check (2026–2030) &amp; IKIGAI Strategy</h3>
        <p class="${rtlClass}" style="font-size:8pt;">${escapeHtml(p4.ai_and_skill_reality_note)}</p>
        <div class="grid-2" style="margin-bottom:0;margin-top:5px;">
          <div class="dna-col" style="border-top-color:#B45309;">
            <div class="dna-label">Missing IKIGAI Piece</div>
            <p class="${rtlClass}" style="font-size:7.8pt;">${escapeHtml(p4.ikigai_and_learning_strategy?.missing_ikigai_piece)}</p>
          </div>
          <div class="dna-col" style="border-top-color:#059669;">
            <div class="dna-label">Drop-Off Risk &amp; 48-Hour Fix</div>
            <p class="${rtlClass}" style="font-size:7.8pt;">${escapeHtml(p4.ikigai_and_learning_strategy?.drop_off_risk_and_fix)}</p>
          </div>
        </div>
      </div>

      <div class="block-breaker">
        <div style="font-size:8.6pt;font-weight:800;color:#166534;text-transform:uppercase;margin-bottom:5px;">Mental Block Breaker (48-Hour Execution Protocol)</div>
        <div class="grid-3" style="margin-bottom:0;">
          <div class="block-col">
            <div class="block-label">Identified Fear</div>
            <p class="${rtlClass}" style="font-size:7.7pt;">${escapeHtml(p4.mental_block_breaker?.identified_fear)}</p>
          </div>
          <div class="block-col">
            <div class="block-label">NLP Reframe</div>
            <p class="${rtlClass}" style="font-size:7.7pt;">${escapeHtml(p4.mental_block_breaker?.nlp_reframe)}</p>
          </div>
          <div class="block-col">
            <div class="block-label">48-Hour Micro-Step</div>
            <p class="${rtlClass}" style="font-size:7.7pt;">${escapeHtml(p4.mental_block_breaker?.first_small_step_48h)}</p>
          </div>
        </div>
      </div>

      <div class="section-card" style="margin-bottom:0;">
        <h3>90-Day Ignition Snapshot</h3>
        <div class="grid-3" style="margin-bottom:0;">
          <div class="action-phase">
            <div class="action-phase-title">Days 1–30 · Foundation</div>
            <p style="font-size:7.6pt;line-height:1.33;">${escapeHtml(roadmap90?.days_1_to_30_foundation)}</p>
          </div>
          <div class="action-phase">
            <div class="action-phase-title">Days 31–60 · Real Proof</div>
            <p style="font-size:7.6pt;line-height:1.33;">${escapeHtml(roadmap90?.days_31_to_60_real_world_proof)}</p>
          </div>
          <div class="action-phase">
            <div class="action-phase-title">Days 61–90 · Positioning</div>
            <p style="font-size:7.6pt;line-height:1.33;">${escapeHtml(roadmap90?.days_61_to_90_positioning_momentum)}</p>
          </div>
        </div>
      </div>
      ${renderFooter({ cleanName, shortSessionId, pageNum: 4 })}
    </section>

    <!-- PAGE 5: SMART LEARNING PRESCRIPTION, 6-MONTH PLAN & 7 CHANNELS -->
    <section class="pdf-page" data-page="5">
      ${renderMasthead({ cleanName, cleanCity, shortSessionId, dateLabel, pageBadge: 'Page 5 · Execution Blueprint', logoSrc })}
      <div class="page-section-kicker">Part 05 · Training, Internship &amp; Income Channels</div>
      <h2 class="page-section-heading">Smart Learning Prescription &amp; 6-Month Action Plan</h2>

      <div class="sl-box">
        <div class="sl-header">
          <div class="sl-deal-name">${escapeHtml(sl.primary_deal)}</div>
          <span class="sl-badge">${escapeHtml(String(sl.recommendation_type || 'Full Deal').replace(/_/g, ' '))}</span>
        </div>
        ${
          sl.secondary_deal && sl.secondary_deal !== 'None'
            ? `<p style="font-size:8.2pt;color:#475569;"><strong>Complementary Track:</strong> ${escapeHtml(sl.secondary_deal)}</p>`
            : ''
        }
        <div class="sl-tags">${courseTagsHtml}</div>
        <p class="${rtlClass}"><strong>Why It Fits You:</strong> ${escapeHtml(sl.why_this_matches_you)}</p>
        ${
          sl.potential_challenges_and_fix
            ? `<p style="font-size:8.1pt;color:#7F1D1D;"><strong>Challenges &amp; Fix:</strong> ${escapeHtml(sl.potential_challenges_and_fix)}</p>`
            : ''
        }
        <p style="font-size:8.3pt;font-weight:700;color:#B45309;">Next Step: ${escapeHtml(sl.recommended_next_step)}</p>
      </div>

      <div class="section-card">
        <h3>6-Month Ecosystem Execution Plan</h3>
        <div class="grid-3" style="margin-bottom:0;">
          <div class="action-phase">
            <div class="action-phase-title">Months 1–2 · Practical Training</div>
            <p style="font-size:8pt;">${escapeHtml(ap.months_1_to_2_learning)}</p>
          </div>
          <div class="action-phase" style="border-top-color:#059669;background:#ECFDF5;">
            <div class="action-phase-title" style="color:#065F46;">Month 3 · Smart Learning Internship</div>
            <p style="font-size:8pt;">${escapeHtml(ap.month_3_internship)}</p>
          </div>
          <div class="action-phase" style="border-top-color:#7C3AED;">
            <div class="action-phase-title">Months 4–6 · Market Launch</div>
            <p style="font-size:8pt;">${escapeHtml(ap.months_4_to_6_launch)}</p>
          </div>
        </div>
      </div>

      <div class="section-card" style="margin-bottom:0;">
        <h3>All 7 Verified Earning Channels</h3>
        <div class="earning-grid">
          ${earningChannelsHtml}
        </div>
      </div>
      ${renderFooter({ cleanName, shortSessionId, pageNum: 5 })}
    </section>

    <!-- PAGE 6: MILESTONE, PARENTS ALIGNMENT, CIRCLE CHALLENGE & VIP PASS -->
    <section class="pdf-page" data-page="6">
      ${renderMasthead({ cleanName, cleanCity, shortSessionId, dateLabel, pageBadge: 'Page 6 · VIP Pass & Parents', logoSrc })}
      <div class="page-section-kicker">Part 06 · Household Alignment &amp; Priority Campus Pass</div>
      <h2 class="page-section-heading">First $100/Month Milestone, Parents Brief &amp; VIP Pass</h2>

      <div class="gold-callout">
        <div style="font-size:8.8pt;font-weight:800;color:#B45309;text-transform:uppercase;margin-bottom:3px;">First $100/Month Realistic Milestone</div>
        <p class="${rtlClass}" style="font-weight:600;color:#0F172A;">${escapeHtml(p4.earning_milestone_timeline)}</p>
      </div>

      <div class="parents-box">
        <div style="font-size:9.2pt;font-weight:800;color:#0F172A;">Parents &amp; Family Alignment Summary (Walidain Ke Liye Tasalli)</div>
        <ul>
          <li><strong>Mahfooz &amp; Ba-Izzat Mustaqbil:</strong> ${escapeHtml(cleanName)} ke liye muntakhib track <strong>“${escapeHtml(topCareerTitle)}”</strong> Pakistani aur international market mein aik verified aur respectable digital skill hai.</li>
          <li><strong>Waqt aur Sarmaye Ki Hifazat:</strong> Pehle 2 mahinay practical training aur Month-3 Smart Learning Institute internship ke zariye 45–75 din mein pehli client-ready kamai ka safar shuru hota hai.</li>
          <li><strong>Mukammal Nigrani &amp; Accountability:</strong> ${escapeHtml(sl.primary_deal)} ke sath har haftay ke assignments, mentor review, aur verified certificate shamil hai taake ek din bhi zaya na ho.</li>
        </ul>
      </div>

      <div class="circle-box">
        <div style="font-size:8.8pt;font-weight:800;color:#5B21B6;margin-bottom:3px;">Challenge Your Circle — Apni Team Banayein</div>
        <p style="font-size:8.3pt;color:#1E293B;">Apne 3 se 5 kareebi aur mehnati doston ke sath Smart Vision AI Diagnostic share karein. Jab aap aur aapke dost apni personality aur skill blueprints compare karenge, to aap mil kar apna future freelance team ya digital agency setup shuru kar sakte hain.</p>
      </div>

      <div class="vip-pass-box">
        <div class="vip-pass-seal">48-Hour Priority Counseling &amp; Scholarship Pass · VERIFIED DOSSIER · SV-SLI-2026</div>
        <div class="vip-institute-name">Smart Learning Institute</div>
        <div class="vip-address">${escapeHtml(SMART_LEARNING_CAMPUS_ADDRESS)}</div>
        <p class="vip-note">${escapeHtml(p4.physical_visit_cta || 'Apna yeh verified dossier campus par dikha kar one-on-one roadmap mapping, live demo class, aur scholarship pass activate karein.')}</p>
        <a href="${escapeHtml(
          buildSmartLearningWhatsAppLink(
            `Assalam-o-Alaikum Smart Learning Institute! Mera naam ${cleanName} (${cleanCity}) hai. Main apni Career Blueprint report ke matched track "${
              sl.primary_deal || topCareerTitle
            }" ke liye campus visit / counseling schedule karna chahta/chahti hoon.`
          )
        )}" target="_blank" rel="noopener noreferrer" class="cta-button">Schedule Visit · WhatsApp ${escapeHtml(SMART_LEARNING_WHATSAPP_DISPLAY)}</a>
      </div>
      ${renderFooter({ cleanName, shortSessionId, pageNum: 6 })}
    </section>
  `;

  return { html, dir, safeFileSlug };
}

/**
 * Generates and directly triggers download of the Exact 6-Page Luxury Magazine
 * Career Blueprint PDF with zero clipping and full Stealth Mode sanitization.
 */
export async function downloadCareerBlueprintPdf(
  report: FullCareerDiagnosticReport,
  meta: DirectPdfDownloadMeta
): Promise<void> {
  const logoSrc = await loadPdfBrandLogoDataUrl();
  const { html, dir, safeFileSlug } = buildSixPageMagazineHtml(report, meta, logoSrc);

  const host = document.createElement('div');
  host.style.position = 'fixed';
  host.style.left = '-99999px';
  host.style.top = '0';
  host.style.width = '210mm';
  host.style.backgroundColor = '#FFFFFF';
  host.style.zIndex = '-1';
  host.setAttribute('aria-hidden', 'true');

  const styleEl = document.createElement('style');
  styleEl.setAttribute('data-sv-pdf-style', 'true');
  styleEl.textContent = SIX_PAGE_MAGAZINE_CSS;

  const root = document.createElement('div');
  root.className = 'sv-pdf-export-root';
  root.setAttribute('dir', dir);
  root.innerHTML = html;

  host.appendChild(styleEl);
  host.appendChild(root);
  document.body.appendChild(host);

  try {
    const pdfOptions = {
      margin: 0,
      filename: `Smart-Vision-Career-Blueprint-${safeFileSlug}.pdf`,
      image: { type: 'jpeg', quality: 0.96 },
      enableLinks: true,
      pagebreak: { mode: ['css', 'legacy'] },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        logging: false,
        onclone: (clonedDoc: Document) => {
          // Strip parent Tailwind CSS v4 stylesheets in clonedDoc to avoid oklch() parse errors in html2canvas
          const styleNodes = clonedDoc.querySelectorAll(
            'style:not([data-sv-pdf-style="true"]), link[rel="stylesheet"]'
          );
          styleNodes.forEach((node) => {
            const href = node.getAttribute('href') || '';
            if (!href.includes('fonts.googleapis.com')) {
              node.remove();
            }
          });
          clonedDoc.documentElement.style.background = '#FFFFFF';
          clonedDoc.body.style.background = '#FFFFFF';
        },
      },
      jsPDF: {
        unit: 'mm',
        format: 'a4',
        orientation: 'portrait',
      },
    };

    const worker = html2pdf() as unknown as {
      set: (opts: Record<string, unknown>) => {
        from: (el: HTMLElement) => {
          save: () => Promise<void>;
        };
      };
    };
    await worker.set(pdfOptions).from(root).save();
  } finally {
    if (host.parentNode) {
      host.parentNode.removeChild(host);
    }
  }
}