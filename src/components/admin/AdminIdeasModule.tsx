import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  Lightbulb,
  Search,
  ShieldAlert,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import { AdminStudentRecord } from '../../types/telemetry';
import { IDEA_QUESTIONS } from '../../data/ideaData';
import { downloadCsvFile } from '../../services/telemetryStore';

interface AdminIdeasModuleProps {
  students: AdminStudentRecord[];
  globalSearch: string;
  onInspectStudent: (student: AdminStudentRecord) => void;
  onApproveReleaseNow?: (sessionId: string) => void;
}

type IdeaFilterPill =
  | 'all'
  | 'paid'
  | 'report_ready'
  | 'report_pending'
  | 'in_progress';

function computeIdeaProgress(s: AdminStudentRecord): {
  answeredCount: number;
  submitNum: number;
} {
  const detailsCount = Object.keys(s.ideaAnswers?.ideaDetails || {}).length;
  const fieldCount = IDEA_QUESTIONS.filter((q) => {
    const val = s.ideaAnswers?.[q.id];
    return typeof val === 'string' && val.trim().length > 0;
  }).length;
  const transcriptCount = s.qaTranscript.length;
  const answeredCount = Math.min(
    25,
    Math.max(detailsCount, fieldCount, transcriptCount)
  );
  if (answeredCount === 0) return { answeredCount: 0, submitNum: 1 };
  const lastIdx = Math.min(IDEA_QUESTIONS.length - 1, Math.max(0, answeredCount - 1));
  const submitNum = IDEA_QUESTIONS[lastIdx]?.submitNumber || 1;
  return { answeredCount, submitNum };
}

