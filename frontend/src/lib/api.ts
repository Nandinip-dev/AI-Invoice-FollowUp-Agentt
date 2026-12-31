import type {
  AgentRunResponse,
  AuditLog,
  Draft,
  InvoicesResponse,
  SystemStatus,
} from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) {
        message = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
      }
    } catch {
      // ignore non-json error body
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const api = {
  getHealth: () => request<{ status: string }>('/health'),
  getSystemStatus: () => request<SystemStatus>('/system/status'),
  getInvoices: () => request<InvoicesResponse>('/invoices'),
  getDrafts: () => request<Draft[]>('/drafts'),
  getAuditLogs: () => request<AuditLog[]>('/audit'),
  runAgent: () => request<AgentRunResponse>('/run', { method: 'POST' }),
  approveDraft: (draftId: string) =>
    request<{ message: string; draft: Draft }>(`/drafts/${encodeURIComponent(draftId)}/approve`, {
      method: 'POST',
    }),
  rejectDraft: (draftId: string) =>
    request<{ message: string; draft: Draft }>(`/drafts/${encodeURIComponent(draftId)}/reject`, {
      method: 'POST',
    }),
};
