import React from 'react';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Send,
  Loader2,
  MessageSquare,
} from 'lucide-react';
import type { Draft, Invoice, SystemStatus } from '../types';
import { formatDateTime, formatINR } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

interface ApprovalsViewProps {
  drafts: Draft[];
  invoices: Invoice[];
  systemStatus: SystemStatus | null;
  onApprove: (draftId: string) => Promise<void>;
  onReject: (draftId: string) => Promise<void>;
  actionLoadingId: string | null;
  actionError: string | null;
}

export const ApprovalsView: React.FC<ApprovalsViewProps> = ({
  drafts,
  invoices,
  systemStatus,
  onApprove,
  onReject,
  actionLoadingId,
  actionError,
}) => {
  const pending = drafts.filter((d) => d.status === 'PENDING');
  const resolved = drafts.filter((d) => d.status !== 'PENDING');

  const getAmount = (draft: Draft) => {
    if (draft.amount !== undefined && draft.amount !== null) return draft.amount;
    const inv = invoices.find((i) => i.invoice_id === draft.invoice_id);
    return inv ? inv.outstanding_amount || inv.amount : null;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="glass-panel-glow rounded-2xl p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-violet-500/35 bg-violet-500/15 text-violet-300">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                Human-in-the-Loop Approval Center
              </h1>
              <p className="text-xs text-slate-400">
                Approve or reject AI-generated reminders before SMTP delivery to Mailpit
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/30 px-3.5 py-2 text-xs">
            <MessageSquare className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-slate-300">Telegram Bot:</span>
            <span
              className={
                systemStatus?.telegram?.configured
                  ? 'font-medium text-emerald-300'
                  : 'font-medium text-amber-300'
              }
            >
              {systemStatus?.telegram?.configured ? 'Synced' : 'Local Console Mode'}
            </span>
          </div>
        </div>
      </section>

      {actionError && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Pending Queue */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-white">
            Pending Review Queue ({pending.length})
          </h2>
        </div>

        {pending.length === 0 ? (
          <div className="glass-panel rounded-2xl py-12 text-center">
            <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-400/70" />
            <p className="mt-3 text-sm font-medium text-slate-200">
              Approval queue is clear
            </p>
            <p className="mt-1 text-xs text-slate-500">
              No pending AI drafts require human authorization right now.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {pending.map((draft) => {
              const isBusy = actionLoadingId === draft.draft_id;
              const amt = getAmount(draft);

              return (
                <div
                  key={draft.draft_id}
                  className="glass-panel rounded-2xl p-5 sm:p-6"
                >
                  <div className="flex flex-col justify-between gap-4 border-b border-white/[0.06] pb-4 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-num text-base font-bold text-white">
                          {draft.invoice_id}
                        </span>
                        <StatusBadge status={draft.status} size="md" />
                      </div>
                      <div className="mt-1 text-xs text-slate-300">
                        {draft.customer_name} •{' '}
                        <span className="text-slate-400">{draft.recipient}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wider text-slate-500">
                          Outstanding
                        </div>
                        <div className="font-mono-num text-lg font-bold text-white">
                          {amt !== null ? formatINR(amt) : '—'}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 rounded-2xl border border-white/[0.06] bg-black/40 p-4">
                    <div className="text-xs font-semibold text-violet-200">
                      Subject: {draft.subject}
                    </div>
                    <pre className="mt-3 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-300">
                      {draft.body}
                    </pre>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-mono-num text-[11px] text-slate-500">
                      Generated {formatDateTime(draft.created_at)}
                    </span>

                    <div className="flex items-center gap-2.5">
                      <button
                        onClick={() => onReject(draft.draft_id)}
                        disabled={isBusy}
                        className="inline-flex items-center gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2 text-xs font-semibold text-rose-200 transition hover:bg-rose-500/20 disabled:opacity-50"
                      >
                        <XCircle className="h-4 w-4" />
                        Reject
                      </button>
                      <button
                        onClick={() => onApprove(draft.draft_id)}
                        disabled={isBusy}
                        className="btn-primary-violet inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white disabled:opacity-50"
                      >
                        {isBusy ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        Approve &amp; Send to Mailpit
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Resolved History */}
      {resolved.length > 0 && (
        <section className="glass-panel rounded-2xl p-6">
          <h2 className="font-display text-sm font-semibold text-white">
            Processed Decisions ({resolved.length})
          </h2>
          <div className="mt-4 divide-y divide-white/[0.05]">
            {resolved.map((draft) => (
              <div
                key={draft.draft_id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono-num font-semibold text-white">
                    {draft.invoice_id}
                  </span>
                  <span className="text-slate-300">{draft.customer_name}</span>
                  <span className="text-slate-500">{draft.recipient}</span>
                </div>
                <StatusBadge status={draft.status} />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
