import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';

/** Locate a Chrome/Chromium/Edge executable, honoring CHROME_PATH. */
export function findBrowserExecutable(): string | null {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.PUPPETEER_EXECUTABLE_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ].filter((value): value is string => Boolean(value));
  const found = candidates.find((candidate) => {
    try {
      return fs.existsSync(candidate);
    } catch {
      return false;
    }
  });
  if (found) return found;

  // Fallback: scan common install directories for an executable Chromium.
  const searchDirs = [
    '/usr/bin',
    '/usr/local/bin',
    '/usr/lib/chromium',
    '/usr/lib/chromium-browser',
    '/opt/google/chrome',
    '/snap/bin',
  ];
  for (const dir of searchDirs) {
    try {
      for (const entry of fs.readdirSync(dir)) {
        if (!/chrom/i.test(entry)) continue;
        const full = path.join(dir, entry);
        try {
          fs.accessSync(full, fs.constants.X_OK);
          const stat = fs.statSync(full);
          if (stat.isFile()) return full;
        } catch {
          // not executable
        }
      }
    } catch {
      // directory missing
    }
  }
  return null;
}
/** Print an HTML string to PDF with headless Chrome and return the bytes. */
export function printHtmlToPdf(html: string, timeoutMs = 60000): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const browser = findBrowserExecutable();
    if (!browser) {
      reject(new Error('No Chrome/Chromium/Edge executable found. Set CHROME_PATH.'));
      return;
    }
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sv-pdf-'));
    const htmlPath = path.join(dir, 'dossier.html');
    const pdfPath = path.join(dir, 'dossier.pdf');
    const profileDir = path.join(dir, 'profile');
    fs.writeFileSync(htmlPath, html, 'utf8');
    const child = spawn(
      browser,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        `--user-data-dir=${profileDir}`,
        '--no-pdf-header-footer',
        `--print-to-pdf=${pdfPath}`,
        `file:///${htmlPath.replace(/\\/g, '/')}`,
      ],
      { stdio: 'ignore' }
    );
    const timer = setTimeout(() => {
      try {
        child.kill();
      } catch {
        // already stopped
      }
      reject(new Error('PDF render timed out'));
    }, timeoutMs);
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('exit', () => {
      clearTimeout(timer);
      try {
        if (!fs.existsSync(pdfPath)) {
          reject(new Error('Browser did not produce a PDF'));
          return;
        }
        resolve(fs.readFileSync(pdfPath));
      } catch (error) {
        reject(error instanceof Error ? error : new Error('PDF read failed'));
      } finally {
        try {
          fs.rmSync(dir, { recursive: true, force: true });
        } catch {
          // best effort cleanup
        }
      }
    });
  });
}
