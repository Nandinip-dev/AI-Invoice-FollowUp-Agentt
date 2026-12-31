import React, { useMemo, useState } from 'react';
import {
  Search,
  Filter,
  X,
  Mail,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
} from 'lucide-react';
import type { AuditLog, Draft, Invoice } from '../types';
import {
  formatDate,
  formatDateTime,
  formatINR,
  getDaysOverdue,
} from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

interface InvoicesViewProps {
  invoices: Invoice[];
  drafts: Draft[];
  auditLogs: AuditLog[];
  globalSearch: string;
  erpError: string | null;
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  invoices,
  drafts,
  auditLogs,
  globalSearch,
  erpError,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [overdueFilter, setOverdueFilter] = useState<'all' | 'overdue' | 'on_track'>('all');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const query = (localSearch || globalSearch).trim().toLowerCase();

  const enrichedInvoices = useMemo(() => {
    return invoices.map((inv) => {
      const daysOverdue =
        inv.status.toLowerCase() !== 'paid' && Number(inv.outstanding_amount) > 0
          ? getDaysOverdue(inv.due_date)
          : 0;
      const isOverdue = Boolean(inv.is_overdue) || daysOverdue > 0;
      return { ...inv, daysOverdue, isOverdue };
    });
  }, [invoices]);

  const filtered = useMemo(() => {
    return enrichedInvoices.filter((inv) => {
      if (query) {
        const matches =
          inv.invoice_id.toLowerCase().includes(query) ||
          inv.customer_name.toLowerCase().includes(query) ||
          inv.customer_email.toLowerCase().includes(query);
        if (!matches) return false;
      }

      if (paymentFilter !== 'all' && inv.status.toLowerCase() !== paymentFilter) {
        return false;
      }

      if (overdueFilter === 'overdue' && !inv.isOverdue) return false;
      if (overdueFilter === 'on_track' && inv.isOverdue) return false;

      return true;
    });
  }, [enrichedInvoices, query, paymentFilter, overdueFilter]);

  const selectedHistory = useMemo(() => {
    if (!selectedInvoice) return [];
    return auditLogs.filter((l) => l.invoice_id === selectedInvoice.invoice_id);
  }, [selectedInvoice, auditLogs]);

  const selectedDraft = useMemo(() => {
    if (!selectedInvoice) return null;
    return drafts.find((d) => d.invoice_id === selectedInvoice.invoice_id) || null;
  }, [selectedInvoice, drafts]);

  return (
    <div className="space-y-6">
      {/* Header & Filters */}
      <section className="glass-panel rounded-2xl p-5">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h1 className="font-display text-xl font-bold text-white">
              Invoice Management
            </h1>
            <p className="text-xs text-slate-400">
              Live receivables synchronized from Mock ERP API (port 8001)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search */}
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search ID, customer, email..."
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-violet-500/50 focus:outline-none"
              />
            </div>

            {/* Payment Status Filter */}
            <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs">
              <Filter className="h-3.5 w-3.5 text-violet-400" />
              <select
                value={paymentFilter}
                onChange={(e) =>
                  setPaymentFilter(e.target.value as 'all' | 'paid' | 'unpaid')
                }
                className="bg-transparent text-xs text-slate-200 focus:outline-none"
              >
                <option value="all" className="bg-[#0d0d16]">All Payment Status</option>
                <option value="paid" className="bg-[#0d0d16]">Paid</option>
                <option value="unpaid" className="bg-[#0d0d16]">Unpaid</option>
              </select>
            </div>

            {/* Overdue Filter */}
            <div className="flex items-center gap-1.5 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs">
              <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
              <select
                value={overdueFilter}
                onChange={(e) =>
                  setOverdueFilter(e.target.value as 'all' | 'overdue' | 'on_track')
                }
                className="bg-transparent text-xs text-slate-200 focus:outline-none"
              >
                <option value="all" className="bg-[#0d0d16]">All Due States</option>
                <option value="overdue" className="bg-[#0d0d16]">Overdue Only</option>
                <option value="on_track" className="bg-[#0d0d16]">On Track / Paid</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {erpError && (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-xs text-rose-200">
          {erpError}
        </div>
      )}

