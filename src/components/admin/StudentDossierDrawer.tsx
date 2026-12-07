import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  FileText,
  Loader2,
  MessageCircle,
  Mic,
  Printer,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import { AdminStudentRecord, TelemetryActivityLog } from '../../types/telemetry';
import {
  SUBMIT_01_QUESTIONS,
  SUBMIT_02_QUESTIONS,
  SUBMIT_03_QUESTIONS,
  SUBMIT_04_QUESTIONS,
  SUBMIT_05_QUESTIONS,
  SUBMIT_06_QUESTIONS,
  SUBMIT_07_QUESTIONS,
  SUBMIT_08_QUESTIONS,
  SUBMIT_09_QUESTIONS,
  SUBMIT_10_QUESTIONS,
  generateCareerRecommendations,
} from '../../data/careerData';
import {
  CAREER_SUBMITS,
  formatCareer27AnswerDisplay,
} from '../../data/careerAssessment27';
import { IDEA_QUESTIONS, generateIdeaBlueprint } from '../../data/ideaData';
import { getCounselorConfigSync } from '../../services/telemetryStore';
import { generateAdminMarkdownReportWithGemini } from '../../services/geminiService';

interface StudentDossierDrawerProps {
  student: AdminStudentRecord | null;
  studentLogs: TelemetryActivityLog[];
  onClose: () => void;
  onToggleVoucherRedeemed: (sessionId: string) => void;
  onSaveAdminNote: (sessionId: string, note: string) => void;
  onDeleteStudent: (sessionId: string) => void;
  onVerifyPayment?: (sessionId: string) => void;
  onRejectPayment?: (sessionId: string) => void;
  onSaveReportDraft?: (
    sessionId: string,
    params: {
      content: string;
      viabilityScore?: number;
      customCoachingNotes?: string;
      generatedByAi?: boolean;
    }
  ) => Promise<void> | void;
  onPublishReportToVault?: (
    sessionId: string,
    params: {
      content: string;
      viabilityScore?: number;
      customCoachingNotes?: string;
      generatedByAi?: boolean;
    }
  ) => Promise<boolean> | boolean;
  onApproveReleaseNow?: (sessionId: string) => Promise<void> | void;
}

const IDEA_SUBMIT_TITLES: Record<1 | 2 | 3 | 4 | 5, string> = {
  1: 'Submit 01: Founder DNA & Grit (6 Qs)',
  2: 'Submit 02: Idea & Market Reality (4 Qs)',
  3: 'Submit 03: Market & Competitor Radar (4 Qs)',
  4: 'Submit 04: Capital & Control Room (4 Qs)',
  5: 'Submit 05: Launch & Survival War-Room (7 Qs)',
};

const CAREER_SUBMIT_DEFINITIONS = [
  { num: 1, title: 'Submit 01: Personal Introduction', questions: SUBMIT_01_QUESTIONS },
  { num: 2, title: 'Submit 02: Education & Learning DNA', questions: SUBMIT_02_QUESTIONS },
  { num: 3, title: 'Submit 03: Personality & Behaviour', questions: SUBMIT_03_QUESTIONS },
  { num: 4, title: 'Submit 04: Natural Interests', questions: SUBMIT_04_QUESTIONS },
  { num: 5, title: 'Submit 05: Interactive Visual Games', questions: SUBMIT_05_QUESTIONS },
  { num: 6, title: 'Submit 06: Skill Aptitude & Creative Lab', questions: SUBMIT_06_QUESTIONS },
  { num: 7, title: 'Submit 07: Mind Gym & Device Readiness', questions: SUBMIT_07_QUESTIONS },
  { num: 8, title: 'Submit 08: Career Fit & Professional Direction', questions: SUBMIT_08_QUESTIONS },
  { num: 9, title: 'Submit 09: Skill Detective', questions: SUBMIT_09_QUESTIONS },
  { num: 10, title: 'Submit 10: Beyond the Profile', questions: SUBMIT_10_QUESTIONS },
];

