import React from 'react';
import {
  Server,
  Database,
  Mail,
  Sparkles,
  Send,
  ExternalLink,
  Shield,
} from 'lucide-react';
import type { SystemStatus } from '../types';

interface SettingsViewProps {
  systemStatus: SystemStatus | null;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ systemStatus }) => {
  const services = [
    {
      name: 'FastAPI Agent Backend',
      status: systemStatus?.backend?.status === 'healthy' ? 'Connected' : 'Offline',
      ok: systemStatus?.backend?.status === 'healthy',
      meta: `Port ${systemStatus?.backend?.port ?? 8000}`,
      icon: Server,
    },
    {
      name: 'Mock ERP REST API',
      status: systemStatus?.erp?.connected ? 'Connected' : 'Unreachable',
      ok: systemStatus?.erp?.connected ?? false,
      meta: systemStatus?.erp?.url || 'http://localhost:8001',
      icon: Database,
    },
    {
      name: 'Mailpit SMTP Gateway',
      status: systemStatus?.mailpit?.connected ? 'Connected' : 'Unreachable',
      ok: systemStatus?.mailpit?.connected ?? false,
      meta: `${systemStatus?.mailpit?.smtp_host || 'localhost'}:${systemStatus?.mailpit?.smtp_port ?? 1025}`,
      icon: Mail,
      link: systemStatus?.mailpit?.web_url || 'http://localhost:8025',
    },
    {
      name: 'Google Gemini AI',
      status: systemStatus?.gemini?.configured ? 'API Key Active' : 'Template Fallback',
      ok: systemStatus?.gemini?.configured ?? false,
      meta: `Model: ${systemStatus?.gemini?.model || 'gemini-2.5-flash'}`,
      icon: Sparkles,
    },
    {
      name: 'Telegram Approval Bot',
      status: systemStatus?.telegram?.configured ? 'Configured' : 'Not Configured',
      ok: systemStatus?.telegram?.configured ?? false,
      meta: 'Human-in-the-loop inline callbacks',
      icon: Send,
    },
    {
      name: 'SQLite Audit Store',
      status: 'Active',
      ok: true,
      meta: systemStatus?.database?.path || 'data/invoice_agent.db',
      icon: Shield,
    },
  ];

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-2xl p-6">
        <h1 className="font-display text-xl font-bold text-white">
          System Configuration &amp; Integrations
        </h1>
        <p className="mt-1 text-xs text-slate-400">
          Live infrastructure diagnostics for INVOICEGUARD v{systemStatus?.version || '1.0.0'}
        </p>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {services.map((svc) => {
          const Icon = svc.icon;
          return (
            <div key={svc.name} className="glass-panel rounded-2xl p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/25 bg-violet-500/10 text-violet-300">
                    <Icon className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">{svc.name}</h2>
                    <p className="font-mono-num text-[11px] text-slate-400">{svc.meta}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    svc.ok
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      svc.ok ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                  {svc.status}
                </span>
              </div>

              {svc.link && (
                <a
                  href={svc.link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-cyan-300 hover:text-cyan-200"
                >
                  Open Mailpit Web Inbox ({svc.link})
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          );
        })}
      </section>

      <section className="glass-panel rounded-2xl p-6 text-xs text-slate-300">
        <h3 className="font-display text-sm font-semibold text-white">
          Operational Guardrails
        </h3>
        <ul className="mt-3 space-y-2 text-slate-400">
          <li>• <strong className="text-slate-200">7-Day Cooldown Policy:</strong> Duplicate reminders for the same invoice are automatically blocked if generated, approved, or sent within 7 days.</li>
          <li>• <strong className="text-slate-200">Human-in-the-Loop Gate:</strong> No email is ever dispatched to Mailpit SMTP without explicit Telegram or Console approval.</li>
          <li>• <strong className="text-slate-200">Currency Formatting:</strong> All receivables and overdue exposures are formatted in INR (₹).</li>
        </ul>
      </section>
    </div>
  );
};
