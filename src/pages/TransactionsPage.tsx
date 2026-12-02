import React, { useEffect, useState } from 'react';
import { CheckSquare, Printer, RefreshCw, Trash2 } from 'lucide-react';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { PrintModal } from '../components/PrintModal';
import { erpApi, formatINR } from '../lib/api';
import type { CdTransaction, ErpDatabase, MemberLedgerEntry } from '../types/erp';

interface TransactionsPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const TransactionsPage: React.FC<TransactionsPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  const [ledgerForm, setLedgerForm] = useState({
    memberId: db.members[0]?.id || '',
    entryType: subRoute === 'txn-ledger' ? 'Ledger Entry' : 'Free Entry',
    particulars: '',
    txnMode: 'Credit' as 'Credit' | 'Debit',
    amount: 1000,
    date: new Date().toISOString().slice(0, 10),
  });

  useEffect(() => {
    if (subRoute === 'txn-free') {
      setLedgerForm((p) => ({ ...p, entryType: 'Free Entry' }));
    } else if (subRoute === 'txn-ledger') {
      setLedgerForm((p) => ({ ...p, entryType: 'Ledger Entry' }));
    }
  }, [subRoute]);

  const [passbookMemberId, setPassbookMemberId] = useState(db.members[0]?.id || '');
  const [printOpen, setPrintOpen] = useState(false);

  const [selectedCenter, setSelectedCenter] = useState('');
  const [selectedLoanIds, setSelectedLoanIds] = useState<string[]>([]);

  const [cdRate, setCdRate] = useState(6.5);
  const [cdWithdrawForm, setCdWithdrawForm] = useState({
    memberId: db.members[0]?.id || '',
    amount: 1000,
    remarks: 'Member CD withdrawal request',
  });

  // 4.1 Free Entry & Member Ledger Entry
  if (subRoute === 'txn-free' || subRoute === 'txn-ledger' || subRoute === 'txn-delete') {
    const isDeleteMode = subRoute === 'txn-delete';
    const cols: ColumnDef<MemberLedgerEntry>[] = [
      { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
      { key: 'voucherNo', header: 'Voucher', render: (r) => <span className="font-mono text-xs font-medium">{r.voucherNo}</span> },
      { key: 'memberCode', header: 'Member', render: (r) => <span>{r.memberCode} · {r.memberName}</span> },
      { key: 'entryType', header: 'Type', render: (r) => r.entryType },
      { key: 'particulars', header: 'Particulars', render: (r) => r.particulars },
      { key: 'debit', header: 'Debit (Dr)', align: 'right', render: (r) => <span className="font-mono text-red-700">{r.debit ? formatINR(r.debit) : '—'}</span> },
      { key: 'credit', header: 'Credit (Cr)', align: 'right', render: (r) => <span className="font-mono text-emerald-700">{r.credit ? formatINR(r.credit) : '—'}</span> },
      { key: 'balance', header: 'Balance', align: 'right', render: (r) => <span className="font-mono font-semibold">{formatINR(r.balance)}</span> },
      {
        key: 'actions',
        header: 'Action',
        align: 'right',
        render: (r) => (
          <button
            type="button"
            onClick={async () => {
              await erpApi.deleteItem('memberLedgers', r.id);
              await onRefresh();
              onNotify(`Ledger entry ${r.voucherNo} deleted.`);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        ),
      },
    ];

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {isDeleteMode ? 'Delete Member Ledger Entries' : 'Member Free Entry & Ledger Entry'}
          </h2>
          <p className="text-xs text-slate-500">
            {isDeleteMode
              ? 'Audit and reverse erroneous member ledger postings'
              : 'Post direct member free entries, adjustments, or fee debits/credits'}
          </p>
        </div>

        {!isDeleteMode && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await erpApi.postMemberLedger({
                  memberId: ledgerForm.memberId,
                  entryType: ledgerForm.entryType,
                  particulars: ledgerForm.particulars,
                  debit: ledgerForm.txnMode === 'Debit' ? ledgerForm.amount : 0,
                  credit: ledgerForm.txnMode === 'Credit' ? ledgerForm.amount : 0,
                  date: ledgerForm.date,
                });
                setLedgerForm((p) => ({ ...p, particulars: '' }));
                await onRefresh();
                onNotify('Member ledger entry posted.');
              } catch (err) {
                onNotify(err instanceof Error ? err.message : 'Unable to post ledger entry.');
              }
            }}
            className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Member</label>
              <select value={ledgerForm.memberId} onChange={(e) => setLedgerForm({ ...ledgerForm, memberId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                {db.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.memberCode} — {m.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Entry Mode</label>
              <select value={ledgerForm.entryType} onChange={(e) => setLedgerForm({ ...ledgerForm, entryType: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                <option value="Free Entry">Free Entry</option>
                <option value="Ledger Entry">Ledger Entry</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Dr / Cr</label>
              <select value={ledgerForm.txnMode} onChange={(e) => setLedgerForm({ ...ledgerForm, txnMode: e.target.value as 'Credit' | 'Debit' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                <option value="Credit">Credit (+)</option>
                <option value="Debit">Debit (-)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Amount (INR)</label>
              <input type="number" min={1} required value={ledgerForm.amount} onChange={(e) => setLedgerForm({ ...ledgerForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Particulars</label>
              <input required placeholder="Narration..." value={ledgerForm.particulars} onChange={(e) => setLedgerForm({ ...ledgerForm, particulars: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
              Post Entry
            </button>
          </form>
        )}

        <DataTable data={db.memberLedgers} columns={cols} exportFileName="member_ledger" />
      </div>
    );
  }

  // 4.2 Member Passbook
  if (subRoute === 'txn-passbook') {
    const member = db.members.find((m) => m.id === passbookMemberId) || db.members[0];
    const entries = db.memberLedgers.filter((l) => l.memberId === member?.id);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">Member Passbook</h2>
            <p className="text-xs text-slate-500">Chronological transaction passbook and printable statement</p>
          </div>
          <div className="flex items-center gap-2">
            <select value={member?.id} onChange={(e) => setPassbookMemberId(e.target.value)} className="px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>{m.memberCode} — {m.fullName}</option>
              ))}
            </select>
            <button type="button" onClick={() => setPrintOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
              <Printer className="w-3.5 h-3.5" />
              Print Passbook
            </button>
          </div>
        </div>

        <DataTable
          data={entries}
          exportFileName={`passbook_${member?.memberCode}`}
          columns={[
            { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
            { key: 'voucherNo', header: 'Voucher', render: (r) => <span className="font-mono text-xs">{r.voucherNo}</span> },
            { key: 'entryType', header: 'Type', render: (r) => r.entryType },
            { key: 'particulars', header: 'Particulars', render: (r) => r.particulars },
            { key: 'debit', header: 'Debit', align: 'right', render: (r) => <span className="font-mono text-red-700">{r.debit ? formatINR(r.debit) : '—'}</span> },
            { key: 'credit', header: 'Credit', align: 'right', render: (r) => <span className="font-mono text-emerald-700">{r.credit ? formatINR(r.credit) : '—'}</span> },
            { key: 'balance', header: 'Balance', align: 'right', render: (r) => <span className="font-mono font-semibold">{formatINR(r.balance)}</span> },
          ]}
        />

        <PrintModal open={printOpen} title={`Member Passbook — ${member?.memberCode}`} company={db.company} onClose={() => setPrintOpen(false)}>
          {member && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2 border border-slate-200 p-3 rounded">
                <div><strong>Member:</strong> {member.fullName} ({member.memberCode})</div>
                <div><strong>Branch:</strong> {member.branchName}</div>
                <div><strong>Current CD Balance:</strong> {formatINR(member.cdBalance)}</div>
                <div><strong>Shares Held:</strong> {member.shareCount}</div>
              </div>
              <table className="w-full border border-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-2 border-b text-left">Date</th>
                    <th className="p-2 border-b text-left">Voucher</th>
                    <th className="p-2 border-b text-left">Particulars</th>
                    <th className="p-2 border-b text-right">Dr</th>
                    <th className="p-2 border-b text-right">Cr</th>
                    <th className="p-2 border-b text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((e) => (
                    <tr key={e.id} className="border-b">
                      <td className="p-2 font-mono">{e.date}</td>
                      <td className="p-2 font-mono">{e.voucherNo}</td>
                      <td className="p-2">{e.particulars}</td>
                      <td className="p-2 text-right font-mono">{e.debit ? formatINR(e.debit) : '—'}</td>
                      <td className="p-2 text-right font-mono">{e.credit ? formatINR(e.credit) : '—'}</td>
                      <td className="p-2 text-right font-mono">{formatINR(e.balance)}</td>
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

  // 4.3 Group EMI Payment
  if (subRoute === 'txn-group-emi') {
    const activeGroupLoans = db.loans.filter(
      (l) => l.status === 'Active' && (!selectedCenter || l.centerName === selectedCenter)
    );

    const toggleLoan = (id: string) => {
      setSelectedLoanIds((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    };

    const totalSelectedEmi = activeGroupLoans
      .filter((l) => selectedLoanIds.includes(l.id))
      .reduce((acc, l) => acc + l.emiAmount, 0);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">Group EMI Batch Payment</h2>
            <p className="text-xs text-slate-500">Collect center-wise JLG & member loan installments in a single batch posting</p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={selectedCenter}
              onChange={(e) => {
                setSelectedCenter(e.target.value);
                setSelectedLoanIds([]);
              }}
              className="px-3 py-2 text-xs border border-slate-200 rounded-md bg-white"
            >
              <option value="">All Centers / Active Loans</option>
              {db.centers.map((c) => (
                <option key={c.id} value={c.centerName}>{c.centerName}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={selectedLoanIds.length === 0}
              onClick={async () => {
                try {
                  const res = await erpApi.collectGroupEmi(selectedLoanIds);
                  setSelectedLoanIds([]);
                  await onRefresh();
                  onNotify(`Collected ${res.count} EMIs totaling ${formatINR(res.totalCollected)}.`);
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'Group EMI collection failed.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-40 rounded-md whitespace-nowrap shrink-0"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              Collect Selected ({formatINR(totalSelectedEmi)})
            </button>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                <th className="px-4 py-2.5 w-10">
                  <input
                    type="checkbox"
                    checked={activeGroupLoans.length > 0 && selectedLoanIds.length === activeGroupLoans.length}
                    onChange={(e) =>
                      setSelectedLoanIds(e.target.checked ? activeGroupLoans.map((l) => l.id) : [])
                    }
                  />
                </th>
                <th className="px-4 py-2.5">Loan No</th>
                <th className="px-4 py-2.5">Member</th>
                <th className="px-4 py-2.5">Category / Group</th>
                <th className="px-4 py-2.5 text-right">EMI Due</th>
                <th className="px-4 py-2.5 text-right">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeGroupLoans.map((l) => (
                <tr key={l.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <input
                      type="checkbox"
                      checked={selectedLoanIds.includes(l.id)}
                      onChange={() => toggleLoan(l.id)}
                    />
                  </td>
                  <td className="px-4 py-2.5 font-mono font-medium">{l.loanNo}</td>
                  <td className="px-4 py-2.5">{l.memberName} ({l.memberCode})</td>
                  <td className="px-4 py-2.5 text-xs text-slate-600">{l.groupName || l.loanCategory}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold text-teal-700">{formatINR(l.emiAmount)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{formatINR(l.outstandingAmount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // 4.4 CD Interest Generate, CD Interest Transaction & CD Withdrawal
  const cdCols: ColumnDef<CdTransaction>[] = [
    { key: 'date', header: 'Date', render: (c) => <span className="font-mono text-xs">{c.date}</span> },
    { key: 'memberCode', header: 'Member', render: (c) => <span>{c.memberCode} · {c.memberName}</span> },
    { key: 'type', header: 'Transaction Type', render: (c) => <span className={`text-xs font-medium ${c.type === 'Withdrawal' ? 'text-red-700' : 'text-emerald-700'}`}>{c.type}</span> },
    { key: 'ratePercent', header: 'Rate %', align: 'right', render: (c) => <span className="font-mono">{c.ratePercent ? `${c.ratePercent}%` : '—'}</span> },
    { key: 'amount', header: 'Amount', align: 'right', render: (c) => <span className="font-mono font-semibold">{formatINR(c.amount)}</span> },
    { key: 'balanceAfter', header: 'CD Balance', align: 'right', render: (c) => <span className="font-mono">{formatINR(c.balanceAfter)}</span> },
    { key: 'remarks', header: 'Remarks', render: (c) => <span className="text-xs text-slate-600">{c.remarks}</span> },
  ];

  const cdTitle =
    subRoute === 'txn-cd-gen'
      ? 'CD Interest Generate'
      : subRoute === 'txn-cd-withdraw'
        ? 'CD Withdrawal'
        : 'CD Interest Transaction Register';

  const cdSubtitle =
    subRoute === 'txn-cd-gen'
      ? 'Batch-generate quarterly Compulsory Deposit interest credits across active member balances'
      : subRoute === 'txn-cd-withdraw'
        ? 'Process member Compulsory Deposit withdrawals with instant ledger balance validation'
        : 'Audit Compulsory Deposit interest postings and withdrawal transactions';

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">{cdTitle}</h2>
        <p className="text-xs text-slate-500">{cdSubtitle}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {(subRoute === 'txn-cd-gen' || subRoute === 'txn-cd-txn') && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">CD Interest Generate (Batch Run)</h3>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-slate-600 mb-1">Annual Interest Rate (%)</label>
              <input type="number" step="0.1" value={cdRate} onChange={(e) => setCdRate(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
            </div>
            <button
              type="button"
              onClick={async () => {
                try {
                  const res = await erpApi.generateCdInterest(cdRate);
                  await onRefresh();
                  onNotify(`Generated CD interest for ${res.generatedCount} active members.`);
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'CD interest generation failed.');
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Run CD Interest Batch
            </button>
          </div>
        </div>
        )}

        {(subRoute === 'txn-cd-withdraw' || subRoute === 'txn-cd-txn') && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await erpApi.withdrawCd(cdWithdrawForm);
              await onRefresh();
              onNotify('CD Withdrawal processed successfully.');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'CD Withdrawal failed.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-slate-900">CD Withdrawal</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Member</label>
              <select value={cdWithdrawForm.memberId} onChange={(e) => setCdWithdrawForm({ ...cdWithdrawForm, memberId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                {db.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.fullName} ({formatINR(m.cdBalance)})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Amount (INR)</label>
              <input type="number" min={1} required value={cdWithdrawForm.amount} onChange={(e) => setCdWithdrawForm({ ...cdWithdrawForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
            </div>
            <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md">
              Process Withdrawal
            </button>
          </div>
        </form>
        )}
      </div>

      <DataTable data={db.cdTransactions} columns={cdCols} exportFileName="cd_transactions" />
    </div>
  );
};
