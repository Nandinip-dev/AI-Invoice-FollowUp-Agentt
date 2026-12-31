import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

const STYLE_MAP: Record<string, string> = {
  paid: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  unpaid: 'bg-amber-500/10 text-amber-300 border-amber-500/25',
  overdue: 'bg-rose-500/12 text-rose-300 border-rose-500/30',
  pending: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  approved: 'bg-cyan-500/12 text-cyan-300 border-cyan-500/30',
  sent: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
  rejected: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  failed: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  send_failed: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  draft_generated: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  duplicate_skipped: 'bg-amber-500/12 text-amber-300 border-amber-500/25',
  telegram_notification_sent: 'bg-cyan-500/12 text-cyan-300 border-cyan-500/25',
  telegram_notification_failed: 'bg-rose-500/12 text-rose-300 border-rose-500/25',
};

const DOT_MAP: Record<string, string> = {
  paid: 'bg-emerald-400',
  unpaid: 'bg-amber-400',
  overdue: 'bg-rose-400',
  pending: 'bg-violet-400',
  approved: 'bg-cyan-400',
  sent: 'bg-emerald-400',
  rejected: 'bg-slate-400',
  failed: 'bg-rose-400',
  send_failed: 'bg-rose-400',
  draft_generated: 'bg-violet-400',
  duplicate_skipped: 'bg-amber-400',
  telegram_notification_sent: 'bg-cyan-400',
  telegram_notification_failed: 'bg-rose-400',
};

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const normalized = status.toLowerCase();
  const style =
    STYLE_MAP[normalized] || 'bg-white/5 text-slate-300 border-white/10';
  const dot = DOT_MAP[normalized] || 'bg-slate-400';

  const label = status
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium tracking-wide ${style} ${
        size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  );
};
