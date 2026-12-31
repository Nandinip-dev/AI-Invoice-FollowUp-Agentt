export type NavTab =
  | 'overview'
  | 'agent'
  | 'invoices'
  | 'reminders'
  | 'approvals'
  | 'logs'
  | 'settings';

export type DraftStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'SENT' | 'FAILED';

export interface Invoice {
  invoice_id: string;
  customer_name: string;
  customer_email: string;
  amount: number;
  currency: string;
  due_date: string;
  status: string;
  outstanding_amount: number;
  is_overdue?: boolean;
}

export interface InvoicesResponse {
  total: number;
  overdue_count: number;
  invoices: Invoice[];
}

export interface Draft {
  draft_id: string;
  invoice_id: string;
  customer_name: string;
  recipient: string;
  amount?: number | null;
  currency?: string;
  due_date?: string | null;
  subject: string;
  body: string;
  status: DraftStatus;
  created_at?: string;
}

export interface AuditLog {
  id: number;
  invoice_id: string;
  action: string;
  details: string;
  created_at: string;
}

export interface AgentRunResultItem {
  invoice_id: string;
  status: string;
  reason?: string;
  draft_id?: string;
  customer_name?: string;
  recipient?: string;
  subject?: string;
  body?: string;
}

export interface AgentRunResponse {
  message: string;
  total_invoices: number;
  overdue_count: number;
  generated_count?: number;
  skipped_count: number;
  drafts: AgentRunResultItem[];
}

export interface SystemStatus {
  version: string;
  backend: { status: string; port: number };
  erp: { connected: boolean; url: string };
  mailpit: {
    connected: boolean;
    smtp_host: string;
    smtp_port: number;
    web_url: string;
  };
  gemini: { configured: boolean; model: string };
  telegram: { configured: boolean };
  database: { path: string };
  agent: {
    last_run_at: string | null;
    last_run_status: string;
    last_run_error: string | null;
    last_run_summary: AgentRunResponse | null;
  };
}
