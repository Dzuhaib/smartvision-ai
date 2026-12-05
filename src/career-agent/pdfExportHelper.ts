/**
 * Smart Vision Career Agent - Zero-Dependency Browser PDF Print & HTML Download
 * Step 4: Safe client-side utilities for printing and downloading career reports
 * Guarded with typeof window !== 'undefined' for SSR/Node compatibility
 */

import type { FullCareerDiagnosticReport } from './careerAgentTypes';
import { renderCareerReportHtml } from './careerReportHtmlRenderer';

export interface CareerReportExportMeta {
  userName: string;
  city: string;
  sessionId: string;
  generatedAt?: string;
}

function resolveReportHtml(
  reportOrHtml: string | FullCareerDiagnosticReport,
  metaOrTitle?: string | CareerReportExportMeta
): { htmlContent: string; documentTitle: string; fileName: string } {
  if (typeof reportOrHtml === 'string') {
    const label = typeof metaOrTitle === 'string' ? metaOrTitle : 'Smart Vision Career Report';
    const fileLabel =
      typeof metaOrTitle === 'string' && metaOrTitle.endsWith('.html')
        ? metaOrTitle
        : 'Smart-Vision-Career-Blueprint.html';
    return {
      htmlContent: reportOrHtml,
      documentTitle: label,
      fileName: fileLabel,
    };
  }

  const meta: CareerReportExportMeta =
    typeof metaOrTitle === 'object' && metaOrTitle !== null
      ? metaOrTitle
      : { userName: 'Student', city: 'Pakistan', sessionId: 'sv-session' };
  const safeName = (meta.userName || 'Student')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'Student';
  return {
    htmlContent: renderCareerReportHtml(reportOrHtml, meta),
    documentTitle: `Smart Vision Career Blueprint - ${meta.userName}`,
    fileName: `Smart-Vision-Career-Blueprint-${safeName}.html`,
  };
}

/**
 * Opens the browser's native print dialog with the provided HTML content or FullCareerDiagnosticReport.
 * Creates a hidden iframe, writes the HTML, waits for fonts/styles to settle,
 * triggers print(), and cleans up afterward.
 */
export function openCareerReportPrintDialog(
  reportOrHtml: string | FullCareerDiagnosticReport,
  metaOrTitle: string | CareerReportExportMeta = 'Smart Vision Career Report'
): boolean {
  // SSR/Node guard - return false immediately if not in browser
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    const { htmlContent, documentTitle } = resolveReportHtml(reportOrHtml, metaOrTitle);

    // Create hidden iframe
    const iframe = document.createElement('iframe');
    iframe.style.position = 'absolute';
    iframe.style.left = '-9999px';
    iframe.style.top = '-9999px';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = 'none';
    iframe.style.visibility = 'hidden';

    // Add to document
    document.body.appendChild(iframe);

    // Write HTML content to iframe
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) {
      document.body.removeChild(iframe);
      return false;
    }

    iframeDoc.open();
    iframeDoc.write(htmlContent);
    iframeDoc.close();
    if (documentTitle) {
      iframeDoc.title = documentTitle;
    }

    // Wait briefly for fonts/styles to settle, then trigger print
    const printTrigger = function (): void {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // Print dialog may be blocked or fail silently
      } finally {
        window.setTimeout(function (): void {
          try {
            if (iframe.parentNode) {
              document.body.removeChild(iframe);
            }
          } catch {
            // Ignore cleanup errors
          }
        }, 1200);
      }
    };

    window.setTimeout(printTrigger, 320);

    return true;
  } catch {
    return false;
  }
}

/**
 * Triggers a clean file download of the HTML content as a .html file.
 * Provides instant offline backup for mobile users.
 */
export function downloadCareerReportHtmlFile(
  htmlContent: string,
  fileName: string = 'Smart-Vision-Career-Blueprint.html'
): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return false;
  }

  try {
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = fileName;
    anchor.style.display = 'none';

    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    window.setTimeout(function (): void {
      try {
        URL.revokeObjectURL(url);
      } catch {
        // Ignore revoke errors
      }
    }, 1000);

    return true;
  } catch {
    return false;
  }
}

/**
 * Convenience download helper accepting either a FullCareerDiagnosticReport + meta
 * or raw HTML string + filename.
 */
export function downloadCareerReportHtml(
  reportOrHtml: string | FullCareerDiagnosticReport,
  metaOrFileName?: string | CareerReportExportMeta
): boolean {
  const { htmlContent, fileName } = resolveReportHtml(reportOrHtml, metaOrFileName);
  return downloadCareerReportHtmlFile(htmlContent, fileName);
}

// ============================================================================
// SECTION 3: COMBINED UTILITY (Print + Download Fallback)
// ============================================================================

export interface PrintAndDownloadOptions {
  htmlContent: string;
  documentTitle?: string;
  fileName?: string;
  preferPrint?: boolean;
}

export function printOrDownloadCareerReport(options: PrintAndDownloadOptions): {
  printed: boolean;
  downloaded: boolean;
} {
  const {
    htmlContent,
    documentTitle = 'Smart Vision Career Report',
    fileName = 'Smart-Vision-Career-Blueprint.html',
    preferPrint = true,
  } = options;

  if (preferPrint) {
    const printed = openCareerReportPrintDialog(htmlContent, documentTitle);
    if (printed) {
      return { printed: true, downloaded: false };
    }
    const downloaded = downloadCareerReportHtmlFile(htmlContent, fileName);
    return { printed: false, downloaded };
  } else {
    const downloaded = downloadCareerReportHtmlFile(htmlContent, fileName);
    return { printed: false, downloaded };
  }
}