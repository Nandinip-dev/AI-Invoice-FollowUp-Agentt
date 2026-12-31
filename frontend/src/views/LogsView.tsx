import React, { useMemo, useState } from 'react';
import { Activity, Search } from 'lucide-react';
import type { AuditLog } from '../types';
import { formatDateTime } from '../lib/format';
import { StatusBadge } from '../components/StatusBadge';

interface LogsViewProps {
  auditLogs: AuditLog[];
}

export const LogsView: React.FC<LogsViewProps> = ({ auditLogs }) => {
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('ALL');

  const uniqueActions = useMemo(() => {
    const set = new Set(auditLogs.map((l) => l.action));
    return ['ALL', ...Array.from(set)];
  }, [auditLogs]);

  const filtered = useMemo(() => {
    return auditLogs.filter((log) => {
      if (actionFilter !== 'ALL' && log.action !== actionFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          log.invoice_id.toLowerCase().includes(q) ||
          log.action.toLowerCase().includes(q) ||
          (log.details || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [auditLogs, actionFilter, search]);

  return (
    <div className="space-y-6">
      <section className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/15 text-violet-300">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-white">
              Activity &amp; Audit Logs
            </h1>
            <p className="text-xs text-slate-400">
              Persistent SQLite trail of every scan, draft, approval, and delivery
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter logs..."
              className="rounded-xl border border-white/[0.08] bg-white/[0.03] py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-violet-500/50 focus:outline-none"
            />
          </div>

          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-slate-200 focus:outline-none"
          >
            {uniqueActions.map((act) => (
              <option key={act} value={act} className="bg-[#0d0d16]">
                {act === 'ALL' ? 'All Actions' : act}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="glass-panel overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-white/[0.07] bg-white/[0.02] text-[11px] uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3.5 font-medium">ID</th>
                <th className="px-5 py-3.5 font-medium">Invoice ID</th>
                <th className="px-5 py-3.5 font-medium">Action</th>
                <th className="px-5 py-3.5 font-medium">Details</th>
                <th className="px-5 py-3.5 text-right font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-slate-500">
                    No audit log entries found.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-white/[0.02]">
                    <td className="px-5 py-3.5 font-mono-num text-slate-500">
                      #{log.id}
                    </td>
                    <td className="px-5 py-3.5 font-mono-num font-semibold text-white">
                      {log.invoice_id}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={log.action} />
                    </td>
                    <td className="px-5 py-3.5 text-slate-300">
                      {log.details || '—'}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono-num text-[11px] text-slate-400">
                      {formatDateTime(log.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