export const StudentDossierDrawer: React.FC<StudentDossierDrawerProps> = ({
  student: selectedStudent,
  studentLogs,
  onClose,
  onToggleVoucherRedeemed,
  onSaveAdminNote,
  onDeleteStudent,
  onVerifyPayment,
  onRejectPayment,
  onSaveReportDraft,
  onPublishReportToVault,
  onApproveReleaseNow,
}) => {
  const student = selectedStudent;
  const [activeTab, setActiveTab] = useState<'qa' | 'chat'>('qa');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    if (!student) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [student?.sessionId]);
  const [noteInput, setNoteInput] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  // Collapsible submit cards
  const [openIdeaSubmits, setOpenIdeaSubmits] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
  });
  const [openCareerSubmits, setOpenCareerSubmits] = useState<Record<number, boolean>>({
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
    6: true,
    7: true,
    8: false,
    9: false,
    10: false,
  });

  // Report Studio State
  const [reportDraft, setReportDraft] = useState('');
  const [coachingNotes, setCoachingNotes] = useState('');
  const [viabilityScoreInput, setViabilityScoreInput] = useState<string>('');
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [reportBanner, setReportBanner] = useState<string | null>(null);
  const [copiedReport, setCopiedReport] = useState(false);
  const [copiedQa, setCopiedQa] = useState(false);

  useEffect(() => {
    if (!student) return;
    setNoteInput(student.adminNotes || '');
    setNoteSaved(false);
    setReportDraft(student.adminGeneratedReport?.content || '');
    setCoachingNotes(student.adminGeneratedReport?.customCoachingNotes || '');
    setViabilityScoreInput(
      student.adminGeneratedReport?.viabilityScore !== undefined
        ? String(student.adminGeneratedReport.viabilityScore)
        : student.ideaAnalysis?.viabilityScore !== undefined
        ? String(student.ideaAnalysis.viabilityScore)
        : ''
    );
    setAiError(null);
    setReportBanner(null);
  }, [student?.sessionId]);

  const structuredQaRows = useMemo(() => {
    if (!student) return [];
    if (student.counselorMode === 'idea') {
      return IDEA_QUESTIONS.map((q) => {
        const detail = student.ideaAnswers?.ideaDetails?.[q.id];
        const rawField = student.ideaAnswers?.[q.id];
        const transcriptMatch = student.qaTranscript.find(
          (item) => item.questionCode === q.code || item.questionId === q.id
        );
        const answerValue =
          detail?.answerValue ||
          (typeof rawField === 'string' ? rawField : '') ||
          transcriptMatch?.answerText ||
          '';
        return {
          submitNumber: q.submitNumber,
          questionCode: q.code,
          questionText: q.prompt.roman,
          answerText: answerValue,
          selectedKey: detail?.selectedKey || transcriptMatch?.selectedKey,
          inputMethod: transcriptMatch?.inputMethod || 'Typed',
          responseTimeSeconds:
            detail?.responseTimeSeconds ?? transcriptMatch?.responseTimeSeconds,
          isAssetsMulti: q.id === 'existingAssets',
          isStopLoss: q.id === 'riskManagementLimit',
          isFailureShield:
            q.id === 'failurePreparedness' ||
            q.id === 'founderCommitmentAndPreMortem',
        };
      });
    }
    return [];
  }, [student]);

  const careerSubmitGroups = useMemo(() => {
    if (!student || student.counselorMode === 'idea') return [];
    const ans = student.answers || {};

    return CAREER_SUBMIT_DEFINITIONS.map((def) => {
      const subMap: Record<string, string | undefined> =
        def.num === 1
          ? (ans.submit01SubAnswers as Record<string, string | undefined>) || {}
          : def.num === 2
          ? (ans.submit02SubAnswers as Record<string, string | undefined>) || {}
          : def.num === 3
          ? (ans.submit03SubAnswers as Record<string, string | undefined>) || {}
          : def.num === 4
          ? (ans.submit04SubAnswers as Record<string, string | undefined>) || {}
          : def.num === 5
          ? (ans.submit05SubAnswers as Record<string, string | undefined>) || {}
          : def.num === 6
          ? (ans.submit06SubAnswers as Record<string, string | undefined>) || {}
          : def.num === 7
          ? (ans.submit07SubAnswers as Record<string, string | undefined>) || {}
          : def.num === 8
          ? (ans.submit08SubAnswers as Record<string, string | undefined>) || {}
          : def.num === 9
          ? (ans.submit09SubAnswers as Record<string, string | undefined>) || {}
          : (ans.submit10SubAnswers as Record<string, string | undefined>) || {};

      const detailsMap: Record<
        string,
        {
          selectedKey?: string;
          hiddenBackendValue?: string;
          displayLabel?: string;
          responseTimeSeconds?: number;
          isLogicCorrect?: boolean;
          isPuzzleCorrect?: boolean;
        }
      > =
        def.num === 5
          ? (ans.submit05Details as Record<string, never>) || {}
          : def.num === 6
          ? (ans.submit06Details as Record<string, never>) || {}
          : def.num === 7
          ? (ans.submit07Details as Record<string, never>) || {}
          : def.num === 8
          ? (ans.submit08Details as Record<string, never>) || {}
          : def.num === 9
          ? (ans.submit09Details as Record<string, never>) || {}
          : def.num === 10
          ? (ans.submit10Details as Record<string, never>) || {}
          : {};

      const items = def.questions.map((q) => {
        const transcriptMatch = student.qaTranscript.find(
          (t) => t.subQuestionId === q.id || t.questionCode === `S${def.num}-${q.code}`
        );
        const detail = detailsMap[q.id];
        const rawAnswer =
          detail?.displayLabel || subMap[q.id] || transcriptMatch?.answerText || '';

        return {
          id: q.id,
          code: `S${def.num}-${q.code}`,
          prompt: q.prompt.roman,
          answerText: rawAnswer,
          selectedKey: detail?.selectedKey || transcriptMatch?.selectedKey,
          hiddenBackendValue:
            detail?.hiddenBackendValue || transcriptMatch?.hiddenBackendValue || subMap[q.id],
          responseTimeSeconds:
            detail?.responseTimeSeconds ?? transcriptMatch?.responseTimeSeconds,
          inputMethod: transcriptMatch?.inputMethod || 'Chip',
          isLogicCorrect: detail?.isLogicCorrect,
          isPuzzleCorrect: detail?.isPuzzleCorrect,
        };
      });

      // Legacy fallback if historical seed only has qaTranscript for this questionNumber
      const legacyTranscriptItems = student.qaTranscript.filter(
        (t) => t.questionNumber === def.num && !t.subQuestionId
      );

      return {
        num: def.num,
        title: def.title,
        items,
        legacyTranscriptItems,
        answeredCount:
          items.filter((i) => Boolean(i.answerText)).length ||
          legacyTranscriptItems.length,
      };
    });
  }, [student]);

  const career27SubmitGroups = useMemo(() => {
    if (!student || student.counselorMode === 'idea') return [];
    const map27 = student.answers?.career_answers_27 || {};
    return CAREER_SUBMITS.map((sub) => {
      const items = sub.questions.map((q) => {
        const entry = map27[q.id];
        const transcriptMatch = student.qaTranscript.find(
          (t) => t.questionCode === q.id || t.subQuestionId === q.id
        );
        const answerText = entry
          ? formatCareer27AnswerDisplay(entry, 'roman')
          : transcriptMatch?.answerText || '';
        const selectedOpt =
          entry?.selectedOption && q.options
            ? q.options.find((o) => o.key === entry.selectedOption)
            : undefined;

        return {
          id: q.id,
          code: q.id,
          submitCode: sub.submitCode,
          kind: q.kind,
          prompt: q.prompt.roman,
          answerText,
          selectedOption: entry?.selectedOption || transcriptMatch?.selectedKey,
          textResponse: entry?.textResponse,
          imageSrc: selectedOpt?.imageSrc,
          responseTimeSeconds:
            entry?.responseTimeSeconds ?? transcriptMatch?.responseTimeSeconds,
          inputMethod:
            entry?.inputMethod || transcriptMatch?.inputMethod || 'Chip',
        };
      });

      return {
        num: sub.submitNumber,
        code: sub.submitCode,
        range: sub.questionRange,
        title: `${sub.submitCode}: ${sub.title.roman} (${sub.questionRange})`,
        items,
        answeredCount: items.filter((i) => Boolean(i.answerText)).length,
      };
    });
  }, [student]);

  if (!student) return null;

  const isIdea = student.counselorMode === 'idea';
  const hasLegacyCareerSubmits = Boolean(
    student.answers?.submit01SubAnswers ||
      student.answers?.submit02SubAnswers ||
      student.answers?.submit05SubAnswers ||
      student.answers?.submit10SubAnswers
  );
  const has27CareerAnswers = Boolean(
    student.answers?.career_answers_27 &&
      Object.keys(student.answers.career_answers_27).length > 0
  );
  const is27Assessment =
    !isIdea &&
    (has27CareerAnswers || Boolean(student.isRealUser) || !hasLegacyCareerSubmits);
  const config = getCounselorConfigSync();
  const cleanAdvisorWa = config.whatsappAdvisorNumber.replace(/[^\d]/g, '');

  const isAuditLocked =
    Boolean(student.reportUnlockAt) &&
    !student.reportApprovedEarly &&
    nowMs < (student.reportUnlockAt || 0);
  const auditRemainingSec = isAuditLocked
    ? Math.max(0, Math.ceil(((student.reportUnlockAt || 0) - nowMs) / 1000))
    : 0;
  const auditCountdownLabel = `${String(Math.floor(auditRemainingSec / 60)).padStart(
    2,
    '0'
  )}:${String(auditRemainingSec % 60).padStart(2, '0')}`;

  const buildStudentWhatsAppUrl = () => {
    const rawUserWa = (student.phoneWhatsApp || '').replace(/[^\d]/g, '');
    const targetNumber = rawUserWa.startsWith('03')
      ? `92${rawUserWa.slice(1)}`
      : cleanAdvisorWa;
    const bodyText = reportDraft.trim()
      ? `Assalam-o-Alaikum ${student.name}! Smart Vision AI ki taraf se aapki Personalized ${
          isIdea ? 'Executive Venture Blueprint' : 'Career Blueprint'
        } Report ready hai:\n\n${reportDraft.slice(0, 1200)}`
      : `Assalam-o-Alaikum ${student.name}! Smart Vision AI Advisor here regarding your ${
          isIdea ? 'Business Idea Blueprint' : 'Career Assessment'
        } (${student.city}).`;
    return `https://wa.me/${targetNumber}?text=${encodeURIComponent(bodyText)}`;
  };

  const handleSaveNote = () => {
    onSaveAdminNote(student.sessionId, noteInput);
    setNoteSaved(true);
    window.setTimeout(() => setNoteSaved(false), 2000);
  };

  const handleGenerateReportWithAi = async () => {
    setIsGeneratingAi(true);
    setAiError(null);
    setReportBanner(null);

    try {
      const qaPayload = isIdea
        ? structuredQaRows.map((row, idx) => ({
            questionCode: row.questionCode,
            questionNumber: idx + 1,
            questionText: row.questionText,
            answerText: row.answerText,
            selectedKey: row.selectedKey,
            inputMethod: row.inputMethod,
            responseTimeSeconds: row.responseTimeSeconds,
          }))
        : is27Assessment
        ? career27SubmitGroups.flatMap((grp) =>
            grp.items
              .filter((i) => Boolean(i.answerText))
              .map((i) => ({
                questionCode: i.code,
                questionNumber: grp.num,
                questionText: i.prompt,
                answerText: i.answerText,
                selectedKey: i.selectedOption,
                inputMethod: i.inputMethod,
                responseTimeSeconds: i.responseTimeSeconds,
              }))
          )
        : careerSubmitGroups.flatMap((grp) =>
            grp.items
              .filter((i) => Boolean(i.answerText))
              .map((i) => ({
                questionCode: i.code,
                questionNumber: grp.num,
                questionText: i.prompt,
                answerText: i.answerText,
                selectedKey: i.selectedKey,
                hiddenBackendValue: i.hiddenBackendValue,
                inputMethod: i.inputMethod,
                responseTimeSeconds: i.responseTimeSeconds,
              }))
          );

      const finalQa =
        qaPayload.length > 0
          ? qaPayload
          : student.qaTranscript.map((q) => ({
              questionCode: q.questionCode || `Q${q.questionNumber}`,
              questionNumber: q.questionNumber,
              questionText: q.questionText,
              answerText: q.answerText,
              selectedKey: q.selectedKey,
              hiddenBackendValue: q.hiddenBackendValue,
              inputMethod: q.inputMethod,
              responseTimeSeconds: q.responseTimeSeconds,
            }));

      const data = await generateAdminMarkdownReportWithGemini({
        mode: student.counselorMode,
        userName: student.name,
        ageGroup: student.ageGroup,
        city: student.city,
        phoneWhatsApp: student.phoneWhatsApp,
        education: student.education,
        device: student.device,
        coreIdea:
          student.ideaAnswers?.coreBusinessIdea ||
          student.ideaAnswers?.ideaSummary ||
          student.ideaAnalysis?.ideaDescription,
        qaTranscript: finalQa,
        answersJson: student.answers,
        ideaAnswersJson: student.ideaAnswers,
        customCoachingNotes: coachingNotes.trim() || undefined,
      });

      if (!data.ok || !data.reportText) {
        setAiError(
          data.error || 'Gemini Flash Live report generation failed.'
        );
        setIsGeneratingAi(false);
        return;
      }

      setReportDraft(data.reportText);
      const nextScore =
        data.viabilityScore ??
        (viabilityScoreInput ? Number(viabilityScoreInput) : undefined);
      if (nextScore !== undefined) {
        setViabilityScoreInput(String(nextScore));
      }

      if (onSaveReportDraft) {
        await onSaveReportDraft(student.sessionId, {
          content: data.reportText,
          viabilityScore: nextScore,
          customCoachingNotes: coachingNotes,
          generatedByAi: true,
        });
      }
      setReportBanner('Gemini Flash Live Report generated & saved as draft.');
    } catch (err) {
      setAiError(
        err instanceof Error ? err.message : 'Network error generating report.'
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleInsertStructuredTemplate = () => {
    if (isIdea) {
      const bp = generateIdeaBlueprint(student.ideaAnswers || {}, student.language);
      const template = `## 1. Venture Viability Score (${bp.viabilityScore}%) & Clear Verdict
- **Viability Score: ${bp.viabilityScore}%** — **${
        bp.pivotNeeded ? 'CONDITIONAL GO (Lean Pivot Needed)' : 'GO FOR MVP LAUNCH'
      }**
- Core Idea: ${
        student.ideaAnswers?.coreBusinessIdea || bp.ideaTitle
      } (${bp.ideaCategory})

## 2. Brutally Honest Flaw & Failure Audit
- Budget & Runway Reality: ${
        student.ideaAnswers?.initialCapitalBracket || bp.budgetTier
      } | Runway: ${student.ideaAnswers?.financialRunway || 'Pending'}
- Key Vulnerability: ${
        student.ideaAnswers?.founderCommitmentAndPreMortem ||
        student.ideaAnswers?.failurePreparedness ||
        bp.pivotSummary
      }

## 3. Zero-Risk / Low-Capital Launch Formula
- Launch Approach: Pre-sell / WhatsApp & social proof validation before heavy spend in ${
        student.city
      }.
- Recommended Skill Alignment: ${bp.matchedTrack.title}

## 4. Stop-Loss Shield & 30-60-90 Day Survival Roadmap
- Stop-Loss Limit: ${
        student.ideaAnswers?.riskManagementLimit || 'Cap maximum upfront loss at 25% of capital'
      }
- First Action: ${
        student.ideaAnswers?.thirtyDayActionPlan || 'Validate 5 paying customers in Week 1'
      }${coachingNotes.trim() ? `\n\n### Advisor Coaching Notes\n${coachingNotes.trim()}` : ''}`;
      setReportDraft(template);
      setViabilityScoreInput(String(bp.viabilityScore));
    } else {
      const tracks = generateCareerRecommendations(
        student.answers || {},
        student.language
      );
      const map27 = student.answers?.career_answers_27 || {};
      const keyTraits = is27Assessment
        ? [
            map27.Q11 ? `Archetype: ${formatCareer27AnswerDisplay(map27.Q11, 'roman')}` : null,
            map27.Q19 ? `Skill Strength: ${formatCareer27AnswerDisplay(map27.Q19, 'roman')}` : null,
            map27.Q21 ? `Financial Urgency: ${formatCareer27AnswerDisplay(map27.Q21, 'roman')}` : null,
            map27.Q25 ? `Mental Block: ${formatCareer27AnswerDisplay(map27.Q25, 'roman')}` : null,
          ]
            .filter(Boolean)
            .join(' · ') || student.recommendedSkill
        : student.answers?.submit05SubAnswers
        ? Object.values(student.answers.submit05SubAnswers).join(' · ')
        : student.recommendedSkill;
      const template = `## 1. Top Recommended Career Tracks
${tracks
  .map(
    (t, i) =>
      `${i + 1}. **${t.title}** (${t.matchPercent}% Fit) — ${t.tagline}`
  )
  .join('\n')}

## 2. Strengths & Gap Analysis
- Device & Resources Calibration: ${student.device}
- Daily Focus Capacity: ${student.answers?.dailyHours || 'Pending'}
- Key Psychometric & Visual Traits: ${keyTraits}

## 3. Smart Learning A-to-Z Course Roadmap
- Primary Track Modules: ${
        tracks[0]?.courses.map((c) => c.title).join(' -> ') ||
        student.recommendedSkill
      }

## 4. 90-Day Execution Plan
- Months 1–3 Focus: Complete core foundation + build 3 real portfolio case studies + client outreach.${
        coachingNotes.trim() ? `\n\n### Advisor Coaching Notes\n${coachingNotes.trim()}` : ''
      }`;
      setReportDraft(template);
    }
    setAiError(null);
    setReportBanner('Structured blueprint template inserted — edit and publish.');
  };

  const handleSaveDraftClick = async () => {
    if (!onSaveReportDraft || !reportDraft.trim()) return;
    await onSaveReportDraft(student.sessionId, {
      content: reportDraft,
      viabilityScore: viabilityScoreInput ? Number(viabilityScoreInput) : undefined,
      customCoachingNotes: coachingNotes,
      generatedByAi: student.adminGeneratedReport?.generatedByAi ?? false,
    });
    setReportBanner('Report draft saved.');
  };

  const handlePublishToVaultClick = async () => {
    if (!onPublishReportToVault || !reportDraft.trim()) return;
    const vaultLinked = await onPublishReportToVault(student.sessionId, {
      content: reportDraft,
      viabilityScore: viabilityScoreInput ? Number(viabilityScoreInput) : undefined,
      customCoachingNotes: coachingNotes,
      generatedByAi: student.adminGeneratedReport?.generatedByAi ?? false,
    });
    setReportBanner(
      vaultLinked
        ? "Published to User's My Vault ✓ — User can now view this report immediately."
        : 'Report marked Published ✓ (Demo/guest record has no linked Vault login session).'
    );
  };

  const handleCopyFullReport = async () => {
    if (!reportDraft.trim()) return;
    try {
      await navigator.clipboard.writeText(reportDraft);
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyAllQaData = async () => {
    const lines = isIdea
      ? structuredQaRows.map(
          (r) =>
            `[${r.questionCode}] ${r.questionText}\nAnswer: ${
              r.answerText || 'Unanswered'
            }${r.responseTimeSeconds ? ` (${r.responseTimeSeconds}s)` : ''}`
        )
      : is27Assessment
      ? career27SubmitGroups.flatMap((g) =>
          g.items.map(
            (i) =>
              `[${g.code} · ${i.code}] ${i.prompt}\nAnswer: ${
                i.answerText || 'Unanswered'
              }${i.selectedOption ? ` | Option: ${i.selectedOption}` : ''}${
                i.responseTimeSeconds !== undefined ? ` (${i.responseTimeSeconds}s)` : ''
              }`
          )
        )
      : careerSubmitGroups.flatMap((g) =>
          g.items
            .filter((i) => Boolean(i.answerText))
            .map(
              (i) =>
                `[${i.code}] ${i.prompt}\nAnswer: ${i.answerText}${
                  i.hiddenBackendValue && i.hiddenBackendValue !== i.answerText
                    ? ` | Trait: ${i.hiddenBackendValue}`
                    : ''
                }${i.responseTimeSeconds ? ` (${i.responseTimeSeconds}s)` : ''}`
            )
        );
    const header = `SMART VISION AI — ${student.name} (${student.city}) [${student.sessionId}]\nPayment: ${student.status}\n\n`;
    try {
      await navigator.clipboard.writeText(header + lines.join('\n\n'));
      setCopiedQa(true);
      window.setTimeout(() => setCopiedQa(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleDownloadPdf = () => {
    window.print();
  };

  const reportStudent = student;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex justify-end bg-black/85 backdrop-blur-md"
    >
      <div className="flex h-full w-full max-w-3xl flex-col border-l border-[#818CF8]/30 bg-[#0C0B14] shadow-2xl">
        <div
          className={`h-1 w-full bg-gradient-to-r ${
            isIdea
              ? 'from-[#818CF8] via-[#C7D2FE] to-[#6366F1]'
              : 'from-[#818CF8] via-[#C7D2FE] to-[#6366F1]'
          }`}
        />

        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] px-6 py-5">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-mono font-bold text-[#C7D2FE]">
                {student.sessionId}
              </span>
              {student.isRealUser && (
                <span className="rounded bg-[#818CF8]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#A5B4FC]">
                  LIVE USER
                </span>
              )}
              <span className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-[#E2E8F0]">
                {isIdea ? 'Mode B: Idea Validator' : 'Mode A: Career Discovery'}
              </span>
              <span
                className={`font-semibold ${
                  student.status === 'Paid (PKR 99)'
                    ? 'text-[#A5B4FC]'
                    : 'text-[#C7D2FE]'
                }`}
              >
                {student.status}
              </span>
              {student.reportStatus === 'Published to Vault' && (
                <span className="inline-flex items-center gap-1 rounded border border-[#818CF8]/45 bg-[#818CF8]/15 px-2 py-0.5 text-[11px] font-bold text-[#A5B4FC]">
                  <CheckCircle2 className="h-3 w-3" />
                  Published to Vault ✓
                </span>
              )}
            </div>

            <h2 className="mt-1.5 font-display text-xl font-extrabold text-white">
              {student.name}
              {student.ageGroup && student.ageGroup !== 'Pending'
                ? ` · ${student.ageGroup}`
                : ''}
            </h2>

            <p className="mt-0.5 text-xs text-[#94A3B8]">
              {student.city} · {student.phoneWhatsApp || 'No phone linked'} ·{' '}
              {isIdea ? student.ideaAnalysis?.budgetTier || 'Idea Session' : student.device}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {student.status !== 'Paid (PKR 99)' && onVerifyPayment && (
              <button
                type="button"
                onClick={() => onVerifyPayment?.(student.sessionId)}
                className="btn-jade-dark no-border-anim inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-bold"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>Approve Payment ✓</span>
              </button>
            )}
            {student.payment?.verificationStatus !== 'REJECTED' &&
              (student.status === 'Paid (PKR 99)' ||
                student.status === 'Pending Verification') &&
              onRejectPayment && (
                <button
                  type="button"
                  onClick={() => onRejectPayment?.(student.sessionId)}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/35 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  <span>Reject Proof ✗</span>
                </button>
              )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dossier drawer"
              className="rounded-lg border border-white/[0.1] bg-[#050508] p-2 text-[#94A3B8] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Payment inspection tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/[0.08] px-6 py-3 bg-[#050508]/70">
          {[
            {
              id: 'qa' as const,
              label: isIdea
                ? '25-Question Blueprint Data'
                : is27Assessment
                ? '7-Submit • 27-Q Psychometric Telemetry'
                : '10-Submit Q&A & Visual Games',
            },
            {
              id: 'chat' as const,
              label: `Full Chat & Voice Log (${
                student.chatTranscript?.length || student.qaTranscript.length
              })`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'amber-cta no-border-anim'
                  : 'text-[#94A3B8] hover:bg-white/[0.05] hover:text-white'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Drawer Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* TAB 1: STRUCTURED Q&A */}
          {activeTab === 'qa' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[#94A3B8]">
                  100% unmasked user telemetry · Captured automatically in real time
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyAllQaData()}
                  className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-[#C7D2FE]"
                >
                  {copiedQa ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#818CF8]" />
                      <span>Copied All Q&amp;A</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#818CF8]" />
                      <span>Copy All Q&amp;A Data</span>
                    </>
                  )}
                </button>
              </div>

              {isIdea ? (
                <div className="space-y-3">
                  {([1, 2, 3, 4, 5] as const).map((submitNum) => {
                    const rows = structuredQaRows.filter(
                      (r) => r.submitNumber === submitNum
                    );
                    const answered = rows.filter((r) => Boolean(r.answerText)).length;
                    const isOpen = openIdeaSubmits[submitNum] ?? true;

                    return (
                      <div
                        key={submitNum}
                        className="rounded-xl border border-white/[0.08] bg-[#050508]/85 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenIdeaSubmits((prev) => ({
                              ...prev,
                              [submitNum]: !isOpen,
                            }))
                          }
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03]"
                        >
                          <div className="flex items-center gap-2">
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4 text-[#A5B4FC]" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                            )}
                            <span className="font-display text-sm font-bold text-white">
                              {IDEA_SUBMIT_TITLES[submitNum]}
                            </span>
                          </div>
                          <span className="font-mono text-xs font-bold text-[#A5B4FC]">
                            {answered}/{rows.length} answered
                          </span>
                        </button>

                        {isOpen && (
                          <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                            {rows.map((row) => {
                              const assetsPills =
                                row.isAssetsMulti && row.answerText
                                  ? row.answerText
                                      .split(/,|•|\n/)
                                      .map((s) => s.trim())
                                      .filter(Boolean)
                                  : null;

                              return (
                                <div
                                  key={row.questionCode}
                                  className={`p-4 space-y-2 ${
                                    row.isStopLoss || row.isFailureShield
                                      ? 'bg-[#818CF8]/[0.06]'
                                      : ''
                                  }`}
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono font-bold text-[#A5B4FC]">
                                        {row.questionCode}
                                      </span>
                                      {row.isStopLoss && (
                                        <span className="rounded bg-[#818CF8]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#C7D2FE]">
                                          STOP-LOSS LIMIT
                                        </span>
                                      )}
                                      {row.isFailureShield && (
                                        <span className="rounded bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-300">
                                          #1 FAILURE SHIELD
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-2 text-[#94A3B8]">
                                      <span className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#0C0B14] px-2 py-0.5">
                                        {row.inputMethod === 'Voice Mic' && (
                                          <Mic className="h-3 w-3 text-[#A5B4FC]" />
                                        )}
                                        {row.inputMethod}
                                      </span>
                                      {row.responseTimeSeconds !== undefined && (
                                        <span className="inline-flex items-center gap-1 font-mono text-[#C7D2FE]">
                                          <Clock className="h-3 w-3" />
                                          {row.responseTimeSeconds}s
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <p className="text-xs text-[#94A3B8]">
                                    {row.questionText}
                                  </p>

                                  {assetsPills && assetsPills.length > 0 ? (
                                    <div className="flex flex-wrap gap-1.5 pt-1">
                                      {assetsPills.map((asset) => (
                                        <span
                                          key={asset}
                                          className="rounded-lg border border-[#818CF8]/35 bg-[#818CF8]/12 px-2.5 py-1 text-xs font-semibold text-[#A5B4FC]"
                                        >
                                          {asset}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <p
                                      className={`text-sm font-medium leading-relaxed whitespace-pre-wrap ${
                                        row.answerText
                                          ? 'text-white'
                                          : 'italic text-[#94A3B8]/50'
                                      }`}
                                    >
                                      {row.answerText || 'Not answered yet'}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : is27Assessment ? (
                <div className="space-y-3">
                  {career27SubmitGroups.map((group) => {
                    const isOpen = openCareerSubmits[group.num] ?? true;

                    return (
                      <div
                        key={group.num}
                        className="rounded-xl border border-white/[0.08] bg-[#050508]/85 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenCareerSubmits((prev) => ({
                              ...prev,
                              [group.num]: !isOpen,
                            }))
                          }
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03]"
                        >
                          <div className="flex items-center gap-2">
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4 text-[#818CF8]" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                            )}
                            <span className="font-display text-sm font-bold text-white">
                              {group.title}
                            </span>
                            {(group.num === 3 || group.num === 5) && (
                              <span className="rounded bg-[#6366F1]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#A5B4FC]">
                                VISUAL ARCHETYPE + VOICE
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-xs font-bold text-[#C7D2FE]">
                            {group.answeredCount}/{group.items.length} answered
                          </span>
                        </button>

                        {isOpen && (
                          <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                            {group.items.map((item) => (
                              <div
                                key={item.id}
                                className={`p-4 space-y-2 ${
                                  item.kind === 'voice_text'
                                    ? 'bg-[#818CF8]/[0.04]'
                                    : ''
                                }`}
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-[#C7D2FE]">
                                      {item.code}
                                    </span>
                                    <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8]">
                                      {item.kind === 'voice_text'
                                        ? 'VOICE / TEXT'
                                        : item.kind === 'visual_choice_with_other'
                                        ? 'VISUAL CHOICE'
                                        : 'PSYCHOMETRIC MCQ'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 text-[#94A3B8]">
                                    {item.selectedOption && (
                                      <span className="rounded border border-white/[0.1] bg-[#0C0B14] px-2 py-0.5 font-mono text-white">
                                        Option {item.selectedOption}
                                      </span>
                                    )}
                                    <span className="inline-flex items-center gap-1 rounded border border-white/[0.08] bg-[#0C0B14] px-2 py-0.5">
                                      {item.inputMethod === 'Voice Mic' && (
                                        <Mic className="h-3 w-3 text-[#A5B4FC]" />
                                      )}
                                      {item.inputMethod}
                                    </span>
                                    {item.responseTimeSeconds !== undefined && (
                                      <span className="inline-flex items-center gap-1 font-mono text-[#A5B4FC]">
                                        <Clock className="h-3 w-3" />
                                        {item.responseTimeSeconds}s
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <p className="text-xs text-[#94A3B8]">{item.prompt}</p>

                                <div className="flex items-start gap-3">
                                  {item.imageSrc && (
                                    <img
                                      src={item.imageSrc}
                                      alt={item.code}
                                      className="h-12 w-12 shrink-0 rounded-lg border border-[#818CF8]/40 object-cover"
                                    />
                                  )}
                                  <p
                                    className={`text-sm font-medium leading-relaxed whitespace-pre-wrap ${
                                      item.answerText
                                        ? 'text-white'
                                        : 'italic text-[#94A3B8]/50'
                                    }`}
                                  >
                                    {item.answerText || 'Not answered yet'}
                                  </p>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  {careerSubmitGroups.map((group) => {
                    const isOpen = openCareerSubmits[group.num] ?? false;
                    const isPsychSubmit =
                      group.num === 5 || group.num === 6 || group.num === 7;

                    return (
                      <div
                        key={group.num}
                        className="rounded-xl border border-white/[0.08] bg-[#050508]/85 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenCareerSubmits((prev) => ({
                              ...prev,
                              [group.num]: !isOpen,
                            }))
                          }
                          className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-white/[0.03]"
                        >
                          <div className="flex items-center gap-2">
                            {isOpen ? (
                              <ChevronDown className="h-4 w-4 text-[#818CF8]" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                            )}
                            <span className="font-display text-sm font-bold text-white">
                              {group.title}
                            </span>
                            {isPsychSubmit && (
                              <span className="rounded bg-[#6366F1]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#A5B4FC]">
                                PSYCH &amp; VISUAL TRAITS
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-xs font-bold text-[#C7D2FE]">
                            {group.answeredCount}/{group.items.length}
                          </span>
                        </button>

                        {isOpen && (
                          <div className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                            {group.items.map((item) => (
                              <div key={item.id} className="p-4 space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                  <span className="font-mono font-bold text-[#C7D2FE]">
                                    {item.code}
                                  </span>
                                  <div className="flex items-center gap-2 text-[#94A3B8]">
                                    {item.selectedKey && (
                                      <span className="rounded border border-white/[0.1] bg-[#0C0B14] px-2 py-0.5 font-mono text-white">
                                        Option {item.selectedKey}
                                      </span>
                                    )}
                                    <span className="rounded border border-white/[0.08] bg-[#0C0B14] px-2 py-0.5">
                                      {item.inputMethod}
                                    </span>
                                    {item.responseTimeSeconds !== undefined && (
                                      <span className="inline-flex items-center gap-1 font-mono text-[#A5B4FC]">
                                        <Clock className="h-3 w-3" />
                                        {item.responseTimeSeconds}s
                                      </span>
                                    )}
                                  </div>
                                </div>

                                <p className="text-xs text-[#94A3B8]">{item.prompt}</p>
                                <p
                                  className={`text-sm font-medium ${
                                    item.answerText
                                      ? 'text-white'
                                      : 'italic text-[#94A3B8]/50'
                                  }`}
                                >
                                  {item.answerText || 'Not answered yet'}
                                </p>

                                {isPsychSubmit &&
                                  item.hiddenBackendValue &&
                                  item.hiddenBackendValue !== item.answerText && (
                                    <div className="rounded-lg border border-[#6366F1]/30 bg-[#6366F1]/10 px-3 py-2 text-xs">
                                      <span className="font-mono font-bold text-[#A5B4FC]">
                                        Decoded Psychological Trait:{' '}
                                      </span>
                                      <span className="text-white">
                                        {item.hiddenBackendValue}
                                      </span>
                                    </div>
                                  )}

                                {item.isLogicCorrect !== undefined && (
                                  <p className="font-mono text-[11px] font-bold text-[#A5B4FC]">
                                    Logic Accuracy:{' '}
                                    {item.isLogicCorrect
                                      ? 'CORRECT (C = 32)'
                                      : 'INCORRECT'}
                                  </p>
                                )}
                                {item.isPuzzleCorrect !== undefined && (
                                  <p className="font-mono text-[11px] font-bold text-[#A5B4FC]">
                                    Puzzle Accuracy:{' '}
                                    {item.isPuzzleCorrect
                                      ? 'CORRECT (C = 4)'
                                      : 'INCORRECT'}
                                  </p>
                                )}
                              </div>
                            ))}

                            {group.legacyTranscriptItems.length > 0 &&
                              group.items.every((i) => !i.answerText) &&
                              group.legacyTranscriptItems.map((lt) => (
                                <div key={`${lt.questionNumber}-${lt.timestamp}`} className="p-4 space-y-1.5">
                                  <p className="text-xs text-[#94A3B8]">{lt.questionText}</p>
                                  <p className="text-sm font-medium text-white">
                                    {lt.answerText}
                                  </p>
                                </div>
                              ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* TAB 2: FULL CHAT & VOICE LOG */}
          {activeTab === 'chat' && (
            <div className="space-y-3">
              {student.chatTranscript && student.chatTranscript.length > 0 ? (
                student.chatTranscript.map((msg) => {
                  const isUser = msg.sender === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${
                        isUser ? 'items-end' : 'items-start'
                      }`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl border px-4 py-3 text-xs leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? 'border-[#818CF8]/40 bg-[#818CF8]/12 text-white'
                            : 'border-white/[0.1] bg-[#050508] text-[#E2E8F0]'
                        }`}
                      >
                        <div className="mb-1 flex items-center justify-between gap-3 text-[10px] font-mono text-[#94A3B8]">
                          <span className={isUser ? 'text-[#C7D2FE]' : 'text-[#A5B4FC]'}>
                            {isUser ? student.name : 'Fatima Zara (AI)'}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            {msg.voiceAudioUrl && (
                              <span className="text-[#A5B4FC]">Voice Played</span>
                            )}
                            <span>{msg.timestamp}</span>
                          </span>
                        </div>
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  );
                })
              ) : studentLogs.length > 0 ? (
                studentLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-white/[0.08] bg-[#050508] p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-bold text-[#A5B4FC]">
                        {log.eventType}
                      </span>
                      <span className="font-mono text-[11px] text-[#94A3B8]">
                        {new Date(log.timestamp).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-white">{log.description}</p>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-6 text-center text-xs text-[#94A3B8]">
                  No chat transcript messages captured for this session yet.
                </div>
              )}
            </div>
          )}

          {/* TAB 3: REPORT STUDIO & VAULT PUBLISHER */}
          {false && student && (
            <div className="space-y-5">
              {reportStudent.payment && (
                <div className="rounded-xl border border-white/[0.1] bg-[#050508] p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {reportStudent.payment?.screenshotDataUrl && (
                      <img
                        src={reportStudent.payment?.screenshotDataUrl}
                        alt="Payment Proof"
                        className="h-14 w-14 shrink-0 rounded-lg border border-[#818CF8]/40 object-cover"
                      />
                    )}
                    <div className="min-w-0 text-xs">
                      <p className="font-bold text-white">
                        {reportStudent.payment?.walletName ||
                          reportStudent.payment?.method?.toUpperCase()}{' '}
                        · TID:{' '}
                        <span className="font-mono text-[#A5B4FC]">
                          {reportStudent.payment?.transactionId}
                        </span>
                      </p>
                      {reportStudent.payment?.senderAccountNameOrNumber && (
                        <p className="text-[11px] text-[#94A3B8]">
                          Sender: {reportStudent.payment?.senderAccountNameOrNumber}
                        </p>
                      )}
                      <p className="text-[11px] text-[#C7D2FE]">
                        Payment Status: {reportStudent.payment?.status}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {reportStudent.status !== 'Paid (PKR 99)' && onVerifyPayment && (
                      <button
                        type="button"
                        onClick={() => onVerifyPayment?.(reportStudent.sessionId)}
                        className="btn-jade-dark no-border-anim inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-[11px] font-bold"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>Approve &amp; Unlock ✓</span>
                      </button>
                    )}
                    {reportStudent.payment?.verificationStatus !== 'REJECTED' &&
                      onRejectPayment && (
                        <button
                          type="button"
                          onClick={() => onRejectPayment?.(reportStudent.sessionId)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-500/20"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          <span>Reject Proof ✗</span>
                        </button>
                      )}
                  </div>
                </div>
              )}

              {/* 10-Minute Deep Audit Lock Banner */}
              {reportStudent.reportUnlockAt && (
                <div
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
                    isAuditLocked
                      ? 'border-[#818CF8]/45 bg-[#818CF8]/12 text-[#C7D2FE]'
                      : 'border-[#818CF8]/40 bg-[#818CF8]/10 text-[#A7F3D0]'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    {isAuditLocked ? (
                      <Clock className="h-4 w-4 shrink-0 text-[#818CF8]" />
                    ) : (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-[#818CF8]" />
                    )}
                    <div>
                      <p className="font-bold text-white">
                        {isAuditLocked
                          ? `10:00 Deep Audit Lock Active — ${auditCountdownLabel} remaining`
                          : reportStudent.reportApprovedEarly
                          ? 'Report Released Early by Admin ✓'
                          : '10:00 Deep Audit Completed & Unlocked ✓'}
                      </p>
                      <p className="text-[11px] opacity-85">
                        {isAuditLocked
                          ? 'User is currently in the interactive Deep Audit Room. Click Approve & Release Now to unlock their 8-module report immediately.'
                          : 'User can view their full 8-module bilingual report in My Vault & Dashboard.'}
                      </p>
                    </div>
                  </div>
                  {isAuditLocked && onApproveReleaseNow && (
                    <button
                      type="button"
                      onClick={() => void onApproveReleaseNow?.(reportStudent.sessionId)}
                      className="btn-jade-dark no-border-anim inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      <span>Approve &amp; Release Now</span>
                    </button>
                  )}
                </div>
              )}

              {/* Generate / Regenerate AI Controls */}
              <div className="sv-surface-card beam-gold-black beam-slow rounded-xl p-5">
                <div className="relative z-10 space-y-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-display text-base font-bold text-white">
                        {isIdea
                          ? 'Executive Venture Blueprint Studio'
                          : 'Personalized Career Blueprint Studio'}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">
                        Synthesizes all captured answers, visual traits, and timing via Gemini AI, ready to edit and publish directly to the user&apos;s My Vault.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={isGeneratingAi}
                        onClick={() => void handleGenerateReportWithAi()}
                        className="amber-cta no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold disabled:opacity-60"
                      >
                        {isGeneratingAi ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : reportDraft.trim() ? (
                          <RotateCcw className="h-4 w-4" />
                        ) : (
                          <Sparkles className="h-4 w-4" />
                        )}
                        <span>
                          {isGeneratingAi
                            ? 'Generating AI Report...'
                            : reportDraft.trim()
                            ? 'Regenerate Report'
                            : 'Generate Full Report with AI'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleInsertStructuredTemplate}
                        className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-[#C7D2FE]"
                      >
                        <FileText className="h-3.5 w-3.5 text-[#818CF8]" />
                        <span>Insert Structured Draft</span>
                      </button>
                    </div>
                  </div>

                  {aiError && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-[#818CF8]/45 bg-[#818CF8]/12 px-4 py-3 text-xs text-[#C7D2FE]">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#818CF8]" />
                      <div className="space-y-1">
                        <p className="font-semibold">{aiError}</p>
                        <p className="text-[11px] text-[#C7D2FE]/85">
                          You can verify GEMINI_API_KEY in Settings &gt; Secrets, or click &quot;Insert Structured Draft&quot; to compose and publish manually right now.
                        </p>
                      </div>
                    </div>
                  )}

                  {reportBanner && (
                    <div className="rounded-xl border border-[#818CF8]/45 bg-[#818CF8]/12 px-4 py-2.5 text-xs font-semibold text-[#A7F3D0]">
                      {reportBanner}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {isIdea && (
                      <div>
                        <label className="block text-[11px] font-medium text-[#94A3B8]">
                          Viability Score (0–100%)
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={viabilityScoreInput}
                          onChange={(e) => setViabilityScoreInput(e.target.value)}
                          placeholder="e.g. 78"
                          className="mt-1 h-9 w-full rounded-lg border border-white/[0.12] bg-[#050508] px-3 font-mono text-xs text-white focus:border-[#818CF8] focus:outline-none"
                        />
                      </div>
                    )}
                    <div className={isIdea ? 'sm:col-span-2' : 'sm:col-span-3'}>
                      <label className="block text-[11px] font-medium text-[#94A3B8]">
                        Custom Coaching / Smart Learning Course Notes
                      </label>
                      <input
                        type="text"
                        value={coachingNotes}
                        onChange={(e) => setCoachingNotes(e.target.value)}
                        placeholder="Add advisor recommendations, batch dates, or bonus tips..."
                        className="mt-1 h-9 w-full rounded-lg border border-white/[0.12] bg-[#050508] px-3 text-xs text-white focus:border-[#818CF8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[#94A3B8]">
                      Editable Blueprint Report (Markdown / Roman Urdu + English)
                    </label>
                    <textarea
                      rows={12}
                      value={reportDraft}
                      onChange={(e) => setReportDraft(e.target.value)}
                      placeholder="Click 'Generate Full Report with AI' above or write your personalized blueprint report here..."
                      className="mt-1.5 w-full rounded-xl border border-white/[0.12] bg-[#050508] p-4 font-sans text-xs leading-relaxed text-white focus:border-[#818CF8] focus:outline-none"
                    />
                  </div>

                  {/* Publish & Export Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!reportDraft.trim()}
                        onClick={() => void handlePublishToVaultClick()}
                        className="btn-jade-dark no-border-anim inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-extrabold disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Save &amp; Publish to User&apos;s My Vault</span>
                      </button>

                      <button
                        type="button"
                        disabled={!reportDraft.trim()}
                        onClick={() => void handleSaveDraftClick()}
                        className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-[#C7D2FE] disabled:opacity-50"
                      >
                        <Save className="h-3.5 w-3.5 text-[#818CF8]" />
                        <span>Save Draft</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={!reportDraft.trim()}
                        onClick={() => void handleCopyFullReport()}
                        className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold text-[#C7D2FE] disabled:opacity-50"
                      >
                        {copiedReport ? (
                          <Check className="h-3.5 w-3.5 text-[#818CF8]" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-[#818CF8]" />
                        )}
                        <span>{copiedReport ? 'Copied!' : 'Copy Full Report'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-semibold text-[#C7D2FE]"
                      >
                        <Printer className="h-3.5 w-3.5 text-[#818CF8]" />
                        <span>Download / Print PDF</span>
                      </button>

                      <a
                        href={buildStudentWhatsAppUrl()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-jade-dark no-border-anim inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[11px] font-bold"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Send on WhatsApp</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Internal Admin Notes & Voucher Redemption */}
              <div className="rounded-xl border border-white/[0.08] bg-[#050508] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] text-[#94A3B8]">
                      VIP Scholarship Voucher:{' '}
                      <span className="font-mono font-bold text-[#C7D2FE]">
                        {reportStudent.voucherCode}
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleVoucherRedeemed(reportStudent.sessionId)}
                    className={`rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                      reportStudent.voucherRedeemed
                        ? 'btn-jade-dark no-border-anim'
                        : 'btn-prestige no-border-anim text-[#C7D2FE]'
                    }`}
                  >
                    <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
                    <span>
                      {reportStudent.voucherRedeemed ? 'Voucher Redeemed ✓' : 'Mark Redeemed'}
                    </span>
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-[#94A3B8]">
                    Internal Admin Notes (Private)
                  </label>
                  <div className="mt-1.5 flex gap-2">
                    <input
                      type="text"
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Private staff notes about follow-up or enrollment..."
                      className="h-9 flex-1 rounded-lg border border-white/[0.1] bg-[#0C0B14] px-3 text-xs text-white focus:border-[#818CF8] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleSaveNote}
                      className="btn-prestige no-border-anim inline-flex items-center gap-1 rounded-lg px-3 text-xs font-semibold text-[#C7D2FE]"
                    >
                      <Save className="h-3.5 w-3.5 text-[#818CF8]" />
                      <span>{noteSaved ? 'Saved' : 'Save'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] bg-[#050508] px-6 py-4">
          <button
            type="button"
            onClick={() => onDeleteStudent(student.sessionId)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-400 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Record</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="btn-prestige no-border-anim rounded-xl px-4 py-2 text-xs font-semibold text-[#C7D2FE]"
          >
            <span>Close Dossier</span>
          </button>
        </div>
      </div>
    </div>
  );
};
