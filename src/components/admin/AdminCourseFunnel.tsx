import React from 'react';
import { BookOpen, CheckCircle2, GraduationCap, MessageCircle, Ticket } from 'lucide-react';
import { AdminStudentRecord } from '../../types/telemetry';
import { getCounselorConfigSync } from '../../services/telemetryStore';

interface AdminCourseFunnelProps {
  students: AdminStudentRecord[];
  onToggleVoucherRedeemed: (sessionId: string) => void;
  onInspectStudent: (student: AdminStudentRecord) => void;
}

export const AdminCourseFunnel: React.FC<AdminCourseFunnelProps> = ({
  students,
  onToggleVoucherRedeemed,
  onInspectStudent,
}) => {
  const config = getCounselorConfigSync();

  const allClicks = students.flatMap((s) => s.courseClicks);
  const syllabusViews = allClicks.filter((c) => c.action === 'Syllabus Viewed').length;
  const enrollClicks = allClicks.filter((c) => c.action === 'Enroll Clicked').length;
  const whatsappClicks = allClicks.filter((c) => c.action === 'WhatsApp Advisor').length;

  const estimatedPipelinePkr = enrollClicks * 4500 + whatsappClicks * 3500;

  const voucherStudents = students.filter(
    (s) => s.status === 'Paid (PKR 99)' || s.voucherCopied
  );

  return (
    <div className="space-y-6">
      {/* Course Funnel KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sv-surface-card beam-violet-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Course Syllabus Views
              </span>
              <BookOpen className="h-4.5 w-4.5 text-[#A5B4FC]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-white">
              {syllabusViews}
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Enroll on Smart Learning Clicks
              </span>
              <GraduationCap className="h-4.5 w-4.5 text-[#818CF8]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#C7D2FE]">
              {enrollClicks}
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-jade-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Ask Advisor WhatsApp Clicks
              </span>
              <MessageCircle className="h-4.5 w-4.5 text-[#818CF8]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#A5B4FC]">
              {whatsappClicks}
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-rev beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Est. Course Pipeline Value
              </span>
              <Ticket className="h-4.5 w-4.5 text-[#A5B4FC]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-white">
              PKR {estimatedPipelinePkr.toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* VIP Scholarship Voucher Registry */}
      <div className="sv-surface-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              VIP Scholarship Voucher Registry
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Every unique randomized SV-VIP code granting PKR {config.vipDiscountPkr.toLocaleString()} off Smart Learning A-to-Z courses
            </p>
          </div>
          <span className="font-mono text-xs text-[#A5B4FC]">
            {voucherStudents.filter((s) => s.voucherRedeemed).length} redeemed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508]/80 text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-semibold">Voucher Code</th>
                <th className="px-4 py-3 font-semibold">Assigned Student</th>
                <th className="px-4 py-3 font-semibold">Recommended Skill</th>
                <th className="px-4 py-3 font-semibold text-right">Discount Value</th>
                <th className="px-4 py-3 font-semibold">Copy Status</th>
                <th className="px-4 py-3 font-semibold text-right">Redemption Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {voucherStudents.map((s) => (
                <tr key={s.sessionId} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3.5 font-mono font-bold text-[#C7D2FE]">
                    {s.voucherCode}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => onInspectStudent(s)}
                      className="font-semibold text-white hover:text-[#C7D2FE]"
                    >
                      {s.name}
                    </button>
                    <p className="text-[11px] text-[#94A3B8]">{s.city}</p>
                  </td>
                  <td className="px-4 py-3.5 text-[#E2E8F0] max-w-[230px] truncate">
                    {s.recommendedSkill}
                  </td>
                  <td className="px-4 py-3.5 text-right font-mono font-bold text-[#818CF8]">
                    PKR {config.vipDiscountPkr.toLocaleString()}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={
                        s.voucherCopied ? 'font-semibold text-[#A5B4FC]' : 'text-[#94A3B8]'
                      }
                    >
                      {s.voucherCopied ? 'Copied by Student' : 'Issued'}
                    </span>
                  </td>
                  <td className="px-4 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => onToggleVoucherRedeemed(s.sessionId)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-[11px] font-bold transition-colors ${
                        s.voucherRedeemed
                          ? 'btn-jade-dark no-border-anim'
                          : 'border border-white/[0.12] bg-[#050508] text-[#94A3B8] hover:border-[#818CF8]/60 hover:text-white'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>
                        {s.voucherRedeemed ? 'Redeemed' : 'Mark Redeemed'}
                      </span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
