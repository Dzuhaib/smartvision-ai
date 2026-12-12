// Build dossier-style PDFs for the two backtests:
//   1. Career user  — Hamza Tariq   -> buildCareerDossierHtml
//   2. Business owner — Zainab Humayun -> buildIdeaDossierHtml
// Uses the repo's own dossierHtmlRenderer.ts (compiled with esbuild) and
// prints to PDF with headless Chrome — the same look as the root dossier.
//
// Usage: node scripts/build_backtest_dossiers.cjs
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawnSync } = require("child_process");

const ROOT = path.join(__dirname, "..");
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "sv-backtest-"));

// ----------------------------------------------------- compile the renderer
require(path.join(ROOT, "node_modules", "esbuild")).buildSync({
  entryPoints: [path.join(ROOT, "src", "services", "dossierHtmlRenderer.ts")],
  bundle: true,
  format: "cjs",
  platform: "node",
  outfile: path.join(TMP, "dossierRenderer.cjs"),
  logLevel: "error",
});
const renderer = require(path.join(TMP, "dossierRenderer.cjs"));

// ------------------------------------------------------------------- data
const career = JSON.parse(
  fs.readFileSync(path.join(ROOT, "reports", "backtest_career_report.json"), "utf8")
);
const idea = JSON.parse(
  fs.readFileSync(path.join(ROOT, "reports", "backtest_idea_report.json"), "utf8")
);

if (!career.fullReport || !career.modules) {
  throw new Error("career backtest JSON is missing fullReport/modules");
}
if (!idea.modules) {
  throw new Error("idea backtest JSON is missing modules");
}

const jobs = [
  {
    html: renderer.buildCareerDossierHtml(career.fullReport, career.modules, career.meta),
    outName: "Smart Vision Complete Career Dossier \u2014 Hamza Tariq (Backtest).pdf",
    title: "career",
  },
  {
    html: renderer.buildIdeaDossierHtml(idea.modules, idea.meta),
    outName: "Smart Vision Complete Idea Validation Dossier \u2014 Zainab Humayun (Backtest).pdf",
    title: "idea",
  },
];

// ------------------------------------------------------------- print to PDF
const chromePaths = [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
];
const chrome = chromePaths.find((p) => fs.existsSync(p));
if (!chrome) throw new Error("Chrome not found");

for (const job of jobs) {
  const htmlPath = path.join(TMP, `${job.title}.html`);
  const pdfPath = path.join(TMP, `${job.title}.pdf`);
  const profileDir = path.join(TMP, `chrome-${job.title}`);

  // The renderer returns a full document with DOSSIER_CSS; append print
  // rules so each .dossier-page becomes exactly one A4 page.
  const printRules =
    "<style>@page { size: A4; margin: 0; } *" +
    " { -webkit-print-color-adjust: exact; print-color-adjust: exact; }</style>";
  const html = job.html.includes("</head>")
    ? job.html.replace("</head>", `${printRules}</head>`)
    : job.html;
  fs.writeFileSync(htmlPath, html, "utf8");

  const result = spawnSync(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      `--user-data-dir=${profileDir}`,
      "--no-pdf-header-footer",
      `--print-to-pdf=${pdfPath}`,
      `file:///${htmlPath.replace(/\\/g, "/")}`,
    ],
    { encoding: "utf8", timeout: 120000 }
  );

  if (!fs.existsSync(pdfPath)) {
    console.error(result.stdout || "");
    console.error(result.stderr || "");
    throw new Error(`Chrome did not produce a PDF for ${job.title}`);
  }

  const outPath = path.join(ROOT, job.outName);
  fs.copyFileSync(pdfPath, outPath);
  console.log(`wrote ${outPath}`);
}
