import React, { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Lock, Plus, Printer, XCircle } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { PrintModal } from '../components/PrintModal';
import { erpApi, formatINR } from '../lib/api';
import type { ErpDatabase, SavingsAccount } from '../types/erp';

interface SavingsPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const SavingsPage: React.FC<SavingsPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  const [newForm, setNewForm] = useState({
    memberId: db.members[0]?.id || '',
    planId: db.savingPlans[0]?.id || '',
    openingDeposit: 1000,
  });

  const [txnForm, setTxnForm] = useState({
    accountId: db.savingsAccounts[0]?.id || '',
    type: 'Deposit' as 'Deposit' | 'Withdrawal',
    amount: 2000,
    mode: 'Cash',
    remarks: '',
  });

  const [passbookAccountId, setPassbookAccountId] = useState(db.savingsAccounts[0]?.id || '');
  const [printOpen, setPrintOpen] = useState(false);

  const [trfForm, setTrfForm] = useState({
    fromAccountNo: db.savingsAccounts[0]?.accountNo || '',
    toAccountNo: db.savingsAccounts[1]?.accountNo || '',
    amount: 1000,
    remarks: 'Internal member transfer',
  });

  // 10.1 New Savings Account
  if (subRoute === 'sb-new') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">New Savings Account</h2>
          <p className="text-xs text-slate-500">Open member savings accounts under approved savings plans</p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const member = db.members.find((m) => m.id === newForm.memberId);
              const plan = db.savingPlans.find((p) => p.id === newForm.planId);
              if (!member || !plan) {
                onNotify('Please select a valid member and savings plan.');
                return;
              }
              await erpApi.createItem('savingsAccounts', {
                memberId: member.id,
                memberCode: member.memberCode,
                memberName: member.fullName,
                branchName: member.branchName,
                planName: plan.planName,
                openDate: new Date().toISOString().slice(0, 10),
                balance: Number(newForm.openingDeposit),
                interestRate: plan.interestRatePercent,
                status: 'Active',
              });
              await onRefresh();
              onNotify(`Savings account opened for ${member.fullName}.`);
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to create savings account.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Member</label>
            <select value={newForm.memberId} onChange={(e) => setNewForm({ ...newForm, memberId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>{m.memberCode} — {m.fullName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Savings Plan</label>
            <select value={newForm.planId} onChange={(e) => setNewForm({ ...newForm, planId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.savingPlans.map((p) => (
                <option key={p.id} value={p.id}>{p.planName} ({p.interestRatePercent}%)</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Initial Deposit (INR)</label>
            <input type="number" min={500} required value={newForm.openingDeposit} onChange={(e) => setNewForm({ ...newForm, openingDeposit: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <Plus className="w-3.5 h-3.5" />
            Create Account
          </button>
        </form>

        <DataTable
          data={db.savingsAccounts}
          exportFileName="savings_accounts"
          columns={[
            { key: 'accountNo', header: 'Account No', render: (s) => <span className="font-mono font-medium">{s.accountNo}</span> },
            { key: 'memberName', header: 'Member', render: (s) => `${s.memberCode} · ${s.memberName}` },
            { key: 'planName', header: 'Plan', render: (s) => s.planName },
            { key: 'branchName', header: 'Branch', render: (s) => s.branchName },
            { key: 'interestRate', header: 'ROI %', align: 'right', render: (s) => <span className="font-mono">{s.interestRate}%</span> },
            { key: 'balance', header: 'Balance', align: 'right', render: (s) => <span className="font-mono font-semibold text-teal-700">{formatINR(s.balance)}</span> },
            { key: 'status', header: 'Status', render: (s) => <span className={`text-xs font-medium ${s.status === 'Active' ? 'text-emerald-700' : 'text-red-700'}`}>{s.status}</span> },
          ]}
        />
      </div>
    );
  }

  // 10.2 Account Transaction
  if (subRoute === 'sb-txn') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Savings Account Transaction</h2>
          <p className="text-xs text-slate-500">Process counter cash deposits or withdrawals with automatic accounting vouchers</p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await erpApi.savingsTransaction(txnForm);
              setTxnForm((p) => ({ ...p, remarks: '' }));
              await onRefresh();
              onNotify(`Savings ${txnForm.type} completed.`);
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Savings transaction failed.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div className="lg:col-span-2">
            <label className="block text-xs font-medium text-slate-600 mb-1">Savings Account</label>
            <select value={txnForm.accountId} onChange={(e) => setTxnForm({ ...txnForm, accountId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.savingsAccounts.filter((s) => s.status === 'Active').map((s) => (
                <option key={s.id} value={s.id}>{s.accountNo} — {s.memberName} ({formatINR(s.balance)})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Type</label>
            <select value={txnForm.type} onChange={(e) => setTxnForm({ ...txnForm, type: e.target.value as 'Deposit' | 'Withdrawal' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              <option value="Deposit">Deposit</option>
              <option value="Withdrawal">Withdrawal</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Amount (INR)</label>
            <input type="number" min={1} required value={txnForm.amount} onChange={(e) => setTxnForm({ ...txnForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Remarks</label>
            <input placeholder="Counter remarks..." value={txnForm.remarks} onChange={(e) => setTxnForm({ ...txnForm, remarks: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            Post Transaction
          </button>
        </form>

        <DataTable
          data={db.savingsTransactions}
          exportFileName="savings_transactions"
          columns={[
            { key: 'date', header: 'Date', render: (t) => <span className="font-mono text-xs">{t.date}</span> },
            { key: 'accountNo', header: 'Account No', render: (t) => <span className="font-mono font-medium">{t.accountNo}</span> },
            { key: 'memberName', header: 'Member', render: (t) => t.memberName },
            { key: 'type', header: 'Type', render: (t) => <span className={`text-xs font-medium ${t.type.includes('Withdrawal') || t.type.includes('Out') ? 'text-red-700' : 'text-emerald-700'}`}>{t.type}</span> },
            { key: 'amount', header: 'Amount', align: 'right', render: (t) => <span className="font-mono font-semibold">{formatINR(t.amount)}</span> },
            { key: 'balanceAfter', header: 'Balance', align: 'right', render: (t) => <span className="font-mono">{formatINR(t.balanceAfter)}</span> },
            { key: 'remarks', header: 'Remarks', render: (t) => <span className="text-xs text-slate-600">{t.remarks}</span> },
          ]}
        />
      </div>
    );
  }

  // 10.3 Passbook & Account Ledger
  if (subRoute === 'sb-passbook' || subRoute === 'sb-ledger') {
    const acct = db.savingsAccounts.find((s) => s.id === passbookAccountId) || db.savingsAccounts[0];
    const txns = db.savingsTransactions.filter((t) => t.accountId === acct?.id);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              {subRoute === 'sb-ledger' ? 'Savings Account Ledger' : 'Savings Account Passbook & Ledger'}
            </h2>
            <p className="text-xs text-slate-500">View account statement and print member savings passbook</p>
          </div>
          <div className="flex items-center gap-2">
            <select value={acct?.id} onChange={(e) => setPassbookAccountId(e.target.value)} className="px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.savingsAccounts.map((s) => (
                <option key={s.id} value={s.id}>{s.accountNo} — {s.memberName}</option>
              ))}
            </select>
            <button type="button" onClick={() => setPrintOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
              <Printer className="w-3.5 h-3.5" />
              Print Passbook
            </button>
          </div>
        </div>

        <DataTable
          data={txns}
          exportFileName={`savings_ledger_${acct?.accountNo}`}
          columns={[
            { key: 'date', header: 'Date', render: (t) => <span className="font-mono text-xs">{t.date}</span> },
            { key: 'type', header: 'Transaction', render: (t) => t.type },
            { key: 'mode', header: 'Mode', render: (t) => t.mode },
            { key: 'remarks', header: 'Particulars', render: (t) => t.remarks },
            { key: 'amount', header: 'Amount', align: 'right', render: (t) => <span className="font-mono font-semibold">{formatINR(t.amount)}</span> },
            { key: 'balanceAfter', header: 'Balance', align: 'right', render: (t) => <span className="font-mono">{formatINR(t.balanceAfter)}</span> },
          ]}
        />

        <PrintModal open={printOpen} title={`Savings Passbook — ${acct?.accountNo}`} company={db.company} onClose={() => setPrintOpen(false)}>
          {acct && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2 border border-slate-200 p-3 rounded">
                <div><strong>Account No:</strong> {acct.accountNo}</div>
                <div><strong>Holder:</strong> {acct.memberName} ({acct.memberCode})</div>
                <div><strong>Plan:</strong> {acct.planName} ({acct.interestRate}%)</div>
                <div><strong>Available Balance:</strong> {formatINR(acct.balance)}</div>
              </div>
              <table className="w-full border border-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-2 border-b text-left">Date</th>
                    <th className="p-2 border-b text-left">Type</th>
                    <th className="p-2 border-b text-left">Remarks</th>
                    <th className="p-2 border-b text-right">Amount</th>
                    <th className="p-2 border-b text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {txns.map((t) => (
                    <tr key={t.id} className="border-b">
                      <td className="p-2 font-mono">{t.date}</td>
                      <td className="p-2">{t.type}</td>
                      <td className="p-2">{t.remarks}</td>
                      <td className="p-2 text-right font-mono">{formatINR(t.amount)}</td>
                      <td className="p-2 text-right font-mono">{formatINR(t.balanceAfter)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PrintModal>
      </div>
    );
  }

  // 10.4 A/C to A/C Transfer Requisition & Approval
  if (subRoute === 'sb-transfer' || subRoute === 'sb-transfer-req' || subRoute === 'sb-transfer-app') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {subRoute === 'sb-transfer-app'
              ? 'A/C to A/C Transfer Approval'
              : 'A/C to A/C Transfer Requisition & Approval'}
          </h2>
          <p className="text-xs text-slate-500">Initiate internal savings transfers and authorize pending requisitions</p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const from = db.savingsAccounts.find((a) => a.accountNo === trfForm.fromAccountNo);
            const to = db.savingsAccounts.find((a) => a.accountNo === trfForm.toAccountNo);
            if (!from || !to || from.accountNo === to.accountNo) {
              onNotify('Select two distinct savings accounts.');
              return;
            }
            await erpApi.createItem('savingsTransfers', {
              requisitionNo: `TRF-2026-0${db.savingsTransfers.length + 10}`,
              date: new Date().toISOString().slice(0, 10),
              fromAccountNo: from.accountNo,
              fromMemberName: from.memberName,
              toAccountNo: to.accountNo,
              toMemberName: to.memberName,
              amount: Number(trfForm.amount),
              remarks: trfForm.remarks,
              status: 'Pending',
            });
            await onRefresh();
            onNotify('Transfer requisition raised.');
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">From Account</label>
            <select value={trfForm.fromAccountNo} onChange={(e) => setTrfForm({ ...trfForm, fromAccountNo: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.savingsAccounts.filter((a) => a.status === 'Active').map((a) => (
                <option key={a.id} value={a.accountNo}>{a.accountNo} — {a.memberName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">To Account</label>
            <select value={trfForm.toAccountNo} onChange={(e) => setTrfForm({ ...trfForm, toAccountNo: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.savingsAccounts.filter((a) => a.status === 'Active').map((a) => (
                <option key={a.id} value={a.accountNo}>{a.accountNo} — {a.memberName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Amount (INR)</label>
            <input type="number" min={1} required value={trfForm.amount} onChange={(e) => setTrfForm({ ...trfForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Remarks</label>
            <input required value={trfForm.remarks} onChange={(e) => setTrfForm({ ...trfForm, remarks: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <ArrowLeftRight className="w-3.5 h-3.5" />
            Request Transfer
          </button>
        </form>

        <DataTable
          data={db.savingsTransfers}
          exportFileName="savings_transfers"
          columns={[
            { key: 'requisitionNo', header: 'Req No', render: (r) => <span className="font-mono font-medium">{r.requisitionNo}</span> },
            { key: 'fromAccountNo', header: 'From A/C', render: (r) => `${r.fromAccountNo} (${r.fromMemberName})` },
            { key: 'toAccountNo', header: 'To A/C', render: (r) => `${r.toAccountNo} (${r.toMemberName})` },
            { key: 'amount', header: 'Amount', align: 'right', render: (r) => <span className="font-mono font-semibold">{formatINR(r.amount)}</span> },
            { key: 'status', header: 'Status', render: (r) => <span className={`text-xs font-medium ${r.status === 'Approved' ? 'text-emerald-700' : r.status === 'Rejected' ? 'text-red-700' : 'text-amber-700'}`}>{r.status}</span> },
            {
              key: 'actions',
              header: 'Approval',
              align: 'right',
              render: (r) =>
                r.status === 'Pending' ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await erpApi.decideSavingsTransfer(r.id, 'Approve');
                          await onRefresh();
                          onNotify(`Transfer ${r.requisitionNo} executed.`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Transfer approval failed.');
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
                          await erpApi.decideSavingsTransfer(r.id, 'Reject');
                          await onRefresh();
                          onNotify(`Transfer ${r.requisitionNo} rejected.`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Transfer rejection failed.');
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

  // 10.5 Close Account
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">Close Savings Account</h2>
        <p className="text-xs text-slate-500">Deactivate and permanently close member savings accounts</p>
      </div>

      <DataTable<SavingsAccount>
        data={db.savingsAccounts}
        columns={[
          { key: 'accountNo', header: 'Account No', render: (s) => <span className="font-mono font-medium">{s.accountNo}</span> },
          { key: 'memberName', header: 'Member', render: (s) => s.memberName },
          { key: 'planName', header: 'Plan', render: (s) => s.planName },
          { key: 'balance', header: 'Closing Balance', align: 'right', render: (s) => <span className="font-mono">{formatINR(s.balance)}</span> },
          { key: 'status', header: 'Status', render: (s) => <span className="text-xs font-medium">{s.status}</span> },
          {
            key: 'actions',
            header: 'Action',
            align: 'right',
            render: (s) =>
              s.status !== 'Closed' ? (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.updateItem('savingsAccounts', s.id, { status: 'Closed' });
                      await onRefresh();
                      onNotify(`Savings account ${s.accountNo} closed.`);
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Unable to close savings account.');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded whitespace-nowrap shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Close Account
                </button>
              ) : (
                <span className="text-xs text-slate-400">Closed</span>
              ),
          },
        ]}
      />
    </div>
  );
};
