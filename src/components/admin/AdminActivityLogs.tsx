import React, { useMemo, useState } from 'react';
import { Download, Trash2 } from 'lucide-react';
import {
  AdminStudentRecord,
  TelemetryActivityLog,
  TelemetryEventType,
} from '../../types/telemetry';
import { downloadCsvFile } from '../../services/telemetryStore';

interface AdminActivityLogsProps {
  logs: TelemetryActivityLog[];
  students: AdminStudentRecord[];
  globalSearch: string;
  onClearLogs: () => void;
  onInspectStudent: (student: AdminStudentRecord) => void;
}

type LogFilterCategory =
  | 'all'
  | 'chat'
  | 'viral'
  | 'payments'
  | 'voice'
  | 'roadmap'
  | 'courses'
  | 'meetings';

const EVENT_COLORS: Record<TelemetryEventType, string> = {
  SESSION_STARTED: 'text-[#94A3B8]',
  PAGE_VISITED: 'text-[#94A3B8]',
  ACCOUNT_SIGNED_UP: 'text-[#A5B4FC]',
  ACCOUNT_LOGGED_IN: 'text-[#A5B4FC]',
  REVIEW_SUBMITTED: 'text-[#A5B4FC]',
  MODE_SELECTED: 'text-[#A5B4FC]',
  LANGUAGE_TOGGLED: 'text-[#A5B4FC]',
  CHAT_STARTED: 'text-[#A5B4FC]',
  QUESTION_ANSWERED: 'text-[#E2E8F0]',
  VOICE_MIC_USED: 'text-[#A5B4FC]',
  PAYWALL_REACHED: 'text-[#C7D2FE]',
  PAYMENT_METHOD_SELECTED: 'text-[#818CF8]',
  PAYMENT_SUBMITTED: 'text-[#C7D2FE]',
  PAYMENT_VERIFIED: 'text-[#818CF8]',
  PAYMENT_REJECTED: 'text-rose-400',
  ROADMAP_GENERATED: 'text-[#818CF8]',
  RESEARCH_STARTED: 'text-[#C7D2FE]',
  VAULT_OPENED: 'text-[#A5B4FC]',
  PDF_DOWNLOADED: 'text-[#A5B4FC]',
  IDEA_SUBMITTED: 'text-[#A5B4FC]',
  ROADMAP_TASK_CHECKED: 'text-[#818CF8]',
  VOUCHER_COPIED: 'text-[#C7D2FE]',
  COURSE_FUNNEL_CLICKED: 'text-[#818CF8]',
  REPORT_EXPORTED: 'text-[#A5B4FC]',
  MEETING_BOOKED: 'text-[#A5B4FC]',
  POLL_CREATED: 'text-[#A5B4FC]',
  DNA_CARD_SHARED: 'text-[#C7D2FE]',
  DAILY_CHECKIN_COMPLETED: 'text-[#818CF8]',
  REFERRAL_LINK_COPIED: 'text-[#818CF8]',
  ACTION_KIT_COPIED: 'text-[#818CF8]',
};

