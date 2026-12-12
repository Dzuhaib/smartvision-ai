const fs=require("fs"),os=require("os"),path=require("path"),{spawnSync}=require("child_process");
const ROOT=path.join(__dirname,"..");
const TMP=fs.mkdtempSync(path.join(os.tmpdir(),"sv-zf-"));
require(path.join(ROOT,"node_modules","esbuild")).buildSync({
  entryPoints:[path.join(ROOT,"src","services","dossierHtmlRenderer.ts")],
  bundle:true,format:"cjs",platform:"node",outfile:path.join(TMP,"r.cjs"),logLevel:"error",
});
const R=require(path.join(TMP,"r.cjs"));
const chrome=["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe","C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"].find(p=>fs.existsSync(p));
if(!chrome) throw new Error("Chrome not found");
function render(html,outName,title){
  const htmlPath=path.join(TMP,title+".html");
  const pdfPath=path.join(TMP,title+".pdf");
  const profileDir=path.join(TMP,"chrome-"+title);
  const printRules='<style>@page { size: A4; margin: 0; } * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }</style>';
  fs.writeFileSync(htmlPath, html.includes("</head>")?html.replace("</head>", printRules+"</head>"):html, "utf8");
  const result=spawnSync(chrome,["--headless=new","--disable-gpu","--no-sandbox",`--user-data-dir=${profileDir}`,"--no-pdf-header-footer",`--print-to-pdf=${pdfPath}`,`file:///${htmlPath.replace(/\\/g,"/")}`],{encoding:"utf8",timeout:120000});
  if(!fs.existsSync(pdfPath)){ console.error(result.stderr||result.stdout); throw new Error("no pdf "+title); }
  const out=path.join(ROOT,outName); fs.copyFileSync(pdfPath,out); console.log("wrote "+out);
}
const faiza=JSON.parse(fs.readFileSync(path.join(ROOT,"reports","backtest_faiza_career_report.json"),"utf8"));
const zu=JSON.parse(fs.readFileSync(path.join(ROOT,"reports","backtest_zuhaib_idea_report.json"),"utf8"));
render(R.buildCareerDossierHtml(faiza.fullReport, faiza.modules, faiza.meta), "Smart Vision Complete Career Dossier - Faiza Noor (Backtest).pdf","faiza");
render(R.buildIdeaDossierHtml(zu.modules, zu.meta), "Smart Vision Complete Idea Validation Dossier - Zuhaib Ahmed (Backtest).pdf","zuhaib");
