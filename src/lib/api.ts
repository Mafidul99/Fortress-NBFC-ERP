import type { AuthStatusPayload, AuthUserProfile, ErpDatabase } from '../types/erp';

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

export function formatINR(amount: number | null | undefined): string {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatINRDecimal(amount: number | null | undefined): string {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(num);
}

export function exportToCsv(filename: string, rows: Array<Record<string, unknown>>): void {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escape = (val: unknown) => {
    const s = String(val ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escape(row[h])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

// Session token kept strictly in JS memory (never localStorage/sessionStorage)
let inMemoryAuthToken: string | null = null;
let onUnauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorizedHandler = handler;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const targetUrl = url.startsWith('http') ? url : `${API_BASE_URL}${url}`;
  const authHeader: Record<string, string> = inMemoryAuthToken
    ? { Authorization: `Bearer ${inMemoryAuthToken}` }
    : {};

  const res = await fetch(targetUrl, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...authHeader,
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) {
    if (res.status === 401 && !url.startsWith('/api/auth/') && onUnauthorizedHandler) {
      onUnauthorizedHandler();
    }
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
      else if (data?.message) msg = data.message;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export interface DashboardPayload {
  kpis: {
    totalMembers: number;
    activeLoansCount: number;
    activeLoansPortfolio: number;
    collectionsToday: number;
    totalDeposits: number;
    maturityDueCount: number;
    maturityDueAmount: number;
    pendingApprovals: number;
  };
  charts: {
    collectionTrends: Array<{ label: string; emi: number; deposit: number; savings: number }>;
    loanDisbursement: Array<{ category: string; amount: number; count: number }>;
    businessGrowth: Array<{ month: string; aum: number; deposits: number }>;
  };
}

export const erpApi = {
  authStatus: () => request<AuthStatusPayload>('/api/auth/status'),
  authSetup: (payload: {
    username: string;
    password: string;
    branchName?: string;
    financialYear?: string;
  }) =>
    request<{ token: string; user: AuthUserProfile }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  authLogin: (payload: {
    username: string;
    password: string;
    branchName?: string;
    financialYear?: string;
  }) =>
    request<{ token: string; user: AuthUserProfile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  authLogout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
  bootstrap: () => request<ErpDatabase>('/api/bootstrap'),
  dashboard: () => request<DashboardPayload>('/api/dashboard'),
  updateCompany: (data: Partial<ErpDatabase['company']>) =>
    request<ErpDatabase['company']>('/api/company', { method: 'PUT', body: JSON.stringify(data) }),
  createItem: <T,>(collection: keyof ErpDatabase, payload: Partial<T>) =>
    request<T>(`/api/collection/${String(collection)}`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateItem: <T,>(collection: keyof ErpDatabase, id: string, payload: Partial<T>) =>
    request<T>(`/api/collection/${String(collection)}/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteItem: (collection: keyof ErpDatabase, id: string) =>
    request<{ deleted: unknown }>(`/api/collection/${String(collection)}/${id}`, {
      method: 'DELETE',
    }),
  runCibilCheck: (memberId: string) =>
    request<ErpDatabase['members'][number]>(`/api/members/${memberId}/cibil`, { method: 'POST' }),
  postMemberLedger: (payload: {
    memberId: string;
    entryType: string;
    particulars: string;
    debit: number;
    credit: number;
    date?: string;
  }) =>
    request<ErpDatabase['memberLedgers'][number]>('/api/transactions/member-ledger', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  generateCdInterest: (ratePercent: number) =>
    request<{ generatedCount: number }>('/api/cd/generate-interest', {
      method: 'POST',
      body: JSON.stringify({ ratePercent }),
    }),
  withdrawCd: (payload: { memberId: string; amount: number; remarks: string }) =>
    request<ErpDatabase['cdTransactions'][number]>('/api/cd/withdraw', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  approveLoan: (id: string, decision: 'Approve' | 'Reject') =>
    request<ErpDatabase['loans'][number]>(`/api/loans/${id}/approve`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    }),
  disburseLoan: (id: string) =>
    request<ErpDatabase['loans'][number]>(`/api/loans/${id}/disburse`, { method: 'POST' }),
  collectLoanEmi: (id: string, amount: number, mode: string) =>
    request<ErpDatabase['loans'][number]>(`/api/loans/${id}/collect-emi`, {
      method: 'POST',
      body: JSON.stringify({ amount, mode }),
    }),
  settleLoan: (id: string, waiverAmount: number) =>
    request<ErpDatabase['loans'][number]>(`/api/loans/${id}/settle`, {
      method: 'POST',
      body: JSON.stringify({ waiverAmount }),
    }),
  collectGroupEmi: (loanIds: string[]) =>
    request<{ count: number; totalCollected: number }>('/api/loans/group-emi', {
      method: 'POST',
      body: JSON.stringify({ loanIds }),
    }),
  decideMaturity: (id: string, action: 'Approve' | 'Reject' | 'Pay', paymentMode?: string) =>
    request<ErpDatabase['maturityRequests'][number]>(`/api/maturity/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ action, paymentMode }),
    }),
  savingsTransaction: (payload: {
    accountId: string;
    type: 'Deposit' | 'Withdrawal';
    amount: number;
    mode: string;
    remarks: string;
  }) =>
    request<ErpDatabase['savingsTransactions'][number]>('/api/savings/transaction', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  decideSavingsTransfer: (id: string, decision: 'Approve' | 'Reject') =>
    request<ErpDatabase['savingsTransfers'][number]>(`/api/savings/transfer/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    }),
  decideMobileApproval: (id: string, decision: 'Approve' | 'Reject') =>
    request<ErpDatabase['mobileApprovals'][number]>(`/api/mobile-approvals/${id}/decide`, {
      method: 'POST',
      body: JSON.stringify({ decision }),
    }),
  allotShares: (payload: { memberId: string; numShares: number; faceValuePerShare: number }) =>
    request<ErpDatabase['shares'][number]>('/api/shares/allot', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  resetDemo: () => request<ErpDatabase>('/api/reset-demo', { method: 'POST' }),
};
