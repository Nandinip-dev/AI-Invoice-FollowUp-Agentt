import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Bell,
  Calendar,
  Menu,
  ChevronDown,
  ShieldCheck,
  FileText,
  Activity,
  RefreshCw,
} from 'lucide-react';
import type { Draft, Invoice, NavTab } from '../types';
import { formatINR } from '../lib/format';

interface TopNavProps {
  activeTab: NavTab;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  pendingDrafts: Draft[];
  invoices: Invoice[];
  onNavigate: (tab: NavTab) => void;
  onRefresh: () => void;
  isRefreshing: boolean;
}

const TAB_TITLES: Record<NavTab, string> = {
  overview: 'Executive Overview',
  agent: 'AI Agent Command Center',
  invoices: 'Invoice Management',
  reminders: 'AI Reminder Center',
  approvals: 'Approval Center',
  logs: 'Activity & Audit Logs',
  settings: 'System Settings',
};

export const TopNav: React.FC<TopNavProps> = ({
  activeTab,
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  pendingDrafts,
  invoices,
  onNavigate,
  onRefresh,
  isRefreshing,
}) => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, []);

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const matchingInvoices =
    searchQuery.trim().length > 0
      ? invoices
          .filter(
            (inv) =>
              inv.invoice_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
              inv.customer_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
              inv.customer_email.toLowerCase().includes(searchQuery.toLowerCase())
          )
          .slice(0, 4)
      : [];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-white/[0.06] bg-[#06060b]/80 px-4 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobileMenu}
          className="rounded-lg border border-white/10 bg-white/5 p-2 text-slate-300 hover:bg-white/10 lg:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-4 w-4" />
        </button>
        <div className="hidden sm:block">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
            INVOICEGUARD
          </div>
          <h2 className="font-display text-sm font-semibold text-slate-100">
            {TAB_TITLES[activeTab]}
          </h2>
        </div>
      </div>

      {/* Global Search */}
      <div className="relative max-w-md flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search invoices, customers, or IDs..."
          className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] py-2 pl-10 pr-4 text-xs text-slate-100 placeholder-slate-500 transition focus:border-violet-500/50 focus:bg-white/[0.05] focus:outline-none focus:ring-2 focus:ring-violet-500/20"
        />
        {matchingInvoices.length > 0 && activeTab !== 'invoices' && (
          <div className="absolute left-0 right-0 top-full mt-2 overflow-hidden rounded-xl border border-white/10 bg-[#0d0d16]/95 shadow-2xl backdrop-blur-xl">
            <div className="border-b border-white/[0.06] px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              Quick Invoice Matches
            </div>
            {matchingInvoices.map((inv) => (
              <button
                key={inv.invoice_id}
                onClick={() => onNavigate('invoices')}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-violet-500/10"
              >
                <div className="flex items-center gap-2">
                  <FileText className="h-3.5 w-3.5 text-violet-400" />
                  <span className="font-mono-num font-medium text-slate-200">
                    {inv.invoice_id}
                  </span>
                  <span className="text-slate-400">{inv.customer_name}</span>
                </div>
                <span className="font-mono-num text-slate-300">
                  {formatINR(inv.amount)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2.5">
        <button
          onClick={onRefresh}
          title="Sync live data"
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-400 transition hover:border-violet-500/35 hover:text-slate-100"
        >
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin text-violet-400' : ''}`} />
        </button>

        {/* Current Date */}
        <div className="hidden items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs text-slate-300 md:flex">
          <Calendar className="h-3.5 w-3.5 text-cyan-400" />
          <span className="font-mono-num text-[11px]">{todayFormatted}</span>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen((v) => !v)}
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-slate-300 transition hover:border-violet-500/35 hover:text-white"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {pendingDrafts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-violet-500 px-1 font-mono-num text-[10px] font-bold text-white shadow-[0_0_10px_rgba(139,92,246,0.8)]">
                {pendingDrafts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 top-full mt-2 w-80 overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d16]/95 shadow-2xl backdrop-blur-2xl">
              <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
                <span className="text-xs font-semibold text-white">
                  Approval Notifications
                </span>
                <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-medium text-violet-300">
                  {pendingDrafts.length} Pending
                </span>
              </div>
              <div className="max-h-72 divide-y divide-white/[0.05] overflow-y-auto">
                {pendingDrafts.length === 0 ? (
                  <div className="px-4 py-6 text-center text-xs text-slate-500">
                    All caught up. No pending reminder approvals.
                  </div>
                ) : (
                  pendingDrafts.map((draft) => (
                    <button
                      key={draft.draft_id}
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate('approvals');
                      }}
                      className="flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-white/[0.04]"
                    >
                      <div className="mt-0.5 rounded-lg bg-violet-500/15 p-1.5 text-violet-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-mono-num text-xs font-semibold text-slate-100">
                            {draft.invoice_id}
                          </span>
                          <span className="text-[10px] text-violet-300">Review</span>
                        </div>
                        <p className="truncate text-[11px] text-slate-400">
                          {draft.customer_name} • {draft.subject}
                        </p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile Menu */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setProfileOpen((v) => !v)}
            className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs text-slate-200 transition hover:border-violet-500/35"
          >
            <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-cyan-500 text-[10px] font-bold text-white">
              AD
            </div>
            <span className="hidden font-medium sm:inline">Admin</span>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-full mt-2 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#0d0d16]/95 p-1.5 shadow-2xl backdrop-blur-2xl">
              <div className="border-b border-white/[0.06] px-3 py-2.5">
                <div className="text-xs font-semibold text-white">Administrator</div>
                <div className="text-[11px] text-slate-400">invoice-agent@demo.local</div>
              </div>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('agent');
                }}
                className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/[0.05] hover:text-white"
              >
                <Activity className="h-3.5 w-3.5 text-violet-400" />
                AI Agent Command Center
              </button>
              <button
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('settings');
                }}
                className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-slate-300 hover:bg-white/[0.05] hover:text-white"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
                System Configuration
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
