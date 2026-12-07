import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  LifeBuoy,
  Mail,
  MessageSquare,
  Phone,
  RotateCcw,
  User,
} from 'lucide-react';
import { SupportQueryRecord } from '../../types/telemetry';

interface AdminSupportQueriesModuleProps {
  queries: SupportQueryRecord[];
  globalSearch: string;
  onMarkResolved: (id: string) => Promise<void> | void;
  onReopenQuery?: (id: string) => Promise<void> | void;
}

export const AdminSupportQueriesModule: React.FC<
  AdminSupportQueriesModuleProps
> = ({ queries, globalSearch, onMarkResolved, onReopenQuery }) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'new' | 'resolved'>(
    'all'
  );
  const [busyId, setBusyId] = useState<string | null>(null);

  const newCount = useMemo(
    () => queries.filter((q) => q.status === 'new').length,
    [queries]
  );
  const resolvedCount = useMemo(
    () => queries.filter((q) => q.status === 'resolved').length,
    [queries]
  );

  const filteredQueries = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return queries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.phone.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });
  }, [queries, statusFilter, globalSearch]);

  const handleStatusChange = async (id: string, next: 'resolved' | 'new') => {
    setBusyId(id);
    try {
      if (next === 'resolved') {
        await onMarkResolved(id);
      } else if (onReopenQuery) {
        await onReopenQuery(id);
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & KPI Summary */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-[#818CF8]" />
            <span>Help &amp; Support Queries</span>
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Public user questions, payment verification requests, and counseling inquiries submitted via Help &amp; Support Center.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-white/10 bg-[#0C0B14] px-3.5 py-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
              Total
            </div>
            <div className="text-lg font-extrabold text-white">{queries.length}</div>
          </div>
          <div className="rounded-xl border border-[#818CF8]/40 bg-[#818CF8]/10 px-3.5 py-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#C7D2FE]">
              New / Unread
            </div>
            <div className="text-lg font-extrabold text-[#818CF8]">{newCount}</div>
          </div>
          <div className="rounded-xl border border-[#818CF8]/35 bg-[#818CF8]/10 px-3.5 py-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[#A5B4FC]">
              Resolved
            </div>
            <div className="text-lg font-extrabold text-[#818CF8]">
              {resolvedCount}
            </div>
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(['all', 'new', 'resolved'] as const).map((tab) => {
          const active = statusFilter === tab;
          const label =
            tab === 'all'
              ? `All (${queries.length})`
              : tab === 'new'
              ? `New (${newCount})`
              : `Resolved (${resolvedCount})`;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`no-border-anim rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-colors ${
                active
                  ? 'border-[#4F46E5]/70 bg-[#4F46E5]/20 text-white'
                  : 'border-white/10 bg-[#0C0B14] text-[#94A3B8] hover:text-white'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Queries List */}
      {filteredQueries.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#0C0B14] p-8 text-center">
          <LifeBuoy className="mx-auto h-8 w-8 text-[#64748B] mb-2" />
          <p className="text-sm font-semibold text-white">No support queries found</p>
          <p className="text-xs text-[#94A3B8] mt-1">
            When visitors submit questions from the Help &amp; Support Center modal, they will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5">
          {filteredQueries.map((item) => {
            const isNew = item.status === 'new';
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                  isNew
                    ? 'border-[#818CF8]/45 bg-[#0C0B14]'
                    : 'border-white/10 bg-[#08080D]'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border ${
                          isNew
                            ? 'border-[#818CF8]/50 bg-[#818CF8]/15 text-[#C7D2FE]'
                            : 'border-[#818CF8]/40 bg-[#818CF8]/15 text-[#A5B4FC]'
                        }`}
                      >
                        {isNew ? (
                          <Clock className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {isNew ? 'New' : 'Resolved'}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748B]">
                        {item.id}
                      </span>
                      <span className="text-[11px] text-[#94A3B8]">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-[#CBD5E1]">
                      <span className="inline-flex items-center gap-1.5 font-bold text-white">
                        <User className="h-3.5 w-3.5 text-[#818CF8]" />
                        {item.fullName}
                      </span>
                      <span className="inline-flex items-center gap-1.5 font-mono text-[#C7D2FE]">
                        <Phone className="h-3.5 w-3.5 text-[#818CF8]" />
                        {item.phone}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-[#93C5FD]">
                        <Mail className="h-3.5 w-3.5 text-[#818CF8]" />
                        {item.email}
                      </span>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#050508] p-3 text-xs sm:text-sm text-[#E2E8F0] leading-relaxed whitespace-pre-wrap">
                      <div className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#94A3B8]">
                        <MessageSquare className="h-3 w-3 text-[#818CF8]" />
                        Message
                      </div>
                      {item.message}
                    </div>
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-end gap-2 shrink-0">
                    {isNew ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusChange(item.id, 'resolved')}
                        className="no-border-anim inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#818CF8] to-[#4F46E5] px-3.5 py-2 text-xs font-extrabold text-white hover:opacity-95 disabled:opacity-50 transition-opacity"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        <span>{isBusy ? 'Saving...' : 'Mark Resolved'}</span>
                      </button>
                    ) : (
                      onReopenQuery && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleStatusChange(item.id, 'new')}
                          className="no-border-anim inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#050508] px-3 py-1.5 text-xs font-bold text-[#94A3B8] hover:text-white disabled:opacity-50 transition-colors"
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span>{isBusy ? 'Saving...' : 'Reopen'}</span>
                        </button>
                      )
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
