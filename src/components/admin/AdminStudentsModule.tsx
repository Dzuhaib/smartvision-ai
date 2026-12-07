import React, { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Clock, Search, Unlock } from 'lucide-react';
import { AdminStudentRecord } from '../../types/telemetry';

interface AdminStudentsModuleProps {
  students: AdminStudentRecord[];
  globalSearch: string;
  onInspectStudent: (student: AdminStudentRecord) => void;
  onApproveReleaseNow?: (sessionId: string) => void;
}

type StudentFilterPill =
  | 'all'
  | 'paid'
  | 'report_ready'
  | 'report_pending'
  | 'in_progress';

function computeCareerSubmitNumber(s: AdminStudentRecord): number {
  const ans = s.answers || {};
  if (ans.submit10SubAnswers && Object.keys(ans.submit10SubAnswers).length > 0)
    return 10;
  if (ans.submit09SubAnswers && Object.keys(ans.submit09SubAnswers).length > 0)
    return 9;
  if (ans.submit08SubAnswers && Object.keys(ans.submit08SubAnswers).length > 0)
    return 8;
  if (ans.submit07SubAnswers && Object.keys(ans.submit07SubAnswers).length > 0)
    return 7;
  if (ans.submit06SubAnswers && Object.keys(ans.submit06SubAnswers).length > 0)
    return 6;
  if (ans.submit05SubAnswers && Object.keys(ans.submit05SubAnswers).length > 0)
    return 5;
  if (ans.submit04SubAnswers && Object.keys(ans.submit04SubAnswers).length > 0)
    return 4;
  if (ans.submit03SubAnswers && Object.keys(ans.submit03SubAnswers).length > 0)
    return 3;
  if (ans.submit02SubAnswers && Object.keys(ans.submit02SubAnswers).length > 0)
    return 2;
  if (ans.submit01SubAnswers && Object.keys(ans.submit01SubAnswers).length > 0)
    return 1;
  const maxQ = s.qaTranscript.reduce((m, q) => Math.max(m, q.questionNumber), 0);
  return Math.min(10, Math.max(1, maxQ || 1));
}

