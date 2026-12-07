import React from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  DollarSign,
  GraduationCap,
  MessageSquare,
  TrendingUp,
  Users,
} from 'lucide-react';
import { AdminStudentRecord, TelemetryActivityLog } from '../../types/telemetry';
import { AdminVaultOverview } from '../../services/userVaultStore';

interface AdminOverviewProps {
  students: AdminStudentRecord[];
  logs: TelemetryActivityLog[];
  vaultOverview: AdminVaultOverview;
  feePkr: number;
  onInspectStudent: (student: AdminStudentRecord) => void;
  onOpenUsersModule: () => void;
}

export const AdminOverview: React.FC<AdminOverviewProps> = ({
  students,
  logs,
  vaultOverview,
  feePkr,
  onInspectStudent,
  onOpenUsersModule,
}) => {
  const totalSessions = students.length;
  const chatStartedCount = students.filter((s) => s.qaTranscript.length >= 1).length;
  const paywallReachedCount = students.filter(
    (s) => s.status === 'Paywall Reached - Unpaid' || s.status === 'Paid (PKR 99)'
  ).length;
  const paidStudents = students.filter((s) => s.status === 'Paid (PKR 99)');
  const conversionRate =
    paywallReachedCount > 0
      ? Math.round((paidStudents.length / paywallReachedCount) * 100)
      : 0;
  const totalNetRevenue = paidStudents.reduce(
    (sum, s) => sum + (s.payment?.netAmountPkr ?? 0),
    0
  );
  const totalCourseClicks = students.reduce(
    (sum, s) => sum + s.courseClicks.length,
    0
  );
  const studentsWithCourseClick = students.filter((s) => s.courseClicks.length > 0).length;
  const vouchersCopiedOrIssued = students.filter(
    (s) => s.status === 'Paid (PKR 99)' || s.voucherCopied
  ).length;
  const vouchersCopiedCount = students.filter((s) => s.voucherCopied).length;

  const kpis = [
    {
      label: 'Total Website Sessions',
      value: totalSessions.toString(),
      trend: '+18.4%',
      sub: 'Live + historical sessions',
      icon: Users,
      accent: 'text-[#A5B4FC]',
      tone: 'iris',
    },
    {
      label: 'Free Hook Started (Q1-Q4)',
      value: chatStartedCount.toString(),
      trend: `${totalSessions > 0 ? Math.round((chatStartedCount / totalSessions) * 100) : 0}% start`,
      sub: 'Engaged Fatima Zara AI chat',
      icon: MessageSquare,
      accent: 'text-[#C7D2FE]',
      tone: 'gold',
    },
    {
      label: `Paid Conversions (PKR ${feePkr})`,
      value: `${paidStudents.length} (${conversionRate}%)`,
      trend: '+12.1%',
      sub: `${paywallReachedCount} reached paywall`,
      icon: CheckCircle2,
      accent: 'text-[#A5B4FC]',
      tone: 'jade',
    },
    {
      label: 'Total Net Revenue (PKR)',
      value: `PKR ${totalNetRevenue.toLocaleString()}`,
      trend: 'After Fees',
      sub: `Gross PKR ${(paidStudents.length * feePkr).toLocaleString()}`,
      icon: DollarSign,
      accent: 'text-[#A5B4FC]',
      tone: 'jade',
    },
    {
      label: 'Smart Learning Course Clicks',
      value: totalCourseClicks.toString(),
      trend: '+24.0%',
      sub: `${studentsWithCourseClick} high-intent leads`,
      icon: GraduationCap,
      accent: 'text-[#C7D2FE]',
      tone: 'gold',
    },
    {
      label: 'VIP Vouchers Issued / Copied',
      value: `${vouchersCopiedOrIssued} / ${vouchersCopiedCount}`,
      trend: `${vouchersCopiedOrIssued > 0 ? Math.round((vouchersCopiedCount / vouchersCopiedOrIssued) * 100) : 0}% copy`,
      sub: 'Unique SV-VIP codes (PKR 1,000)',
      icon: Award,
      accent: 'text-[#A5B4FC]',
      tone: 'iris',
    },
  ];

  // 1. 5-Stage Conversion Funnel
  const funnelStages = [
    { label: 'Visited Landing', count: totalSessions, color: 'from-[#6366F1] to-[#6366F1]' },
    { label: 'Started AI Chat', count: chatStartedCount, color: 'from-[#A5B4FC] to-[#6366F1]' },
    { label: `Reached PKR ${feePkr} Paywall`, count: paywallReachedCount, color: 'from-[#C7D2FE] to-[#818CF8]' },
    { label: `Paid PKR ${feePkr}`, count: paidStudents.length, color: 'from-[#818CF8] to-[#4F46E5]' },
    { label: 'Clicked Smart Learning Course', count: studentsWithCourseClick, color: 'from-[#818CF8] to-[#818CF8]' },
  ];

  // 2. City-Wise Distribution
  const cityBuckets: Record<string, number> = {
    Lahore: 0,
    Karachi: 0,
    'Islamabad / Rawalpindi': 0,
    Faisalabad: 0,
    'Other Cities': 0,
  };
  students.forEach((s) => {
    const c = s.city.toLowerCase();
    if (c.includes('lahore')) cityBuckets.Lahore += 1;
    else if (c.includes('karachi')) cityBuckets.Karachi += 1;
    else if (c.includes('islamabad') || c.includes('rawalpindi'))
      cityBuckets['Islamabad / Rawalpindi'] += 1;
    else if (c.includes('faisalabad')) cityBuckets.Faisalabad += 1;
    else cityBuckets['Other Cities'] += 1;
  });
  const maxCityCount = Math.max(1, ...Object.values(cityBuckets));

  // 3. Device Access Split Donut
  let mobileOnly = 0;
  let laptopPc = 0;
  let buyingLaptop = 0;
  students.forEach((s) => {
    const d = s.device.toLowerCase();
    if (d.includes('sirf mobile')) mobileOnly += 1;
    else if (d.includes('jald laptop')) buyingLaptop += 1;
    else laptopPc += 1;
  });
  const deviceTotal = Math.max(1, mobileOnly + laptopPc + buyingLaptop);
  const mobileDeg = Math.round((mobileOnly / deviceTotal) * 360);
  const laptopDeg = Math.round((laptopPc / deviceTotal) * 360);

  // 4. Top Recommended Career Tracks
  const trackCounts: Record<string, number> = {};
  students.forEach((s) => {
    if (!s.recommendedSkill || s.recommendedSkill.includes('Pending')) return;
    trackCounts[s.recommendedSkill] = (trackCounts[s.recommendedSkill] || 0) + 1;
  });
  const sortedTracks = Object.entries(trackCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxTrackCount = Math.max(1, ...(sortedTracks.map((t) => t[1])));

  const recentLogs = logs.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Executive Hero */}
      <div className="sv-panel sv-panel-iris rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="sv-kicker">Executive Overview</p>
            <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-white">
              Command Center Pulse
            </h1>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#94A3B8]">
              Live conversion, revenue, and student intent - refreshed from
              Supabase telemetry.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="sv-badge-soft border-[#818CF8]/35 bg-[#818CF8]/10 text-[#A5B4FC]">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#818CF8]" />{' '}
              Live
            </span>
            <span className="sv-badge-soft">PKR {feePkr} / report</span>
            <span className="sv-badge-soft">{students.length} sessions tracked</span>
          </div>
        </div>
      </div>

      {/* Top 6 KPI Stat Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="sv-stat">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#8b93a7]">
                    {kpi.label}
                  </p>
                  <p className="mt-2 font-mono text-2xl font-extrabold tracking-tight text-white">
                    {kpi.value}
                  </p>
                </div>
                <span className={`sv-icon-tile sv-icon-tile-${kpi.tone}`}>
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2">
                <p className="truncate text-[11px] text-[#8b93a7]">{kpi.sub}</p>
                <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-bold text-[#A5B4FC]">
                  <TrendingUp className="h-3 w-3" />
                  {kpi.trend}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Registered User Accounts & Pay-Per-Report Vault Summary */}
      <div className="sv-panel rounded-2xl p-5">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <div>
            <h2 className="font-display text-base font-bold text-white">
              Registered Accounts &amp; Pay-Per-Report Vault Ledger (PKR {feePkr} / Report)
            </h2>
            <p className="text-xs text-[#94A3B8]">
              Live per-user account telemetry across isolated Career &amp; Idea reports
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenUsersModule}
            className="btn-jade-dark no-border-anim rounded-lg px-3 py-1.5 text-xs font-bold transition-colors"
          >
            <span>Inspect Per-User Breakdown →</span>
          </button>
        </div>

        <div className="relative z-10 mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5">
            <p className="text-[11px] text-[#94A3B8]">Total Registered Users</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-white">
              {vaultOverview.totalUsers}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5">
            <p className="text-[11px] text-[#94A3B8]">Paid Career Checks</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-[#C7D2FE]">
              {vaultOverview.totalPaidCareer}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5">
            <p className="text-[11px] text-[#94A3B8]">Paid Idea Checks</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-[#A5B4FC]">
              {vaultOverview.totalPaidIdea}
            </p>
          </div>
          <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5">
            <p className="text-[11px] text-[#94A3B8]">Vault Revenue (PKR)</p>
            <p className="mt-1 font-mono text-xl font-extrabold text-[#A5B4FC]">
              PKR {(vaultOverview.totalPaidReports * feePkr).toLocaleString()}
            </p>
          </div>
        </div>
      </div>

      {/* Charts Grid Row 1 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 5-Stage Conversion Funnel */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-white">
                5-Stage Student Conversion Funnel
              </h2>
              <p className="text-xs text-[#94A3B8]">
                Drop-off telemetry from landing page to Smart Learning course intent
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3.5">
            {funnelStages.map((stage, idx) => {
              const pct =
                totalSessions > 0 ? Math.round((stage.count / totalSessions) * 100) : 0;
              const prevCount = idx > 0 ? funnelStages[idx - 1].count : stage.count;
              const dropPct =
                idx > 0 && prevCount > 0
                  ? Math.round(((prevCount - stage.count) / prevCount) * 100)
                  : 0;

              return (
                <div key={stage.label}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#E2E8F0]">
                      {idx + 1}. {stage.label}
                    </span>
                    <div className="flex items-center gap-3 font-mono">
                      {idx > 0 && dropPct > 0 && (
                        <span className="text-[11px] text-[#C7D2FE]">
                          -{dropPct}% drop
                        </span>
                      )}
                      <span className="font-bold text-white">
                        {stage.count} ({pct}%)
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${stage.color} transition-all duration-500`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Device Access Split Donut */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-5">
          <h2 className="font-display text-lg font-bold text-white">
            Device Access Split
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Q4 routing breakdown across student hardware
          </p>

          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
            {/* CSS Conic Donut Ring */}
            <div
              className="relative flex h-40 w-40 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(#6366F1 0deg ${mobileDeg}deg, #818CF8 ${mobileDeg}deg ${
                  mobileDeg + laptopDeg
                }deg, #818CF8 ${mobileDeg + laptopDeg}deg 360deg)`,
              }}
            >
              <div className="flex h-28 w-28 flex-col items-center justify-center rounded-full bg-[#0C0B14]">
                <span className="font-mono text-2xl font-extrabold text-white">
                  {totalSessions}
                </span>
                <span className="text-[11px] text-[#94A3B8]">Students</span>
              </div>
            </div>

            <div className="w-full space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#E2E8F0]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#6366F1]" />
                  Sirf Mobile Hai
                </span>
                <span className="font-mono font-bold text-white">
                  {mobileOnly} ({Math.round((mobileOnly / deviceTotal) * 100)}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#E2E8F0]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#818CF8]" />
                  Laptop / PC Hai
                </span>
                <span className="font-mono font-bold text-white">
                  {laptopPc} ({Math.round((laptopPc / deviceTotal) * 100)}%)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-[#E2E8F0]">
                  <span className="h-2.5 w-2.5 rounded-sm bg-[#818CF8]" />
                  Jald Laptop Lunga
                </span>
                <span className="font-mono font-bold text-white">
                  {buyingLaptop} ({Math.round((buyingLaptop / deviceTotal) * 100)}%)
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid Row 2 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* City-Wise Student Distribution */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-6">
          <h2 className="font-display text-lg font-bold text-white">
            City-Wise Student Distribution
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Geographic spread across major Pakistani youth hubs
          </p>

          <div className="mt-6 grid grid-cols-5 items-end gap-3 h-44 pt-4">
            {Object.entries(cityBuckets).map(([city, count]) => {
              const heightPct = Math.round((count / maxCityCount) * 100);
              return (
                <div key={city} className="flex h-full flex-col items-center justify-end gap-2">
                  <span className="font-mono text-xs font-bold text-[#A5B4FC]">
                    {count}
                  </span>
                  <div className="w-full max-w-[44px] flex-1 flex items-end rounded-t-lg bg-white/[0.04] overflow-hidden">
                    <div
                      className="w-full rounded-t-lg bg-gradient-to-t from-[#818CF8] to-[#C7D2FE] transition-all duration-500"
                      style={{ height: `${Math.max(10, heightPct)}%` }}
                    />
                  </div>
                  <span className="text-center text-[11px] text-[#94A3B8] leading-tight line-clamp-2">
                    {city.replace('Islamabad / Rawalpindi', 'Isb / Rwp')}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Recommended Career Tracks */}
        <div className="glass-card rounded-2xl p-6 lg:col-span-6">
          <h2 className="font-display text-lg font-bold text-white">
            Top Recommended Career Tracks
          </h2>
          <p className="text-xs text-[#94A3B8]">
            Skills matched most frequently by the AI Counselor engine
          </p>

          <div className="mt-5 space-y-3.5">
            {sortedTracks.map(([trackName, count]) => {
              const widthPct = Math.round((count / maxTrackCount) * 100);
              return (
                <div key={trackName}>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate font-medium text-[#E2E8F0]">
                      {trackName}
                    </span>
                    <span className="font-mono font-bold text-[#A5B4FC] shrink-0">
                      {count} leads
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.06]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#6366F1] to-[#818CF8]"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Viral Growth & Referrals Summary Widget */}
      {(() => {
        const totalPolls = students.reduce(
          (sum, s) => sum + (s.viralTelemetry?.pollsCreated || 0),
          0
        );
        const totalDnaShares = students.reduce(
          (sum, s) => sum + (s.viralTelemetry?.dnaCardsShared || 0),
          0
        );
        const totalCheckins = students.reduce(
          (sum, s) => sum + (s.viralTelemetry?.dailyCheckinsCount || 0),
          0
        );
        const totalActionCopies = students.reduce(
          (sum, s) => sum + (s.viralTelemetry?.actionKitCopiedCount || 0),
          0
        );
        const topReferrers = [...students]
          .filter((s) => (s.viralTelemetry?.referredCount || 0) > 0)
          .sort(
            (a, b) =>
              (b.viralTelemetry?.referredCount || 0) -
              (a.viralTelemetry?.referredCount || 0)
          )
          .slice(0, 4);

        return (
          <div className="glass-card rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-white">
                  Viral Growth, Streaks &amp; Referrals Engine
                </h2>
                <p className="text-xs text-[#94A3B8]">
                  Anonymous Friend Polls, DNA Card Shares, Daily Check-Ins &amp; Referral Leaderboard
                </p>
              </div>
              <span className="font-mono text-xs font-bold text-[#A5B4FC]">
                {students.filter((s) => s.counselorMode === 'idea').length} Idea Mode Founders
              </span>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5">
                <p className="text-[11px] text-[#94A3B8]">Friend Polls Created</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-[#A5B4FC]">
                  {totalPolls}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5">
                <p className="text-[11px] text-[#94A3B8]">DNA Cards Shared</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-[#C7D2FE]">
                  {totalDnaShares}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5">
                <p className="text-[11px] text-[#94A3B8]">7-Day Check-Ins</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-[#A5B4FC]">
                  {totalCheckins}
                </p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#050508]/80 p-3.5">
                <p className="text-[11px] text-[#94A3B8]">Action Kit Scripts Copied</p>
                <p className="mt-1 font-mono text-xl font-extrabold text-white">
                  {totalActionCopies}
                </p>
              </div>
            </div>

            {topReferrers.length > 0 && (
              <div className="mt-4 border-t border-white/[0.06] pt-4">
                <p className="mb-2.5 text-xs font-semibold text-[#E2E8F0]">
                  Top Referrers Leaderboard
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                  {topReferrers.map((refStudent) => (
                    <button
                      key={refStudent.sessionId}
                      type="button"
                      onClick={() => onInspectStudent(refStudent)}
                      className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#050508]/80 px-3.5 py-2.5 text-left hover:border-[#818CF8]/50 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-white">
                          {refStudent.name}
                        </p>
                        <p className="font-mono text-[10px] text-[#94A3B8]">
                          {refStudent.viralTelemetry?.referralCode} · {refStudent.city}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#A5B4FC] shrink-0">
                        {refStudent.viralTelemetry?.referredCount} joined
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Recent Live Activity Mini-Feed */}
      <div className="glass-card rounded-2xl p-6">
        <div className="flex items-center justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div className="flex items-center gap-2.5">
            <Activity className="h-4.5 w-4.5 text-[#C7D2FE]" />
            <h2 className="font-display text-base sm:text-lg font-bold text-white">
              Recent Live Activity Stream (Latest 6 Actions)
            </h2>
          </div>
          <span className="font-mono text-xs text-[#94A3B8]">
            {logs.length} total logged events
          </span>
        </div>

        <div className="mt-3 divide-y divide-white/[0.06]">
          {recentLogs.map((log) => {
            const matchedStudent = students.find((s) => s.sessionId === log.sessionId);
            return (
              <div
                key={log.id}
                className="flex flex-col justify-between gap-2 py-3 text-xs sm:flex-row sm:items-center"
              >
                <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                  <span className="font-mono text-[11px] text-[#94A3B8]">
                    {new Date(log.timestamp).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                  <button
                    type="button"
                    onClick={() => matchedStudent && onInspectStudent(matchedStudent)}
                    className="font-semibold text-[#A5B4FC] hover:underline"
                  >
                    {log.studentName}
                  </button>
                  <span className="font-mono text-[11px] text-[#C7D2FE]">
                    {log.eventType}
                  </span>
                  <span className="text-[#E2E8F0] truncate">{log.description}</span>
                </div>
                <span className="font-mono text-[11px] text-[#94A3B8] shrink-0">
                  {log.devicePlatform}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
