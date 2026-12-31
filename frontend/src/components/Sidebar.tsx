import React from 'react';
import {
  LayoutDashboard,
  Cpu,
  FileText,
  Sparkles,
  ShieldCheck,
  Activity,
  Settings,
  Shield,
  ChevronRight,
} from 'lucide-react';
import type { NavTab, SystemStatus } from '../types';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  pendingCount: number;
  systemStatus: SystemStatus | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'agent', label: 'AI Agent', icon: Cpu },
  { id: 'invoices', label: 'Invoices', icon: FileText },
  { id: 'reminders', label: 'AI Reminders', icon: Sparkles },
  { id: 'approvals', label: 'Approval Center', icon: ShieldCheck },
  { id: 'logs', label: 'Activity Logs', icon: Activity },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
  pendingCount,
  systemStatus,
  mobileOpen,
  onCloseMobile,
}) => {
  const backendHealthy = systemStatus?.backend?.status === 'healthy';
  const erpHealthy = systemStatus?.erp?.connected ?? false;
  const allCoreOnline = backendHealthy && erpHealthy;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-68 flex-col border-r border-white/[0.07] bg-[#07070c]/95 backdrop-blur-2xl transition-transform duration-300 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center gap-3 border-b border-white/[0.06] px-5 py-5">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-violet-600 via-purple-600 to-cyan-500 p-[1px] shadow-lg shadow-violet-600/25">
            <div className="flex h-full w-full items-center justify-center rounded-[11px] bg-[#0a0a12]">
              <Shield className="h-5 w-5 text-violet-300" />
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold tracking-tight text-white">
                INVOICEGUARD
              </span>
              <span className="rounded-md border border-violet-500/30 bg-violet-500/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-violet-300">
                AI
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-400">
              Human-Controlled Automation
            </p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-500">
            Control Plane
          </div>
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`group relative flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-violet-600/20 via-purple-600/12 to-transparent text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.3)]'
                    : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                {isActive && (
                  <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-gradient-to-b from-violet-400 to-cyan-400" />
                )}
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 transition-colors ${
                      isActive
                        ? 'text-violet-300'
                        : 'text-slate-500 group-hover:text-slate-300'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>

                {item.id === 'approvals' && pendingCount > 0 ? (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-violet-500/25 px-1.5 font-mono-num text-[11px] font-semibold text-violet-200 ring-1 ring-violet-400/35">
                    {pendingCount}
                  </span>
                ) : (
                  isActive && <ChevronRight className="h-3.5 w-3.5 text-violet-400/70" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Sidebar: System Status, User Profile, Version */}
        <div className="space-y-3 border-t border-white/[0.06] p-3.5">
          {/* System Status */}
          <button
            onClick={() => {
              onSelectTab('settings');
              onCloseMobile();
            }}
            className="w-full rounded-xl border border-white/[0.07] bg-white/[0.025] p-3 text-left transition hover:border-violet-500/30 hover:bg-white/[0.04]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-400">
                System Status
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
                <span
                  className={`h-2 w-2 rounded-full ${
                    allCoreOnline
                      ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]'
                      : backendHealthy
                      ? 'bg-amber-400'
                      : 'bg-rose-400'
                  }`}
                />
                <span
                  className={
                    allCoreOnline
                      ? 'text-emerald-300'
                      : backendHealthy
                      ? 'text-amber-300'
                      : 'text-rose-300'
                  }
                >
                  {allCoreOnline
                    ? 'Operational'
                    : backendHealthy
                    ? 'Partial'
                    : 'Offline'}
                </span>
              </span>
            </div>
            <div className="mt-2 grid grid-cols-3 gap-1.5 text-[10px]">
              <div className="rounded-md bg-black/30 px-2 py-1 text-center">
                <div className="text-slate-500">ERP</div>
                <div className={erpHealthy ? 'text-cyan-300' : 'text-rose-400'}>
                  {erpHealthy ? '8001' : 'Down'}
                </div>
              </div>
              <div className="rounded-md bg-black/30 px-2 py-1 text-center">
                <div className="text-slate-500">SMTP</div>
                <div
                  className={
                    systemStatus?.mailpit?.connected
                      ? 'text-cyan-300'
                      : 'text-amber-400'
                  }
                >
                  {systemStatus?.mailpit?.connected ? '1025' : 'Off'}
                </div>
              </div>
              <div className="rounded-md bg-black/30 px-2 py-1 text-center">
                <div className="text-slate-500">Bot</div>
                <div
                  className={
                    systemStatus?.telegram?.configured
                      ? 'text-cyan-300'
                      : 'text-slate-400'
                  }
                >
                  {systemStatus?.telegram?.configured ? 'Ready' : 'N/A'}
                </div>
              </div>
            </div>
          </button>

          {/* User Profile & Version */}
          <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-white/[0.02] px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-violet-500/30 to-cyan-500/20 text-xs font-bold text-violet-200 ring-1 ring-violet-400/30">
                AD
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-slate-100">
                  Administrator
                </div>
                <div className="truncate text-[10px] text-slate-500">
                  Finance Operations
                </div>
              </div>
            </div>
            <span className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-0.5 font-mono-num text-[10px] text-slate-400">
              v{systemStatus?.version || '1.0.0'}
            </span>
          </div>
        </div>
      </aside>
    </>
  );
};
