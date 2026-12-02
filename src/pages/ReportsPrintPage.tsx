import React, { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { PrintModal } from '../components/PrintModal';
import { formatINR } from '../lib/api';
import type { ErpDatabase, Loan } from '../types/erp';

interface ReportsPrintPageProps {
  subRoute: string;
  db: ErpDatabase;
}

export const ReportsPrintPage: React.FC<ReportsPrintPageProps> = ({ subRoute, db }) => {
  const [printLoan, setPrintLoan] = useState<Loan | null>(null);
  const [printSheetOpen, setPrintSheetOpen] = useState(false);
  const [printNocLoan, setPrintNocLoan] = useState<Loan | null>(null);
  const [printCertId, setPrintCertId] = useState<string>(db.deposits[0]?.id || '');
  const [printCertOpen, setPrintCertOpen] = useState(false);

  const [branchFilter, setBranchFilter] = useState('ALL');
  const [collectorTab, setCollectorTab] = useState<'branch' | 'rank' | 'code' | 'self'>('branch');
  const [ledgerTab, setLedgerTab] = useState<'emi' | 'non-emi' | 'req' | 'approve' | 'disburse'>('emi');
  const [dueTab, setDueTab] = useState<'due' | 'overdue' | 'outstanding'>('due');
  const [collTab, setCollTab] = useState<'emi' | 'non-emi'>('emi');
  const [bizTab, setBizTab] = useState<'overall' | 'plan'>('overall');

  useEffect(() => {
    if (subRoute === 'rep-loan-ledger') setLedgerTab('emi');
    else if (subRoute === 'rep-loan-non-emi') setLedgerTab('non-emi');
    else if (subRoute === 'rep-loan-req') setLedgerTab('req');
    else if (subRoute === 'rep-loan-approve') setLedgerTab('approve');
    else if (subRoute === 'rep-loan-disburse') setLedgerTab('disburse');
    else if (subRoute === 'rep-loan-due') setDueTab('due');
    else if (subRoute === 'rep-loan-overdue' || subRoute === 'rep-due') setDueTab('overdue');
    else if (subRoute === 'rep-loan-outstanding') setDueTab('outstanding');
    else if (subRoute === 'rep-emi-collection' || subRoute === 'rep-collections') setCollTab('emi');
    else if (subRoute === 'rep-non-emi-collection') setCollTab('non-emi');
    else if (subRoute === 'rep-business') setBizTab('overall');
    else if (subRoute === 'rep-business-plan') setBizTab('plan');
    else if (subRoute === 'rep-col-branch') setCollectorTab('branch');
    else if (subRoute === 'rep-col-rank') setCollectorTab('rank');
    else if (subRoute === 'rep-col-self') setCollectorTab('self');
    else if (subRoute === 'rep-col-code') setCollectorTab('code');
  }, [subRoute]);

  // Section 7.1 Print Documents (Sanction Letter / Agreement)
  if (subRoute === 'print-docs') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Print Documents (Sanction & Loan Agreements)</h2>
          <p className="text-xs text-slate-500">Generate printable institutional sanction letters for approved and active loans</p>
        </div>

        <DataTable
          data={db.loans}
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => `${l.memberCode} · ${l.memberName}` },
            { key: 'loanCategory', header: 'Category', render: (l) => l.loanCategory },
            { key: 'principalAmount', header: 'Sanctioned', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.principalAmount)}</span> },
            { key: 'status', header: 'Status', render: (l) => l.status },
            {
              key: 'actions',
              header: 'Document',
              align: 'right',
              render: (l) => (
                <button type="button" onClick={() => setPrintLoan(l)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded">
                  <Printer className="w-3.5 h-3.5" /> Print Sanction Letter
                </button>
              ),
            },
          ]}
        />

        <PrintModal open={Boolean(printLoan)} title={`Loan Sanction Letter — ${printLoan?.loanNo}`} company={db.company} onClose={() => setPrintLoan(null)}>
          {printLoan && (
            <div className="space-y-4 text-xs leading-relaxed">
              <p><strong>Dear {printLoan.memberName} ({printLoan.memberCode}),</strong></p>
              <p>
                We are pleased to inform you that {db.company.companyName} has sanctioned your {printLoan.loanCategory} application under scheme <strong>{printLoan.schemeName}</strong> as per the schedule below:
              </p>
              <div className="grid grid-cols-2 gap-3 border border-slate-200 p-4 rounded">
                <div><strong>Loan Account No:</strong> {printLoan.loanNo}</div>
                <div><strong>Branch:</strong> {printLoan.branchName}</div>
                <div><strong>Sanctioned Principal:</strong> {formatINR(printLoan.principalAmount)}</div>
                <div><strong>Interest Rate:</strong> {printLoan.interestRate}% ({printLoan.rateType})</div>
                <div><strong>Tenure:</strong> {printLoan.tenureMonths} Months</div>
                <div><strong>Monthly EMI:</strong> {formatINR(printLoan.emiAmount)}</div>
              </div>
              <p className="text-slate-600">
                Repayment installments fall due monthly starting from {printLoan.nextDueDate}. Please retain this letter for your institutional records.
              </p>
            </div>
          )}
        </PrintModal>
      </div>
    );
  }

  // Section 7.2 Collection Sheet Print
  if (subRoute === 'print-collection') {
    const activeLoans = db.loans.filter((l) => l.status === 'Active' && (branchFilter === 'ALL' || l.branchName === branchFilter));
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">Collection Sheet Print</h2>
            <p className="text-xs text-slate-500">Field collector daily demand & collection sheet</p>
          </div>
          <div className="flex items-center gap-2">
            <select value={branchFilter} onChange={(e) => setBranchFilter(e.target.value)} className="px-3 py-2 text-xs border border-slate-200 rounded-md bg-white">
              <option value="ALL">All Branches</option>
              {db.branches.map((b) => (
                <option key={b.id} value={b.branchName}>{b.branchName}</option>
              ))}
            </select>
            <button type="button" onClick={() => setPrintSheetOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
              <Printer className="w-3.5 h-3.5" /> Print Sheet
            </button>
          </div>
        </div>

        <DataTable
          data={activeLoans}
          exportFileName="collection_sheet"
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => `${l.memberCode} · ${l.memberName}` },
            { key: 'collectorName', header: 'Collector', render: (l) => l.collectorName },
            { key: 'nextDueDate', header: 'Due Date', render: (l) => <span className="font-mono text-xs">{l.nextDueDate}</span> },
            { key: 'emiAmount', header: 'EMI Demand', align: 'right', render: (l) => <span className="font-mono font-semibold text-teal-700">{formatINR(l.emiAmount)}</span> },
            { key: 'outstandingAmount', header: 'Balance O/S', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.outstandingAmount)}</span> },
          ]}
        />

        <PrintModal open={printSheetOpen} title="Field Collection Demand Sheet" company={db.company} onClose={() => setPrintSheetOpen(false)}>
          <table className="w-full border border-slate-200 text-xs">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-2 border-b text-left">Loan No</th>
                <th className="p-2 border-b text-left">Member</th>
                <th className="p-2 border-b text-left">Collector</th>
                <th className="p-2 border-b text-right">EMI Demand</th>
                <th className="p-2 border-b text-right">Collected</th>
                <th className="p-2 border-b text-left">Signature</th>
              </tr>
            </thead>
            <tbody>
              {activeLoans.map((l) => (
                <tr key={l.id} className="border-b">
                  <td className="p-2 font-mono">{l.loanNo}</td>
                  <td className="p-2">{l.memberName}</td>
                  <td className="p-2">{l.collectorName}</td>
                  <td className="p-2 text-right font-mono">{formatINR(l.emiAmount)}</td>
                  <td className="p-2 border-l"></td>
                  <td className="p-2 border-l"></td>
                </tr>
              ))}
            </tbody>
          </table>
        </PrintModal>
      </div>
    );
  }

  // Section 7.3 NOC Report
  if (subRoute === 'print-noc') {
    const closedLoans = db.loans.filter((l) => l.status === 'Closed');
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">No Objection Certificate (NOC) Report</h2>
          <p className="text-xs text-slate-500">Issue official NOC clearance certificates for settled and closed loan accounts</p>
        </div>

        <DataTable
          data={closedLoans}
          emptyTitle="No closed loans yet"
          emptyDescription="Loans settled via Loan Settlement appear here for NOC issuance."
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => l.memberName },
            { key: 'loanCategory', header: 'Category', render: (l) => l.loanCategory },
            { key: 'principalAmount', header: 'Original Loan', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.principalAmount)}</span> },
            { key: 'status', header: 'Status', render: (l) => <span className="text-emerald-700 text-xs font-medium">{l.status}</span> },
            {
              key: 'actions',
              header: 'NOC Print',
              align: 'right',
              render: (l) => (
                <button type="button" onClick={() => setPrintNocLoan(l)} className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded">
                  <Printer className="w-3.5 h-3.5" /> Issue NOC
                </button>
              ),
            },
          ]}
        />

        <PrintModal open={Boolean(printNocLoan)} title="No Objection Certificate (NOC)" company={db.company} onClose={() => setPrintNocLoan(null)}>
          {printNocLoan && (
            <div className="space-y-4 text-xs leading-relaxed">
              <div className="text-center font-bold text-base underline">TO WHOMSOEVER IT MAY CONCERN</div>
              <p>
                This is to certify that <strong>{printNocLoan.memberName}</strong> (Member Code:{' '}
                <span className="font-mono">{printNocLoan.memberCode}</span>) has repaid in full all principal, interest, and applicable charges against Loan Account No.{' '}
                <span className="font-mono font-semibold">{printNocLoan.loanNo}</span> ({printNocLoan.loanCategory}) sanctioned for {formatINR(printNocLoan.principalAmount)}.
              </p>
              <p>
                As of today, the outstanding balance stands at <strong>₹0.00</strong>. {db.company.companyName} holds no further financial claim or lien against the collateral/security pledged under this facility.
              </p>
            </div>
          )}
        </PrintModal>
      </div>
    );
  }

  // Section 7.4 Certificate
  if (subRoute === 'print-cert') {
    const dep = db.deposits.find((d) => d.id === printCertId) || db.deposits[0];
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">Deposit & Institutional Certificates</h2>
            <p className="text-xs text-slate-500">Print official Fixed / Recurring Deposit bond certificates</p>
          </div>
          <div className="flex items-center gap-2">
            <select value={dep?.id} onChange={(e) => setPrintCertId(e.target.value)} className="px-3 py-2 text-xs border border-slate-200 rounded-md bg-white">
              {db.deposits.map((d) => (
                <option key={d.id} value={d.id}>{d.accountNo} — {d.memberName}</option>
              ))}
            </select>
            <button type="button" onClick={() => setPrintCertOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
              <Printer className="w-3.5 h-3.5" /> Print Certificate
            </button>
          </div>
        </div>

        <DataTable
          data={db.deposits}
          columns={[
            { key: 'accountNo', header: 'Certificate / A/C No', render: (d) => <span className="font-mono font-medium">{d.accountNo}</span> },
            { key: 'memberName', header: 'Holder Name', render: (d) => d.memberName },
            { key: 'schemeName', header: 'Scheme', render: (d) => d.schemeName },
            { key: 'totalDeposited', header: 'Principal', align: 'right', render: (d) => <span className="font-mono">{formatINR(d.totalDeposited)}</span> },
            { key: 'maturityAmount', header: 'Maturity Value', align: 'right', render: (d) => <span className="font-mono font-semibold">{formatINR(d.maturityAmount)}</span> },
          ]}
        />

        <PrintModal open={printCertOpen} title="Deposit Bond Certificate" company={db.company} onClose={() => setPrintCertOpen(false)}>
          {dep && (
            <div className="border-2 border-slate-800 p-6 rounded space-y-4 text-xs">
              <div className="text-center text-base font-bold tracking-wide uppercase">
                Certificate of {dep.depositType} Deposit
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div><strong>Certificate / A/C No:</strong> {dep.accountNo}</div>
                <div><strong>Branch:</strong> {dep.branchName}</div>
                <div><strong>Depositor Name:</strong> {dep.memberName} ({dep.memberCode})</div>
                <div><strong>Scheme:</strong> {dep.schemeName}</div>
                <div><strong>Deposit Amount:</strong> {formatINR(dep.totalDeposited)}</div>
                <div><strong>Rate of Interest:</strong> {dep.roiPercent}% p.a.</div>
                <div><strong>Date of Issue:</strong> {dep.openDate}</div>
                <div><strong>Maturity Date:</strong> {dep.maturityDate}</div>
                <div className="col-span-2 text-sm font-bold text-teal-800 pt-2">
                  Maturity Value Payable: {formatINR(dep.maturityAmount)}
                </div>
              </div>
            </div>
          )}
        </PrintModal>
      </div>
    );
  }

  // Section 13.1 Loan Ledgers, Requisition, Approve & Disbursement Reports
  if (
    subRoute === 'rep-loan-ledger' ||
    subRoute === 'rep-loan-non-emi' ||
    subRoute === 'rep-loan-req' ||
    subRoute === 'rep-loan-approve' ||
    subRoute === 'rep-loan-disburse'
  ) {
    const data =
      ledgerTab === 'emi'
        ? db.loans.filter((l) => l.rateType === 'Reducing' || l.loanCategory === 'Personal Loan' || l.loanCategory === 'Group Loan')
        : ledgerTab === 'non-emi'
          ? db.loans.filter((l) => l.loanCategory === 'Gold Loan')
          : ledgerTab === 'req'
            ? db.loans
            : ledgerTab === 'approve'
              ? db.loans.filter((l) => l.status === 'Approved' || l.status === 'Active')
              : db.loans.filter((l) => l.disburseDate !== null);

    const ledgerTitleMap: Record<string, string> = {
      'rep-loan-ledger': 'Loan Account Ledger',
      'rep-loan-non-emi': 'Loan Account Ledger (Non-EMI / Gold)',
      'rep-loan-req': 'Loan Requisition Report',
      'rep-loan-approve': 'Loan Approve Report',
      'rep-loan-disburse': 'Loan Disbursement Report',
    };

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {ledgerTitleMap[subRoute] || 'Loan Ledgers, Requisition, Approval & Disbursement Reports'}
          </h2>
          <p className="text-xs text-slate-500">Detailed loan audit registers with CSV export</p>
        </div>

        {!(subRoute in ledgerTitleMap) && (
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              ['emi', 'Loan Account Ledger'],
              ['non-emi', 'Loan Ledger Non-EMI'],
              ['req', 'Loan Requisition Report'],
              ['approve', 'Loan Approve Report'],
              ['disburse', 'Loan Disbursement Report'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setLedgerTab(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${ledgerTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        )}

        <DataTable
          data={data}
          exportFileName={`report_${ledgerTab}`}
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => `${l.memberCode} · ${l.memberName}` },
            { key: 'branchName', header: 'Branch', render: (l) => l.branchName },
            { key: 'loanCategory', header: 'Category', render: (l) => l.loanCategory },
            { key: 'applyDate', header: 'Apply Date', render: (l) => <span className="font-mono text-xs">{l.applyDate}</span> },
            { key: 'disburseDate', header: 'Disbursed', render: (l) => <span className="font-mono text-xs">{l.disburseDate || '—'}</span> },
            { key: 'principalAmount', header: 'Principal', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.principalAmount)}</span> },
            { key: 'outstandingAmount', header: 'Outstanding', align: 'right', render: (l) => <span className="font-mono font-semibold">{formatINR(l.outstandingAmount)}</span> },
            { key: 'status', header: 'Status', render: (l) => l.status },
          ]}
        />
      </div>
    );
  }

  // Section 13.2 Loan Due, Over Due & Outstanding Reports
  if (
    subRoute === 'rep-due' ||
    subRoute === 'rep-loan-due' ||
    subRoute === 'rep-loan-overdue' ||
    subRoute === 'rep-loan-outstanding'
  ) {
    const data =
      dueTab === 'overdue'
        ? db.loans.filter((l) => l.status === 'Active' && l.overdueDays > 0)
        : db.loans.filter((l) => l.status === 'Active');

    const dueTitleMap: Record<string, string> = {
      'rep-loan-due': 'Loan Due Report',
      'rep-loan-overdue': 'Loan Over Due Report',
      'rep-loan-outstanding': 'Loan Outstanding Report',
    };

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {dueTitleMap[subRoute] || 'Loan Due, Overdue & Outstanding Reports'}
          </h2>
          <p className="text-xs text-slate-500">Delinquency tracking, DPD aging, and principal recovery exposure</p>
        </div>

        {!(subRoute in dueTitleMap) && (
        <div className="flex gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              ['due', 'Loan Due Report'],
              ['overdue', 'Loan Over Due Report'],
              ['outstanding', 'Loan Outstanding Report'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setDueTab(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${dueTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        )}

        <DataTable
          data={data}
          exportFileName={`report_${dueTab}`}
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => l.memberName },
            { key: 'collectorName', header: 'Collector', render: (l) => l.collectorName },
            { key: 'nextDueDate', header: 'Due Date', render: (l) => <span className="font-mono text-xs">{l.nextDueDate}</span> },
            { key: 'overdueDays', header: 'DPD', align: 'right', render: (l) => <span className={`font-mono ${l.overdueDays > 0 ? 'text-red-700 font-semibold' : ''}`}>{l.overdueDays}d</span> },
            { key: 'emiAmount', header: 'EMI Due', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.emiAmount)}</span> },
            { key: 'outstandingAmount', header: 'Total O/S', align: 'right', render: (l) => <span className="font-mono font-semibold">{formatINR(l.outstandingAmount)}</span> },
          ]}
        />
      </div>
    );
  }

  // Section 13.3 Loan EMI Collection & Non-EMI Collection Reports
  if (
    subRoute === 'rep-collections' ||
    subRoute === 'rep-emi-collection' ||
    subRoute === 'rep-non-emi-collection'
  ) {
    const emiEntries = db.memberLedgers.filter((l) => l.entryType === 'Loan EMI');
    const nonEmiEntries = db.memberLedgers.filter((l) => l.entryType !== 'Loan EMI');
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {subRoute === 'rep-emi-collection'
              ? 'Loan EMI Collection Report'
              : subRoute === 'rep-non-emi-collection'
                ? 'Loan Non-EMI Collection Report'
                : 'Loan EMI & Non-EMI Collection Reports'}
          </h2>
          <p className="text-xs text-slate-500">Daily installment recoveries vs processing fees and non-EMI receipts</p>
        </div>

        {subRoute === 'rep-collections' && (
        <div className="flex gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          <button type="button" onClick={() => setCollTab('emi')} className={`px-3 py-1.5 text-xs font-medium rounded-md ${collTab === 'emi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Loan EMI Collection Report
          </button>
          <button type="button" onClick={() => setCollTab('non-emi')} className={`px-3 py-1.5 text-xs font-medium rounded-md ${collTab === 'non-emi' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Loan Non-EMI Collection Report
          </button>
        </div>
        )}

        <DataTable
          data={collTab === 'emi' ? emiEntries : nonEmiEntries}
          exportFileName={`collection_${collTab}`}
          columns={[
            { key: 'date', header: 'Date', render: (r) => <span className="font-mono text-xs">{r.date}</span> },
            { key: 'voucherNo', header: 'Voucher', render: (r) => <span className="font-mono text-xs">{r.voucherNo}</span> },
            { key: 'memberName', header: 'Member', render: (r) => `${r.memberCode} · ${r.memberName}` },
            { key: 'branchName', header: 'Branch', render: (r) => r.branchName },
            { key: 'particulars', header: 'Particulars', render: (r) => r.particulars },
            { key: 'credit', header: 'Collected', align: 'right', render: (r) => <span className="font-mono font-semibold text-emerald-700">{formatINR(r.credit || r.debit)}</span> },
          ]}
        />
      </div>
    );
  }

  // Section 13.4 Business Report & Collector Collection Reports (Branch/Rank/Code/Self)
  if (
    subRoute === 'rep-business' ||
    subRoute === 'rep-business-plan' ||
    subRoute === 'rep-col-branch' ||
    subRoute === 'rep-col-rank' ||
    subRoute === 'rep-col-self' ||
    subRoute === 'rep-col-code'
  ) {
    const planSummary = db.depSchemes.map((s) => {
      const matching = db.deposits.filter((d) => d.schemeName === s.schemeName);
      return {
        id: s.id,
        planName: s.schemeName,
        type: `${s.type} · ${s.frequency || 'Monthly'}`,
        accounts: matching.length,
        mobilized: matching.reduce((a, b) => a + b.totalDeposited, 0),
        maturityLiability: matching.reduce((a, b) => a + b.maturityAmount, 0),
      };
    });

    const analyticsTitleMap: Record<string, string> = {
      'rep-business': 'Business Report (Branch-Wise)',
      'rep-business-plan': 'Business Report Plan-Wise',
      'rep-col-branch': 'Collector Collection Report (Branch-Wise)',
      'rep-col-rank': 'Collector Collection Report (Rank-Wise)',
      'rep-col-self': 'Collector Self Collection Report',
      'rep-col-code': 'Collector Collection Report (Code-Wise)',
    };
    const isCollectorSpecific = subRoute.startsWith('rep-col-');

    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {analyticsTitleMap[subRoute] || 'Business Report & Collector Collection Analytics'}
          </h2>
          <p className="text-xs text-slate-500">Branch, Plan-wise, Rank-wise, Code-wise, and Self Collection performance</p>
        </div>

        {!isCollectorSpecific && (
        <div className="space-y-4">
        <div className="flex gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          <button type="button" onClick={() => setBizTab('overall')} className={`px-3 py-1.5 text-xs font-medium rounded-md ${bizTab === 'overall' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Business Report (Branch-wise)
          </button>
          <button type="button" onClick={() => setBizTab('plan')} className={`px-3 py-1.5 text-xs font-medium rounded-md ${bizTab === 'plan' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}>
            Business Report Plan-wise
          </button>
        </div>

        {bizTab === 'overall' ? (
          <DataTable
            data={db.branches.map((b) => ({
              id: b.id,
              branchCode: b.branchCode,
              branchName: b.branchName,
              members: db.members.filter((m) => m.branchId === b.id).length,
              loans: db.loans.filter((l) => l.branchId === b.id).reduce((x, y) => x + y.principalAmount, 0),
              deposits: db.deposits.filter((d) => d.branchName === b.branchName).reduce((x, y) => x + y.totalDeposited, 0),
            }))}
            exportFileName="business_report_branch"
            columns={[
              { key: 'branchCode', header: 'Code', render: (r) => <span className="font-mono">{r.branchCode}</span> },
              { key: 'branchName', header: 'Branch', render: (r) => <span className="font-medium text-slate-900">{r.branchName}</span> },
              { key: 'members', header: 'Members', align: 'right', render: (r) => <span className="font-mono">{r.members}</span> },
              { key: 'loans', header: 'Loan Book', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.loans)}</span> },
              { key: 'deposits', header: 'Deposit Book', align: 'right', render: (r) => <span className="font-mono font-semibold text-teal-700">{formatINR(r.deposits)}</span> },
            ]}
          />
        ) : (
          <DataTable
            data={planSummary}
            exportFileName="business_report_planwise"
            columns={[
              { key: 'planName', header: 'Scheme / Plan', render: (r) => <span className="font-medium text-slate-900">{r.planName}</span> },
              { key: 'type', header: 'Type', render: (r) => r.type },
              { key: 'accounts', header: 'Active A/Cs', align: 'right', render: (r) => <span className="font-mono">{r.accounts}</span> },
              { key: 'mobilized', header: 'Mobilized', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.mobilized)}</span> },
              { key: 'maturityLiability', header: 'Maturity Outflow', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.maturityLiability)}</span> },
            ]}
          />
        )}
        </div>
        )}

        {(isCollectorSpecific || subRoute === 'rep-business') && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">Collector Collection Report</h3>
            <div className="flex gap-1 p-1 bg-slate-100 rounded-md">
              {(
                [
                  ['branch', 'Branch Wise'],
                  ['rank', 'Rank Wise'],
                  ['code', 'Code Wise'],
                  ['self', 'Self Collection'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setCollectorTab(k)}
                  className={`px-2.5 py-1 text-xs font-medium rounded ${collectorTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <DataTable
            data={[...db.collectors].sort((a, b) =>
              collectorTab === 'rank'
                ? b.rankLevel - a.rankLevel
                : collectorTab === 'self'
                  ? b.selfCollection - a.selfCollection
                  : a.collectorCode.localeCompare(b.collectorCode)
            )}
            exportFileName={`collector_report_${collectorTab}`}
            columns={[
              { key: 'collectorCode', header: 'Code', render: (c) => <span className="font-mono">{c.collectorCode}</span> },
              { key: 'fullName', header: 'Collector', render: (c) => <span className="font-medium text-slate-900">{c.fullName}</span> },
              { key: 'branchName', header: 'Branch', render: (c) => c.branchName },
              { key: 'rankName', header: 'Rank', render: (c) => `L${c.rankLevel} · ${c.rankName}` },
              { key: 'selfCollection', header: 'Self Collection', align: 'right', render: (c) => <span className="font-mono text-teal-700 font-semibold">{formatINR(c.selfCollection)}</span> },
              { key: 'totalBusiness', header: 'Total Business', align: 'right', render: (c) => <span className="font-mono">{formatINR(c.totalBusiness)}</span> },
            ]}
          />
        </div>
        )}
      </div>
    );
  }

  // Section 13.5 Due Renewal Report
  const renewalsDue = db.deposits.filter(
    (d) =>
      d.depositType === 'RD' ||
      d.depositType === 'DRD' ||
      d.depositType === 'DD' ||
      d.status === 'Active'
  );
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">Due Renewal Report</h2>
        <p className="text-xs text-slate-500">
          Upcoming RD (Weekly/Monthly) & DRD (Daily/Weekly/Monthly) installment renewals and active deposit servicing schedule
        </p>
      </div>
      <DataTable
        data={renewalsDue}
        exportFileName="due_renewal_report"
        columns={[
          { key: 'accountNo', header: 'Account No', render: (d) => <span className="font-mono font-medium">{d.accountNo}</span> },
          { key: 'memberName', header: 'Member', render: (d) => `${d.memberCode} · ${d.memberName}` },
          { key: 'collectorName', header: 'Collector', render: (d) => d.collectorName },
          {
            key: 'depositType',
            header: 'Plan & Frequency',
            render: (d) => `${d.depositType} (${d.frequency || 'Monthly'}) · ${d.schemeName}`,
          },
          { key: 'installmentAmount', header: 'Renewal Due', align: 'right', render: (d) => <span className="font-mono font-semibold text-amber-700">{formatINR(d.installmentAmount)}</span> },
          { key: 'maturityDate', header: 'Maturity Date', render: (d) => <span className="font-mono text-xs">{d.maturityDate}</span> },
        ]}
      />
    </div>
  );
};
