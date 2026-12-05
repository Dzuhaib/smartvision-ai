import React, { useState } from 'react';
import {
  Check,
  Copy,
  HelpCircle,
  Megaphone,
  MessageSquare,
  Zap,
} from 'lucide-react';
import { DayOneActionKitData, Language } from '../types/career';
import { telemetryStore } from '../services/telemetryStore';

interface DayOneActionKitProps {
  kit: DayOneActionKitData;
  language: Language;
  modeLabel: string;
}

export const DayOneActionKit: React.FC<DayOneActionKitProps> = ({
  kit,
  language,
  modeLabel,
}) => {
  const [activeTab, setActiveTab] = useState<'scripts' | 'hooks' | 'survey'>('scripts');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (id: string, text: string, tabName: string) => {
    void telemetryStore.recordActionKitCopied(`${modeLabel} · ${tabName}`, language);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard fallback
    }
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section className="sv-surface-card beam-violet-gold beam-thick beam-slow print-surface rounded-2xl p-5 sm:p-8">
      <div className="relative z-10 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-5 sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#FEF08A]">
            <Zap className="h-3.5 w-3.5 text-[#F59E0B]" />
            <span>DAY-1 ACTION KIT · READY TO LAUNCH</span>
          </p>
          <h2 className="mt-1 font-display text-xl sm:text-2xl font-extrabold text-white print-text-dark">
            {language === 'roman'
              ? 'Ready-Made Scripts, Ad Hooks & Discovery Questions'
              : 'Copy-Paste Pitch Scripts, Ad Hooks & Buyer Questions'}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#94A3B8]">
            {language === 'roman'
              ? 'Sochna band karein — sirf 1-click Copy karein aur aaj hi pehle 10 logon ko bhejein.'
              : 'Skip writer’s block — click Copy Ready Script and message your first 10 prospects today.'}
          </p>
        </div>

        {/* 3 Action Kit Tabs */}
        <div className="no-print flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('scripts')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
              activeTab === 'scripts'
                ? 'amber-cta'
                : 'border border-white/[0.12] bg-[#050508] text-[#94A3B8] hover:text-white'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
            <span>WhatsApp &amp; Client Pitches</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('hooks')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
              activeTab === 'hooks'
                ? 'amber-cta'
                : 'border border-white/[0.12] bg-[#050508] text-[#94A3B8] hover:text-white'
            }`}
          >
            <Megaphone className="h-3.5 w-3.5" />
            <span>{kit.secondaryTabTitle}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('survey')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-all ${
              activeTab === 'survey'
                ? 'amber-cta'
                : 'border border-white/[0.12] bg-[#050508] text-[#94A3B8] hover:text-white'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span>5 Discovery Questions</span>
          </button>
        </div>
      </div>

      {/* Tab 1: WhatsApp & Client Pitch Scripts */}
      {activeTab === 'scripts' && (
        <div className="relative z-10 mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {kit.whatsappScripts.map((item, idx) => {
            const id = `script-${idx}`;
            const isCopied = copiedId === id;
            return (
              <div
                key={item.title}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#050508]/85 p-5"
              >
                <div>
                  <span className="font-mono text-[11px] font-bold text-[#6EE7B7]">
                    Script 0{idx + 1}
                  </span>
                  <h3 className="mt-1 font-display text-base font-bold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-3 whitespace-pre-line rounded-lg border border-white/[0.06] bg-[#0C0B14] p-3.5 text-xs leading-relaxed text-[#E2E8F0]">
                    {item.script}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy(id, item.script, item.title)}
                  className="no-print btn-jade-dark mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#10B981]" />
                      <span className="text-[#6EE7B7]">Copied Ready Script!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy Ready Script</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 2: Ad Hooks or Upwork/Fiverr Bio */}
      {activeTab === 'hooks' && (
        <div className="relative z-10 mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
          {kit.secondaryCards.map((card, idx) => {
            const id = `hook-${idx}`;
            const isCopied = copiedId === id;
            return (
              <div
                key={card.title}
                className="flex flex-col justify-between rounded-xl border border-white/[0.08] bg-[#050508]/85 p-5"
              >
                <div>
                  <h3 className="font-display text-sm font-bold text-[#FEF08A]">
                    {card.title}
                  </h3>
                  <p className="mt-3 whitespace-pre-line rounded-lg border border-white/[0.06] bg-[#0C0B14] p-3.5 text-xs leading-relaxed text-[#E2E8F0]">
                    {card.copy}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy(id, card.copy, card.title)}
                  className="no-print btn-prestige mt-4 inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold transition-colors"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#10B981]" />
                      <span className="text-[#6EE7B7]">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#FDE047]" />
                      <span>Copy Ready Script</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Tab 3: 5 Customer Discovery Survey Questions */}
      {activeTab === 'survey' && (
        <div className="relative z-10 mt-5 rounded-xl border border-white/[0.08] bg-[#050508]/85 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
            <h3 className="font-display text-sm sm:text-base font-bold text-white">
              5 Customer Discovery Questions (Never Pitch Too Early — Ask These First)
            </h3>
            <button
              type="button"
              onClick={() =>
                void handleCopy(
                  'all-survey',
                  kit.surveyQuestions.join('\n'),
                  '5 Customer Discovery Questions'
                )
              }
              className="no-print btn-jade-dark inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold"
            >
              {copiedId === 'all-survey' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#10B981]" />
                  <span className="text-[#6EE7B7]">All 5 Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy All 5 Questions</span>
                </>
              )}
            </button>
          </div>
          <ul className="mt-4 space-y-2.5">
            {kit.surveyQuestions.map((q) => (
              <li
                key={q}
                className="rounded-lg border border-white/[0.06] bg-[#0C0B14] px-4 py-3 text-xs sm:text-sm text-[#E2E8F0]"
              >
                {q}
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};
