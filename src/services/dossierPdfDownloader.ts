import html2pdf from 'html2pdf.js';
import type {
  CareerEightModuleLangContent,
  IdeaEightModuleLangContent,
} from '../types/intelligenceReport';
import type { FullCareerDiagnosticReport } from '../career-agent/careerAgentTypes';
import {
  DOSSIER_CSS,
  buildCareerDossierHtml,
  buildIdeaDossierHtml,
  type DossierMeta,
} from './dossierHtmlRenderer';

function safeFileSlug(value: string): string {
  return (
    String(value || 'report')
      .trim()
      .replace(/[^a-zA-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 72) || 'report'
  );
}

async function saveDossierPdf(html: string, filename: string): Promise<void> {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const inlineCss = parsed.querySelector('style')?.textContent || DOSSIER_CSS;
  const bodyHtml = parsed.body.innerHTML;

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
  styleEl.textContent = `${inlineCss}\n@page { size: A4; margin: 0; }`;

  const root = document.createElement('div');
  root.className = 'sv-dossier-root';
  root.setAttribute('dir', 'ltr');
  root.innerHTML = bodyHtml;

  host.appendChild(styleEl);
  host.appendChild(root);
  document.body.appendChild(host);

  try {
    const pdfOptions = {
      margin: 0,
      filename,
      image: { type: 'jpeg', quality: 0.97 },
      enableLinks: true,
      pagebreak: {
        mode: ['css', 'legacy'],
        avoid: ['.card', '.trap-card', '.phase', '.deal-card', '.path-card'],
      },
      html2canvas: {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FFFFFF',
        logging: false,
        onclone: (clonedDoc: Document) => {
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

export async function downloadCareerDossierPdf(
  fullReport: FullCareerDiagnosticReport,
  modules: CareerEightModuleLangContent,
  meta: DossierMeta
): Promise<void> {
  const html = buildCareerDossierHtml(fullReport, modules, meta);
  const filename = `Smart-Vision-Career-Dossier-${safeFileSlug(meta.userName)}.pdf`;
  await saveDossierPdf(html, filename);
}

export async function downloadIdeaDossierPdf(
  modules: IdeaEightModuleLangContent,
  meta: DossierMeta
): Promise<void> {
  const html = buildIdeaDossierHtml(modules, meta);
  const filename = `Smart-Vision-Idea-Validation-${safeFileSlug(meta.userName)}.pdf`;
  await saveDossierPdf(html, filename);
}
