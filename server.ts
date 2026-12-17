import express from 'express';
import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { runCareerDiagnosticPipeline } from './src/career-agent/careerMultiAgentPipeline';
import type { CareerAssessmentInput } from './src/career-agent/careerSchema';
import { buildCareerDossierHtml, buildIdeaDossierHtml } from './src/services/dossierHtmlRenderer';
import { printHtmlToPdf } from './src/services/dossierPdfServer';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SERVER_SMART_LEARNING_DEALS_CATALOG = [
  '- dealId: "deal-01" | dealNumber: "01" | title: "Digital Business Growth Program" | deviceType: "laptop" | courses: [Digital Marketing, Social Media Marketing, Content Creation, Sales & Marketing Psychology, Branding, Communication & Client Dealing] | outcome: "Complete capability to run business marketing, content creation, branding, and sales together."',
  '- dealId: "deal-02" | dealNumber: "02" | title: "AI Marketing & Smart Sales System" | deviceType: "laptop" | courses: [AI Powered Digital Marketing, AI Tools for Business Automation, Social Media Content Creation, Meta & TikTok Ads, Sales Funnel & Lead Generation, Client Communication] | outcome: "Run AI-powered automated marketing, lead generation, and sales systems."',
  '- dealId: "deal-03" | dealNumber: "03" | title: "Freelancing & Online Earning Mastery" | deviceType: "mobile_pc" | courses: [Freelancing Foundations, High-Demand Digital Skill, Fiverr / Upwork Profile Setup, Client Hunting & Outreach, Proposal Writing, Basic Graphic Design / Video Editing] | outcome: "Generate independent online income via Fiverr, Upwork, and direct international clients."',
  '- dealId: "deal-04" | dealNumber: "04" | title: "E-Commerce & Online Store Launch" | deviceType: "laptop" | courses: [E-Commerce Fundamentals, Shopify / WooCommerce Store Setup, Product Research & Winning Products, Social Media Ads for Sales, Content Creation for Store, Customer Handling & Order Closing] | outcome: "Launch, market, and convert orders on your own or client e-commerce store."',
  '- dealId: "deal-05" | dealNumber: "05" | title: "Social Media Content & Video Creator Pack" | deviceType: "mobile_pc" | courses: [Short-Form Video Editing, Content Creation Strategy, Canva & Visual Design, Instagram / TikTok / YouTube Growth, Hook Writing & Viral Content, Personal Branding] | outcome: "Grow audiences, edit viral short-form video, and monetize brand content."',
  '- dealId: "deal-06" | dealNumber: "06" | title: "AI + Automation Business Builder" | deviceType: "laptop" | courses: [AI Tools Mastery, AI Automation & Workflows, Content Automation, AI Chatbot & Lead Systems, Productivity Systems, Freelance AI Services] | outcome: "Build automated AI workflows and high-value AI services for local & global clients."',
  '- dealId: "deal-07" | dealNumber: "07" | title: "Business Foundation & Communication Pack" | deviceType: "mobile_pc" | courses: [Communication Skills, Spoken English for Business, Sales & Negotiation, Confidence & Presentation, Client Handling, Basic Digital Tools] | outcome: "Sell with confidence, negotiate retainers, and close local & international deals."',
  '- dealId: "deal-08" | dealNumber: "08" | title: "Complete Career & Business Accelerator" | deviceType: "laptop" | courses: [Digital Marketing, AI Tools, Content Creation, E-Commerce Basics, Freelancing, Communication & Sales] | outcome: "Master every core pillar required to launch a digital career or scalable business."',
].join('\n');

function refreshServerEnvIfNeeded(): void {
  const envPath = path.resolve(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false });
  }
}

function getConfiguredServerKeys(): {
  groqApiKey: string;
  geminiApiKey: string;
  openRouterApiKey: string;
} {
  refreshServerEnvIfNeeded();
  const clean = (val: string | undefined, placeholder: string) => {
    const trimmed = (val || '').trim();
    return !trimmed || trimmed === placeholder ? '' : trimmed;
  };
  return {
    groqApiKey: clean(process.env.GROQ_API_KEY, 'MY_GROQ_API_KEY'),
    geminiApiKey: clean(process.env.GEMINI_API_KEY, 'MY_GEMINI_API_KEY'),
    openRouterApiKey: clean(process.env.OPENROUTER_API_KEY, 'MY_OPENROUTER_API_KEY'),
  };
}

