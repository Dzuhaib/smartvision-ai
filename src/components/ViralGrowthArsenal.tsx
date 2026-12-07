import React, { useState } from 'react';
import {
  Award,
  Check,
  Copy,
  Download,
  Flame,
  Gift,
  MessageCircle,
  Share2,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Users,
  X,
} from 'lucide-react';
import { CounselorMode, Language, ViralState } from '../types/career';
import {
  getActiveViralStateSync,
  saveActiveViralStateSync,
  telemetryStore,
} from '../services/telemetryStore';

interface ViralGrowthArsenalProps {
  language: Language;
  counselorMode: CounselorMode;
  studentName: string;
  city: string;
  headlineTitle: string;
  scoreLabel: string;
  voucherCode: string;
}

export const ViralGrowthArsenal: React.FC<ViralGrowthArsenalProps> = ({
  language,
  counselorMode,
  studentName,
  city,
  headlineTitle,
  scoreLabel,
  voucherCode,
}) => {
  const [viral, setViral] = useState<ViralState>(() =>
    getActiveViralStateSync(studentName)
  );
  const [copiedPoll, setCopiedPoll] = useState(false);
  const [copiedStatus, setCopiedStatus] = useState(false);
  const [copiedRef, setCopiedRef] = useState(false);
  const [isPollModalOpen, setIsPollModalOpen] = useState(false);
  const [modalVoted, setModalVoted] = useState<'yes' | 'no' | null>(null);

  const pollUrl = `https://smartvision.pk/poll/${viral.pollId}`;
  const referralUrl = `https://smartvision.pk/?ref=${viral.referralCode}`;

  const updateViral = (next: ViralState) => {
    setViral(next);
    saveActiveViralStateSync(next);
  };

  // A. Anonymous Friend Poll handlers
  const handleActivateOrCopyPoll = async () => {
    const next: ViralState = {
      ...viral,
      pollCreated: true,
    };
    updateViral(next);
    void telemetryStore.recordPollCreated(viral.pollId, headlineTitle, language);
    try {
      await navigator.clipboard.writeText(pollUrl);
    } catch {
      // ignore
    }
    setCopiedPoll(true);
    window.setTimeout(() => setCopiedPoll(false), 2200);
  };

  const handleSharePollWhatsApp = () => {
    const next: ViralState = { ...viral, pollCreated: true };
    updateViral(next);
    void telemetryStore.recordPollCreated(viral.pollId, headlineTitle, language);
    const text =
      language === 'roman'
        ? `Assalam-o-Alaikum dost! Maine Fatima Zara (Smart Vision AI) par apna ${
            counselorMode === 'idea' ? 'startup idea' : 'career path'
          } "${headlineTitle}" check karwaya hai. Sirf 5 seconds mein anonymous vote dein ke kya yeh idea/skill kaam karegi: ${pollUrl}`
        : `Hey friend! I just audited "${headlineTitle}" with Fatima Zara on Smart Vision AI. Give me an anonymous 5-second vote on whether you’d support/buy this: ${pollUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank',
      'noopener,noreferrer'
    );
  };

  const handleCastSimulatedVote = (vote: 'yes' | 'no') => {
    const next: ViralState = {
      ...viral,
      pollCreated: true,
      pollVotesYes: viral.pollVotesYes + (vote === 'yes' ? 1 : 0),
      pollVotesNo: viral.pollVotesNo + (vote === 'no' ? 1 : 0),
    };
    updateViral(next);
    setModalVoted(vote);
  };

  // B. Shareable DNA Card handlers
  const handleCopyDnaStatus = async () => {
    const statusText =
      counselorMode === 'idea'
        ? `Verified by Smart Vision AI (Counselor Fatima Zara) ✅\n💡 Idea Audit: "${headlineTitle}"\n📊 Viability Score: ${scoreLabel}\n📍 ${studentName} · ${city}\nApna idea ya career bhi check karwayein: https://smartvision.pk/?ref=${viral.referralCode}`
        : `Verified by Smart Vision AI (Counselor Fatima Zara) ✅\n🚀 Career DNA: ${headlineTitle}\n🎯 AI Compatibility: ${scoreLabel}\n📍 ${studentName} · ${city}\nApna career roadmap bhi check karwayein: https://smartvision.pk/?ref=${viral.referralCode}`;

    updateViral({ ...viral, dnaCardShared: true });
    void telemetryStore.recordDnaCardShared(headlineTitle, language);
    try {
      await navigator.clipboard.writeText(statusText);
    } catch {
      // ignore
    }
    setCopiedStatus(true);
    window.setTimeout(() => setCopiedStatus(false), 2200);
  };

  const handleDownloadDnaPng = () => {
    updateViral({ ...viral, dnaCardShared: true });
    void telemetryStore.recordDnaCardShared(headlineTitle, language);

    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, 960, 540);
    grad.addColorStop(0, '#050508');
    grad.addColorStop(0.55, '#0C0B14');
    grad.addColorStop(1, '#050508');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 960, 540);

    // Liquid Gold border
    ctx.strokeStyle = '#818CF8';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 912, 492);

    ctx.fillStyle = '#C7D2FE';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('VERIFIED BY SMART VISION AI · COUNSELOR FATIMA ZARA', 60, 82);

    ctx.fillStyle = '#A5B4FC';
    ctx.font = 'bold 26px monospace';
    ctx.fillText(
      counselorMode === 'idea' ? 'FOUNDER IDEA DNA CARD' : 'VERIFIED CAREER DNA CARD',
      60,
      132
    );

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 38px sans-serif';
    const clippedTitle =
      headlineTitle.length > 40 ? `${headlineTitle.slice(0, 40)}...` : headlineTitle;
    ctx.fillText(clippedTitle, 60, 225);

    ctx.fillStyle = '#818CF8';
    ctx.font = 'bold 32px monospace';
    ctx.fillText(scoreLabel, 60, 285);

    ctx.fillStyle = '#E2E8F0';
    ctx.font = '24px sans-serif';
    ctx.fillText(`${studentName} · ${city}`, 60, 365);

    ctx.fillStyle = '#94A3B8';
    ctx.font = '20px monospace';
    ctx.fillText(`VIP Scholarship Code: ${voucherCode}`, 60, 415);

    ctx.fillStyle = '#818CF8';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText(`Join via: smartvision.pk/?ref=${viral.referralCode}`, 60, 468);

    const url = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = url;
    a.download = `smart-vision-dna-${studentName.toLowerCase().replace(/\s+/g, '-')}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  // C. 7-Day Daily Accountability Check-In
  const handleCompleteTodayMission = () => {
    const nextDay = [1, 2, 3, 4, 5, 6, 7].find((d) => !viral.checkedDays.includes(d));
    if (!nextDay) return;
    const nextDays = [...viral.checkedDays, nextDay].sort((a, b) => a - b);
    updateViral({ ...viral, checkedDays: nextDays });
    void telemetryStore.recordDailyCheckin(nextDay, language);
  };

  const handleToggleDay = (day: number) => {
    const exists = viral.checkedDays.includes(day);
    const nextDays = exists
      ? viral.checkedDays.filter((d) => d !== day)
      : [...viral.checkedDays, day].sort((a, b) => a - b);
    updateViral({ ...viral, checkedDays: nextDays });
    if (!exists) {
      void telemetryStore.recordDailyCheckin(day, language);
    }
  };

  // D. Referral Link & Cashback Ladder
  const handleCopyReferralLink = async () => {
    const next: ViralState = { ...viral, referralLinkCopied: true };
    updateViral(next);
    void telemetryStore.recordReferralLinkCopied(
      viral.referralCode,
      viral.paidReferralsCount,
      language
    );
    try {
      await navigator.clipboard.writeText(referralUrl);
    } catch {
      // ignore
    }
    setCopiedRef(true);
    window.setTimeout(() => setCopiedRef(false), 2200);
  };

  const handleSimulateFriendPaid = () => {
    const nextPaid = Math.min(5, viral.paidReferralsCount + 1);
    const nextFriends = Math.max(nextPaid, viral.referredFriendsCount + 1);
    updateViral({
      ...viral,
      paidReferralsCount: nextPaid,
      referredFriendsCount: nextFriends,
      referralLinkCopied: true,
    });
    void telemetryStore.recordReferralLinkCopied(
      viral.referralCode,
      nextPaid,
      language
    );
  };

  const totalVotes = viral.pollVotesYes + viral.pollVotesNo;
  const yesPct = totalVotes > 0 ? Math.round((viral.pollVotesYes / totalVotes) * 100) : 0;

  return (
    <section className="space-y-6">
      <div>
        <p className="font-mono text-xs font-bold text-[#A5B4FC]">
          VIRAL GROWTH &amp; RETENTION ARSENAL
        </p>
        <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white print-text-dark">
          {language === 'roman'
            ? 'Friend Poll, Verified DNA Card, 7-Day Streak & Refer-to-Earn'
            : 'Friend Poll Validator, Verified DNA Card, 7-Day Streak & Cashback Ladder'}
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* A. ANONYMOUS FRIEND POLL VALIDATOR */}
        <div className="sv-surface-card beam-violet-gold beam-thick beam-slow print-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#A5B4FC]">
                <Users className="h-4 w-4 text-[#6366F1]" />
                <span>A. ANONYMOUS FRIEND POLL</span>
              </span>
              <span className="font-mono text-xs font-bold text-[#A5B4FC]">
                {totalVotes} Votes
              </span>
            </div>
            <h3 className="mt-2 font-display text-lg font-bold text-white">
              {language === 'roman'
                ? 'Doston Se Sachai Check Karwayein (Bina Naam Bataye)'
                : 'Get Unfiltered Honest Votes From Friends & WhatsApp Groups'}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-[#94A3B8]">
              {language === 'roman'
                ? 'Log aksar munh par jhooti tareef karte hain. Yeh anonymous poll link bhejein — har vote ke sath aapke friends ko bhi Fatima Zara AI checkup dikhayi dega!'
                : 'Send this anonymous poll link on WhatsApp—friends vote honestly without bias and discover Fatima Zara at the bottom.'}
            </p>

            <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#050508] p-3 font-mono text-xs text-[#A5B4FC] truncate">
              {pollUrl}
            </div>

            {totalVotes > 0 && (
              <div className="mt-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#A5B4FC] font-semibold">
                    Yes, I&apos;d Buy / Support ({viral.pollVotesYes})
                  </span>
                  <span className="font-mono text-white">{yesPct}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#818CF8] to-[#A5B4FC]"
                    style={{ width: `${yesPct}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="no-print relative z-10 mt-5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleActivateOrCopyPoll()}
              className="btn-prestige inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold"
            >
              {copiedPoll ? <Check className="h-3.5 w-3.5 text-[#818CF8]" /> : <Copy className="h-3.5 w-3.5 text-[#A5B4FC]" />}
              <span>{copiedPoll ? 'Poll Link Copied!' : 'Copy Poll Link'}</span>
            </button>
            <button
              type="button"
              onClick={handleSharePollWhatsApp}
              className="btn-jade-dark inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setModalVoted(null);
                setIsPollModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#050508] px-3 py-2.5 text-xs font-semibold text-white hover:border-[#818CF8]/60"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#A5B4FC]" />
              <span>Preview &amp; Vote</span>
            </button>
          </div>
        </div>

        {/* B. SHAREABLE VERIFIED CAREER / FOUNDER DNA CARD */}
        <div className="sv-surface-card beam-gold-black beam-thick beam-slow beam-rev sv-metallic-sweep print-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#C7D2FE]">
                <Award className="h-4 w-4 text-[#818CF8]" />
                <span>B. VERIFIED DNA BADGE</span>
              </span>
              <span className="rounded-md border border-[#818CF8]/30 bg-[#818CF8]/15 px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#A5B4FC]">
                Verified by Smart Vision AI
              </span>
            </div>

            {/* Luxury Mini DNA Card Preview */}
            <div className="mt-4 rounded-xl border border-[#818CF8]/40 bg-gradient-to-br from-[#131120] via-[#050508] to-[#1A1308] p-4 shadow-[0_0_25px_rgba(129,140,248,0.12)]">
              <div className="flex items-center justify-between text-[10px] font-mono text-[#C7D2FE]">
                <span>COUNSELOR FATIMA ZARA · VERIFIED</span>
                <span>{voucherCode}</span>
              </div>
              <p className="mt-2 font-display text-base font-extrabold text-white line-clamp-1">
                {headlineTitle}
              </p>
              <div className="mt-2 flex items-center justify-between text-xs">
                <span className="text-[#E2E8F0]">
                  {studentName} · {city}
                </span>
                <span className="font-mono font-bold text-[#A5B4FC]">
                  {scoreLabel}
                </span>
              </div>
            </div>
          </div>

          <div className="no-print relative z-10 mt-5 flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopyDnaStatus()}
              className="btn-prestige inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold"
            >
              {copiedStatus ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#818CF8]" />
                  <span className="text-[#A5B4FC]">Status Copied!</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5 text-[#A5B4FC]" />
                  <span>Copy WhatsApp Status</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleDownloadDnaPng}
              className="amber-cta inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-extrabold"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download PNG Badge</span>
            </button>
          </div>
        </div>

        {/* C. 7-DAY DAILY ACCOUNTABILITY CHECK-IN WIDGET */}
        <div className="sv-surface-card beam-jade-gold beam-thick beam-slow print-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#C7D2FE]">
                <Flame className="h-4 w-4 text-[#818CF8]" />
                <span>C. 7-DAY ACCOUNTABILITY STREAK</span>
              </span>
              <span className="font-mono text-xs font-bold text-[#A5B4FC]">
                {viral.checkedDays.length}/7 Days Complete
              </span>
            </div>

            <h3 className="mt-2 font-display text-lg font-bold text-white">
              {language === 'roman'
                ? 'Rozana Chota Qadam = 90% Se Ziada Kamyabi'
                : 'Daily Execution Streak Tracker'}
            </h3>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {language === 'roman'
                ? 'Har din ka mission complete kar ke streak lock karein — Fatima Zara aapki consistency track karti hain.'
                : 'Check off each day as you complete your roadmap/validation task.'}
            </p>

            <div className="mt-4 grid grid-cols-7 gap-2">
              {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                const done = viral.checkedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => handleToggleDay(day)}
                    className={`flex flex-col items-center justify-center rounded-xl border py-2.5 text-xs font-bold transition-all ${
                      done
                        ? 'border-[#818CF8] bg-[#818CF8]/20 text-[#A5B4FC] shadow-[0_0_12px_rgba(129,140,248,0.2)]'
                        : 'border-white/[0.08] bg-[#050508] text-[#94A3B8] hover:border-white/25'
                    }`}
                  >
                    <span className="text-[10px]">Day</span>
                    <span className="font-mono text-sm">{day}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={handleCompleteTodayMission}
            disabled={viral.checkedDays.length >= 7}
            className="no-print btn-jade-dark relative z-10 mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold disabled:opacity-50"
          >
            <Check className="h-4 w-4" />
            <span>
              {viral.checkedDays.length >= 7
                ? '7-Day Streak 100% Complete! 🎉'
                : 'Aaj Ka Mission Complete ✅'}
            </span>
          </button>
        </div>

        {/* D. REFER & EARN 3-MILESTONE CASHBACK LADDER */}
        <div className="sv-surface-card beam-gold-black beam-thick beam-slow beam-rev print-surface rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="relative z-10">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#A5B4FC]">
                <Gift className="h-4 w-4 text-[#818CF8]" />
                <span>D. REFER &amp; EARN CASHBACK LADDER</span>
              </span>
              <span className="font-mono text-xs font-bold text-[#C7D2FE]">
                {viral.paidReferralsCount} Friends Joined
              </span>
            </div>

            <div className="mt-3 rounded-xl border border-white/[0.08] bg-[#050508] px-3.5 py-2.5 font-mono text-xs text-[#A5B4FC] truncate">
              {referralUrl}
            </div>

            <div className="mt-4 space-y-2">
              {[
                {
                  target: 1,
                  reward: '1 Paid Friend -> PKR 150 Cashback / Bonus',
                },
                {
                  target: 3,
                  reward: '3 Paid Friends -> PKR 500 Cashback + Live Q&A',
                },
                {
                  target: 5,
                  reward: '5 Paid Friends -> PKR 1,000 Smart Learning Credit',
                },
              ].map((tier) => {
                const unlocked = viral.paidReferralsCount >= tier.target;
                return (
                  <div
                    key={tier.target}
                    className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs ${
                      unlocked
                        ? 'border-[#818CF8]/50 bg-[#818CF8]/12 text-white'
                        : 'border-white/[0.06] bg-[#050508]/75 text-[#94A3B8]'
                    }`}
                  >
                    <span>{tier.reward}</span>
                    <span className="font-mono text-[11px] font-bold">
                      {unlocked ? 'UNLOCKED ✓' : `${viral.paidReferralsCount}/${tier.target}`}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="no-print relative z-10 mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCopyReferralLink()}
              className="amber-cta inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-extrabold"
            >
              {copiedRef ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copiedRef ? 'Referral Link Copied!' : 'Copy Invite Link'}</span>
            </button>
            <button
              type="button"
              onClick={handleSimulateFriendPaid}
              className="btn-prestige inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold"
            >
              <span>+1 Test Referral</span>
            </button>
          </div>
        </div>
      </div>

      {/* INTERACTIVE FRIEND POLL PREVIEW & TEST VOTE MODAL */}
      {isPollModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#050508]/85 p-4 backdrop-blur-md"
        >
          <div className="sv-surface-elevated beam-prism-8 beam-thick beam-slow w-full max-w-lg rounded-2xl p-6 shadow-2xl">
            <div className="relative z-10 flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
              <div>
                <p className="font-mono text-[11px] font-bold text-[#A5B4FC]">
                  ANONYMOUS FRIEND VALIDATION POLL · {viral.pollId}
                </p>
                <h3 className="mt-1 font-display text-lg font-extrabold text-white">
                  {studentName} ne aapse sachai se mashwara manga hai!
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsPollModalOpen(false)}
                className="rounded-lg border border-white/[0.1] p-1.5 text-[#94A3B8] hover:text-white"
                aria-label="Close poll modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative z-10 mt-4 rounded-xl border border-white/[0.08] bg-[#050508] p-4">
              <p className="text-xs text-[#94A3B8]">
                {counselorMode === 'idea' ? 'Proposed Idea:' : 'Selected Career Track:'}
              </p>
              <p className="mt-1 font-display text-base font-bold text-white">
                {headlineTitle}
              </p>
            </div>

            <div className="relative z-10 mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleCastSimulatedVote('yes')}
                className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-bold transition-colors ${
                  modalVoted === 'yes'
                    ? 'border-[#818CF8] bg-[#818CF8]/25 text-white'
                    : 'border-[#818CF8]/40 bg-[#818CF8]/10 text-[#A5B4FC] hover:bg-[#818CF8]/20'
                }`}
              >
                <ThumbsUp className="h-4 w-4" />
                <span>Yes — Solid Idea! ({viral.pollVotesYes})</span>
              </button>
              <button
                type="button"
                onClick={() => handleCastSimulatedVote('no')}
                className={`flex items-center justify-center gap-2 rounded-xl border py-3 text-xs font-bold transition-colors ${
                  modalVoted === 'no'
                    ? 'border-[#818CF8] bg-[#818CF8]/25 text-white'
                    : 'border-[#818CF8]/40 bg-[#818CF8]/10 text-[#C7D2FE] hover:bg-[#818CF8]/20'
                }`}
              >
                <ThumbsDown className="h-4 w-4" />
                <span>Needs Pivot ({viral.pollVotesNo})</span>
              </button>
            </div>

            {/* Viral Bottom CTA seen by every voting friend */}
            <div className="relative z-10 mt-5 rounded-xl border border-[#818CF8]/35 bg-gradient-to-r from-[#818CF8]/15 to-[#050508] p-4 text-center">
              <p className="text-xs font-semibold text-white">
                {language === 'roman'
                  ? 'Apna Career Ya Business Idea Bhi Fatima Zara Se Check Karwayein →'
                  : 'Validate Your Own Career or Business Idea with Fatima Zara →'}
              </p>
              <p className="mt-1 text-[11px] text-[#94A3B8]">
                Smart Vision AI Counselor · Powered by Smart Learning A-to-Z Ecosystem
              </p>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
