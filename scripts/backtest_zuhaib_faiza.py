"""Backtest: Zuhaib Ahmed (business owner / idea validation) + Faiza (uni student / career).
Generates two report JSONs and prints summary. Run with repo root on sys.path for backend app.
"""
from __future__ import annotations
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from fastapi.testclient import TestClient
from app.main import app

OUT = Path(__file__).resolve().parents[1] / "reports"
OUT.mkdir(parents=True, exist_ok=True)
client = TestClient(app)

# --------------------------- FAIZA (Uni Student, Career) ---------------------------
FAIZA = {"name": "Faiza Noor", "city": "Lahore"}
FAIZA_VOICE = {
    "Q01": "Mera naam Faiza Noor hai, main 20 saal ki hoon aur Lahore mein BS Psychology ki 4th semester student hoon. Mujhe sab se zyada fakhr tab hua jab maine university event ke liye social media campaign khud design ki aur registrations double ho gayin.",
    "Q03": "Agle 5 saal mein main ek skilled digital marketer aur content strategist banna chahti hoon jo ghar se ya hybrid tareeqay se achi halal income kama sake aur apni family support kar sake.",
    "Q08": "Maine Canva aur Instagram ko khud explore karke seekha, YouTube tutorials se basic design aur captions likhna practice ki, aur doston ke pages ke liye free posts bana kar experience liya.",
    "Q12": "Jab main kisi poster, reel idea ya content plan par kaam karti hoon aur log pasand karte hain to waqt ka pata nahi chalta aur mujhe thakan bhi nahi hoti.",
    "Q16": "Semester exams aur family responsibilities ke saath maine university society ka kaam sambhala — timetable banaya, raat ko design complete kiya aur deadline se pehle deliver kiya.",
    "Q20": "Maine university society ke liye 2 event posters aur ek Instagram content calendar banaya, jis se event attendance noticeably barh gayi.",
    "Q27": "Main honestly chahti hoon ke meri koi marketable skill ho jisse main graduation se pehle earning shuru kar sakoon, lekin mujhe clear roadmap aur confidence chahiye; mujhe dar hai ke main time waste na kar doon.",
}
FAIZA_MCQ = {
    "Q02":"C","Q04":"A","Q05":"C","Q06":"B","Q07":"A","Q09":"A","Q10":"D","Q11":"D",
    "Q13":"B","Q14":"A","Q15":"B","Q17":"C","Q18":"A","Q19":"A","Q21":"A","Q22":"B",
    "Q23":"B","Q24":"B","Q25":"A","Q26":"A",
}
FAIZA_RT = {"Q01":9,"Q02":8,"Q03":8,"Q04":13,"Q05":8,"Q06":9,"Q07":7,"Q08":10,"Q09":7,"Q10":8,"Q11":8,"Q12":9,"Q13":9,"Q14":8,"Q15":7,"Q16":11,"Q17":8,"Q18":7,"Q19":7,"Q20":10,"Q21":13,"Q22":8,"Q23":7,"Q24":7,"Q25":14,"Q26":8,"Q27":13}
FAIZA_EXTRA = {
    "Q23":"3-4 focused hours daily (shaam 5 se 9 baje tak, classes ke baad)",
    "Q24":"Laptop available (shared) + smartphone with stable internet",
    "Q25":"Mujhe dar hai ke kahin main ghalat field choose kar loon aur mera waqt aur parents ka paisa waste ho jaye",
}

def faiza_payload(q):
    qid=q["questionId"]; rt=FAIZA_RT.get(qid,8); extra=FAIZA_EXTRA.get(qid)
    if qid in FAIZA_VOICE:
        return {"question_id":qid,"text_response":FAIZA_VOICE[qid],"response_time_seconds":rt}
    opts={o["key"] for o in q.get("options") or []}
    choice=FAIZA_MCQ.get(qid,"A")
    if opts and choice not in opts: choice="A" if "A" in opts else sorted(opts)[0]
    p={"question_id":qid,"selected_option":choice,"response_time_seconds":rt}
    if extra: p["text_response"]=extra
    return p

# create session, answer 27, analyze
created = client.post("/api/career/sessions", json={"user_name":FAIZA["name"],"city":FAIZA["city"],"preferredLanguage":"roman_urdu"})
created.raise_for_status()
faiza_sid = created.json()["session"]["id"]
bank = client.get("/api/career/bank").json()["questions"]
for q in bank:
    r = client.post(f"/api/career/sessions/{faiza_sid}/answers", json=faiza_payload(q))
    r.raise_for_status()