export const AdminIdeasModule: React.FC<AdminIdeasModuleProps> = ({
  students,
  globalSearch,
  onInspectStudent,
  onApproveReleaseNow,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [filterPill, setFilterPill] = useState<IdeaFilterPill>('all');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const ideaStudents = useMemo(
    () =>
      students.filter(
        (s) =>
          s.counselorMode === 'idea' ||
          Boolean(s.ideaAnalysis) ||
          Boolean(s.ideaAnswers && Object.keys(s.ideaAnswers).length > 0)
      ),
    [students]
  );

  const query = (localSearch || globalSearch).trim().toLowerCase();

  const filteredIdeas = useMemo(() => {
    return ideaStudents.filter((s) => {
      if (filterPill === 'paid' && s.status !== 'Paid (PKR 99)') return false;
      if (
        filterPill === 'report_ready' &&
        s.reportStatus !== 'Generated' &&
        s.reportStatus !== 'Published to Vault' &&
        !s.adminGeneratedReport?.content
      ) {
        return false;
      }
      if (
        filterPill === 'report_pending' &&
        (s.reportStatus === 'Generated' ||
          s.reportStatus === 'Published to Vault' ||
          Boolean(s.adminGeneratedReport?.content))
      ) {
        return false;
      }
      if (
        filterPill === 'in_progress' &&
        s.status === 'Paid (PKR 99)' &&
        computeIdeaProgress(s).answeredCount >= 25
      ) {
        return false;
      }

      if (!query) return true;
      const hay = `${s.name} ${s.city} ${s.sessionId} ${s.phoneWhatsApp || ''} ${
        s.ideaAnswers?.coreBusinessIdea || ''
      } ${s.ideaAnswers?.ideaSummary || ''} ${s.ideaAnalysis?.ideaTitle || ''} ${
        s.ideaAnalysis?.ideaCategory || ''
      } ${s.ideaAnalysis?.ideaDescription || ''} ${s.qaTranscript
        .map((q) => q.answerText)
        .join(' ')}`.toLowerCase();
      return hay.includes(query);
    });
  }, [ideaStudents, filterPill, query]);

  const paidIdeasCount = ideaStudents.filter((s) => s.status === 'Paid (PKR 99)').length;
  const reportsReadyCount = ideaStudents.filter(
    (s) =>
      s.reportStatus === 'Published to Vault' ||
      s.reportStatus === 'Generated' ||
      Boolean(s.adminGeneratedReport?.content)
  ).length;
  const avgViability =
    ideaStudents.length > 0
      ? Math.round(
          ideaStudents.reduce((sum, s) => sum + (s.ideaAnalysis?.viabilityScore ?? 0), 0) /
            ideaStudents.length
        )
      : 0;

  const handleExportIdeasCsv = () => {
    const rows = [
      [
        'Session ID',
        'Founder Name',
        'City',
        'Phone / WhatsApp',
        'Core Business Idea',
        'Progress',
        'Capital & Runway',
        'Payment Status',
        'Report Status',
      ],
      ...filteredIdeas.map((s) => {
        const prog = computeIdeaProgress(s);
        return [
          s.sessionId,
          s.name,
          s.city,
          s.phoneWhatsApp || 'N/A',
          s.ideaAnswers?.coreBusinessIdea ||
            s.ideaAnswers?.ideaSummary ||
            s.ideaAnalysis?.ideaDescription ||
            'Pending',
          `Submit ${prog.submitNum}/5 · ${prog.answeredCount}/25 Qs`,
          `${s.ideaAnswers?.initialCapitalBracket || s.ideaAnalysis?.budgetTier || 'Pending'} · ${
            s.ideaAnswers?.financialRunway || ''
          }`,
          s.status,
          s.reportStatus || 'Pending',
        ];
      }),
    ];
    downloadCsvFile(`smart-vision-founders-${Date.now()}.csv`, rows);
  };

  return (
    <div className="space-y-6">
      {/* Top 4 Idea KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sv-surface-card beam-violet-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8]">Total Founders & Ideas</span>
              <Lightbulb className="h-4.5 w-4.5 text-[#C4B5FD]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-white">
              {ideaStudents.length}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {ideaStudents.filter((s) => s.isRealUser).length} live user sessions
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-jade-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8]">Paid (PKR 99) Founders</span>
              <CheckCircle2 className="h-4.5 w-4.5 text-[#10B981]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#6EE7B7]">
              {paidIdeasCount}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">Verified venture audits</p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8]">Reports Ready / Published</span>
              <TrendingUp className="h-4.5 w-4.5 text-[#6EE7B7]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#6EE7B7]">
              {reportsReadyCount}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Avg Viability Score: {avgViability}%
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-rev beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#94A3B8]">Reports Pending Review</span>
              <ShieldAlert className="h-4.5 w-4.5 text-[#F59E0B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#FEF08A]">
              {Math.max(0, ideaStudents.length - reportsReadyCount)}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">1-click AI Report Studio ready</p>
          </div>
        </div>
      </div>

      {/* Search, Filter Pills & Export Bar */}
      <div className="sv-surface-card space-y-4 rounded-2xl p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search founder name, city, or business idea keyword..."
              className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#050508] pl-10 pr-4 text-xs text-white placeholder-[#94A3B8]/60 focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleExportIdeasCsv}
            className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#FEF08A] shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>Export Founders CSV</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All Founders (${ideaStudents.length})` },
              { id: 'paid', label: `Paid (PKR 99) (${paidIdeasCount})` },
              { id: 'report_ready', label: `Report Ready (${reportsReadyCount})` },
              {
                id: 'report_pending',
                label: `Report Pending (${Math.max(0, ideaStudents.length - reportsReadyCount)})`,
              },
              { id: 'in_progress', label: 'In Progress / Drop-Offs' },
            ] as { id: IdeaFilterPill; label: string }[]
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterPill(pill.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filterPill === pill.id
                  ? 'amber-cta no-border-anim'
                  : 'border border-white/[0.08] bg-[#050508] text-[#94A3B8] hover:text-white'
              }`}
            >
              <span>{pill.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Ideas Table */}
      <div className="sv-surface-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 className="font-display text-base font-bold text-white">
            Submitted Ideas &amp; Founders (100% Unmasked Dossiers)
          </h2>
          <span className="font-mono text-xs text-[#FEF08A]">
            {filteredIdeas.length} founders
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508]/80 text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-semibold">Founder &amp; City</th>
                <th className="px-4 py-3 font-semibold">Core Business Idea</th>
                <th className="px-4 py-3 font-semibold">Progress</th>
                <th className="px-4 py-3 font-semibold">Capital &amp; Runway</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold">Report Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredIdeas.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#94A3B8]">
                    No submitted ideas match your current search or filter.
                  </td>
                </tr>
              ) : (
                filteredIdeas.map((s) => {
                  const prog = computeIdeaProgress(s);
                  const coreIdea =
                    s.ideaAnswers?.coreBusinessIdea ||
                    s.ideaAnswers?.ideaSummary ||
                    s.ideaAnalysis?.ideaDescription ||
                    'Idea capture in progress...';
                  const capital =
                    s.ideaAnswers?.initialCapitalBracket ||
                    s.ideaAnalysis?.budgetTier ||
                    'Pending';
                  const runway = s.ideaAnswers?.financialRunway || '';
                  const reportBadge =
                    s.reportStatus === 'Published to Vault'
                      ? {
                          label: 'Published to Vault',
                          cls: 'border-[#10B981]/40 bg-[#10B981]/15 text-[#10B981]',
                        }
                      : s.reportStatus === 'Generated' || s.adminGeneratedReport?.content
                      ? {
                          label: 'Generated',
                          cls: 'border-[#6EE7B7]/40 bg-[#10B981]/15 text-[#6EE7B7]',
                        }
                      : {
                          label: 'Pending',
                          cls: 'border-white/[0.12] bg-white/[0.04] text-[#94A3B8]',
                        };

                  const isAuditLocked =
                    Boolean(s.reportUnlockAt) &&
                    !s.reportApprovedEarly &&
                    nowMs < (s.reportUnlockAt || 0);
                  const remainingSec = isAuditLocked
                    ? Math.max(0, Math.ceil(((s.reportUnlockAt || 0) - nowMs) / 1000))
                    : 0;
                  const remLabel = `${String(Math.floor(remainingSec / 60)).padStart(
                    2,
                    '0'
                  )}:${String(remainingSec % 60).padStart(2, '0')}`;

                  return (
                    <tr key={s.sessionId} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-white">{s.name}</p>
                          {s.isRealUser && (
                            <span className="rounded bg-[#10B981]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#10B981]">
                              LIVE
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#94A3B8]">
                          {s.city} · <span className="font-mono">{s.sessionId}</span>
                        </p>
                      </td>
                      <td className="px-4 py-3.5 max-w-[320px]">
                        <p className="font-medium text-[#E2E8F0] line-clamp-2">
                          {coreIdea}
                        </p>
                        {s.ideaAnalysis?.ideaCategory && (
                          <p className="mt-0.5 text-[10px] text-[#C4B5FD]">
                            {s.ideaAnalysis.ideaCategory}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-[#6EE7B7]">
                          Submit {prog.submitNum}/5 · {prog.answeredCount}/25 Qs
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-[180px]">
                        <p className="truncate font-mono text-[#E2E8F0]">{capital}</p>
                        {runway && (
                          <p className="truncate text-[11px] text-[#94A3B8]">{runway}</p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                            s.status === 'Paid (PKR 99)'
                              ? 'border-[#10B981]/40 bg-[#10B981]/15 text-[#6EE7B7]'
                              : s.status === 'Pending Verification'
                              ? 'border-[#F59E0B]/40 bg-[#F59E0B]/15 text-[#FEF08A]'
                              : 'border-white/[0.1] bg-[#050508] text-[#94A3B8]'
                          }`}
                        >
                          {s.status === 'Paid (PKR 99)'
                            ? 'Verified PKR 99'
                            : s.status === 'Pending Verification'
                            ? 'Pending'
                            : 'Free'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className={`rounded-md border px-2.5 py-1 text-[11px] font-semibold ${reportBadge.cls}`}
                          >
                            {reportBadge.label}
                          </span>
                          {isAuditLocked && (
                            <span className="inline-flex items-center gap-1 rounded border border-[#F59E0B]/45 bg-[#F59E0B]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#FEF08A]">
                              <Clock className="h-3 w-3" />
                              Audit: {remLabel}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isAuditLocked && onApproveReleaseNow && (
                            <button
                              type="button"
                              onClick={() => onApproveReleaseNow(s.sessionId)}
                              className="btn-jade-dark no-border-anim inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold"
                            >
                              <Unlock className="h-3 w-3" />
                              <span>Release Now</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onInspectStudent(s)}
                            className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold text-[#FEF08A]"
                          >
                            <span>Inspect Dossier</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
