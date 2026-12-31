import React, { useState } from 'react';
import {
  Sparkles,
  Mail,
  Eye,
  X,
  CheckCircle2,
  XCircle,
  Loader2,
  Calendar,
} from 'lucide-react';
import type { Draft, Invoice } from '../types';
import { formatDateTime, formatINR } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

interface RemindersViewProps {
  drafts: Draft[];
  invoices: Invoice[];
  onApprove: (draftId: string) => Promise<void>;
  onReject: (draftId: string) => Promise<void>;
  actionLoadingId: string | null;
}

export const RemindersView: React.FC<RemindersViewProps> = ({
  drafts,
  invoices,
  onApprove,
  onReject,
  actionLoadingId,
}) => {
  const [selectedDraft, setSelectedDraft] = useState<Draft | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const getAmount = (draft: Draft) => {
    if (draft.amount !== undefined && draft.amount !== null) return draft.amount;
    const inv = invoices.find((i) => i.invoice_id === draft.invoice_id);
    return inv ? inv.outstanding_amount || inv.amount : null;
  };

  const filtered =
    statusFilter === 'ALL'
      ? drafts
      : drafts.filter((d) => d.status === statusFilter);

  return (
    <div className="space-y-6">
      <section className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-xl font-bold text-white">
            AI Reminder Center
          </h1>
          <p className="text-xs text-slate-400">
            Gemini-generated payment follow-up drafts with full email inspection
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['ALL', 'PENDING', 'SENT', 'REJECTED', 'FAILED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
                statusFilter === st
                  ? 'bg-violet-500/25 text-violet-200 ring-1 ring-violet-400/40'
                  : 'border border-white/[0.07] bg-white/[0.02] text-slate-400 hover:text-white'
              }`}
            >
              {st === 'ALL' ? 'All Drafts' : st}
            </button>
          ))}
        </div>
      </section>

      {filtered.length === 0 ? (
        <section className="glass-panel rounded-2xl py-16 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-violet-400/60" />
          <p className="mt-3 text-sm font-medium text-slate-300">
            No AI reminder drafts found
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Run the AI Agent to scan overdue invoices and generate personalized drafts.
          </p>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((draft) => {
            const amount = getAmount(draft);
            const isBusy = actionLoadingId === draft.draft_id;

            return (
              <div
                key={draft.draft_id}
                className="glass-panel flex flex-col justify-between rounded-2xl p-5 transition hover:border-violet-500/35"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-sm font-bold text-white">
                          {draft.invoice_id}
                        </span>
                        <StatusBadge status={draft.status} />
                      </div>
                      <div className="mt-1 text-xs font-medium text-slate-200">
                        {draft.customer_name}
                      </div>
                      <div className="text-[11px] text-slate-400">{draft.recipient}</div>
                    </div>

                    <div className="text-right">
                      <div className="font-mono-num text-base font-bold text-white">
                        {amount !== null ? formatINR(amount) : '—'}
                      </div>
                      <div className="mt-0.5 flex items-center justify-end gap-1 text-[10px] text-slate-500">
                        <Calendar className="h-3 w-3" />
                        {formatDateTime(draft.created_at)}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-white/[0.06] bg-black/35 p-3.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-medium text-violet-300">
                      <Mail className="h-3.5 w-3.5" />
                      <span className="truncate">{draft.subject}</span>
                    </div>
                    <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-xs leading-relaxed text-slate-300">
                      {draft.body}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.06] pt-3.5">
                  <button
                    onClick={() => setSelectedDraft(draft)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-violet-500/40 hover:text-white"
                  >
                    <Eye className="h-3.5 w-3.5 text-cyan-300" />
                    Inspect Full Email
                  </button>

                  {draft.status === 'PENDING' && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => onReject(draft.draft_id)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Reject
                      </button>
                      <button
                        onClick={() => onApprove(draft.draft_id)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-1.5 text-xs font-semibold text-emerald-200 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30 disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Approve &amp; Send
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Full Email Inspection Modal */}
      {selectedDraft && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel-glow w-full max-w-2xl overflow-hidden rounded-3xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 text-violet-300" />
                <span className="font-display text-sm font-semibold text-white">
                  Complete Email Preview — {selectedDraft.invoice_id}
                </span>
                <StatusBadge status={selectedDraft.status} />
              </div>
              <button
                onClick={() => setSelectedDraft(null)}
                className="rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 p-6 text-xs">
              <div className="space-y-2 rounded-2xl border border-white/[0.07] bg-black/40 p-4">
                <div className="flex gap-2">
                  <span className="w-16 text-slate-500">To:</span>
                  <span className="font-mono-num text-slate-200">
                    {selectedDraft.customer_name} &lt;{selectedDraft.recipient}&gt;
                  </span>
                </div>
                <div className="flex gap-2">
                  <span className="w-16 text-slate-500">Subject:</span>
                  <span className="font-semibold text-white">{selectedDraft.subject}</span>
                </div>
                <div className="flex gap-2">
                  <span className="w-16 text-slate-500">Amount:</span>
                  <span className="font-mono-num text-cyan-300">
                    {getAmount(selectedDraft) !== null
                      ? formatINR(getAmount(selectedDraft))
                      : '—'}
                  </span>
                </div>
              </div>

              <div className="max-h-80 overflow-y-auto rounded-2xl border border-white/[0.07] bg-[#07070c] p-5">
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-200">
                  {selectedDraft.body}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
