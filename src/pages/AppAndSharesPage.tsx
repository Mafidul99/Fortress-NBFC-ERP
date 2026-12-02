import React, { useEffect, useState } from 'react';
import { Award, CheckCircle2, Plus, Printer, Smartphone, XCircle } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { PrintModal } from '../components/PrintModal';
import { erpApi, formatINR } from '../lib/api';
import type { ErpDatabase, MobileApproval, ShareAllotment } from '../types/erp';

interface AppAndSharesPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

const APP_FILTER_BY_ROUTE: Record<string, string> = {
  'app-approvals': 'ALL',
  'app-mem-approve': 'Member Joining',
  'app-col-approve': 'Collector Joining',
  'app-dep-approve': 'Deposit',
  'app-ren-approve': 'Renewal',
  'app-emi-approve': 'Loan EMI Collection',
  'app-nonemi-approve': 'Loan Non-EMI Collection',
  'app-sb-approve': 'Savings Account',
};

export const AppAndSharesPage: React.FC<AppAndSharesPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  const [appUserForm, setAppUserForm] = useState({
    username: '',
    fullName: '',
    role: 'Collector' as 'Collector' | 'Member' | 'Branch Manager',
    linkedCode: db.collectors[0]?.collectorCode || 'COL0201',
    mobile: '',
    branchName: db.branches[0]?.branchName || '',
  });

  const [approvalFilter, setApprovalFilter] = useState<string>(
    APP_FILTER_BY_ROUTE[subRoute] || 'ALL'
  );
  const [shareForm, setShareForm] = useState({
    memberId: db.members[0]?.id || '',
    numShares: 10,
    faceValuePerShare: 100,
  });
  const [printShare, setPrintShare] = useState<ShareAllotment | null>(null);

  useEffect(() => {
    const mapped = APP_FILTER_BY_ROUTE[subRoute];
    if (mapped) {
      setApprovalFilter(mapped);
    }
  }, [subRoute]);

  // 14.1 App User Creation
  if (subRoute === 'app-users') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Mobile App User Creation</h2>
          <p className="text-xs text-slate-500">Provision field collector and member mobile credentials</p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await erpApi.createItem('appUsers', {
                ...appUserForm,
                deviceStatus: 'Active',
                lastSync: new Date().toISOString().slice(0, 16).replace('T', ' '),
              });
              setAppUserForm({ ...appUserForm, username: '', fullName: '', mobile: '' });
              await onRefresh();
              onNotify('Mobile app user provisioned.');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to create app user.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Username</label>
            <input required placeholder="col.username" value={appUserForm.username} onChange={(e) => setAppUserForm({ ...appUserForm, username: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
            <input required value={appUserForm.fullName} onChange={(e) => setAppUserForm({ ...appUserForm, fullName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">App Role</label>
            <select value={appUserForm.role} onChange={(e) => setAppUserForm({ ...appUserForm, role: e.target.value as 'Collector' | 'Member' | 'Branch Manager' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              <option value="Collector">Collector</option>
              <option value="Member">Member</option>
              <option value="Branch Manager">Branch Manager</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Linked Code</label>
            <input required value={appUserForm.linkedCode} onChange={(e) => setAppUserForm({ ...appUserForm, linkedCode: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Mobile</label>
            <input required value={appUserForm.mobile} onChange={(e) => setAppUserForm({ ...appUserForm, mobile: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <Smartphone className="w-3.5 h-3.5" />
            Create User
          </button>
        </form>

        <DataTable
          data={db.appUsers}
          exportFileName="mobile_app_users"
          columns={[
            { key: 'username', header: 'Username', render: (u) => <span className="font-mono font-medium">{u.username}</span> },
            { key: 'fullName', header: 'Full Name', render: (u) => u.fullName },
            { key: 'role', header: 'Role', render: (u) => u.role },
            { key: 'linkedCode', header: 'Linked Code', render: (u) => <span className="font-mono text-xs">{u.linkedCode}</span> },
            { key: 'mobile', header: 'Mobile', render: (u) => <span className="font-mono text-xs">{u.mobile}</span> },
            { key: 'lastSync', header: 'Last Sync', render: (u) => <span className="font-mono text-xs text-slate-500">{u.lastSync}</span> },
            { key: 'deviceStatus', header: 'Status', render: (u) => <span className="text-emerald-700 text-xs font-medium">{u.deviceStatus}</span> },
          ]}
        />
      </div>
    );
  }

  // 14.2 Mobile Approval Queues (all 7 categories)
  if (subRoute in APP_FILTER_BY_ROUTE) {
    const categories: Array<MobileApproval['category']> = [
      'Member Joining',
      'Collector Joining',
      'Deposit',
      'Renewal',
      'Loan EMI Collection',
      'Loan Non-EMI Collection',
      'Savings Account',
    ];
    const filtered =
      approvalFilter === 'ALL'
        ? db.mobileApprovals
        : db.mobileApprovals.filter((a) => a.category === approvalFilter);

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            Mobile App Approval Queues
          </h2>
          <p className="text-xs text-slate-500">
            Authorize field submissions for Member/Collector Joining, Deposits, Renewals, Loan EMI/Non-EMI, and Savings
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setApprovalFilter('ALL')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${approvalFilter === 'ALL' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
          >
            All ({db.mobileApprovals.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setApprovalFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${approvalFilter === cat ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              {cat}
            </button>
          ))}
        </div>

        <DataTable
          data={filtered}
          exportFileName="mobile_approvals"
          columns={[
            { key: 'requestCode', header: 'Ref Code', render: (m) => <span className="font-mono font-medium">{m.requestCode}</span> },
            { key: 'category', header: 'Queue Category', render: (m) => <span className="font-medium text-slate-900">{m.category}</span> },
            { key: 'submittedBy', header: 'Collector', render: (m) => `${m.submittedBy} (${m.collectorCode})` },
            { key: 'memberName', header: 'Subject / Member', render: (m) => m.memberName },
            { key: 'details', header: 'Submission Details', render: (m) => <span className="text-xs text-slate-600">{m.details}</span> },
            { key: 'amount', header: 'Amount', align: 'right', render: (m) => <span className="font-mono font-semibold">{m.amount ? formatINR(m.amount) : '—'}</span> },
            { key: 'status', header: 'Status', render: (m) => <span className={`text-xs font-medium ${m.status === 'Approved' ? 'text-emerald-700' : m.status === 'Rejected' ? 'text-red-700' : 'text-amber-700'}`}>{m.status}</span> },
            {
              key: 'actions',
              header: 'Decision',
              align: 'right',
              render: (m) =>
                m.status === 'Pending' ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await erpApi.decideMobileApproval(m.id, 'Approve');
                          await onRefresh();
                          onNotify(`${m.requestCode} (${m.category}) approved and committed.`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Approval action failed.');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await erpApi.decideMobileApproval(m.id, 'Reject');
                          await onRefresh();
                          onNotify(`${m.requestCode} rejected.`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Rejection action failed.');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded whitespace-nowrap shrink-0"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-slate-400">Processed</span>
                ),
            },
          ]}
        />
      </div>
    );
  }

  // 14.3 App Collection Report
  if (subRoute === 'app-collection') {
    const appCollections = db.mobileApprovals.filter((a) => a.amount > 0);
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Mobile App Collection Report</h2>
          <p className="text-xs text-slate-500">Field collections synced via collector mobile devices</p>
        </div>

        <DataTable
          data={appCollections}
          exportFileName="mobile_app_collections"
          columns={[
            { key: 'submittedAt', header: 'Timestamp', render: (m) => <span className="font-mono text-xs">{m.submittedAt}</span> },
            { key: 'requestCode', header: 'App Txn ID', render: (m) => <span className="font-mono">{m.requestCode}</span> },
            { key: 'collectorCode', header: 'Collector', render: (m) => `${m.collectorCode} · ${m.submittedBy}` },
            { key: 'branchName', header: 'Branch', render: (m) => m.branchName },
            { key: 'category', header: 'Category', render: (m) => m.category },
            { key: 'amount', header: 'Amount', align: 'right', render: (m) => <span className="font-mono font-semibold">{formatINR(m.amount)}</span> },
            { key: 'status', header: 'Sync Status', render: (m) => m.status },
          ]}
        />
      </div>
    );
  }

  // Section 15: Share Module (Register, Distinctive No. Gen, Share Certificate)
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">
          {subRoute === 'shr-distinctive'
            ? 'Distinctive Number Generation & Share Allotment'
            : subRoute === 'shr-cert'
              ? 'Share Certificate Printing'
              : 'Member Share Register'}
        </h2>
        <p className="text-xs text-slate-500">
          Next sequential distinctive share number starts at{' '}
          <span className="font-mono font-semibold text-teal-700">{db.nextDistinctiveNo}</span>
        </p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            const res = await erpApi.allotShares(shareForm);
            await onRefresh();
            onNotify(`Allotted ${res.numShares} shares (${res.distinctiveFrom}–${res.distinctiveTo}) to ${res.memberName}.`);
          } catch (err) {
            onNotify(err instanceof Error ? err.message : 'Share allotment failed.');
          }
        }}
        className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
      >
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Member</label>
          <select value={shareForm.memberId} onChange={(e) => setShareForm({ ...shareForm, memberId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
            {db.members.map((m) => (
              <option key={m.id} value={m.id}>{m.memberCode} — {m.fullName}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Number of Shares</label>
          <input type="number" min={1} required value={shareForm.numShares} onChange={(e) => setShareForm({ ...shareForm, numShares: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Face Value / Share (INR)</label>
          <input type="number" min={10} required value={shareForm.faceValuePerShare} onChange={(e) => setShareForm({ ...shareForm, faceValuePerShare: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
        </div>
        <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
          <Plus className="w-3.5 h-3.5" />
          Generate & Allot Shares
        </button>
      </form>

      <DataTable
        data={db.shares}
        exportFileName="member_share_register"
        columns={[
          { key: 'folioNo', header: 'Folio No', render: (s) => <span className="font-mono">{s.folioNo}</span> },
          { key: 'certificateNo', header: 'Cert No', render: (s) => <span className="font-mono font-medium">{s.certificateNo}</span> },
          { key: 'memberName', header: 'Member', render: (s) => `${s.memberCode} · ${s.memberName}` },
          { key: 'allotmentDate', header: 'Allotment Date', render: (s) => <span className="font-mono text-xs">{s.allotmentDate}</span> },
          { key: 'numShares', header: 'Shares', align: 'right', render: (s) => <span className="font-mono">{s.numShares}</span> },
          { key: 'distinctiveFrom', header: 'Distinctive Nos', render: (s) => <span className="font-mono text-xs text-teal-700">{s.distinctiveFrom} – {s.distinctiveTo}</span> },
          { key: 'totalValue', header: 'Total Value', align: 'right', render: (s) => <span className="font-mono font-semibold">{formatINR(s.totalValue)}</span> },
          {
            key: 'actions',
            header: 'Certificate',
            align: 'right',
            render: (s) => (
              <button
                type="button"
                onClick={() => setPrintShare(s)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Cert
              </button>
            ),
          },
        ]}
      />

      <PrintModal open={Boolean(printShare)} title="Equity Share Certificate" company={db.company} onClose={() => setPrintShare(null)}>
        {printShare && (
          <div className="border-2 border-slate-900 p-6 rounded space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-teal-700" />
                <span className="text-base font-bold uppercase tracking-wide">Share Certificate</span>
              </div>
              <span className="font-mono font-semibold">Cert No: {printShare.certificateNo}</span>
            </div>
            <p className="leading-relaxed">
              This is to certify that <strong>{printShare.memberName}</strong> (Member Code:{' '}
              <span className="font-mono">{printShare.memberCode}</span>, Folio No:{' '}
              <span className="font-mono">{printShare.folioNo}</span>) is the registered holder of{' '}
              <strong>{printShare.numShares}</strong> fully paid-up Equity Shares of{' '}
              {formatINR(printShare.faceValuePerShare)} each, amounting to{' '}
              <strong>{formatINR(printShare.totalValue)}</strong>, bearing Distinctive Numbers{' '}
              <span className="font-mono font-semibold">
                {printShare.distinctiveFrom} to {printShare.distinctiveTo}
              </span>{' '}
              (both inclusive) in {db.company.companyName}.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 text-slate-600">
              <div><strong>Date of Allotment:</strong> {printShare.allotmentDate}</div>
              <div><strong>Status:</strong> {printShare.status}</div>
            </div>
          </div>
        )}
      </PrintModal>
    </div>
  );
};
