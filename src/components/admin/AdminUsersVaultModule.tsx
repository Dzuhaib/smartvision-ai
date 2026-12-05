import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  ChevronDown,
  ChevronRight,
  DollarSign,
  Lightbulb,
  Search,
  Users,
} from 'lucide-react';
import { AdminVaultOverview } from '../../services/userVaultStore';

interface AdminUsersVaultModuleProps {
  vaultOverview: AdminVaultOverview;
  globalSearch: string;
  feePkr: number;
}

export const AdminUsersVaultModule: React.FC<AdminUsersVaultModuleProps> = ({
  vaultOverview,
  globalSearch,
  feePkr,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);

  const query = (localSearch || globalSearch).trim().toLowerCase();

  const filteredRows = useMemo(() => {
    if (!query) return vaultOverview.userRows;
    return vaultOverview.userRows.filter((row) => {
      const hay = `${row.user.fullName} ${row.user.username} ${row.user.phone} ${row.user.email} ${row.user.id} ${row.sessions
        .map((s) => `${s.title} ${s.transactionId || ''}`)
        .join(' ')}`.toLowerCase();
      return hay.includes(query);
    });
  }, [vaultOverview.userRows, query]);

  return (
    <div className="space-y-6">
      {/* Top 4 Vault KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="sv-surface-card beam-violet-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Total Registered Users
              </span>
              <Users className="h-4.5 w-4.5 text-[#C4B5FD]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-white">
              {vaultOverview.totalUsers}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Verified Username &amp; Mobile accounts
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Total Paid Career Checks
              </span>
              <Briefcase className="h-4.5 w-4.5 text-[#F59E0B]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#FEF08A]">
              {vaultOverview.totalPaidCareer}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Mode A reports unlocked at PKR {feePkr}
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-jade-gold beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Total Paid Idea Checks
              </span>
              <Lightbulb className="h-4.5 w-4.5 text-[#6EE7B7]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#6EE7B7]">
              {vaultOverview.totalPaidIdea}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Mode B idea verifications at PKR {feePkr}
            </p>
          </div>
        </div>

        <div className="sv-surface-card beam-gold-black beam-rev beam-slow no-border-anim rounded-2xl p-5">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#94A3B8]">
                Total Vault Revenue (PKR)
              </span>
              <DollarSign className="h-4.5 w-4.5 text-[#10B981]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-extrabold text-[#10B981]">
              PKR {(vaultOverview.totalPaidReports * feePkr).toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {vaultOverview.totalPaidReports} paid reports × PKR {feePkr}
            </p>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="sv-surface-card rounded-2xl p-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-[#94A3B8]" />
          <input
            type="text"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search full name, @username, mobile number, email, report title, or TID..."
            className="h-10 w-full rounded-xl border border-white/[0.1] bg-[#050508] pl-10 pr-4 text-xs text-white placeholder-[#94A3B8]/60 focus:border-[#F59E0B] focus:outline-none"
          />
        </div>
      </div>

      {/* Per-User Credentials & Activity Table */}
      <div className="sv-surface-card overflow-hidden rounded-2xl">
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Registered Users, Credentials &amp; Pay-Per-Report Breakdown
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Click any row to inspect saved Career &amp; Idea reports, statuses, and Transaction IDs (TID)
            </p>
          </div>
          <span className="font-mono text-xs text-[#FEF08A]">
            {filteredRows.length} users
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-[#050508]/80 text-[#94A3B8]">
              <tr>
                <th className="px-4 py-3 font-semibold">Full Name</th>
                <th className="px-4 py-3 font-semibold">Username</th>
                <th className="px-4 py-3 font-semibold">11-Digit Mobile</th>
                <th className="px-4 py-3 font-semibold">Email</th>
                <th className="px-4 py-3 font-semibold">Password</th>
                <th className="px-4 py-3 font-semibold text-center">Career Checks</th>
                <th className="px-4 py-3 font-semibold text-center">Idea Checks</th>
                <th className="px-4 py-3 font-semibold text-right">Total Paid (PKR)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-[#94A3B8]">
                    No registered user accounts yet. When users sign up on the public site, their credentials, vaults, and PKR {feePkr} report transactions appear here in real time.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => {
                  const isExpanded = expandedUserId === row.user.id;
                  return (
                    <React.Fragment key={row.user.id}>
                      <tr
                        onClick={() =>
                          setExpandedUserId((prev) =>
                            prev === row.user.id ? null : row.user.id
                          )
                        }
                        className="cursor-pointer hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-2">
                            {isExpanded ? (
                              <ChevronDown className="h-4 w-4 text-[#F59E0B] shrink-0" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-[#94A3B8] shrink-0" />
                            )}
                            <div>
                              <p className="font-semibold text-white">
                                {row.user.fullName}
                              </p>
                              <p className="font-mono text-[10px] text-[#94A3B8]">
                                Joined{' '}
                                {new Date(row.user.createdAt).toLocaleDateString([], {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                })}
                              </p>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[11px] font-semibold text-[#C4B5FD]">
                          @{row.user.username || 'legacy'}
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[11px] text-[#E2E8F0]">
                          {row.user.phone || '—'}
                        </td>

                        <td className="px-4 py-3.5 font-mono text-[11px] text-[#94A3B8]">
                          {row.user.email || '—'}
                        </td>

                        <td className="px-4 py-3.5">
                          <span className="font-mono text-[11px] text-[#94A3B8]">
                            Not stored in readable form
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-center font-mono">
                          <span className="font-bold text-[#FEF08A]">
                            {row.careerPaidCount}
                          </span>
                          <span className="text-[#94A3B8]"> / {row.careerTotalCount}</span>
                        </td>

                        <td className="px-4 py-3.5 text-center font-mono">
                          <span className="font-bold text-[#6EE7B7]">
                            {row.ideaPaidCount}
                          </span>
                          <span className="text-[#94A3B8]"> / {row.ideaTotalCount}</span>
                        </td>

                        <td className="px-4 py-3.5 text-right font-mono font-bold text-[#10B981]">
                          PKR {row.totalSpentPkr.toLocaleString()}
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-[#050508]/95">
                          <td colSpan={8} className="px-6 py-4">
                            {row.sessions.length === 0 ? (
                              <p className="text-xs text-[#94A3B8]">
                                This user has created an account but has not started a report session yet.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#94A3B8]">
                                  Saved Vault Sessions for {row.user.fullName} ({row.sessions.length} total)
                                </p>
                                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                                  {row.sessions.map((s) => (
                                    <div
                                      key={s.id}
                                      className="rounded-xl border border-white/[0.08] bg-[#0C0B14] p-3 text-xs"
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-2">
                                          <span
                                            className={`font-mono text-[10px] font-bold ${
                                              s.mode === 'idea'
                                                ? 'text-[#6EE7B7]'
                                                : 'text-[#FEF08A]'
                                            }`}
                                          >
                                            {s.mode === 'idea'
                                              ? 'MODE B · IDEA'
                                              : 'MODE A · CAREER'}
                                          </span>
                                          {s.deletedByUser && (
                                            <span className="rounded border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-[#94A3B8]">
                                              Deleted by User
                                            </span>
                                          )}
                                        </div>
                                        <span
                                          className={`font-semibold ${
                                            s.isPaid
                                              ? 'text-[#10B981]'
                                              : 'text-[#94A3B8]'
                                          }`}
                                        >
                                          {s.status === 'completed'
                                            ? `Completed (PKR ${s.amountPaidPkr || feePkr})`
                                            : s.status === 'in_progress_paid'
                                            ? `In Progress (Paid PKR ${s.amountPaidPkr || feePkr})`
                                            : 'Free Preview'}
                                        </span>
                                      </div>
                                      <p className="mt-1 font-semibold text-white truncate">
                                        {s.title}
                                      </p>
                                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-[#94A3B8]">
                                        <span>
                                          TID: {s.transactionId || 'Unpaid'}
                                        </span>
                                        <span>
                                          {new Date(s.updatedAt).toLocaleString([], {
                                            month: 'short',
                                            day: 'numeric',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })}
                                        </span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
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