export const AdminActivityLogs: React.FC<AdminActivityLogsProps> = ({
  logs,
  students,
  globalSearch,
  onClearLogs,
  onInspectStudent,
}) => {
  const [category, setCategory] = useState<LogFilterCategory>('all');

  const filteredLogs = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return logs.filter((log) => {
      if (q) {
        const hay = `${log.studentName} ${log.sessionId} ${log.description} ${log.eventType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (category === 'chat') {
        return [
          'CHAT_STARTED',
          'MODE_SELECTED',
          'QUESTION_ANSWERED',
          'LANGUAGE_TOGGLED',
          'IDEA_SUBMITTED',
        ].includes(log.eventType);
      }
      if (category === 'viral') {
        return [
          'IDEA_SUBMITTED',
          'POLL_CREATED',
          'DNA_CARD_SHARED',
          'DAILY_CHECKIN_COMPLETED',
          'REFERRAL_LINK_COPIED',
          'ACTION_KIT_COPIED',
        ].includes(log.eventType);
      }
      if (category === 'payments') {
        return [
          'PAYWALL_REACHED',
          'PAYMENT_METHOD_SELECTED',
          'PAYMENT_SUBMITTED',
          'PAYMENT_VERIFIED',
          'PAYMENT_REJECTED',
        ].includes(log.eventType);
      }
      if (category === 'voice') {
        return log.eventType === 'VOICE_MIC_USED';
      }
      if (category === 'roadmap') {
        return [
          'ROADMAP_GENERATED',
          'ROADMAP_TASK_CHECKED',
          'REPORT_EXPORTED',
        ].includes(log.eventType);
      }
      if (category === 'courses') {
        return ['COURSE_FUNNEL_CLICKED', 'VOUCHER_COPIED'].includes(
          log.eventType
        );
      }
      if (category === 'meetings') {
        return log.eventType === 'MEETING_BOOKED';
      }
      return true;
    });
  }, [logs, category, globalSearch]);

  const filterButtons: { id: LogFilterCategory; label: string }[] = [
    { id: 'all', label: 'All Events' },
    { id: 'viral', label: 'Ideas & Viral Growth' },
    { id: 'chat', label: 'Chat & Q&A' },
    { id: 'payments', label: 'Payments & Paywall' },
    { id: 'voice', label: 'Voice Mic' },
    { id: 'roadmap', label: 'Roadmap & PDF' },
    { id: 'courses', label: 'Smart Learning Courses' },
    { id: 'meetings', label: 'Physical Meetings' },
  ];

  const handleExportLogsCsv = () => {
    const rows = [
      ['Timestamp', 'Session ID', 'Student Name', 'Event Type', 'Description', 'Device/Platform'],
      ...filteredLogs.map((l) => [
        l.timestamp,
        l.sessionId,
        l.studentName,
        l.eventType,
        l.description,
        l.devicePlatform,
      ]),
    ];
    downloadCsvFile(`smart-vision-activity-logs-${Date.now()}.csv`, rows);
  };

  return (
    <div className="space-y-5">
      <div className="sv-surface-card beam-gold-black beam-slow flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="relative z-10 flex flex-wrap items-center gap-2">
          {filterButtons.map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setCategory(btn.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                category === btn.id
                  ? 'amber-cta no-border-anim'
                  : 'border border-white/[0.08] bg-[#050508] text-[#94A3B8] hover:text-white'
              }`}
            >
              <span>{btn.label}</span>
            </button>
          ))}
        </div>

        <div className="relative z-10 flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportLogsCsv}
            className="btn-prestige no-border-anim inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-[#C7D2FE]"
          >
            <Download className="h-3.5 w-3.5 text-[#818CF8]" />
            <span>Export Logs CSV</span>
          </button>

          <button
            type="button"
            onClick={onClearLogs}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear Logs</span>
          </button>
        </div>
      </div>

      <div className="sv-surface-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <h2 className="font-display text-base font-bold text-white">
            Live A-to-Z Website Activity Stream
          </h2>
          <span className="font-mono text-xs text-[#C7D2FE]">
            {filteredLogs.length} events
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508]/80 text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-semibold">Timestamp</th>
                <th className="px-4 py-3 font-semibold">Session / Student</th>
                <th className="px-4 py-3 font-semibold">Event Badge</th>
                <th className="px-4 py-3 font-semibold">Detailed Action Description</th>
                <th className="px-4 py-3 font-semibold">Device / Platform</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#94A3B8]">
                    No telemetry events logged for this filter yet.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const matchedStudent = students.find(
                    (s) => s.sessionId === log.sessionId
                  );
                  return (
                    <tr key={log.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3 font-mono text-[11px] text-[#94A3B8] whitespace-nowrap">
                        {new Date(log.timestamp).toLocaleString([], {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => matchedStudent && onInspectStudent(matchedStudent)}
                          className="text-left font-semibold text-white hover:text-[#C7D2FE]"
                        >
                          {log.studentName}
                        </button>
                        <p className="font-mono text-[10px] text-[#94A3B8]">
                          {log.sessionId}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`font-mono text-[11px] font-bold ${
                            EVENT_COLORS[log.eventType] || 'text-white'
                          }`}
                        >
                          {log.eventType}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[#E2E8F0]">{log.description}</td>
                      <td className="px-4 py-3 font-mono text-[11px] text-[#94A3B8] whitespace-nowrap">
                        {log.devicePlatform}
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