state = client.get(f"/api/career/sessions/{faiza_sid}").json()["session"]
ans = len((state.get("answers") or {}))
if ans != len(bank): raise SystemExit(f"faiza incomplete {ans}/{len(bank)}")
res = client.post(f"/api/career/sessions/{faiza_sid}/analyze", json={"useLlm":False,"use_llm":False})
res.raise_for_status()
career = res.json()
faiza_out = {
    "kind":"career","user":FAIZA["name"],"city":FAIZA["city"],
    "sessionId":"SV-FAIZA-UNI-001","questionsAsked":ans,"totalQuestions":len(bank),"allQuestionsAnswered":True,
    "engine":career.get("engine"),"generatedAt":"2026-12-12T10:00:00+05:00",
    "meta":{"userName":FAIZA["name"],"city":FAIZA["city"],"sessionId":"SV-FAIZA-UNI-001","generatedAt":"2026-12-12T10:00:00+05:00","edition":"ROMAN URDU EDITION"},
    "fullReport": career.get("fullReportRomanUrdu") or career.get("fullReportEnglish") or career.get("fullReport"),
    "modules": (career.get("report") or {}).get("romanUrdu") or (career.get("report") or {}).get("english"),
    "category": (career.get("category") or {}).get("category"), "hardLocks": career.get("hardLocks"),
}
(Path(OUT/"backtest_faiza_career_report.json")).write_text(json.dumps(faiza_out, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"faiza career ok {ans}/{len(bank)} engine={faiza_out['engine']}")

# --------------------------- ZUHAIB (Business Owner, Idea) ---------------------------
ZUHAIB = {"name":"Zuhaib Ahmed","city":"Lahore"}
IDEA = {
    "founderIdentity":"Zuhaib Ahmed, 32, Lahore — chhota electronics/mobile accessories shop owner (5 saal se)",
    "coreBusinessIdea":"Apni existing electronics shop ko online + WhatsApp ordering + local delivery model mein convert karna, aur refurbished/verified accessories ka trusted brand banana",
    "founderExperience":"5 saal retail electronics shop chalayi hai, walk-in customers aur supplier dealing ka experience hai; online selling ka experience nahi",
    "businessKnowledgeDepth":"Practical retail aur margin ka tajurba hai; digital marketing, bookkeeping software aur online ads ka ilm basic nahi",
    "founderStrengths":"Customer dealing, supplier network, product knowledge, local market trust",
    "founderWeaknessesAndGaps":"Digital marketing, content, delivery logistics planning aur online branding nahi aati",
    "businessModelFormat":"A",
    "customerPainPoint":"C",
    "realCustomerValidation":"B",
    "payingMarketProof":"A",
    "competitionIntensity":"B",
    "uniqueCompetitiveEdge":"D",
    "marketIntelligenceLevel":"B",
    "targetMarketScope":"A",
    "initialCapitalBracket":"1 se 3 lakh rupay",
    "existingAssets":"Maujooda dukan/office space, Product ya stock, Maujooda gahak ya social media audience, Laptop, computer ya machinery",
    "teamExecutionModel":"B",
    "financialRunway":"3 se 6 mah",
    "launchReadiness":"B",
    "thirtyDayActionPlan":"Week1: stock list aur WhatsApp catalog; Week2: Facebook/Instagram page aur 20 product posts; Week3: delivery partner set + 10 existing customers ko online order offer; Week4: paid ad test aur daily order tracking",
    "monthlyFixedCostEstimate":"80000",
    "averageSellingPrice":"2500",
    "unitCostEstimate":"1700",
    "dailyOperatingCapacity":"25",
    "customerAcquisitionCostEstimate":"150",
    "targetMonthlyRevenue":"250000",
    "operationalRiskFactors":"Supplier price fluctuation, delivery delays, online competition from big marketplaces",
    "primarySuccessObstacle":"Online trust build karna aur consistent daily orders lana",
    "fundingFlexibility":"B",
    "failurePreparedness":"B",
    "riskManagementLimit":"Agar 4 mah mein monthly sales 1.5 lakh se neeche rahen aur net loss 1 lakh cross kare to model pivot karunga (sirf WhatsApp/repair service par focus) ya band karke stock clear karunga.",
    "adaptabilityScore":"B",
    "founderCommitmentAndPreMortem":"Main isay full-time dunga (shop already hai) aur subah 2 ghante online orders/marketing ko. Fail hone ki sab se bari wajah delivery delays aur online trust ki kami ho sakti hai — is liye verified warranty, COD aur same-day local delivery se hal nikalunga.",
}

created = client.post("/api/idea/sessions", json={"user_ref":"backtest-zuhaib"})
created.raise_for_status()
zu_sid = created.json()["session"]["id"]
ibank = client.get("/api/idea/bank").json()["questions"]
for q in ibank:
    qid=q["id"]
    if qid not in IDEA: raise SystemExit(f"missing {qid}")
    r = client.post(f"/api/idea/sessions/{zu_sid}/answers", json={"question_id":qid,"answer":IDEA[qid]})
    r.raise_for_status()
state = client.get(f"/api/idea/sessions/{zu_sid}").json()["session"]
ans=len(state.get("answers") or {})
if ans!=len(ibank): raise SystemExit(f"zuhaib incomplete {ans}/{len(ibank)}")
res = client.post(f"/api/idea/sessions/{zu_sid}/validate")
res.raise_for_status()
idea=res.json()
imod=idea.get("ideaReport") or {}
verdict=idea.get("verdict") or {}
zu_out={"kind":"idea","user":ZUHAIB["name"],"city":ZUHAIB["city"],"sessionId":zu_sid,"questionsAsked":ans,"totalQuestions":len(ibank),"allQuestionsAnswered":True,
"generatedAt":verdict.get("generated_at"),"verdict":{"score":verdict.get("score"),"status":verdict.get("status"),"engine":verdict.get("engine")},
"meta":{"userName":ZUHAIB["name"],"city":ZUHAIB["city"],"generatedAt":verdict.get("generated_at"),"edition":"ENGLISH EDITION"},
"modules": imod.get("english")}
(Path(OUT/"backtest_zuhaib_idea_report.json")).write_text(json.dumps(zu_out, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"zuhaib idea ok {ans}/{len(ibank)} score={zu_out['verdict']['score']} status={zu_out['verdict']['status']}")
