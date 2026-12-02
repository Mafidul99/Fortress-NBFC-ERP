import React, { useEffect, useState } from 'react';
import { CheckCircle2, Plus, Printer, XCircle } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { PrintModal } from '../components/PrintModal';
import { erpApi, formatINR } from '../lib/api';
import type { ErpDatabase, VoucherEntry } from '../types/erp';

interface AccountsVouchersPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const AccountsVouchersPage: React.FC<AccountsVouchersPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  const [printVoucher, setPrintVoucher] = useState<VoucherEntry | null>(null);

  const [vchForm, setVchForm] = useState({
    voucherType: 'Payment' as 'Payment' | 'Receipt' | 'Journal' | 'Contra',
    branchName: db.branches[0]?.branchName || '',
    debitLedger: db.ledgerMasters[0]?.ledgerName || '',
    creditLedger: db.ledgerMasters[1]?.ledgerName || '',
    amount: 5000,
    paymentMode: 'Cash' as 'Cash' | 'Bank' | 'Cheque' | 'Adjustment',
    narration: '',
    date: new Date().toISOString().slice(0, 10),
  });

  const [entryMode, setEntryMode] = useState<
    'Payment' | 'Receipt' | 'Journal' | 'Contra' | 'Bank Deposit' | 'Bank Withdrawal'
  >('Payment');
  const [bookTab, setBookTab] = useState<'journal' | 'ledger' | 'cash' | 'bank' | 'day'>('day');
  const [selectedLedgerName, setSelectedLedgerName] = useState(db.ledgerMasters[0]?.ledgerName || '');
  const [stmtTab, setStmtTab] = useState<'trial' | 'pl' | 'bs'>('trial');
  const [ledgerForm, setLedgerForm] = useState({
    ledgerCode: '',
    ledgerName: '',
    groupName: db.accountGroups[0]?.groupName || 'Cash & Bank Balances',
    openingBalance: 0,
    balanceType: 'Dr' as 'Dr' | 'Cr',
  });

  useEffect(() => {
    const modeMap: Record<string, typeof entryMode> = {
      'acc-payment': 'Payment',
      'acc-receive': 'Receipt',
      'acc-journal': 'Journal',
      'acc-contra': 'Contra',
      'acc-bank-deposit': 'Bank Deposit',
      'acc-bank-withdraw': 'Bank Withdrawal',
    };
    const nextMode = modeMap[subRoute];
    if (nextMode) {
      setEntryMode(nextMode);
      const mappedType =
        nextMode === 'Bank Deposit' || nextMode === 'Bank Withdrawal' ? 'Contra' : nextMode;
      setVchForm((p) => ({
        ...p,
        voucherType: mappedType,
        paymentMode: nextMode.includes('Bank') ? 'Bank' : p.paymentMode,
        debitLedger:
          nextMode === 'Bank Deposit'
            ? 'HDFC Current Account'
            : nextMode === 'Bank Withdrawal'
              ? 'Cash in Hand - Head Office'
              : p.debitLedger,
        creditLedger:
          nextMode === 'Bank Deposit'
            ? 'Cash in Hand - Head Office'
            : nextMode === 'Bank Withdrawal'
              ? 'HDFC Current Account'
              : p.creditLedger,
      }));
    }

    if (subRoute === 'acc-journal-rep') setBookTab('journal');
    else if (subRoute === 'acc-ledger-rep') setBookTab('ledger');
    else if (subRoute === 'acc-cash-book') setBookTab('cash');
    else if (subRoute === 'acc-bank-book') setBookTab('bank');
    else if (subRoute === 'acc-day-book') setBookTab('day');

    if (subRoute === 'acc-trial') setStmtTab('trial');
    else if (subRoute === 'acc-pl') setStmtTab('pl');
    else if (subRoute === 'acc-bs') setStmtTab('bs');
  }, [subRoute]);

  // 11.1 Voucher Master
  if (subRoute === 'vch-master') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Voucher Master</h2>
          <p className="text-xs text-slate-500">Configure series prefixes, starting sequence numbers, and approval controls</p>
        </div>
        <DataTable
          data={db.voucherMasters}
          exportFileName="voucher_masters"
          columns={[
            { key: 'voucherType', header: 'Voucher Type', render: (v) => <span className="font-medium text-slate-900">{v.voucherType}</span> },
            { key: 'prefix', header: 'Prefix', render: (v) => <span className="font-mono">{v.prefix}</span> },
            { key: 'startingNo', header: 'Starting No', align: 'right', render: (v) => <span className="font-mono">{v.startingNo}</span> },
            { key: 'autoNumbering', header: 'Auto Numbering', align: 'center', render: (v) => (v.autoNumbering ? 'Yes' : 'No') },
            { key: 'approvalRequired', header: 'Approval Gate', align: 'center', render: (v) => (v.approvalRequired ? 'Yes' : 'No') },
          ]}
        />
      </div>
    );
  }

  // 11.2 Voucher Generation & Voucher Print
  if (subRoute === 'vch-gen' || subRoute === 'vch-print') {
    const isPrintOnly = subRoute === 'vch-print';
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {isPrintOnly ? 'Voucher Print & Slip Register' : 'Voucher Generation'}
          </h2>
          <p className="text-xs text-slate-500">
            {isPrintOnly
              ? 'Select any posted Payment, Receipt, Journal, or Contra voucher to print its official slip'
              : 'Generate Payment, Receipt, Journal, or Contra vouchers and post to general ledger'}
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await erpApi.createItem('vouchers', {
                ...vchForm,
                status: 'Approved',
              });
              setVchForm((p) => ({ ...p, narration: '' }));
              await onRefresh();
              onNotify('Voucher generated and posted.');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to generate voucher.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Voucher Type</label>
            <select value={vchForm.voucherType} onChange={(e) => setVchForm({ ...vchForm, voucherType: e.target.value as 'Payment' | 'Receipt' | 'Journal' | 'Contra' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              <option value="Payment">Payment</option>
              <option value="Receipt">Receipt</option>
              <option value="Journal">Journal</option>
              <option value="Contra">Contra</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Debit Ledger (Dr)</label>
            <select value={vchForm.debitLedger} onChange={(e) => setVchForm({ ...vchForm, debitLedger: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.ledgerMasters.map((l) => (
                <option key={l.id} value={l.ledgerName}>{l.ledgerName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Credit Ledger (Cr)</label>
            <select value={vchForm.creditLedger} onChange={(e) => setVchForm({ ...vchForm, creditLedger: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.ledgerMasters.map((l) => (
                <option key={l.id} value={l.ledgerName}>{l.ledgerName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Amount (INR)</label>
            <input type="number" min={1} required value={vchForm.amount} onChange={(e) => setVchForm({ ...vchForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Narration</label>
            <input required placeholder="Voucher narration..." value={vchForm.narration} onChange={(e) => setVchForm({ ...vchForm, narration: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <Plus className="w-3.5 h-3.5" />
            Generate
          </button>
        </form>

        <DataTable
          data={db.vouchers}
          exportFileName="vouchers_register"
          columns={[
            { key: 'voucherNo', header: 'Voucher No', render: (v) => <span className="font-mono font-medium">{v.voucherNo}</span> },
            { key: 'date', header: 'Date', render: (v) => <span className="font-mono text-xs">{v.date}</span> },
            { key: 'voucherType', header: 'Type', render: (v) => v.voucherType },
            { key: 'debitLedger', header: 'Debit (Dr)', render: (v) => v.debitLedger },
            { key: 'creditLedger', header: 'Credit (Cr)', render: (v) => v.creditLedger },
            { key: 'amount', header: 'Amount', align: 'right', render: (v) => <span className="font-mono font-semibold">{formatINR(v.amount)}</span> },
            {
              key: 'actions',
              header: 'Print',
              align: 'right',
              render: (v) => (
                <button
                  type="button"
                  onClick={() => setPrintVoucher(v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Slip
                </button>
              ),
            },
          ]}
        />

        <PrintModal open={Boolean(printVoucher)} title={`Accounting Voucher — ${printVoucher?.voucherNo}`} company={db.company} onClose={() => setPrintVoucher(null)}>
          {printVoucher && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 border border-slate-200 p-4 rounded">
                <div><strong>Voucher No:</strong> {printVoucher.voucherNo}</div>
                <div><strong>Date:</strong> {printVoucher.date}</div>
                <div><strong>Voucher Type:</strong> {printVoucher.voucherType}</div>
                <div><strong>Branch:</strong> {printVoucher.branchName}</div>
                <div><strong>Payment Mode:</strong> {printVoucher.paymentMode}</div>
                <div><strong>Status:</strong> {printVoucher.status}</div>
              </div>
              <table className="w-full border border-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-2 border-b text-left">Account Head</th>
                    <th className="p-2 border-b text-right">Debit (INR)</th>
                    <th className="p-2 border-b text-right">Credit (INR)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b">
                    <td className="p-2">{printVoucher.debitLedger}</td>
                    <td className="p-2 text-right font-mono">{formatINR(printVoucher.amount)}</td>
                    <td className="p-2 text-right font-mono">—</td>
                  </tr>
                  <tr className="border-b">
                    <td className="p-2">{printVoucher.creditLedger}</td>
                    <td className="p-2 text-right font-mono">—</td>
                    <td className="p-2 text-right font-mono">{formatINR(printVoucher.amount)}</td>
                  </tr>
                </tbody>
              </table>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded">
                <strong>Narration:</strong> {printVoucher.narration}
              </div>
            </div>
          )}
        </PrintModal>
      </div>
    );
  }

  // 12.1 Ledger Master & Account Group Master
  if (subRoute === 'acc-masters' || subRoute === 'acc-ledger-master' || subRoute === 'acc-group-master') {
    const showLedgers = subRoute !== 'acc-group-master';
    const showGroups = subRoute !== 'acc-ledger-master';
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {subRoute === 'acc-ledger-master'
              ? 'Ledger Master'
              : subRoute === 'acc-group-master'
                ? 'Account Group Master'
                : 'Ledger Master & Account Group Master'}
          </h2>
          <p className="text-xs text-slate-500">Chart of accounts structure covering Assets, Liabilities, Income, and Expenses</p>
        </div>

        {showLedgers && (
          <>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const grp = db.accountGroups.find((g) => g.groupName === ledgerForm.groupName);
                  await erpApi.createItem('ledgerMasters', {
                    ledgerCode: ledgerForm.ledgerCode || `500${db.ledgerMasters.length + 1}`,
                    ledgerName: ledgerForm.ledgerName,
                    groupName: ledgerForm.groupName,
                    nature: grp?.nature || 'Assets',
                    openingBalance: Number(ledgerForm.openingBalance),
                    currentBalance: Number(ledgerForm.openingBalance),
                    balanceType: ledgerForm.balanceType,
                  });
                  setLedgerForm({ ...ledgerForm, ledgerCode: '', ledgerName: '', openingBalance: 0 });
                  await onRefresh();
                  onNotify('New ledger head created.');
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'Unable to create ledger.');
                }
              }}
              className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap gap-3 items-end"
            >
              <input required placeholder="Ledger Code" value={ledgerForm.ledgerCode} onChange={(e) => setLedgerForm({ ...ledgerForm, ledgerCode: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32" />
              <input required placeholder="Ledger Account Name" value={ledgerForm.ledgerName} onChange={(e) => setLedgerForm({ ...ledgerForm, ledgerName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
              <select value={ledgerForm.groupName} onChange={(e) => setLedgerForm({ ...ledgerForm, groupName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white">
                {db.accountGroups.map((g) => (
                  <option key={g.id} value={g.groupName}>{g.groupName} ({g.nature})</option>
                ))}
              </select>
              <input type="number" placeholder="Opening Bal" value={ledgerForm.openingBalance} onChange={(e) => setLedgerForm({ ...ledgerForm, openingBalance: Number(e.target.value) })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32" />
              <select value={ledgerForm.balanceType} onChange={(e) => setLedgerForm({ ...ledgerForm, balanceType: e.target.value as 'Dr' | 'Cr' })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white">
                <option value="Dr">Dr</option>
                <option value="Cr">Cr</option>
              </select>
              <button type="submit" className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
                <Plus className="w-3.5 h-3.5" /> Add Ledger
              </button>
            </form>

            <DataTable
              data={db.ledgerMasters}
              exportFileName="chart_of_accounts_ledgers"
              columns={[
                { key: 'ledgerCode', header: 'Code', render: (l) => <span className="font-mono">{l.ledgerCode}</span> },
                { key: 'ledgerName', header: 'Ledger Name', render: (l) => <span className="font-medium text-slate-900">{l.ledgerName}</span> },
                { key: 'groupName', header: 'Account Group', render: (l) => l.groupName },
                { key: 'nature', header: 'Nature', render: (l) => l.nature },
                { key: 'currentBalance', header: 'Current Balance', align: 'right', render: (l) => <span className="font-mono font-semibold">{formatINR(l.currentBalance)} {l.balanceType}</span> },
              ]}
            />
          </>
        )}

        {showGroups && (
          <DataTable
            data={db.accountGroups}
            exportFileName="account_groups"
            columns={[
              { key: 'groupCode', header: 'Group Code', render: (g) => <span className="font-mono">{g.groupCode}</span> },
              { key: 'groupName', header: 'Group Name', render: (g) => <span className="font-medium text-slate-900">{g.groupName}</span> },
              { key: 'nature', header: 'Nature', render: (g) => g.nature },
              { key: 'parentGroup', header: 'Parent Group', render: (g) => g.parentGroup },
            ]}
          />
        )}
      </div>
    );
  }

  // 12.2 Voucher & Bank Entries
  if (
    subRoute === 'acc-entries' ||
    subRoute === 'acc-payment' ||
    subRoute === 'acc-receive' ||
    subRoute === 'acc-journal' ||
    subRoute === 'acc-contra' ||
    subRoute === 'acc-bank-deposit' ||
    subRoute === 'acc-bank-withdraw'
  ) {
    const modes: Array<typeof entryMode> = [
      'Payment',
      'Receipt',
      'Journal',
      'Contra',
      'Bank Deposit',
      'Bank Withdrawal',
    ];

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {subRoute === 'acc-entries'
              ? 'Accounting Voucher & Bank Deposit/Withdrawal Entries'
              : `${entryMode} Entry`}
          </h2>
          <p className="text-xs text-slate-500">Double-entry accounting postings for {entryMode.toLowerCase()} transactions</p>
        </div>

        {subRoute === 'acc-entries' && (
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => {
                setEntryMode(m);
                const mappedType =
                  m === 'Bank Deposit' || m === 'Bank Withdrawal' ? 'Contra' : m;
                setVchForm((p) => ({
                  ...p,
                  voucherType: mappedType,
                  paymentMode: m.includes('Bank') ? 'Bank' : p.paymentMode,
                  debitLedger:
                    m === 'Bank Deposit'
                      ? 'HDFC Current Account'
                      : m === 'Bank Withdrawal'
                        ? 'Cash in Hand - Head Office'
                        : p.debitLedger,
                  creditLedger:
                    m === 'Bank Deposit'
                      ? 'Cash in Hand - Head Office'
                      : m === 'Bank Withdrawal'
                        ? 'HDFC Current Account'
                        : p.creditLedger,
                }));
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${entryMode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              {m} Entry
            </button>
          ))}
        </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await erpApi.createItem('vouchers', {
                ...vchForm,
                status: 'Approved',
              });
              setVchForm((p) => ({ ...p, narration: '' }));
              await onRefresh();
              onNotify(`${entryMode} entry recorded.`);
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to post accounting entry.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Debit Ledger (Dr)</label>
            <select value={vchForm.debitLedger} onChange={(e) => setVchForm({ ...vchForm, debitLedger: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.ledgerMasters.map((l) => (
                <option key={l.id} value={l.ledgerName}>{l.ledgerName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Credit Ledger (Cr)</label>
            <select value={vchForm.creditLedger} onChange={(e) => setVchForm({ ...vchForm, creditLedger: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.ledgerMasters.map((l) => (
                <option key={l.id} value={l.ledgerName}>{l.ledgerName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Amount (INR)</label>
            <input type="number" min={1} required value={vchForm.amount} onChange={(e) => setVchForm({ ...vchForm, amount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Narration</label>
            <input required placeholder={`${entryMode} narration...`} value={vchForm.narration} onChange={(e) => setVchForm({ ...vchForm, narration: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            Post {entryMode}
          </button>
        </form>

        <DataTable
          data={db.vouchers}
          exportFileName="accounting_entries"
          columns={[
            { key: 'voucherNo', header: 'Voucher No', render: (v) => <span className="font-mono font-medium">{v.voucherNo}</span> },
            { key: 'date', header: 'Date', render: (v) => <span className="font-mono text-xs">{v.date}</span> },
            { key: 'voucherType', header: 'Type', render: (v) => v.voucherType },
            { key: 'debitLedger', header: 'Debit (Dr)', render: (v) => v.debitLedger },
            { key: 'creditLedger', header: 'Credit (Cr)', render: (v) => v.creditLedger },
            { key: 'amount', header: 'Amount', align: 'right', render: (v) => <span className="font-mono font-semibold">{formatINR(v.amount)}</span> },
            { key: 'narration', header: 'Narration', render: (v) => <span className="text-xs text-slate-600">{v.narration}</span> },
          ]}
        />
      </div>
    );
  }

  // 12.3 Journal Report, Ledger Report, Cash Book, Bank Book, Day Book
  if (
    subRoute === 'acc-books' ||
    subRoute === 'acc-journal-rep' ||
    subRoute === 'acc-ledger-rep' ||
    subRoute === 'acc-cash-book' ||
    subRoute === 'acc-bank-book' ||
    subRoute === 'acc-day-book'
  ) {
    const filteredVouchers = db.vouchers.filter((v) => {
      if (bookTab === 'journal') return v.voucherType === 'Journal';
      if (bookTab === 'cash') return v.paymentMode === 'Cash' || v.debitLedger.includes('Cash') || v.creditLedger.includes('Cash');
      if (bookTab === 'bank') return v.paymentMode === 'Bank' || v.debitLedger.includes('Bank') || v.creditLedger.includes('Bank') || v.debitLedger.includes('HDFC') || v.creditLedger.includes('HDFC');
      if (bookTab === 'ledger') return v.debitLedger === selectedLedgerName || v.creditLedger === selectedLedgerName;
      return true;
    });

    const bookTitleMap: Record<string, string> = {
      'acc-journal-rep': 'Journal Report',
      'acc-ledger-rep': 'Ledger Report',
      'acc-cash-book': 'Cash Book',
      'acc-bank-book': 'Bank Book',
      'acc-day-book': 'Day Book',
    };

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {bookTitleMap[subRoute] || 'Books of Accounts (Day Book, Cash Book, Bank Book, Journal & Ledger)'}
          </h2>
          <p className="text-xs text-slate-500">Audit statutory books and filter by specific ledger account</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {subRoute === 'acc-books' && (
          <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg">
            {(
              [
                ['day', 'Day Book'],
                ['cash', 'Cash Book'],
                ['bank', 'Bank Book'],
                ['journal', 'Journal Report'],
                ['ledger', 'Ledger Report'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setBookTab(k)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md ${bookTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
              >
                {label}
              </button>
            ))}
          </div>
          )}

          {bookTab === 'ledger' && (
            <select value={selectedLedgerName} onChange={(e) => setSelectedLedgerName(e.target.value)} className="px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white">
              {db.ledgerMasters.map((l) => (
                <option key={l.id} value={l.ledgerName}>{l.ledgerName}</option>
              ))}
            </select>
          )}
        </div>

        <DataTable
          data={filteredVouchers}
          exportFileName={`${bookTab}_book`}
          columns={[
            { key: 'date', header: 'Date', render: (v) => <span className="font-mono text-xs">{v.date}</span> },
            { key: 'voucherNo', header: 'Voucher No', render: (v) => <span className="font-mono font-medium">{v.voucherNo}</span> },
            { key: 'voucherType', header: 'Type', render: (v) => v.voucherType },
            { key: 'debitLedger', header: 'Debit (Dr)', render: (v) => v.debitLedger },
            { key: 'creditLedger', header: 'Credit (Cr)', render: (v) => v.creditLedger },
            { key: 'amount', header: 'Amount', align: 'right', render: (v) => <span className="font-mono font-semibold">{formatINR(v.amount)}</span> },
            { key: 'narration', header: 'Narration', render: (v) => <span className="text-xs text-slate-600">{v.narration}</span> },
          ]}
        />
      </div>
    );
  }

  // 12.4 Trial Balance, Profit & Loss, Balance Sheet
  if (
    subRoute === 'acc-statements' ||
    subRoute === 'acc-trial' ||
    subRoute === 'acc-pl' ||
    subRoute === 'acc-bs'
  ) {
    const totalDr = db.ledgerMasters.filter((l) => l.balanceType === 'Dr').reduce((a, b) => a + b.currentBalance, 0);
    const totalCr = db.ledgerMasters.filter((l) => l.balanceType === 'Cr').reduce((a, b) => a + b.currentBalance, 0);
    const incomeLedgers = db.ledgerMasters.filter((l) => l.nature === 'Income');
    const expenseLedgers = db.ledgerMasters.filter((l) => l.nature === 'Expenses');
    const totalIncome = incomeLedgers.reduce((a, b) => a + b.currentBalance, 0);
    const totalExpense = expenseLedgers.reduce((a, b) => a + b.currentBalance, 0);
    const netProfit = totalIncome - totalExpense;
    const assetLedgers = db.ledgerMasters.filter((l) => l.nature === 'Assets');
    const liabilityLedgers = db.ledgerMasters.filter((l) => l.nature === 'Liabilities');

    const stmtTitleMap: Record<string, string> = {
      'acc-trial': 'Trial Balance',
      'acc-pl': 'Profit & Loss Statement',
      'acc-bs': 'Balance Sheet',
    };

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {stmtTitleMap[subRoute] || 'Financial Statements (Trial Balance, Profit & Loss, Balance Sheet)'}
          </h2>
          <p className="text-xs text-slate-500">Live statutory accounting statements derived from general ledger balances</p>
        </div>

        {subRoute === 'acc-statements' && (
        <div className="flex gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              ['trial', 'Trial Balance'],
              ['pl', 'Profit & Loss A/C'],
              ['bs', 'Balance Sheet'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setStmtTab(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${stmtTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        )}

        {stmtTab === 'trial' && (
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-600">
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Ledger Account</th>
                  <th className="px-4 py-2.5">Nature</th>
                  <th className="px-4 py-2.5 text-right">Debit (INR)</th>
                  <th className="px-4 py-2.5 text-right">Credit (INR)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {db.ledgerMasters.map((l) => (
                  <tr key={l.id}>
                    <td className="px-4 py-2 font-mono text-xs">{l.ledgerCode}</td>
                    <td className="px-4 py-2 font-medium text-slate-900">{l.ledgerName}</td>
                    <td className="px-4 py-2 text-xs text-slate-500">{l.nature}</td>
                    <td className="px-4 py-2 text-right font-mono">{l.balanceType === 'Dr' ? formatINR(l.currentBalance) : '—'}</td>
                    <td className="px-4 py-2 text-right font-mono">{l.balanceType === 'Cr' ? formatINR(l.currentBalance) : '—'}</td>
                  </tr>
                ))}
                <tr className="bg-slate-50 font-semibold border-t border-slate-200">
                  <td colSpan={3} className="px-4 py-2.5 text-right">Trial Balance Totals</td>
                  <td className="px-4 py-2.5 text-right font-mono">{formatINR(totalDr)}</td>
                  <td className="px-4 py-2.5 text-right font-mono">{formatINR(totalCr)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}

        {stmtTab === 'pl' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Expenses</h3>
              <div className="divide-y divide-slate-100 text-sm">
                {expenseLedgers.map((l) => (
                  <div key={l.id} className="py-2 flex justify-between">
                    <span>{l.ledgerName}</span>
                    <span className="font-mono">{formatINR(l.currentBalance)}</span>
                  </div>
                ))}
                <div className="py-2 flex justify-between font-semibold text-emerald-700">
                  <span>Net Operating Surplus (Profit)</span>
                  <span className="font-mono">{formatINR(netProfit)}</span>
                </div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Income</h3>
              <div className="divide-y divide-slate-100 text-sm">
                {incomeLedgers.map((l) => (
                  <div key={l.id} className="py-2 flex justify-between">
                    <span>{l.ledgerName}</span>
                    <span className="font-mono">{formatINR(l.currentBalance)}</span>
                  </div>
                ))}
                <div className="py-2 flex justify-between font-semibold text-slate-900">
                  <span>Total Revenue</span>
                  <span className="font-mono">{formatINR(totalIncome)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {stmtTab === 'bs' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Liabilities & Capital</h3>
              <div className="divide-y divide-slate-100 text-sm">
                {liabilityLedgers.map((l) => (
                  <div key={l.id} className="py-2 flex justify-between">
                    <span>{l.ledgerName}</span>
                    <span className="font-mono">{formatINR(l.currentBalance)}</span>
                  </div>
                ))}
                <div className="py-2 flex justify-between text-emerald-700">
                  <span>Current Period Surplus (P&L)</span>
                  <span className="font-mono">{formatINR(netProfit)}</span>
                </div>
                <div className="py-2 flex justify-between font-semibold text-slate-900">
                  <span>Total Liabilities</span>
                  <span className="font-mono">
                    {formatINR(liabilityLedgers.reduce((a, b) => a + b.currentBalance, 0) + netProfit)}
                  </span>
                </div>
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">Assets</h3>
              <div className="divide-y divide-slate-100 text-sm">
                {assetLedgers.map((l) => (
                  <div key={l.id} className="py-2 flex justify-between">
                    <span>{l.ledgerName}</span>
                    <span className="font-mono">{formatINR(l.currentBalance)}</span>
                  </div>
                ))}
                <div className="py-2 flex justify-between font-semibold text-slate-900">
                  <span>Total Assets</span>
                  <span className="font-mono">
                    {formatINR(assetLedgers.reduce((a, b) => a + b.currentBalance, 0))}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // 12.5 Cheque Clear
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">Cheque Clearing Register</h2>
        <p className="text-xs text-slate-500">Mark received or issued bank cheques as Cleared or Bounced</p>
      </div>

      <DataTable
        data={db.cheques}
        exportFileName="cheque_clearing"
        columns={[
          { key: 'chequeNo', header: 'Cheque No', render: (c) => <span className="font-mono font-medium">{c.chequeNo}</span> },
          { key: 'chequeDate', header: 'Date', render: (c) => <span className="font-mono text-xs">{c.chequeDate}</span> },
          { key: 'bankName', header: 'Bank', render: (c) => c.bankName },
          { key: 'partyName', header: 'Party', render: (c) => c.partyName },
          { key: 'amount', header: 'Amount', align: 'right', render: (c) => <span className="font-mono font-semibold">{formatINR(c.amount)}</span> },
          { key: 'status', header: 'Status', render: (c) => <span className={`text-xs font-medium ${c.status === 'Cleared' ? 'text-emerald-700' : c.status === 'Bounced' ? 'text-red-700' : 'text-amber-700'}`}>{c.status}</span> },
          {
            key: 'actions',
            header: 'Clearing Action',
            align: 'right',
            render: (c) =>
              c.status === 'Pending' ? (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await erpApi.updateItem('cheques', c.id, {
                          status: 'Cleared',
                          clearedDate: new Date().toISOString().slice(0, 10),
                        });
                        await onRefresh();
                        onNotify(`Cheque ${c.chequeNo} marked Cleared.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Cheque clearing failed.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Clear
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await erpApi.updateItem('cheques', c.id, { status: 'Bounced' });
                        await onRefresh();
                        onNotify(`Cheque ${c.chequeNo} marked Bounced.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Cheque bounce update failed.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Bounce
                  </button>
                </div>
              ) : (
                <span className="text-xs text-slate-400">{c.clearedDate || c.status}</span>
              ),
          },
        ]}
      />
    </div>
  );
};