      {/* Invoice Table */}
      <section className="glass-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5 font-medium">Invoice ID</th>
                <th className="px-5 py-3.5 font-medium">Customer Name</th>
                <th className="px-5 py-3.5 font-medium">Recipient Email</th>
                <th className="px-5 py-3.5 font-medium">Invoice Amount</th>
                <th className="px-5 py-3.5 font-medium">Due Date</th>
                <th className="px-5 py-3.5 font-medium">Payment Status</th>
                <th className="px-5 py-3.5 text-right font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-500">
                    No invoices match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => {
                  const displayBadge = inv.isOverdue ? 'Overdue' : inv.status;
                  return (
                    <tr
                      key={inv.invoice_id}
                      onClick={() => setSelectedInvoice(inv)}
                      className="cursor-pointer transition hover:bg-violet-500/[0.05]"
                    >
                      <td className="px-5 py-4 font-mono-num font-semibold text-white">
                        {inv.invoice_id}
                      </td>
                      <td className="px-5 py-4 font-medium text-slate-200">
                        {inv.customer_name}
                      </td>
                      <td className="px-5 py-4 text-slate-400">
                        {inv.customer_email}
                      </td>
                      <td className="px-5 py-4 font-mono-num font-semibold text-white">
                        {formatINR(inv.amount)}
                      </td>
                      <td className="px-5 py-4 font-mono-num text-slate-300">
                        <div>{formatDate(inv.due_date)}</div>
                        {inv.isOverdue && (
                          <div className="text-[10px] text-rose-400">
                            {inv.daysOverdue}d overdue
                          </div>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-1.5">
                          <StatusBadge status={displayBadge} />
                          {inv.isOverdue && inv.status.toLowerCase() === 'unpaid' && (
                            <StatusBadge status="Unpaid" />
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedInvoice(inv);
                          }}
                          className="rounded-lg border border-white/10 bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-violet-500/40 hover:text-white"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Detailed Invoice Slide-over Drawer */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="flex h-full w-full max-w-lg flex-col border-l border-white/10 bg-[#0a0a12] shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.07] px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-mono-num text-base font-bold text-white">
                    {selectedInvoice.invoice_id}
                  </div>
                  <div className="text-xs text-slate-400">
                    {selectedInvoice.customer_name}
                  </div>
                </div>
              </div>
              <button
                onClick={() => setSelectedInvoice(null)}
                className="rounded-xl border border-white/10 bg-white/5 p-2 text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {/* Summary Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <div className="text-[11px] text-slate-400">Invoice Amount</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-white">
                    {formatINR(selectedInvoice.amount)}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                  <div className="text-[11px] text-slate-400">Outstanding</div>
                  <div className="mt-1 font-mono-num text-xl font-bold text-rose-300">
                    {formatINR(selectedInvoice.outstanding_amount)}
                  </div>
                </div>
              </div>

              {/* Customer & Billing Details */}
              <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-xs">
                <div className="font-semibold text-white">Customer Information</div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="flex items-center gap-2 text-slate-400">
                    <Mail className="h-3.5 w-3.5" /> Recipient Email
                  </span>
                  <span className="font-mono-num">{selectedInvoice.customer_email}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="flex items-center gap-2 text-slate-400">
                    <Calendar className="h-3.5 w-3.5" /> Due Date
                  </span>
                  <span className="font-mono-num">{formatDate(selectedInvoice.due_date)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-300">
                  <span className="flex items-center gap-2 text-slate-400">
                    {selectedInvoice.status.toLowerCase() === 'paid' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Clock className="h-3.5 w-3.5 text-amber-400" />
                    )}
                    Payment Status
                  </span>
                  <StatusBadge
                    status={
                      selectedInvoice.is_overdue ||
                      (selectedInvoice.status.toLowerCase() !== 'paid' &&
                        getDaysOverdue(selectedInvoice.due_date) > 0)
                        ? 'Overdue'
                        : selectedInvoice.status
                    }
                  />
                </div>
              </div>

              {/* Associated AI Draft */}
              {selectedDraft && (
                <div className="space-y-2 rounded-2xl border border-violet-500/25 bg-violet-500/[0.05] p-4 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-violet-200">
                      AI Reminder Draft
                    </span>
                    <StatusBadge status={selectedDraft.status} />
                  </div>
                  <div className="font-medium text-white">{selectedDraft.subject}</div>
                  <pre className="whitespace-pre-wrap rounded-xl bg-black/40 p-3 font-sans text-[11px] leading-relaxed text-slate-300">
                    {selectedDraft.body}
                  </pre>
                </div>
              )}

              {/* Invoice Audit History */}
              <div className="space-y-3">
                <div className="text-xs font-semibold text-white">
                  Invoice History ({selectedHistory.length})
                </div>
                {selectedHistory.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-white/10 py-6 text-center text-xs text-slate-500">
                    No follow-up history recorded for this invoice yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {selectedHistory.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <StatusBadge status={log.action} />
                          <span className="font-mono-num text-[10px] text-slate-500">
                            {formatDateTime(log.created_at)}
                          </span>
                        </div>
                        {log.details && (
                          <p className="mt-2 text-[11px] text-slate-400">{log.details}</p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
