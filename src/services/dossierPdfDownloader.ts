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

function pdfApiBase(): string {
  const raw = (import.meta as any)?.env?.VITE_PDF_API_URL as string | undefined;
  return String(raw || '').replace(/\/$/, '');
}

async function tryServerPdf(payload: Record<string, unknown>): Promise<Blob | null> {
  try {
    const response = await fetch(`${pdfApiBase()}/api/render-dossier-pdf`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!response.ok) return null;
    const blob = await response.blob();
    return blob.size > 0 && /pdf/i.test(blob.type) ? blob : null;
  } catch {
    return null;
  }
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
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
  const filename = `Smart-Vision-Career-Dossier-${safeFileSlug(meta.userName)}.pdf`;
  const serverBlob = await tryServerPdf({ mode: 'career', fullReport, modules, meta });
  if (serverBlob) {
    saveBlob(serverBlob, filename);
    return;
  }
  const html = buildCareerDossierHtml(fullReport, modules, meta);
  await saveDossierPdf(html, filename);
}

export async function downloadIdeaDossierPdf(
  modules: IdeaEightModuleLangContent,
  meta: DossierMeta
): Promise<void> {
  const filename = `Smart-Vision-Idea-Validation-${safeFileSlug(meta.userName)}.pdf`;
  const serverBlob = await tryServerPdf({ mode: 'idea', modules, meta });
  if (serverBlob) {
    saveBlob(serverBlob, filename);
    return;
  }
  const html = buildIdeaDossierHtml(modules, meta);
  await saveDossierPdf(html, filename);
}
