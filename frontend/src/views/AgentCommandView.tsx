import React, { useEffect, useState } from 'react';
import {
  Play,
  Cpu,
  CheckCircle2,
  XCircle,
  Loader2,
  Database,
  AlertTriangle,
  Sparkles,
  Send,
  Mail,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import type { AgentRunResponse, Draft, SystemStatus } from '../types';
import { formatDateTime } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

interface AgentCommandViewProps {
  systemStatus: SystemStatus | null;
  drafts: Draft[];
  isRunning: boolean;
  runResult: AgentRunResponse | null;
  runError: string | null;
  onRunAgent: () => void;
}

const PIPELINE_STEPS = [
  {
    id: 1,
    title: 'Fetch invoices from ERP',
    description: 'Query Mock ERP REST API on port 8001 with X-API-Key authentication.',
    icon: Database,
  },
  {
    id: 2,
    title: 'Identify overdue invoices',
    description: 'Evaluate due dates, payment status, and outstanding INR balances.',
    icon: AlertTriangle,
  },
  {
    id: 3,
    title: 'Analyze invoice information',
    description: 'Check pending drafts and 7-day SQLite cooldown to prevent duplicates.',
    icon: ShieldAlert,
  },
  {
    id: 4,
    title: 'Generate AI reminder drafts',
    description: 'Synthesize polite, context-aware follow-ups via Google Gemini.',
    icon: Sparkles,
  },
  {
    id: 5,
    title: 'Send approval requests to Telegram',
    description: 'Dispatch interactive Approve / Reject inline controls to authorized user.',
    icon: Send,
  },
  {
    id: 6,
    title: 'Deliver approved reminders to Mailpit',
    description: 'Transmit human-approved drafts over SMTP (port 1025) to Mailpit inbox.',
    icon: Mail,
  },
];

export const AgentCommandView: React.FC<AgentCommandViewProps> = ({
  systemStatus,
  drafts,
  isRunning,
  runResult,
  runError,
  onRunAgent,
}) => {
  const [activeStep, setActiveStep] = useState<number>(0);

  // Animate through pipeline steps while the real POST /run request is in-flight
  useEffect(() => {
    if (!isRunning) {
      setActiveStep(0);
      return;
    }
    setActiveStep(1);
    const interval = setInterval(() => {
      setActiveStep((prev) => (prev < 5 ? prev + 1 : prev));
    }, 650);
    return () => clearInterval(interval);
  }, [isRunning]);

  const effectiveResult = runResult || systemStatus?.agent?.last_run_summary || null;
  const effectiveError = runError || systemStatus?.agent?.last_run_error || null;
  const lastRunAt = systemStatus?.agent?.last_run_at;

  const totalScanned = effectiveResult?.total_invoices ?? 0;
  const overdueDetected = effectiveResult?.overdue_count ?? 0;
  const remindersGenerated =
    effectiveResult?.generated_count ??
    (effectiveResult
      ? effectiveResult.drafts.filter((d) => d.status !== 'SKIPPED').length
      : 0);
  const duplicatesPrevented = effectiveResult?.skipped_count ?? 0;
  const sentCount = drafts.filter((d) => d.status === 'SENT').length;

  const getStepState = (stepId: number): 'running' | 'completed' | 'error' | 'waiting' => {
    if (isRunning) {
      if (stepId < activeStep) return 'completed';
      if (stepId === activeStep) return 'running';
      return 'waiting';
    }
    if (effectiveError) {
      return stepId === 1 ? 'error' : 'waiting';
    }
    if (effectiveResult) {
      if (stepId === 6) {
        return sentCount > 0 ? 'completed' : 'waiting';
      }
      return 'completed';
    }
    return 'waiting';
  };

  return (
    <div className="space-y-6">
      {/* Command Header */}
      <section className="glass-panel-glow relative overflow-hidden rounded-3xl p-6 sm:p-8">
        {isRunning && (
          <div className="pointer-events-none absolute inset-x-0 top-0 h-[2px] overflow-hidden bg-violet-500/20">
            <div className="animate-scan h-full w-1/2 bg-gradient-to-r from-transparent via-cyan-400 to-transparent" />
          </div>
        )}

        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-violet-500/35 bg-violet-500/15 text-violet-300">
                <Cpu className={`h-5 w-5 ${isRunning ? 'animate-pulse text-cyan-300' : ''}`} />
              </div>
              <div>
                <div className="flex items-center gap-2.5">
                  <h1 className="font-display text-xl font-bold text-white sm:text-2xl">
                    AI Agent Command Center
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                      isRunning
                        ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                        : effectiveError
                        ? 'border-rose-500/40 bg-rose-500/15 text-rose-200'
                        : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isRunning
                          ? 'animate-ping bg-cyan-400'
                          : effectiveError
                          ? 'bg-rose-400'
                          : 'bg-emerald-400'
                      }`}
                    />
                    {isRunning ? 'Processing' : effectiveError ? 'Error' : 'Standby Ready'}
                  </span>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock className="h-3.5 w-3.5 text-slate-500" />
                  Last execution: {formatDateTime(lastRunAt)}
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={onRunAgent}
            disabled={isRunning}
            className="btn-primary-violet inline-flex items-center justify-center gap-2.5 rounded-2xl px-6 py-3.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Executing Pipeline...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>Run Agent</span>
              </>
            )}
          </button>
        </div>

        {/* 4 Telemetry Counters */}
        <div className="mt-6 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/[0.07] bg-black/35 p-4">
            <div className="text-[11px] font-medium text-slate-400">
              Total Invoices Scanned
            </div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-white">
              {totalScanned}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/35 p-4">
            <div className="text-[11px] font-medium text-slate-400">
              Overdue Invoices Detected
            </div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-rose-300">
              {overdueDetected}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/35 p-4">
            <div className="text-[11px] font-medium text-slate-400">
              Reminders Generated
            </div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-violet-300">
              {remindersGenerated}
            </div>
          </div>
          <div className="rounded-2xl border border-white/[0.07] bg-black/35 p-4">
            <div className="text-[11px] font-medium text-slate-400">
              Duplicate Reminders Prevented
            </div>
            <div className="mt-1.5 font-mono-num text-2xl font-bold text-amber-300">
              {duplicatesPrevented}
            </div>
          </div>
        </div>
      </section>

      {/* Error Alert if API failed */}
      {effectiveError && (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-xs text-rose-200">
          <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <div>
            <div className="font-semibold text-rose-100">Agent Execution Error</div>
            <div className="mt-1 font-mono-num text-rose-200/90">{effectiveError}</div>
          </div>
        </div>
      )}

      {/* Visual 6-Step Processing Sequence */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Autonomous Processing Sequence
            </h2>
            <p className="text-xs text-slate-400">
              End-to-end execution pipeline from ERP ingestion to Mailpit delivery
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {PIPELINE_STEPS.map((step) => {
            const Icon = step.icon;
            const state = getStepState(step.id);

            return (
              <div
                key={step.id}
                className={`relative rounded-2xl border p-4 transition-all duration-300 ${
                  state === 'running'
                    ? 'border-cyan-400/50 bg-cyan-500/[0.07] shadow-[0_0_24px_-8px_rgba(34,211,238,0.45)]'
                    : state === 'completed'
                    ? 'border-violet-500/30 bg-violet-500/[0.06]'
                    : state === 'error'
                    ? 'border-rose-500/40 bg-rose-500/[0.08]'
                    : 'border-white/[0.07] bg-white/[0.02]'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                        state === 'running'
                          ? 'border-cyan-400/40 bg-cyan-500/15 text-cyan-300'
                          : state === 'completed'
                          ? 'border-violet-400/35 bg-violet-500/15 text-violet-300'
                          : state === 'error'
                          ? 'border-rose-400/40 bg-rose-500/15 text-rose-300'
                          : 'border-white/10 bg-white/[0.04] text-slate-400'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="font-mono-num text-[10px] uppercase tracking-wider text-slate-500">
                        Step 0{step.id}
                      </div>
                      <h3 className="text-xs font-semibold text-white">
                        {step.title}
                      </h3>
                    </div>
                  </div>

                  {state === 'running' && (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-cyan-300" />
                  )}
                  {state === 'completed' && (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                  )}
                  {state === 'error' && (
                    <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                  )}
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Actual Execution Results Table */}
      <section className="glass-panel rounded-2xl p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              Execution Output
            </h2>
            <p className="text-xs text-slate-400">
              Live response payload from <code className="text-violet-300">POST /run</code>
            </p>
          </div>
          {effectiveResult && (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-300">
              {effectiveResult.message}
            </span>
          )}
        </div>

        {!effectiveResult ? (
          <div className="mt-4 rounded-2xl border border-dashed border-white/10 py-10 text-center text-xs text-slate-500">
            No execution recorded in this session yet. Click <strong>Run Agent</strong> to scan ERP invoices.
          </div>
        ) : effectiveResult.drafts.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] py-8 text-center text-xs text-slate-400">
            Scan completed with 0 overdue invoices requiring action.
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/[0.07] text-[11px] uppercase tracking-wider text-slate-500">
                  <th className="pb-3 pr-4 font-medium">Invoice ID</th>
                  <th className="pb-3 pr-4 font-medium">Status</th>
                  <th className="pb-3 pr-4 font-medium">Customer / Recipient</th>
                  <th className="pb-3 font-medium">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {effectiveResult.drafts.map((item, idx) => (
                  <tr key={`${item.invoice_id}-${idx}`} className="hover:bg-white/[0.02]">
                    <td className="py-3 pr-4 font-mono-num font-semibold text-white">
                      {item.invoice_id}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="py-3 pr-4 text-slate-300">
                      {item.customer_name ? (
                        <div>
                          <div>{item.customer_name}</div>
                          <div className="text-[11px] text-slate-500">{item.recipient}</div>
                        </div>
                      ) : (
                        <span className="text-slate-500">—</span>
                      )}
                    </td>
                    <td className="py-3 text-slate-400">
                      {item.reason || item.subject || 'Draft queued for approval'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
