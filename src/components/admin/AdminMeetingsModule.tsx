import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  MapPin,
  Phone,
  Users,
  Video,
} from 'lucide-react';
import { AdminStudentRecord, MeetingStatus } from '../../types/telemetry';

interface AdminMeetingsModuleProps {
  students: AdminStudentRecord[];
  globalSearch: string;
  onUpdateMeetingStatus: (sessionId: string, status: MeetingStatus) => void;
  onInspectStudent: (student: AdminStudentRecord) => void;
}

export const AdminMeetingsModule: React.FC<AdminMeetingsModuleProps> = ({
  students,
  globalSearch,
  onUpdateMeetingStatus,
  onInspectStudent,
}) => {
  const [statusFilter, setStatusFilter] = useState<'All' | MeetingStatus>('All');

  const bookedStudents = useMemo(
    () =>
      students
        .filter((s) => Boolean(s.physicalMeeting))
        .sort((a, b) =>
          (b.physicalMeeting?.bookedAt || '').localeCompare(
            a.physicalMeeting?.bookedAt || ''
          )
        ),
    [students]
  );

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return bookedStudents.filter((s) => {
      const m = s.physicalMeeting!;
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (q) {
        const hay = `${m.bookingId} ${m.studentName} ${m.email || ''} ${m.city || ''} ${m.phoneWhatsApp} ${m.campus} ${m.meetingType || ''} ${m.meetingPlatform || ''} ${m.recommendedSkill} ${m.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookedStudents, statusFilter, globalSearch]);

  const totalBooked = bookedStudents.length;
  const bringingParentsCount = bookedStudents.filter(
    (s) => s.physicalMeeting?.bringingParents
  ).length;
  const confirmedCount = bookedStudents.filter(
    (s) => s.physicalMeeting?.status === 'Confirmed'
  ).length;
  const completedCount = bookedStudents.filter(
    (s) => s.physicalMeeting?.status === 'Completed'
  ).length;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sv-surface-card beam-violet-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Total Booked Appointments
              </span>
              <Calendar className="h-4.5 w-4.5 text-[#C4B5FD]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-white">
              {totalBooked}
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Bringing Parents / Guardian
              </span>
              <Users className="h-4.5 w-4.5 text-[#F59E0B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#FEF08A]">
              {bringingParentsCount}
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-jade-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Confirmed Upcoming
              </span>
              <Clock className="h-4.5 w-4.5 text-[#6EE7B7]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#6EE7B7]">
              {confirmedCount}
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-rev beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Sessions Completed
              </span>
              <CheckCircle2 className="h-4.5 w-4.5 text-[#10B981]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#10B981]">
              {completedCount}
            </p>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="sv-surface-card beam-gold-black beam-slow flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
        <div className="relative z-10">
          <h2 className="font-display text-base font-bold text-white">
            1-on-1 Physical &amp; Online Consultation Bookings
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Manage Wah Cantt physical visits and online Google Meet / Zoom sessions
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2">
          {(['All', 'Pending', 'Confirmed', 'Completed'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'amber-cta no-border-anim'
                  : 'border border-white/[0.08] bg-[#050508] text-[#94A3B8] hover:text-white'
              }`}
            >
              <span>{st}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Bookings Table */}
      <div className="sv-surface-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508]/80 text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-semibold">Booking ID</th>
                <th className="px-4 py-3 font-semibold">Student, Email &amp; Phone</th>
                <th className="px-4 py-3 font-semibold">Date &amp; Time Slot</th>
                <th className="px-4 py-3 font-semibold">Mode &amp; Location</th>
                <th className="px-4 py-3 font-semibold">Bringing Parents</th>
                <th className="px-4 py-3 font-semibold">Recommended Skill</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-[#94A3B8]">
                    No physical counseling bookings match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => {
                  const m = s.physicalMeeting!;
                  return (
                    <tr key={s.sessionId} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5 font-mono font-bold text-[#FEF08A] whitespace-nowrap">
                        {m.bookingId}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => onInspectStudent(s)}
                          className="font-semibold text-white hover:text-[#FEF08A]"
                        >
                          {m.studentName}
                        </button>
                        <p className="mt-0.5 flex items-center gap-1 font-mono text-[11px] text-[#6EE7B7]">
                          <Phone className="h-3 w-3" />
                          <span>{m.phoneWhatsApp}</span>
                        </p>
                        {m.email && (
                          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#93C5FD]">
                            <Mail className="h-3 w-3" />
                            <span>{m.email}</span>
                          </p>
                        )}
                        {m.city && (
                          <p className="mt-0.5 text-[10px] text-[#94A3B8]">
                            City: {m.city}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <p className="font-mono font-semibold text-white">{m.date}</p>
                        <p className="font-mono text-[11px] text-[#F59E0B]">{m.timeSlot}</p>
                      </td>
                      <td className="px-4 py-3.5 max-w-[220px]">
                        <span
                          className={`mb-1 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                            m.meetingType === 'online'
                              ? 'bg-[#2563EB]/20 text-[#93C5FD] border border-[#38BDF8]/40'
                              : 'bg-[#F59E0B]/15 text-[#FEF08A] border border-[#F59E0B]/40'
                          }`}
                        >
                          {m.meetingType === 'online' ? (
                            <Video className="h-3 w-3" />
                          ) : (
                            <MapPin className="h-3 w-3" />
                          )}
                          <span>
                            {m.meetingType === 'online'
                              ? m.meetingPlatform === 'zoom'
                                ? 'Online (Zoom)'
                                : 'Online (Google Meet)'
                              : 'Physical'}
                          </span>
                        </span>
                        <p className="text-[11px] text-[#E2E8F0] line-clamp-2">
                          {m.campus}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${
                            m.bringingParents
                              ? 'bg-[#10B981]/15 text-[#6EE7B7]'
                              : 'bg-white/[0.06] text-[#94A3B8]'
                          }`}
                        >
                          {m.bringingParents ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 max-w-[190px] truncate text-[#E2E8F0]">
                        {m.recommendedSkill}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`font-mono text-[11px] font-bold ${
                            m.status === 'Completed'
                              ? 'text-[#10B981]'
                              : m.status === 'Confirmed'
                              ? 'text-[#6EE7B7]'
                              : 'text-[#FEF08A]'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onUpdateMeetingStatus(s.sessionId, 'Confirmed')}
                            disabled={m.status === 'Confirmed'}
                            className="rounded-lg border border-[#8B5CF6]/40 bg-[#8B5CF6]/15 px-2.5 py-1.5 text-[11px] font-semibold text-[#C4B5FD] hover:bg-[#8B5CF6]/25 disabled:opacity-40"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateMeetingStatus(s.sessionId, 'Completed')}
                            disabled={m.status === 'Completed'}
                            className="btn-jade-dark no-border-anim rounded-lg px-2.5 py-1.5 text-[11px] font-semibold disabled:opacity-40"
                          >
                            <span>Completed</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onInspectStudent(s)}
                            aria-label="Inspect student dossier"
                            className="rounded-lg border border-white/[0.1] bg-[#050508] p-1.5 text-[#94A3B8] hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" />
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
