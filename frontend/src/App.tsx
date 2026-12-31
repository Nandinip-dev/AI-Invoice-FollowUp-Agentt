import { useCallback, useEffect, useState } from 'react';
import { api } from './lib/api';
import type {
  AgentRunResponse,
  AuditLog,
  Draft,
  Invoice,
  NavTab,
  SystemStatus,
} from './types';
import { Sidebar } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { OverviewView } from './views/OverviewView';
import { AgentCommandView } from './views/AgentCommandView';
import { InvoicesView } from './views/InvoicesView';
import { RemindersView } from './views/RemindersView';
import { ApprovalsView } from './views/ApprovalsView';
import { LogsView } from './views/LogsView';
import { SettingsView } from './views/SettingsView';

export function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [systemStatus, setSystemStatus] = useState<SystemStatus | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [erpError, setErpError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [isRunningAgent, setIsRunningAgent] = useState(false);
  const [agentRunResult, setAgentRunResult] = useState<AgentRunResponse | null>(null);
  const [agentError, setAgentError] = useState<string | null>(null);

  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const fetchAllData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [statusRes, draftsRes, auditRes] = await Promise.allSettled([
        api.getSystemStatus(),
        api.getDrafts(),
        api.getAuditLogs(),
      ]);

      if (statusRes.status === 'fulfilled') setSystemStatus(statusRes.value);
      if (draftsRes.status === 'fulfilled') setDrafts(draftsRes.value);
      if (auditRes.status === 'fulfilled') setAuditLogs(auditRes.value);

      try {
        const invRes = await api.getInvoices();
        setInvoices(invRes.invoices);
        setErpError(null);
      } catch (err) {
        setErpError(err instanceof Error ? err.message : 'Unable to reach Mock ERP API');
      }
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchAllData();
    const timer = setInterval(fetchAllData, 15000);
    return () => clearInterval(timer);
  }, [fetchAllData]);

  const handleRunAgent = async () => {
    setIsRunningAgent(true);
    setAgentError(null);
    try {
      const res = await api.runAgent();
      setAgentRunResult(res);
      await fetchAllData();
    } catch (err) {
      setAgentError(
        err instanceof Error ? err.message : 'AI Agent execution failed'
      );
      await fetchAllData();
    } finally {
      setIsRunningAgent(false);
    }
  };

  const handleApprove = async (draftId: string) => {
    setActionLoadingId(draftId);
    setActionError(null);
    try {
      await api.approveDraft(draftId);
      await fetchAllData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to approve and send reminder'
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleReject = async (draftId: string) => {
    setActionLoadingId(draftId);
    setActionError(null);
    try {
      await api.rejectDraft(draftId);
      await fetchAllData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Failed to reject reminder'
      );
    } finally {
      setActionLoadingId(null);
    }
  };

  const pendingDrafts = drafts.filter((d) => d.status === 'PENDING');

  return (
    <div className="relative flex min-h-screen bg-[#050508] text-slate-100">
      {/* Subtle Futuristic Grid & Ambient Lighting */}
      <div className="bg-grid-pattern pointer-events-none fixed inset-0 z-0 opacity-70" />
      <div className="pointer-events-none fixed -left-40 -top-40 z-0 h-[480px] w-[480px] rounded-full bg-violet-700/12 blur-[130px]" />
      <div className="pointer-events-none fixed -bottom-40 right-0 z-0 h-[420px] w-[420px] rounded-full bg-cyan-500/8 blur-[130px]" />

      {/* Sidebar */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        pendingCount={pendingDrafts.length}
        systemStatus={systemStatus}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <TopNav
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          pendingDrafts={pendingDrafts}
          invoices={invoices}
          onNavigate={setActiveTab}
          onRefresh={fetchAllData}
          isRefreshing={isRefreshing}
        />

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {activeTab === 'overview' && (
            <OverviewView
              invoices={invoices}
              drafts={drafts}
              auditLogs={auditLogs}
              systemStatus={systemStatus}
              isRunningAgent={isRunningAgent}
              agentError={agentError}
              onRunAgent={handleRunAgent}
              onNavigate={setActiveTab}
            />
          )}

          {activeTab === 'agent' && (
            <AgentCommandView
              systemStatus={systemStatus}
              drafts={drafts}
              isRunning={isRunningAgent}
              runResult={agentRunResult}
              runError={agentError}
              onRunAgent={handleRunAgent}
            />
          )}

          {activeTab === 'invoices' && (
            <InvoicesView
              invoices={invoices}
              drafts={drafts}
              auditLogs={auditLogs}
              globalSearch={searchQuery}
              erpError={erpError}
            />
          )}

          {activeTab === 'reminders' && (
            <RemindersView
              drafts={drafts}
              invoices={invoices}
              onApprove={handleApprove}
              onReject={handleReject}
              actionLoadingId={actionLoadingId}
            />
          )}

          {activeTab === 'approvals' && (
            <ApprovalsView
              drafts={drafts}
              invoices={invoices}
              systemStatus={systemStatus}
              onApprove={handleApprove}
              onReject={handleReject}
              actionLoadingId={actionLoadingId}
              actionError={actionError}
            />
          )}

          {activeTab === 'logs' && <LogsView auditLogs={auditLogs} />}

          {activeTab === 'settings' && <SettingsView systemStatus={systemStatus} />}
        </main>
      </div>
    </div>
  );
}

export default App;
