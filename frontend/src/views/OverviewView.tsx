import React from 'react';
import {
  Play,
  FileText,
  AlertTriangle,
  Clock,
  Send,
  ArrowUpRight,
  Sparkles,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';
import type { AuditLog, Draft, Invoice, NavTab, SystemStatus } from '../types';
import { formatINR, formatRelativeTime, getDaysOverdue } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

interface OverviewViewProps {
  invoices: Invoice[];
  drafts: Draft[];
  auditLogs: AuditLog[];
  systemStatus: SystemStatus | null;
  isRunningAgent: boolean;
  agentError: string | null;
  onRunAgent: () => void;
  onNavigate: (tab: NavTab) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  invoices,
  drafts,
  auditLogs,
  systemStatus,
  isRunningAgent,
  agentError,
  onRunAgent,
  onNavigate,
}) => {
  const totalInvoices = invoices.length;
  const paidInvoices = invoices.filter((i) => i.status.toLowerCase() === 'paid');
  const overdueInvoices = invoices.filter(
    (i) => i.is_overdue || (i.status.toLowerCase() !== 'paid' && i.outstanding_amount > 0 && getDaysOverdue(i.due_date) > 0)
  );
  const onTrackUnpaid = invoices.filter(
    (i) =>
      i.status.toLowerCase() !== 'paid' &&
      !overdueInvoices.some((o) => o.invoice_id === i.invoice_id)
  );

  const totalAmount = invoices.reduce((sum, inv) => sum + Number(inv.amount || 0), 0);
  const overdueAmount = overdueInvoices.reduce(
    (sum, inv) => sum + Number(inv.outstanding_amount || inv.amount || 0),
    0
  );
  const paidAmount = paidInvoices.reduce((sum, inv) => sum + Number(inv.amount || 0), 0);
  const onTrackAmount = onTrackUnpaid.reduce(
    (sum, inv) => sum + Number(inv.outstanding_amount || inv.amount || 0),
    0
  );

  const pendingApprovals = drafts.filter((d) => d.status === 'PENDING').length;
  const sentFromDrafts = drafts.filter((d) => d.status === 'SENT').length;
  const sentFromAudit = auditLogs.filter((l) => l.action === 'SENT').length;
  const remindersSent = Math.max(sentFromDrafts, sentFromAudit);

  // Donut chart geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = totalInvoices || 1;
  const paidPct = paidInvoices.length / safeTotal;
  const overduePct = overdueInvoices.length / safeTotal;
  const unpaidPct = onTrackUnpaid.length / safeTotal;

  const paidDash = paidPct * circumference;
  const overdueDash = overduePct * circumference;
  const unpaidDash = unpaidPct * circumference;

  const maxOverdueAmt = Math.max(
    ...overdueInvoices.map((i) => Number(i.outstanding_amount || i.amount || 0)),
    1
  );

  // Group recent audit actions for timeline summary
  const actionCounts = auditLogs.reduce<Record<string, number>>((acc, log) => {
    acc[log.action] = (acc[log.action] || 0) + 1;
    return acc;
  }, {});

  const timelineMetrics = [
    {
      label: 'Drafts Generated',
      count: actionCounts['DRAFT_GENERATED'] || 0,
      color: 'from-violet-500 to-purple-500',
    },
    {
      label: 'Telegram Sent',
      count: actionCounts['TELEGRAM_NOTIFICATION_SENT'] || 0,
      color: 'from-cyan-500 to-blue-500',
    },
    {
      label: 'Human Approved',
      count: actionCounts['APPROVED'] || 0,
      color: 'from-indigo-500 to-violet-500',
    },
    {
      label: 'Emails Delivered',
      count: actionCounts['SENT'] || 0,
      color: 'from-emerald-500 to-teal-500',
    },
    {
      label: 'Duplicates Blocked',
      count: actionCounts['DUPLICATE_SKIPPED'] || 0,
      color: 'from-amber-500 to-orange-500',
    },
  ];
  const maxTimelineCount = Math.max(...timelineMetrics.map((m) => m.count), 1);

  return (
    <div className="space-y-6">
      {/* Hero Welcome Banner */}
      <section className="glass-panel-glow relative overflow-hidden rounded-3xl p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-violet-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-cyan-500/10 blur-3xl" />

        <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-[11px] font-medium text-violet-200">
              <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
              <span>INVOICEGUARD Autonomous Receivables Engine</span>
            </div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-4xl">
              Good evening, Administrator.
            </h1>
            <p className="text-sm text-slate-300/90 sm:text-base">
              Your AI invoice operations, under control.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={onRunAgent}
              disabled={isRunningAgent}
              className="btn-primary-violet inline-flex items-center gap-2.5 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isRunningAgent ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Running AI Agent...</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>Run AI Agent</span>
                </>
              )}
            </button>
            <button
              onClick={() => onNavigate('agent')}
              className="inline-flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3.5 text-sm font-medium text-slate-200 transition hover:border-violet-500/40 hover:bg-white/[0.07]"
            >
              <span>Command Center</span>
              <ArrowUpRight className="h-4 w-4 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Live Error or Last Run Strip */}
        {agentError && (
          <div className="relative mt-5 flex items-center gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs text-rose-200">
            <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{agentError}</span>
          </div>
        )}

        {!agentError && systemStatus?.agent?.last_run_at && (
          <div className="relative mt-5 flex flex-wrap items-center gap-4 border-t border-white/[0.07] pt-4 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5 text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Last scan {formatRelativeTime(systemStatus.agent.last_run_at)}
            </span>
            {systemStatus.agent.last_run_summary && (
              <>
                <span>•</span>
                <span>
                  Scanned{' '}
                  <strong className="font-mono-num text-slate-200">
                    {systemStatus.agent.last_run_summary.total_invoices}
                  </strong>{' '}
                  invoices
                </span>
                <span>•</span>
                <span>
                  Overdue{' '}
                  <strong className="font-mono-num text-rose-300">
                    {systemStatus.agent.last_run_summary.overdue_count}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  Skipped{' '}
                  <strong className="font-mono-num text-amber-300">
                    {systemStatus.agent.last_run_summary.skipped_count}
                  </strong>
                </span>
              </>
            )}
          </div>
        )}
      </section>

      {/* 4 KPI Metric Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div
          onClick={() => onNavigate('invoices')}
          className="glass-panel group cursor-pointer rounded-2xl p-5 transition hover:border-violet-500/35"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Total Invoices</span>
            <div className="rounded-xl border border-violet-500/25 bg-violet-500/10 p-2 text-violet-300">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono-num text-3xl font-bold text-white">
              {totalInvoices}
            </span>
            <span className="font-mono-num text-xs text-slate-400">
              {formatINR(totalAmount)}
            </span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
            <span className="text-emerald-300">{paidInvoices.length} paid</span>
            <span>•</span>
            <span>{totalInvoices - paidInvoices.length} open</span>
          </div>
        </div>

        <div
          onClick={() => onNavigate('invoices')}
          className="glass-panel group cursor-pointer rounded-2xl p-5 transition hover:border-rose-500/35"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Overdue Invoices</span>
            <div className="rounded-xl border border-rose-500/25 bg-rose-500/10 p-2 text-rose-300">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono-num text-3xl font-bold text-rose-300">
              {overdueInvoices.length}
            </span>
            <span className="font-mono-num text-xs font-medium text-rose-300/90">
              {formatINR(overdueAmount)}
            </span>
          </div>
          <div className="mt-3 text-[11px] text-slate-400">
            Outstanding past due date
          </div>
        </div>

        <div
          onClick={() => onNavigate('approvals')}
          className="glass-panel group cursor-pointer rounded-2xl p-5 transition hover:border-amber-500/35"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Pending Approvals</span>
            <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-2 text-amber-300">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono-num text-3xl font-bold text-white">
              {pendingApprovals}
            </span>
            <span className="text-[11px] font-medium text-violet-300">
              Human-in-the-loop
            </span>
          </div>
          <div className="mt-3 text-[11px] text-slate-400">
            Awaiting Telegram or Console review
          </div>
        </div>

        <div
          onClick={() => onNavigate('reminders')}
          className="glass-panel group cursor-pointer rounded-2xl p-5 transition hover:border-cyan-500/35"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Reminders Sent</span>
            <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/10 p-2 text-cyan-300">
              <Send className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline justify-between">
            <span className="font-mono-num text-3xl font-bold text-cyan-300">
              {remindersSent}
            </span>
            <span className="text-[11px] text-emerald-300">Mailpit SMTP</span>
          </div>
          <div className="mt-3 text-[11px] text-slate-400">
            Approved &amp; delivered follow-ups
          </div>
        </div>
      </section>

      {/* Analytics Row 1: Payment Status Donut & Overdue Distribution */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Invoice Payment Status Chart */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Invoice Payment Status
              </h3>
              <p className="text-xs text-slate-400">
                Real-time breakdown from Mock ERP
              </p>
            </div>
            <span className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono-num text-[11px] text-slate-300">
              {formatINR(totalAmount)}
            </span>
          </div>

          <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <svg className="h-40 w-40 -rotate-90" viewBox="0 0 140 140">
                <circle
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="14"
                />
                {totalInvoices > 0 && (
                  <>
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="14"
                      strokeDasharray={`${paidDash} ${circumference}`}
                      strokeDashoffset={0}
                      strokeLinecap="round"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth="14"
                      strokeDasharray={`${overdueDash} ${circumference}`}
                      strokeDashoffset={-paidDash}
                      strokeLinecap="round"
                    />
                    <circle
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke="#f59e0b"
                      strokeWidth="14"
                      strokeDasharray={`${unpaidDash} ${circumference}`}
                      strokeDashoffset={-(paidDash + overdueDash)}
                      strokeLinecap="round"
                    />
                  </>
                )}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono-num text-2xl font-bold text-white">
                  {totalInvoices}
                </span>
                <span className="text-[10px] uppercase tracking-wider text-slate-400">
                  Invoices
                </span>
              </div>
            </div>

            <div className="w-full space-y-3">
              <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                  <span className="text-xs text-slate-300">Paid</span>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-xs font-semibold text-white">
                    {paidInvoices.length}
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-400">
                    {formatINR(paidAmount)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                  <span className="text-xs text-slate-300">Overdue</span>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-xs font-semibold text-rose-300">
                    {overdueInvoices.length}
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-400">
                    {formatINR(overdueAmount)}
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3.5 py-2.5">
                <div className="flex items-center gap-2.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  <span className="text-xs text-slate-300">Unpaid (On Track)</span>
                </div>
                <div className="text-right">
                  <div className="font-mono-num text-xs font-semibold text-amber-300">
                    {onTrackUnpaid.length}
                  </div>
                  <div className="font-mono-num text-[10px] text-slate-400">
                    {formatINR(onTrackAmount)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Overdue Invoice Distribution */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Overdue Invoice Distribution
              </h3>
              <p className="text-xs text-slate-400">
                Exposure by customer &amp; days past due
              </p>
            </div>
            <button
              onClick={() => onNavigate('invoices')}
              className="text-xs font-medium text-violet-300 hover:text-violet-200"
            >
              View all →
            </button>
          </div>

          <div className="mt-5 space-y-3.5">
            {overdueInvoices.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-white/10 py-12 text-center text-xs text-slate-500">
                No overdue invoices detected in ERP.
              </div>
            ) : (
              overdueInvoices.map((inv) => {
                const amt = Number(inv.outstanding_amount || inv.amount || 0);
                const widthPct = Math.max((amt / maxOverdueAmt) * 100, 12);
                const daysOverdue = getDaysOverdue(inv.due_date);

                return (
                  <div
                    key={inv.invoice_id}
                    className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs font-semibold text-white">
                            {inv.invoice_id}
                          </span>
                          <span className="truncate text-xs text-slate-300">
                            {inv.customer_name}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          Due {inv.due_date} •{' '}
                          <span className="text-rose-300">{daysOverdue}d overdue</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono-num text-sm font-semibold text-white">
                          {formatINR(amt)}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.05]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-violet-500 via-fuchsia-500 to-rose-500 transition-all duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Analytics Row 2: Reminder Activity Timeline & Recent Invoice Activity */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Reminder Activity Timeline */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Reminder Activity Timeline
              </h3>
              <p className="text-xs text-slate-400">
                Pipeline events recorded in SQLite audit log
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-3.5">
            {timelineMetrics.map((item) => {
              const pct = item.count === 0 ? 0 : Math.max((item.count / maxTimelineCount) * 100, 10);
              return (
                <div key={item.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">{item.label}</span>
                    <span className="font-mono-num font-semibold text-white">
                      {item.count}
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.05]">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${item.color} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent Invoice Activity */}
        <div className="glass-panel rounded-2xl p-6 lg:col-span-7">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-semibold text-white">
                Recent Invoice Activity
              </h3>
              <p className="text-xs text-slate-400">
                Latest automated &amp; human-in-the-loop actions
              </p>
            </div>
            <button
              onClick={() => onNavigate('logs')}
              className="text-xs font-medium text-violet-300 hover:text-violet-200"
            >
              Full audit log →
            </button>
          </div>

          <div className="mt-4 divide-y divide-white/[0.05]">
            {auditLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                No audit activity recorded yet. Run the AI Agent to begin scanning.
              </div>
            ) : (
              auditLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 font-mono-num text-xs font-semibold text-slate-200">
                      {log.invoice_id}
                    </span>
                    <StatusBadge status={log.action} />
                    {log.details && (
                      <span className="truncate text-xs text-slate-400">
                        {log.details}
                      </span>
                    )}
                  </div>
                  <span className="font-mono-num text-[11px] text-slate-500">
                    {formatRelativeTime(log.created_at)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
