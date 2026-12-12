// Generate a simple validation-report PDF from reports/backtest_qa_results.json
// using jsPDF (available in node_modules). This is a text-based rendering;
// the full dossier-style PDF requires a browser (html2canvas) and could not
// be regenerated in this environment.
const fs = require("fs");
const path = require("path");
const { jsPDF } = require(path.join(__dirname, "..", "node_modules", "jspdf"));

const dataPath = path.join(__dirname, "..", "reports", "backtest_qa_results.json");
const outPath = path.join(__dirname, "..", "reports", "backtest_qa_report.pdf");

const data = JSON.parse(fs.readFileSync(dataPath, "utf8"));

const doc = new jsPDF({ unit: "pt", format: "a4" });
const pageWidth = doc.internal.pageSize.getWidth();
let y = 40;

function line(text, size = 10, bold = false, gap = 0) {
  doc.setFontSize(size);
  doc.setFont(undefined, bold ? "bold" : "normal");
  doc.text(text, 40, y);
  y += size + gap;
  if (y > 780) {
    doc.addPage();
    y = 40;
  }
}

line("Smart Vision AI - Q&A Backtest Validation Report", 16, true);
line(`User: ${data.user} | City: ${data.city}`, 11);
line(`Questions asked: ${data.questions.length}`, 11);
line("");

for (const result of data.results || []) {
  line(`Q: ${result.question}`);
  const answer = (result.answer || "").replace(/\s+/g, " ").slice(0, 220);
  line(`A: ${answer}${answer.length >= 220 ? "..." : ""}`);
  for (const deal of result.deals || []) {
    line(`Deal: ${deal.dealName} (${deal.dealId}) - ${deal.reason}`);
  }
  if ((result.search_result_count || 0) > 0) {
    line(`Web search results: ${result.search_result_count}`);
  }
  line("");
}

doc.save(outPath);
console.log("wrote " + outPath);