export const AdminStudentsModule: React.FC<AdminStudentsModuleProps> = ({
  students,
  globalSearch,
  onInspectStudent,
  onApproveReleaseNow,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [filterPill, setFilterPill] = useState<StudentFilterPill>('all');
  const [deviceFilter, setDeviceFilter] = useState<string>('All');
  const [educationFilter, setEducationFilter] = useState<string>('All');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const careerStudents = useMemo(
    () =>
      students.filter((s) => {
        if (s.counselorMode === 'idea') return false;
        const hasSubmittedProof = Boolean(
          s.payment?.transactionId &&
            (s.payment.screenshotDataUrl || s.payment.screenshotHash)
        );
        return (
          s.status === 'Pending Verification' ||
          s.status === 'Paid (PKR 99)' ||
          (s.payment?.verificationStatus === 'REJECTED' &&
            Boolean(s.payment.transactionId || hasSubmittedProof))
        );
      }),
    [students]
  );

  const query = (localSearch || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return careerStudents.filter((s) => {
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
      if (filterPill === 'in_progress' && s.status === 'Paid (PKR 99)') {
        return false;
      }

      if (query) {
        const qaText = s.qaTranscript
          .map((q) => `${q.questionText} ${q.answerText} ${q.hiddenBackendValue || ''}`)
          .join(' ');
        const hay = `${s.name} ${s.city} ${s.voucherCode} ${s.recommendedSkill} ${
          s.sessionId
        } ${s.education} ${s.device} ${qaText}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      if (
        deviceFilter === 'Mobile Only' &&
        !s.device.toLowerCase().includes('mobile')
      ) {
        return false;
      }
      if (
        deviceFilter === 'Laptop/PC' &&
        !s.device.toLowerCase().includes('laptop') &&
        !s.device.toLowerCase().includes('pc')
      ) {
        return false;
      }
      if (
        educationFilter !== 'All' &&
        !s.education.toLowerCase().includes(educationFilter.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [careerStudents, filterPill, query, deviceFilter, educationFilter]);

  const paidCount = careerStudents.filter((s) => s.status === 'Paid (PKR 99)').length;
  const reportReadyCount = careerStudents.filter(
    (s) =>
      s.reportStatus === 'Published to Vault' ||
      s.reportStatus === 'Generated' ||
      Boolean(s.adminGeneratedReport?.content)
  ).length;

  return (
    <div className="space-y-5">
      {/* Search & Filters */}
      <div className="sv-surface-card beam-gold-black beam-slow space-y-4 rounded-2xl p-5">
        <div className="relative z-10 space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
            <div className="relative md:col-span-6">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search student name, city, SV-VIP code, or any Q&A answer..."
                className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#050508] pl-10 pr-4 text-xs text-white placeholder-[#94A3B8]/60 focus:border-[#818CF8] focus:outline-none"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={deviceFilter}
                onChange={(e) => setDeviceFilter(e.target.value)}
                aria-label="Filter by device"
                className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#050508] px-3 text-xs text-white focus:border-[#818CF8] focus:outline-none"
              >
                <option value="All">All Devices</option>
                <option value="Mobile Only">Mobile Only</option>
                <option value="Laptop/PC">Laptop / PC</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={educationFilter}
                onChange={(e) => setEducationFilter(e.target.value)}
                aria-label="Filter by education"
                className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#050508] px-3 text-xs text-white focus:border-[#818CF8] focus:outline-none"
              >
                <option value="All">All Education</option>
                <option value="Matric">Matric</option>
                <option value="Inter">Inter</option>
                <option value="Bachelors">Bachelors</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All Students (${careerStudents.length})` },
                { id: 'paid', label: `Paid (PKR 99) (${paidCount})` },
                { id: 'report_ready', label: `Report Ready (${reportReadyCount})` },
                {
                  id: 'report_pending',
                  label: `Report Pending (${Math.max(0, careerStudents.length - reportReadyCount)})`,
                },
                { id: 'in_progress', label: 'In Progress' },
              ] as { id: StudentFilterPill; label: string }[]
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
      </div>

      {/* Student Data Table */}
      <div className="sv-surface-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 className="font-display text-base font-bold text-white">
            Students &amp; Complete 7-Submit (27-Q) Psychometric Inspector
          </h2>
          <span className="font-mono text-xs text-[#C7D2FE]">
            Showing {filtered.length} of {careerStudents.length} students
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508]/80 text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-semibold">Student, Age &amp; City</th>
                <th className="px-4 py-3 font-semibold">Education &amp; Device</th>
                <th className="px-4 py-3 font-semibold">Progress</th>
                <th className="px-4 py-3 font-semibold">Payment</th>
                <th className="px-4 py-3 font-semibold">Report Status</th>
                <th className="px-4 py-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#94A3B8]">
                    No student profiles match the current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const submitNum = computeCareerSubmitNumber(s);
                  const reportBadge =
                    s.reportStatus === 'Published to Vault'
                      ? {
                          label: 'Published to Vault',
                          cls: 'border-[#818CF8]/40 bg-[#818CF8]/15 text-[#818CF8]',
                        }
                      : s.reportStatus === 'Generated' || s.adminGeneratedReport?.content
                      ? {
                          label: 'Generated',
                          cls: 'border-[#A5B4FC]/40 bg-[#818CF8]/15 text-[#A5B4FC]',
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
                    <tr
                      key={s.sessionId}
                      className="hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-white">{s.name}</p>
                          {s.isRealUser && (
                            <span className="rounded bg-[#818CF8]/20 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#818CF8]">
                              LIVE
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[11px] text-[#94A3B8]">
                          {s.ageGroup} · {s.city} · {s.sessionId}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 max-w-[240px]">
                        <p className="truncate font-medium text-[#E2E8F0]">{s.education}</p>
                        <p className="truncate text-[11px] text-[#94A3B8]">{s.device}</p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className="font-mono font-bold text-[#C7D2FE]">
                          Submit {submitNum}/10
                        </span>
                        <p className="text-[11px] text-[#94A3B8]">
                          {s.qaTranscript.length} recorded Qs
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${
                            s.status === 'Paid (PKR 99)'
                              ? 'border-[#818CF8]/40 bg-[#818CF8]/15 text-[#A5B4FC]'
                              : s.status === 'Pending Verification'
                              ? 'border-[#818CF8]/40 bg-[#818CF8]/15 text-[#C7D2FE]'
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
                            <span className="inline-flex items-center gap-1 rounded border border-[#818CF8]/45 bg-[#818CF8]/15 px-2 py-0.5 font-mono text-[10px] font-bold text-[#C7D2FE]">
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
                            className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-semibold text-[#C7D2FE]"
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