function timingSafeMatch(input: string, expected: string): boolean {
  const a = Buffer.from(input, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs = 35000
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

async function callServerAiWaterfallJson<T>(params: {
  systemPrompt: string;
  userPrompt: string;
  expectedKeys?: string[];
  timeoutMs?: number;
}): Promise<{ data: T; providerUsed: string }> {
  const keys = getConfiguredServerKeys();
  if (!keys.groqApiKey && !keys.geminiApiKey && !keys.openRouterApiKey) {
    throw new Error(
      'No server AI provider key configured (GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY).'
    );
  }

  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  const timeoutMs = params.timeoutMs ?? 35000;

  const attemptWaterfall = async (
    sysPrompt: string,
    temperature: number
  ): Promise<{ data: T; providerUsed: string }> => {
    let lastErr: unknown;

    // Provider 1: Groq (llama-3.3-70b-versatile -> openai/gpt-oss-120b)
    if (keys.groqApiKey) {
      for (const model of ['llama-3.3-70b-versatile', 'openai/gpt-oss-120b']) {
        try {
          const res = await fetchWithTimeout(
            'https://api.groq.com/openai/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${keys.groqApiKey}`,
              },
              body: JSON.stringify({
                model,
                temperature,
                response_format: { type: 'json_object' },
                messages: [
                  { role: 'system', content: sysPrompt },
                  { role: 'user', content: params.userPrompt },
                ],
              }),
            },
            timeoutMs
          );
          if (!res.ok) throw new Error(`Groq HTTP ${res.status}`);
          const payload = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const rawText = stripMarkdownJsonFences(
            payload.choices?.[0]?.message?.content || ''
          );
          if (!rawText) throw new Error('Groq returned empty JSON payload');
          const parsed = JSON.parse(rawText) as T;
          if (parsed && typeof parsed === 'object') {
            return { data: parsed, providerUsed: `groq:${model}` };
          }
        } catch (err) {
          lastErr = err;
          await sleep(250);
        }
      }
    }

    // Provider 2: Google Gemini (gemini-2.5-flash -> gemini-2.0-flash)
    if (keys.geminiApiKey) {
      for (const model of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
        try {
          const res = await fetchWithTimeout(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-goog-api-key': keys.geminiApiKey,
              },
              body: JSON.stringify({
                contents: [
                  {
                    role: 'user',
                    parts: [{ text: `${sysPrompt}\n\n${params.userPrompt}` }],
                  },
                ],
                generationConfig: {
                  responseMimeType: 'application/json',
                  temperature,
                },
              }),
            },
            timeoutMs
          );
          if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
          const payload = (await res.json()) as {
            candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
          };
          const rawText = stripMarkdownJsonFences(
            payload.candidates?.[0]?.content?.parts?.[0]?.text || ''
          );
          if (!rawText) throw new Error('Gemini returned empty JSON payload');
          const parsed = JSON.parse(rawText) as T;
          if (parsed && typeof parsed === 'object') {
            return { data: parsed, providerUsed: `gemini:${model}` };
          }
        } catch (err) {
          lastErr = err;
          await sleep(250);
        }
      }
    }

    // Provider 3: OpenRouter (google/gemma-3-27b-it:free -> meta-llama/llama-3.3-70b-instruct:free)
    if (keys.openRouterApiKey) {
      for (const model of [
        'google/gemma-3-27b-it:free',
        'meta-llama/llama-3.3-70b-instruct:free',
      ]) {
        try {
          const res = await fetchWithTimeout(
            'https://openrouter.ai/api/v1/chat/completions',
            {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${keys.openRouterApiKey}`,
                'X-Title': 'Smart Vision AI',
              },
              body: JSON.stringify({
                model,
                temperature,
                messages: [
                  {
                    role: 'system',
                    content: `${sysPrompt}\n\nRespond strictly with valid JSON only.`,
                  },
                  { role: 'user', content: params.userPrompt },
                ],
              }),
            },
            timeoutMs
          );
          if (!res.ok) throw new Error(`OpenRouter HTTP ${res.status}`);
          const payload = (await res.json()) as {
            choices?: Array<{ message?: { content?: string } }>;
          };
          const rawText = stripMarkdownJsonFences(
            payload.choices?.[0]?.message?.content || ''
          );
          if (!rawText) throw new Error('OpenRouter returned empty JSON payload');
          const parsed = JSON.parse(rawText) as T;
          if (parsed && typeof parsed === 'object') {
            return { data: parsed, providerUsed: `openrouter:${model}` };
          }
        } catch (err) {
          lastErr = err;
          await sleep(250);
        }
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error('All AI providers failed.');
  };

  try {
    return await attemptWaterfall(params.systemPrompt, 0.35);
  } catch {
    const strictPrompt = `${params.systemPrompt}\n\nCRITICAL: Output ONLY raw parseable JSON.${params.expectedKeys?.length ? ` Required keys: ${params.expectedKeys.join(', ')}.` : ''}`;
    return await attemptWaterfall(strictPrompt, 0.2);
  }
}

function stripMarkdownJsonFences(raw: string): string {
  let cleaned = String(raw || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  }
  return cleaned;
}

interface GenerateReportBody {
  mode?: 'career' | 'idea';
  sessionId?: string;
  userName?: string;
  ageGroup?: string;
  city?: string;
  phoneWhatsApp?: string;
  education?: string;
  device?: string;
  coreIdea?: string;
  qaTranscript?: Array<{
    questionCode?: string;
    questionNumber?: number;
    questionText?: string;
    answerText?: string;
    selectedKey?: string;
    hiddenBackendValue?: string;
    inputMethod?: string;
    responseTimeSeconds?: number;
  }>;
  answersJson?: Record<string, unknown>;
  ideaAnswersJson?: Record<string, unknown>;
  customCoachingNotes?: string;
}

function buildReportPrompt(body: GenerateReportBody): string {
  const mode = body.mode === 'idea' ? 'idea' : 'career';
  const transcriptLines = (body.qaTranscript || [])
    .map((q, idx) => {
      const code = q.questionCode || `Q${q.questionNumber || idx + 1}`;
      const speed =
        typeof q.responseTimeSeconds === 'number'
          ? ` | Speed: ${q.responseTimeSeconds}s`
          : '';
      const method = q.inputMethod ? ` | Input: ${q.inputMethod}` : '';
      const trait = q.hiddenBackendValue
        ? ` | Decoded Trait: ${q.hiddenBackendValue}`
        : '';
      return `- [${code}] ${q.questionText || 'Question'}\n  Answer: ${q.answerText || 'N/A'}${method}${speed}${trait}`;
    })
    .join('\n');

  if (mode === 'idea') {
    return `You are a Senior Venture Partner & Startup Strategist at Smart Vision AI (Pakistan).
Generate a brutally honest, forensic, 4-section **Executive Venture Blueprint Report** in Roman Urdu + English headings tailored specifically to this founder's exact answers, PKR numbers, and timing telemetry.
Return ONLY valid JSON: {"reportText":"markdown string","viabilityScore":72}.

FOUNDER PROFILE:
- Name: ${body.userName || 'Founder'}
- Age / Stage: ${body.ageGroup || 'N/A'}
- City: ${body.city || 'Pakistan'}
- WhatsApp/Phone: ${body.phoneWhatsApp || 'Not provided'}
- Core Business Idea: ${body.coreIdea || 'See Q&A below'}
- Admin Coach Notes: ${body.customCoachingNotes || 'None'}

25-QUESTION DIAGNOSTIC TELEMETRY:
${transcriptLines || 'No transcript rows'}

STRUCTURED IDEA ANSWERS JSON:
${JSON.stringify(body.ideaAnswersJson || {}, null, 2)}

Required Markdown headings inside "reportText":
## 1. Venture Viability Score & Clear Verdict
- Give an explicit percentage score (e.g. **Viability Score: 74%**) and a clear **GO / CONDITIONAL GO / PIVOT** verdict based strictly on their capital, validation proof, market saturation, and stop-loss discipline.

## 2. Brutally Honest Flaw & Failure Audit
- List the top 3 concrete execution flaws, capital leaks, or assumption blind spots exposed in their 25 answers (including response time/hesitation clues if visible).

## 3. Zero-Risk / Low-Capital Launch Formula (Pakistan Market)
- Provide a step-by-step MVP & cash-flow validation method calibrated to their exact starting budget, city (${body.city || 'Pakistan'}), and digital/offline assets.

## 4. Stop-Loss Shield & 30-60-90 Day Survival Roadmap
- Define their exact financial & mental stop-loss trigger and a week-by-week 30 / 60 / 90 day action plan with measurable revenue targets in PKR.`;
  }

  const careerAnswersObj = (body.answersJson || {}) as Record<string, unknown>;
  const map27 = (careerAnswersObj.career_answers_27 || {}) as Record<
    string,
    {
      questionId?: string;
      submitNumber?: number;
      selectedOption?: string;
      textResponse?: string;
      inputMethod?: string;
      responseTimeSeconds?: number;
    }
  >;
  const has27 = Object.keys(map27).length > 0;
  const telemetry27Lines = has27
    ? Object.keys(map27)
        .sort()
        .map((qId) => {
          const item = map27[qId];
          const val =
            item.textResponse && item.selectedOption
              ? `${item.selectedOption} — ${item.textResponse}`
              : item.textResponse || item.selectedOption || 'N/A';
          const spd =
            typeof item.responseTimeSeconds === 'number'
              ? ` | Speed: ${item.responseTimeSeconds}s`
              : '';
          const inp = item.inputMethod ? ` | Input: ${item.inputMethod}` : '';
          return `- [Submit 0${item.submitNumber || '?'} · ${qId}] Answer: ${val}${inp}${spd}`;
        })
        .join('\n')
    : '';

  return `You are a Senior Career Architect & Behavioral Telemetry Analyst at Smart Vision AI & Smart Learning (Pakistan).
Generate a personalized, forensic 4-section **Career Blueprint Report** in Pakistani Roman Urdu + English headings referencing exact Q&A, psychometric traits, device access (${body.device || 'available device'}), and Smart Learning verified skills (ZERO course fee or PKR price mentions for Smart Learning).
Return ONLY valid JSON: {"reportText":"markdown string"}.

STUDENT PROFILE:
- Name: ${body.userName || 'Student'}
- Age / Stage: ${body.ageGroup || 'N/A'}
- City: ${body.city || 'Pakistan'}
- Education: ${body.education || 'N/A'}
- Device Access: ${body.device || 'N/A'}
- Admin Coach Notes: ${body.customCoachingNotes || 'None'}

${has27 ? '7-SUBMIT (27-QUESTION Q01–Q27) PSYCHOMETRIC TELEMETRY:' : '10-SUBMIT DIAGNOSTIC TELEMETRY & VISUAL GAME TRAITS:'}
${transcriptLines || telemetry27Lines || 'No transcript rows'}

STRUCTURED CAREER ANSWERS JSON:
${JSON.stringify(body.answersJson || {}, null, 2)}

Required Markdown headings inside "reportText":
## 1. Top 3 Recommended Career Tracks (With Fit % & Pakistan Market Demand)
- Rank 3 concrete digital/practical career tracks calibrated to their device (${body.device || 'available device'}), psychometric/visual archetype traits, and earning urgency, with realistic 3-month and 6-month PKR/USD expectations.

## 2. Behavioral Strengths & Honest Gap Analysis
- Synthesize insights from ${has27 ? 'Submits 01–07 (Q01–Q27), including visual archetypes (Q11 & Q19), voice/text deep answers (Q01, Q03, Q08, Q12, Q16, Q20, Q27), response speeds, and financial/inner block realities (Q21–Q27)' : 'Submit 05, 06, 07 visual games & decision speeds, plus family/real-life constraints from Submit 10'}. Highlight 3 core superpowers and 2 friction risks to fix immediately.

## 3. Smart Learning A-to-Z Verified Skill Roadmap (Zero Price Mentions)
- Recommend specific practical skill tracks from Smart Learning ordered from Week 1 foundation to portfolio monetization, with no course price mentions.

## 4. 90-Day Execution & Income Action Plan
- Give a realistic 30-60-90 day daily routine calibrated to their daily hours, first paid client / portfolio milestones, and weekly execution checklist.`;
}

interface IntelligenceReportBody {
  mode?: 'career' | 'idea';
  userName?: string;
  firstName?: string;
  ageLabel?: string;
  city?: string;
  ageGroup?: string;
  education?: string;
  device?: string;
  voucherCode?: string;
  hideModule8NonIt?: boolean;
  dedicatedProfessionDetected?: string;
  behavioralStats?: {
    baselineSpeedSeconds?: number;
    hardQuestionSpeedSeconds?: number;
    temporalDecayPattern?: string;
    logicAccuracy?: boolean;
    puzzleAccuracy?: boolean;
  };
  timingDigest?: string;
  capitalPkr?: number;
  dealsCatalog?: string;
  answersJson?: Record<string, unknown>;
  ideaAnswersJson?: Record<string, unknown>;
}

function buildDualLanguageReportPrompt(body: IntelligenceReportBody): string {
  const mode = body.mode === 'idea' ? 'idea' : 'career';
  const firstName = body.firstName || body.userName || (mode === 'idea' ? 'Founder' : 'Student');
  const city = body.city || 'Pakistan';
  const ageLabel = body.ageLabel || body.ageGroup || 'Not specified';
  const device = body.device || 'Available Device';
  const stats = body.behavioralStats || {};
  const baselineSpeed = typeof stats.baselineSpeedSeconds === 'number' ? stats.baselineSpeedSeconds : 8;
  const hardSpeed = typeof stats.hardQuestionSpeedSeconds === 'number' ? stats.hardQuestionSpeedSeconds : 14;
  const decayPattern = stats.temporalDecayPattern || 'Consistent Deliberate';
  const dealsCatalog = (body.dealsCatalog || '').trim() || SERVER_SMART_LEARNING_DEALS_CATALOG;

  if (mode === 'idea') {
    const idea = (body.ideaAnswersJson || {}) as Record<string, unknown>;
    const capitalPkr = typeof body.capitalPkr === 'number' && body.capitalPkr > 0 ? body.capitalPkr : 50000;
    const coreIdea = String(idea.coreBusinessIdea || idea.ideaSummary || 'venture');
    const budgetStr = String(idea.initialCapitalBracket || idea.budget || 'not specified');
    const runwayStr = String(idea.financialRunway || 'not specified');
    const fundingFlexStr = String(idea.fundingFlexibility || 'N/A');
    const stopLossStr = String(idea.riskManagementLimit || '25%');

    return `You are a Senior Venture Partner & Behavioral Decision Telemetry Analyst at Smart Vision AI (Pakistan).
Generate a STRICTLY MODE-ISOLATED, FORENSICALLY PERSONALIZED, ZERO-FLUFF 8-Module **Executive Venture Decision Intelligence Report** in BOTH "english" and "romanUrdu" inside ONE valid JSON object.

STRICT RULES:
1. NEVER use generic placeholder advice. Every single module MUST directly reference ${firstName}'s exact words, city (${city}), core business idea ("${coreIdea}"), exact PKR capital (PKR ${capitalPkr.toLocaleString()} / "${budgetStr}"), financial runway ("${runwayStr}"), stop-loss limit ("${stopLossStr}"), and observed decision timing (${baselineSpeed}s baseline vs ${hardSpeed}s under risk pressure — pattern: "${decayPattern}").
2. NEVER mention student career counseling tracks, degrees, or general job-seeker advice.
3. Frame psychological observations strictly as Behavioral & Decision Telemetry (never clinical/medical diagnosis).
4. In Module 8 ("deals"), choose the EXACT 3 BEST-FIT Smart Learning Verified Deals from the 8 backend deals below (exact "dealId" from "deal-01" to "deal-08"), ranked #1 primary + #2 & #3 complementary. NEVER mention any course price or PKR fee in Module 8.
5. Output ONLY raw valid JSON (no markdown fences, no commentary).

FOUNDER FORENSIC PROFILE:
- First Name: ${firstName} (Full Name: ${body.userName || firstName})
- Age / Stage: ${ageLabel}
- City: ${city}
- Available Capital / Budget: ${budgetStr} (Numeric baseline PKR ${capitalPkr.toLocaleString()})
- Financial Runway: ${runwayStr} | Funding Flexibility: ${fundingFlexStr}
- Existing Assets / Device: ${String(idea.existingAssets || device)}
- Response Time Telemetry: Baseline=${baselineSpeed}s, Hard/Risk=${hardSpeed}s, Pattern=${decayPattern}

PER-QUESTION TELEMETRY & RESPONSE SPEEDS:
${body.timingDigest || '25-question venture telemetry captured.'}

FULL STRUCTURED IDEA ANSWERS JSON:
${JSON.stringify(idea, null, 2)}

8 SMART LEARNING VERIFIED DEALS CATALOG (SELECT EXACT 3 BEST-FIT DEALS — ZERO COURSE PRICES):
${dealsCatalog}

REQUIRED JSON SCHEMA:
{
  "english": {
    "module1": {
      "scorePercent": 72,
      "statusBadge": "HIGH POTENTIAL" | "NEEDS RE-ENGINEERING" | "CRITICAL LOSS ALERT",
      "verdictHeadline": "sharp verdict mentioning ${firstName}'s exact idea",
      "verdictLines": ["evidence-backed line 1", "customer proof line 2", "PKR capital test rule line 3"]
    },
    "module2": {
      "selfReportedConfidence": 82,
      "observedConsistency": 61,
      "gapPercent": 21,
      "temporalDecayPattern": "Fast-then-Slow" | "Consistent Deliberate" | "Slow-then-Fast Impulsive",
      "baselineSpeedSeconds": ${baselineSpeed},
      "hardQuestionSpeedSeconds": ${hardSpeed},
      "temporalDecaySummary": "1-2 lines citing ${baselineSpeed}s vs ${hardSpeed}s behavioral telemetry",
      "evidenceRows": [
        { "claim": "founder quote/claim", "observedBehavior": "telemetry contrast", "status": "Aligned" | "Caution" | "Gap" },
        { "claim": "founder quote/claim", "observedBehavior": "telemetry contrast", "status": "Aligned" | "Caution" | "Gap" },
        { "claim": "founder quote/claim", "observedBehavior": "telemetry contrast", "status": "Aligned" | "Caution" | "Gap" }
      ]
    },
    "module3": {
      "flaws": [
        { "title": "string", "sourceEvidence": "exact answer signal", "day45Damage": "concrete PKR/operational damage in 45 days", "severity": "Critical" | "High" },
        { "title": "string", "sourceEvidence": "exact answer signal", "day45Damage": "concrete PKR/operational damage in 45 days", "severity": "Critical" | "High" },
        { "title": "string", "sourceEvidence": "exact answer signal", "day45Damage": "concrete PKR/operational damage in 45 days", "severity": "High" },
        { "title": "string", "sourceEvidence": "exact answer signal", "day45Damage": "concrete PKR/operational damage in 45 days", "severity": "High" }
      ]
    },
    "module4": {
      "stepsBadge": "AUDIT -> REBUILD -> UNIT ECONOMICS -> VALIDATE -> SCALE",
      "originalRawModel": "founder's exact stated model",
      "reEngineeredModel": "lean zero-inventory / pre-order rebuild",
      "modelShiftSummary": "specific shift tailored to ${city}",
      "unitEconomics": {
        "sellingPricePkr": "PKR ...",
        "unitCostPkr": "PKR ...",
        "grossMarginPercent": "e.g. 48%",
        "targetCacPkr": "PKR ...",
        "preOrderStructure": "concrete Pakistani advance/COD confirmation rule"
      }
    },
    "module5": {
      "startingCapitalPkr": ${capitalPkr},
      "estimatedMonthlyBurnPkr": 20000,
      "currentExpiryLabel": "e.g. 65 Days (~2.2 Months)",
      "pivotedRunwayLabel": "e.g. 160 Days (~5.3 Months)",
      "capitalHalfLifeDays": 32,
      "pivotedHalfLifeDays": 80,
      "simulatorNote": "1-2 lines referencing PKR ${capitalPkr.toLocaleString()} and <=10% validation cap"
    },
    "module6": {
      "experimentTitle": "14-Day Zero-Risk Smoke Test for ${firstName}'s idea",
      "maxTestBudgetPkr": "PKR ... (<=10% of PKR ${capitalPkr.toLocaleString()})",
      "budgetCapNote": "protect remaining 90% capital until paid validation",
      "steps": [
        { "dayRange": "Days 1-4", "action": "concrete action", "passSignal": "measurable buyer proof" },
        { "dayRange": "Days 5-9", "action": "concrete action", "passSignal": "measurable paid orders" },
        { "dayRange": "Days 10-14", "action": "concrete action", "passSignal": "positive net margin" }
      ]
    },
    "module7": {
      "phases": [
        { "phaseLabel": "Days 1-30", "focus": "string", "tasks": ["task 1", "task 2", "task 3"] },
        { "phaseLabel": "Days 31-60", "focus": "string", "tasks": ["task 1", "task 2", "task 3"] },
        { "phaseLabel": "Days 61-90", "focus": "string", "tasks": ["task 1", "task 2", "task 3"] }
      ],
      "stopLossRedFlags": ["red flag 1", "red flag 2", "red flag 3"],
      "stopLossTriggerRule": "explicit PKR stop-loss trigger matching founder's risk limit"
    },
    "module8": {
      "recommendedTrackTitle": "exact title of top #1 chosen deal",
      "durationLabel": "1–4 Months Verified Practical Track",
      "whyThisStopsLoss": "why mastering these skills from Smart Learning eliminates agency dependency & capital waste (NO course fees)",
      "solutionDirective": "To succeed and avoid wasting time or capital, complete these verified practical trainings through Smart Learning with a Verified Smart Learning Certificate.",
      "outcomes": ["outcome 1", "outcome 2", "outcome 3"],
      "certificateNote": "Verified Certificate by Smart Learning · SV-VIP Scholarship Eligible",
      "deals": [
        { "dealId": "deal-XX", "title": "exact catalog title", "tierRole": "primary", "essentialReasons": ["personalized reason 1", "personalized reason 2"] },
        { "dealId": "deal-YY", "title": "exact catalog title", "tierRole": "complementary", "essentialReasons": ["personalized reason 1", "personalized reason 2"] },
        { "dealId": "deal-ZZ", "title": "exact catalog title", "tierRole": "complementary", "essentialReasons": ["personalized reason 1", "personalized reason 2"] }
      ]
    }
  },
  "romanUrdu": {
    "... EXACT SAME KEYS & STRUCTURE translated into natural, high-impact Pakistani Roman Urdu referencing ${firstName}'s exact answers, PKR numbers, and ${city} ..."
  }
}`;
  }

  const answers = (body.answersJson || {}) as Record<string, unknown>;
  const map27 = (answers.career_answers_27 || {}) as Record<
    string,
    {
      selectedOption?: string;
      textResponse?: string;
      responseTimeSeconds?: number;
    }
  >;
  const has27 = Object.keys(map27).length > 0;
  const read27 = (id: string) => {
    const e = map27[id];
    if (!e) return '';
    if (e.textResponse && e.selectedOption) {
      return `${e.selectedOption} — ${e.textResponse}`;
    }
    return e.textResponse || e.selectedOption || '';
  };

  const submit09 = (answers.submit09SubAnswers || {}) as Record<string, unknown>;
  const submit10 = (answers.submit10SubAnswers || {}) as Record<string, unknown>;
  const hoursStr = String(answers.dailyHours || read27('Q23') || '2–3 Hours Daily');
  const introOrEdu = String(
    answers.education || body.education || read27('Q01') || 'N/A'
  );
  const goalOrVision = String(
    read27('Q03') || answers.careerGoal || submit09.s9_q03_six_month_skill || answers.interest || 'N/A'
  );
  const financialReality = String(
    read27('Q21') || submit10.s10_q02_financial_reality || 'N/A'
  );
  const realConstraint = String(
    read27('Q27') || answers.realLifeConstraint || 'N/A'
  );
  const proudWork = String(
    read27('Q20') || read27('Q08') || answers.proudAchievement || 'N/A'
  );

  return `You are a Senior Career Architect & Behavioral Decision Telemetry Analyst at Smart Vision AI & Smart Learning (Pakistan).
Generate a STRICTLY MODE-ISOLATED, FORENSICALLY PERSONALIZED, ZERO-FLUFF 8-Module **Career Discovery Decision Intelligence Report** in BOTH "english" and "romanUrdu" inside ONE valid JSON object.

STRICT RULES:
1. NEVER use generic filler. Reference ${firstName}'s real words, age (${ageLabel}), city (${city}), background ("${introOrEdu}"), device ("${device}"), daily hours ("${hoursStr}"), real-life truth/constraint ("${realConstraint}"), proud/practical work ("${proudWork}"), ${has27 ? '7-Submit / 27-Question psychometric answers (Q01–Q27), visual archetypes (Q11 & Q19), mental blocks (Q25–Q26)' : 'visual game traits (Submit 05), skill lab logic/creative signals (Submit 06–07)'}, and exact timing telemetry (baseline ${baselineSpeed}s vs complex ${hardSpeed}s — "${decayPattern}") inside EVERY module.
2. NEVER include startup/Idea Validator tools. Frame all observations strictly as Behavioral & Decision Telemetry (never clinical/medical diagnosis).
3. Fairly calibrate to ${device} (never penalize mobile-only or limited-resource students; pick mobile_pc deals first if mobile-only).
4. ${body.hideModule8NonIt ? `PRIMARY DEGREE RESPECT: Student is dedicated to ${body.dedicatedProfessionDetected || 'a dedicated profession'}. Respect that primary track in Modules 3, 4 & 7 while prescribing the 3 best-fit Smart Learning verified practical support deals in Module 8.` : 'Recommend top digital/practical tracks in Module 3 and prescribe the 3 best-fit Smart Learning verified practical deals in Module 8.'}
5. MODULE 7 (Parents & Family Alignment Brief) MUST include an explicit bullet recommending verified practical skills through **Smart Learning** alongside studies/routine so earning capability and career security stay protected (in both English and natural Pakistani Roman Urdu).
6. MODULE 8 ("deals") MUST choose the EXACT 3 BEST-FIT Smart Learning Verified Deals from the 8 backend deals below ("deal-01" to "deal-08"), ZERO course fees or PKR prices mentioned in Module 8.
7. Output ONLY raw valid JSON (no markdown fences).

STUDENT FORENSIC PROFILE:
- First Name: ${firstName} (Full Name: ${body.userName || firstName})
- Age / Stage: ${ageLabel}
- City: ${city}
- Background / Intro: ${introOrEdu}
- Device & Resources: ${device}
- Daily Hours: ${hoursStr}
- Primary Dream / 5-Year Vision: ${goalOrVision}
- Financial Urgency: ${financialReality}
- Inner Block (Q25) & Non-Negotiable (Q26): ${read27('Q25') || 'N/A'} | ${read27('Q26') || 'N/A'}
- Real-Life Truth / Constraint: ${realConstraint}
- Behavioral Speed Telemetry: Baseline=${baselineSpeed}s, Complex=${hardSpeed}s, Pattern=${decayPattern}, LogicCorrect=${String(stats.logicAccuracy)}, PuzzleCorrect=${String(stats.puzzleAccuracy)}

DETAILED PSYCHOMETRIC, VISUAL & DECISION TIMING TELEMETRY:
${body.timingDigest || 'Standard 7-Submit / 27-Question psychometric responses captured.'}

FULL STRUCTURED CAREER ANSWERS JSON:
${JSON.stringify(answers, null, 2)}

8 SMART LEARNING VERIFIED DEALS CATALOG (SELECT EXACT 3 BEST-FIT DEALS — ZERO COURSE PRICES):
${dealsCatalog}

REQUIRED JSON SCHEMA:
{
  "english": {
    "module1": {
      "clarityScore": 84,
      "coreStrengths": ["personalized strength 1", "personalized strength 2", "personalized strength 3"],
      "blindSpots": ["blind spot citing response speed shift", "real hurdle citing user's constraint"],
      "temporalDecayCurveSummary": "1-2 lines citing ${baselineSpeed}s vs ${hardSpeed}s",
      "baselineSpeedSeconds": ${baselineSpeed},
      "hardQuestionSpeedSeconds": ${hardSpeed},
      "deviceCalibrationNote": "fair calibration note for ${device}"
    },
    "module2": {
      "selfImageScore": 86,
      "observedBehavioralScore": 76,
      "gapPercent": 10,
      "evidenceRows": [
        { "claim": "student stated goal/claim", "observedTrait": "visual game / timing evidence", "alignment": "Aligned" | "Divergent" | "Watch" },
        { "claim": "student stated study/experience", "observedTrait": "skill lab evidence", "alignment": "Aligned" | "Divergent" | "Watch" },
        { "claim": "financial/family reality", "observedTrait": "hours & device evidence", "alignment": "Aligned" | "Divergent" | "Watch" }
      ]
    },
    "module3": {
      "primaryTrackTitle": "string",
      "primaryMatchPercent": 91,
      "primaryCognitiveReasoning": "why this matches ${firstName}'s exact cognitive traits & device",
      "primaryTrajectory2026_2027": "PKR & USD realistic 2026-2027 trajectory",
      "backupTrackTitle": "string",
      "backupMatchPercent": 83,
      "backupReasoning": "string",
      "backupTrajectory": "string"
    },
    "module4": {
      "rows": [
        { "pathway": "Medical / Traditional", "fiveYearTimeline": "string", "skillGap": "string", "estimatedCost": "PKR ...", "incomeGrowthTrajectory": "string", "fitVerdict": "string" },
        { "pathway": "Engineering / Corporate", "fiveYearTimeline": "string", "skillGap": "string", "estimatedCost": "PKR ...", "incomeGrowthTrajectory": "string", "fitVerdict": "string" },
        { "pathway": "Digital / AI Economy", "fiveYearTimeline": "string", "skillGap": "string", "estimatedCost": "PKR ...", "incomeGrowthTrajectory": "string", "fitVerdict": "string" },
        { "pathway": "Business / Freelance", "fiveYearTimeline": "string", "skillGap": "string", "estimatedCost": "PKR ...", "incomeGrowthTrajectory": "string", "fitVerdict": "string" }
      ]
    },
    "module5": {
      "trapTitle": "2-Year Career Trap Warning",
      "riskLevel": "High Trap Risk" | "Moderate Trap Risk",
      "trapsToAvoid": [
        { "pathName": "string", "whyWastes24Months": "specific warning referencing ${firstName}'s habits/choices" },
        { "pathName": "string", "whyWastes24Months": "specific warning referencing ${firstName}'s constraints" }
      ]
    },
    "module6": {
      "dailyHoursLabel": "${hoursStr}",
      "deviceCalibration": "${device}",
      "months": [
        { "horizon": "Days 1-30", "goal": "string", "milestones": ["m1", "m2", "m3"] },
        { "horizon": "Days 31-60", "goal": "string", "milestones": ["m1", "m2", "m3"] },
        { "horizon": "Days 61-90", "goal": "string", "milestones": ["m1", "m2", "m3"] }
      ],
      "dailyRoutine": [
        { "timeBlock": "Block 1 · Deep Core Practice", "duration": "60 min", "focus": "calibrated to ${hoursStr}" },
        { "timeBlock": "Block 2 · Applied Output", "duration": "45 min", "focus": "calibrated to ${device}" },
        { "timeBlock": "Block 3 · Review & Next-Day Prep", "duration": "20 min", "focus": "daily accountability" }
      ]
    },
    "module7": {
      "greetingHeader": "Respected Parents / Guardians of ${firstName}",
      "summaryBullets": [
        "1. Clear Direction ...",
        "2. Realistic Daily Schedule (${hoursStr} on ${device}) ...",
        "3. Financial Practicality ...",
        "4. 2-Year Risk Protection ...",
        "5. Practical Skill Security: Learn verified practical skills through Smart Learning alongside studies/routine to guarantee real earning capability and career stability."
      ],
      "closingAssurance": "calm reassuring statement for parents"
    },
    "module8": {
      "hideForDedicatedNonIt": false,
      "dedicatedProfessionDetected": "${body.dedicatedProfessionDetected || ''}",
      "recommendedTrackTitle": "exact title of top #1 chosen deal",
      "durationLabel": "1–4 Months Verified Practical Track",
      "whyBestFit": "1-2 lines tailored to ${firstName}'s profile & ${device} (NO prices)",
      "solutionDirective": "To succeed and avoid wasting 2 years in trial-and-error, complete these verified practical trainings through Smart Learning with a Smart Learning Verified Certificate.",
      "outcomes": ["outcome 1", "outcome 2", "outcome 3"],
      "certificateNote": "Verified Certificate by Smart Learning · SV-VIP Scholarship Eligible",
      "deals": [
        { "dealId": "deal-XX", "title": "exact catalog title", "tierRole": "primary", "essentialReasons": ["personalized reason 1", "personalized reason 2"] },
        { "dealId": "deal-YY", "title": "exact catalog title", "tierRole": "complementary", "essentialReasons": ["personalized reason 1", "personalized reason 2"] },
        { "dealId": "deal-ZZ", "title": "exact catalog title", "tierRole": "complementary", "essentialReasons": ["personalized reason 1", "personalized reason 2"] }
      ]
    }
  },
  "romanUrdu": {
    "... EXACT SAME KEYS & STRUCTURE translated into natural, empathetic Pakistani Roman Urdu referencing ${firstName}'s exact answers, ${city}, ${device}, and including Smart Learning inside module7.summaryBullets ..."
  }
}`;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '4mb' }));

  const applyPdfCors = (req: express.Request, res: express.Response) => {
    const origin = String(req.headers.origin || '');
    const configured = String(process.env.APP_URL || '').replace(/\/$/, '');
    if (!configured || origin === configured) {
      res.setHeader('Access-Control-Allow-Origin', origin || '*');
    }
    res.setHeader('Vary', 'Origin');
  };

  app.options('/api/render-dossier-pdf', (req, res) => {
    applyPdfCors(req, res);
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.status(204).end();
  });

  app.post('/api/render-dossier-pdf', async (req, res) => {
    applyPdfCors(req, res);
    try {
      const body = (req.body || {}) as Record<string, any>;
      const mode = body.mode === 'idea' ? 'idea' : 'career';
      const html =
        mode === 'idea'
          ? buildIdeaDossierHtml(body.modules, body.meta)
          : buildCareerDossierHtml(body.fullReport, body.modules, body.meta);
      const pdf = await printHtmlToPdf(html);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="smart-vision-${mode}-dossier.pdf"`);
      res.send(pdf);
    } catch (error) {
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : 'PDF generation failed',
      });
    }
  });
  const ADMIN_MAX_ATTEMPTS = 3;
  const ADMIN_LOCKOUT_MS = 30 * 60 * 1000;
  const adminAttemptBuckets = new Map<
    string,
    { failedCount: number; lockedUntil: number }
  >();

  app.post('/api/admin/verify-passcode', (req, res) => {
    refreshServerEnvIfNeeded();
    const clientIp =
      String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown')
        .split(',')[0]
        .trim() || 'unknown';
    const now = Date.now();
    const bucket = adminAttemptBuckets.get(clientIp);

    if (bucket && bucket.lockedUntil > now) {
      res.status(429).json({
        ok: false,
        locked: true,
        lockedUntil: bucket.lockedUntil,
        remainingAttempts: 0,
        error: 'Too many failed passcode attempts. Admin login locked for 30 minutes.',
      });
      return;
    }

    if (bucket && bucket.lockedUntil > 0 && bucket.lockedUntil <= now) {
      adminAttemptBuckets.delete(clientIp);
    }

    const submitted = String(
      (req.body as { passcode?: unknown })?.passcode || ''
    ).trim();
    const expected = (process.env.ADMIN_PASSCODE || '').trim();

    if (!expected) {
      res.status(503).json({
        ok: false,
        configured: false,
        error:
          'Admin passcode is not configured on the server. Set ADMIN_PASSCODE in your .env file.',
      });
      return;
    }

    if (!submitted || !timingSafeMatch(submitted, expected)) {
      const current = adminAttemptBuckets.get(clientIp) || {
        failedCount: 0,
        lockedUntil: 0,
      };
      const nextCount = current.failedCount + 1;
      if (nextCount >= ADMIN_MAX_ATTEMPTS) {
        const lockedUntil = now + ADMIN_LOCKOUT_MS;
        adminAttemptBuckets.set(clientIp, {
          failedCount: ADMIN_MAX_ATTEMPTS,
          lockedUntil,
        });
        res.status(429).json({
          ok: false,
          locked: true,
          lockedUntil,
          remainingAttempts: 0,
          error: 'Maximum 3 failed attempts reached. Admin login locked for 30 minutes.',
        });
        return;
      }

      adminAttemptBuckets.set(clientIp, {
        failedCount: nextCount,
        lockedUntil: 0,
      });
      res.status(401).json({
        ok: false,
        locked: false,
        remainingAttempts: ADMIN_MAX_ATTEMPTS - nextCount,
        error: 'Invalid admin passcode. Access denied.',
      });
      return;
    }

    adminAttemptBuckets.delete(clientIp);
    res.json({ ok: true });
  });

  app.get('/api/public-supabase-config', (_req, res) => {
    refreshServerEnvIfNeeded();
    const supabaseUrl = (process.env.VITE_SUPABASE_URL || '').trim();
    const supabaseAnonKey = (process.env.VITE_SUPABASE_ANON_KEY || '').trim();
    res.json({
      supabaseUrl,
      supabaseAnonKey,
    });
  });

  app.all('/api/gemini/health', async (_req, res) => {
    const startedAt = Date.now();
    try {
      const keys = getConfiguredServerKeys();
      if (!keys.groqApiKey && !keys.geminiApiKey && !keys.openRouterApiKey) {
        res.status(503).json({
          ok: false,
          model: 'groq/gemini/openrouter-waterfall',
          latencyMs: Date.now() - startedAt,
          error:
            'Configure GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY in server secrets to activate live AI.',
        });
        return;
      }

      const result = await callServerAiWaterfallJson<{ status?: string }>({
        systemPrompt: 'Return ONLY valid JSON: {"status":"connected"}',
        userPrompt: 'Ping connectivity verification.',
        expectedKeys: ['status'],
        timeoutMs: 12000,
      });

      const latencyMs = Date.now() - startedAt;
      res.json({
        ok: true,
        model: result.providerUsed,
        latencyMs,
        message: `Connected — ${result.providerUsed} Live ✓ (${latencyMs}ms)`,
      });
    } catch (err) {
      const latencyMs = Date.now() - startedAt;
      const message =
        err instanceof Error ? err.message : 'Failed to connect to AI providers.';
      res.status(500).json({
        ok: false,
        model: 'groq/gemini/openrouter-waterfall',
        latencyMs,
        error: message,
      });
    }
  });

  app.post('/api/admin/generate-report', async (req, res) => {
    try {
      const keys = getConfiguredServerKeys();
      if (!keys.groqApiKey && !keys.geminiApiKey && !keys.openRouterApiKey) {
        res.status(503).json({
          ok: false,
          error:
            'No AI API key configured in Settings > Secrets. Add GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY.',
        });
        return;
      }

      const body = (req.body || {}) as GenerateReportBody;
      if (body.mode !== 'career' && body.mode !== 'idea') {
        res
          .status(400)
          .json({ ok: false, error: 'Invalid mode. Expected "career" or "idea".' });
        return;
      }

      const prompt = buildReportPrompt(body);
      const { data: parsed, providerUsed } = await callServerAiWaterfallJson<{
        reportText?: string;
        viabilityScore?: number;
      }>({
        systemPrompt:
          'You are an executive advisor for Pakistani youth and startup founders. Output valid JSON {"reportText":"markdown string","viabilityScore":number} with clean, structured Markdown, concrete PKR/USD figures, and zero fluff.',
        userPrompt: prompt,
        expectedKeys: ['reportText'],
      });

      const reportText =
        typeof parsed?.reportText === 'string' && parsed.reportText.trim()
          ? parsed.reportText.trim()
          : '';
      if (!reportText) {
        res.status(502).json({
          ok: false,
          error: 'AI provider returned an empty report response.',
        });
        return;
      }

      const parsedScore =
        typeof parsed?.viabilityScore === 'number'
          ? Math.min(99, Math.max(10, Math.round(parsed.viabilityScore)))
          : undefined;
      const scoreMatch = reportText.match(/Viability Score:\s*(\d{1,3})\s*%/i);
      const viabilityScore =
        parsedScore ??
        (scoreMatch ? Math.min(99, Math.max(10, Number(scoreMatch[1]))) : undefined);

      res.json({
        ok: true,
        reportText,
        viabilityScore,
        generatedAt: new Date().toISOString(),
        model: providerUsed,
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to generate AI report.';
      res.status(500).json({ ok: false, error: message });
    }
  });

  app.post('/api/gemini/intelligence-report', async (req, res) => {
    try {
      const keys = getConfiguredServerKeys();
      if (!keys.groqApiKey && !keys.geminiApiKey && !keys.openRouterApiKey) {
        res.status(503).json({
          ok: false,
          error:
            'No AI API key configured in Settings > Secrets. Add GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY.',
        });
        return;
      }

      const body = (req.body || {}) as IntelligenceReportBody;
      if (body.mode !== 'career' && body.mode !== 'idea') {
        res
          .status(400)
          .json({ ok: false, error: 'Invalid mode. Expected "career" or "idea".' });
        return;
      }

      const prompt = buildDualLanguageReportPrompt(body);
      const { data: parsed, providerUsed } = await callServerAiWaterfallJson<{
        english?: Record<string, unknown>;
        romanUrdu?: Record<string, unknown>;
      }>({
        systemPrompt:
          'Return ONLY valid JSON matching the exact schema requested, with both "english" and "romanUrdu" complete 8-module Decision Intelligence payloads. Zero fluff, concise evidence-backed bullets, non-clinical Behavioral & Decision Telemetry framing only.',
        userPrompt: prompt,
        expectedKeys: ['english', 'romanUrdu'],
      });

      if (!parsed?.english || !parsed?.romanUrdu) {
        res.status(502).json({
          ok: false,
          error:
            'AI response did not include both english and romanUrdu report sections.',
        });
        return;
      }

      res.json({
        ok: true,
        mode: body.mode,
        english: parsed.english,
        romanUrdu: parsed.romanUrdu,
        generatedAt: new Date().toISOString(),
        model: providerUsed,
      });
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to generate dual-language Decision Intelligence report.';
      res.status(500).json({ ok: false, error: message });
    }
  });

  app.post('/api/career-agent/diagnostic', async (req, res) => {
    const keys = getConfiguredServerKeys();
    if (!keys.groqApiKey && !keys.geminiApiKey && !keys.openRouterApiKey) {
      res.status(503).json({
        ok: false,
        error:
          'No AI provider key configured (GROQ_API_KEY, GEMINI_API_KEY, or OPENROUTER_API_KEY).',
      });
      return;
    }

    const body = (req.body || {}) as {
      assessment?: CareerAssessmentInput;
      outputLanguage?: 'roman_urdu' | 'urdu_script' | 'english';
    };

    if (!body.assessment || !body.assessment.sessionId || !body.assessment.answers) {
      res.status(400).json({
        ok: false,
        error: 'Invalid payload: assessment with sessionId and answers is required.',
      });
      return;
    }

    res.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('X-Accel-Buffering', 'no');

    const writeEvent = (payload: Record<string, unknown>) => {
      if (!res.writableEnded) {
        res.write(`${JSON.stringify(payload)}\n`);
      }
    };

    let lastProviderUsed = 'waterfall';

    try {
      const result = await runCareerDiagnosticPipeline(
        body.assessment,
        {
          groqApiKey: keys.groqApiKey,
          geminiApiKey: keys.geminiApiKey,
          openRouterApiKey: keys.openRouterApiKey,
        },
        {
          outputLanguage: body.outputLanguage,
          onStageProgress: (stage, message) => {
            writeEvent({ type: 'progress', stage, message });
          },
          customJsonCaller: async <T>(params: {
            systemPrompt: string;
            userPrompt: string;
            expectedKeys?: string[];
          }): Promise<T> => {
            const out = await callServerAiWaterfallJson<T>(params);
            lastProviderUsed = out.providerUsed;
            return out.data;
          },
        }
      );

      writeEvent({
        type: 'result',
        ok: true,
        dossier: result.dossier,
        report: result.report,
        model: lastProviderUsed,
      });
      res.end();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Career Diagnostic synthesis temporarily unavailable.';
      console.error('[CareerAgent API] Pipeline failed:', err);
      writeEvent({ type: 'error', ok: false, error: message });
      res.end();
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Smart Vision AI server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
