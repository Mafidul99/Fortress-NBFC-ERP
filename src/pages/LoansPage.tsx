import React, { useMemo, useState } from 'react';
import { Banknote, CheckCircle2, Plus, Scale, Trash2, XCircle } from 'lucide-react';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { erpApi, formatINR } from '../lib/api';
import type { ErpDatabase, Loan } from '../types/erp';

interface LoansPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const LoansPage: React.FC<LoansPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  const [showPersonalForm, setShowPersonalForm] = useState(true);
  const [personalForm, setPersonalForm] = useState({
    memberId: db.members[0]?.id || '',
    branchId: db.branches[0]?.id || '',
    collectorId: db.collectors[0]?.id || '',
    schemeId: db.loanSchemes.find((s) => s.category === 'Personal Loan')?.id || db.loanSchemes[0]?.id || '',
    loanCategory: 'Personal Loan' as 'Personal Loan' | 'Group Loan',
    principalAmount: 100000,
    tenureMonths: 12,
    centerName: db.centers[0]?.centerName || '',
    groupName: db.groups[0]?.groupName || '',
  });

  const [goldForm, setGoldForm] = useState({
    memberId: db.members[0]?.id || '',
    branchId: db.branches[0]?.id || '',
    collectorId: db.collectors[0]?.id || '',
    itemGroup: db.itemGroups[0]?.name || 'Gold Bangles & Necklace',
    purity: db.purities[1]?.purityName || '22K (91.6%)',
    grossWeightGrams: 30,
    netWeightGrams: 28,
    lockerNo: db.lockers[0]?.lockerNo || 'LCK-MUM-01',
    valuerName: db.valuers[0]?.name || 'Anant Zaveri',
    tenureMonths: 12,
    principalAmount: 140000,
  });

  const [emiAmounts, setEmiAmounts] = useState<Record<string, number>>({});
  const [waivers, setWaivers] = useState<Record<string, number>>({});

  const selectedScheme = db.loanSchemes.find((s) => s.id === personalForm.schemeId) || db.loanSchemes[0];
  const calcPersonalEmi = useMemo(() => {
    const P = Number(personalForm.principalAmount) || 0;
    const r = Number(selectedScheme?.roiPercent || 14);
    const n = Number(personalForm.tenureMonths) || 12;
    if (selectedScheme?.rateType === 'Flat') {
      const total = P + P * (r / 100) * (n / 12);
      return { totalPayable: Math.round(total), emi: Math.round(total / n) };
    }
    const mr = r / 12 / 100;
    const emi = mr > 0 ? (P * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1) : P / n;
    return { totalPayable: Math.round(emi * n), emi: Math.round(emi) };
  }, [personalForm.principalAmount, personalForm.tenureMonths, selectedScheme]);

  const goldRateObj = db.goldRates.find((g) => g.purityName === goldForm.purity) || db.goldRates[0];
  const purityObj = db.purities.find((p) => p.purityName === goldForm.purity) || db.purities[0];
  const goldValuation = Math.round((Number(goldForm.netWeightGrams) || 0) * (goldRateObj?.ratePerGram || 7195));
  const maxEligibleGoldLoan = Math.round(goldValuation * ((purityObj?.maxLtvPercent || 75) / 100));

  // 6.1 Personal Loan & Group Loan Requisition
  if (subRoute === 'loan-personal') {
    const personalLoans = db.loans.filter((l) => l.loanCategory !== 'Gold Loan');
    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Personal & Group Loan Requisition
            </h2>
            <p className="text-xs text-slate-500">Create retail personal or JLG group loan applications with automated EMI schedules</p>
          </div>
          <button type="button" onClick={() => setShowPersonalForm((s) => !s)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <Plus className="w-3.5 h-3.5" />
            {showPersonalForm ? 'Hide Form' : 'New Loan Application'}
          </button>
        </div>

        {showPersonalForm && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                const member = db.members.find((m) => m.id === personalForm.memberId);
                const branch = db.branches.find((b) => b.id === personalForm.branchId);
                const collector = db.collectors.find((c) => c.id === personalForm.collectorId);
                if (!member || !branch) {
                  onNotify('Please select a valid member and branch.');
                  return;
                }
                await erpApi.createItem('loans', {
                  loanCategory: personalForm.loanCategory,
                  memberId: member.id,
                  memberCode: member.memberCode,
                  memberName: member.fullName,
                  branchId: branch.id,
                  branchName: branch.branchName,
                  collectorId: collector?.id || '',
                  collectorName: collector?.fullName || '',
                  schemeName: selectedScheme?.schemeName || 'Personal Loan',
                  applyDate: new Date().toISOString().slice(0, 10),
                  disburseDate: null,
                  principalAmount: Number(personalForm.principalAmount),
                  interestRate: selectedScheme?.roiPercent || 14,
                  rateType: selectedScheme?.rateType || 'Reducing',
                  tenureMonths: Number(personalForm.tenureMonths),
                  emiAmount: calcPersonalEmi.emi,
                  paidEmis: 0,
                  totalPayable: calcPersonalEmi.totalPayable,
                  outstandingAmount: calcPersonalEmi.totalPayable,
                  nextDueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
                  overdueDays: 0,
                  status: 'Pending',
                  centerName: personalForm.loanCategory === 'Group Loan' ? personalForm.centerName : undefined,
                  groupName: personalForm.loanCategory === 'Group Loan' ? personalForm.groupName : undefined,
                });
                await onRefresh();
                onNotify('Loan requisition submitted for approval.');
              } catch (err) {
                onNotify(err instanceof Error ? err.message : 'Unable to submit loan requisition.');
              }
            }}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Member</label>
                <select value={personalForm.memberId} onChange={(e) => setPersonalForm({ ...personalForm, memberId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  {db.members.map((m) => (
                    <option key={m.id} value={m.id}>{m.memberCode} — {m.fullName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Category</label>
                <select value={personalForm.loanCategory} onChange={(e) => setPersonalForm({ ...personalForm, loanCategory: e.target.value as 'Personal Loan' | 'Group Loan' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  <option value="Personal Loan">Personal Loan</option>
                  <option value="Group Loan">Group Loan (JLG)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Loan Scheme</label>
                <select value={personalForm.schemeId} onChange={(e) => setPersonalForm({ ...personalForm, schemeId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  {db.loanSchemes.filter((s) => s.category !== 'Gold Loan').map((s) => (
                    <option key={s.id} value={s.id}>{s.schemeName} ({s.roiPercent}% {s.rateType})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Branch</label>
                <select value={personalForm.branchId} onChange={(e) => setPersonalForm({ ...personalForm, branchId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  {db.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.branchName}</option>
                  ))}
                </select>
              </div>
              {personalForm.loanCategory === 'Group Loan' && (
                <>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Meeting Center</label>
                    <select value={personalForm.centerName} onChange={(e) => setPersonalForm({ ...personalForm, centerName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                      {db.centers.map((c) => (
                        <option key={c.id} value={c.centerName}>{c.centerName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">JLG Group</label>
                    <select value={personalForm.groupName} onChange={(e) => setPersonalForm({ ...personalForm, groupName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                      {db.groups.map((g) => (
                        <option key={g.id} value={g.groupName}>{g.groupName}</option>
                      ))}
                    </select>
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Principal Amount (INR)</label>
                <input type="number" min={5000} required value={personalForm.principalAmount} onChange={(e) => setPersonalForm({ ...personalForm, principalAmount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Tenure (Months)</label>
                <input type="number" min={3} max={60} required value={personalForm.tenureMonths} onChange={(e) => setPersonalForm({ ...personalForm, tenureMonths: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Collector</label>
                <select value={personalForm.collectorId} onChange={(e) => setPersonalForm({ ...personalForm, collectorId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  {db.collectors.map((c) => (
                    <option key={c.id} value={c.id}>{c.fullName}</option>
                  ))}
                </select>
              </div>
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-md">
                <div className="text-[11px] text-slate-500">Computed Monthly EMI</div>
                <div className="text-sm font-semibold font-mono text-teal-700">{formatINR(calcPersonalEmi.emi)} / mo</div>
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
                Submit Requisition
              </button>
            </div>
          </form>
        )}

        <DataTable
          data={personalLoans}
          exportFileName="personal_loans"
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => `${l.memberCode} · ${l.memberName}` },
            { key: 'loanCategory', header: 'Category', render: (l) => l.loanCategory },
            { key: 'principalAmount', header: 'Principal', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.principalAmount)}</span> },
            { key: 'emiAmount', header: 'EMI', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.emiAmount)}</span> },
            { key: 'outstandingAmount', header: 'Outstanding', align: 'right', render: (l) => <span className="font-mono font-semibold">{formatINR(l.outstandingAmount)}</span> },
            { key: 'status', header: 'Status', render: (l) => <span className="text-xs font-medium">{l.status}</span> },
          ]}
        />
      </div>
    );
  }

  // 6.2 Gold Loan
  if (subRoute === 'loan-gold') {
    const goldLoans = db.loans.filter((l) => l.loanCategory === 'Gold Loan');
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Gold Loan Appraisal & Requisition</h2>
          <p className="text-xs text-slate-500">Live purity valuation, LTV check, valuer certification, and vault locker allocation</p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const member = db.members.find((m) => m.id === goldForm.memberId);
              const branch = db.branches.find((b) => b.id === goldForm.branchId);
              const collector = db.collectors.find((c) => c.id === goldForm.collectorId);
              if (!member || !branch) {
                onNotify('Please select a valid member and branch.');
                return;
              }
              const P = Number(goldForm.principalAmount);
              if (P > maxEligibleGoldLoan) {
                onNotify(`Requested amount exceeds LTV cap (${formatINR(maxEligibleGoldLoan)}). Adjust amount or ornament weight.`);
                return;
              }
              const n = Number(goldForm.tenureMonths);
              const roi = 11.5;
              const total = Math.round(P + P * (roi / 100) * (n / 12));
              const emi = Math.round(total / n);
              await erpApi.createItem('loans', {
                loanCategory: 'Gold Loan',
                memberId: member.id,
                memberCode: member.memberCode,
                memberName: member.fullName,
                branchId: branch.id,
                branchName: branch.branchName,
                collectorId: collector?.id || '',
                collectorName: collector?.fullName || '',
                schemeName: 'Instant Gold Sovereign 12M',
                applyDate: new Date().toISOString().slice(0, 10),
                disburseDate: null,
                principalAmount: P,
                interestRate: roi,
                rateType: 'Flat',
                tenureMonths: n,
                emiAmount: emi,
                paidEmis: 0,
                totalPayable: total,
                outstandingAmount: total,
                nextDueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
                overdueDays: 0,
                status: 'Pending',
                itemGroup: goldForm.itemGroup,
                purity: goldForm.purity,
                grossWeightGrams: goldForm.grossWeightGrams,
                netWeightGrams: goldForm.netWeightGrams,
                goldValuation,
                lockerNo: goldForm.lockerNo,
                valuerName: goldForm.valuerName,
              });
              await onRefresh();
              onNotify('Gold Loan requisition created with collateral appraisal.');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to create Gold Loan requisition.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Member</label>
              <select value={goldForm.memberId} onChange={(e) => setGoldForm({ ...goldForm, memberId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                {db.members.map((m) => (
                  <option key={m.id} value={m.id}>{m.memberCode} — {m.fullName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Item Group</label>
              <select value={goldForm.itemGroup} onChange={(e) => setGoldForm({ ...goldForm, itemGroup: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                {db.itemGroups.map((ig) => (
                  <option key={ig.id} value={ig.name}>{ig.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Purity (Rate/g)</label>
              <select value={goldForm.purity} onChange={(e) => setGoldForm({ ...goldForm, purity: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                {db.purities.map((p) => (
                  <option key={p.id} value={p.purityName}>{p.purityName}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Net Weight (Grams)</label>
              <input type="number" step="0.5" min={1} value={goldForm.netWeightGrams} onChange={(e) => setGoldForm({ ...goldForm, netWeightGrams: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Locker Vault</label>
              <select value={goldForm.lockerNo} onChange={(e) => setGoldForm({ ...goldForm, lockerNo: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                {db.lockers.map((lk) => (
                  <option key={lk.id} value={lk.lockerNo}>{lk.lockerNo} ({lk.branchName})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Certified Valuer</label>
              <select value={goldForm.valuerName} onChange={(e) => setGoldForm({ ...goldForm, valuerName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                {db.valuers.map((v) => (
                  <option key={v.id} value={v.name}>{v.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Requested Loan (INR)</label>
              <input type="number" min={5000} required value={goldForm.principalAmount} onChange={(e) => setGoldForm({ ...goldForm, principalAmount: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
            </div>
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-md flex items-center justify-between gap-2">
              <div>
                <div className="text-[11px] text-amber-900">Appraised · Max LTV ({purityObj?.maxLtvPercent}%)</div>
                <div className="text-xs font-semibold font-mono text-amber-950">
                  {formatINR(goldValuation)} · Max {formatINR(maxEligibleGoldLoan)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGoldForm((p) => ({ ...p, principalAmount: maxEligibleGoldLoan }))}
                className="px-2 py-1 text-[11px] font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 rounded whitespace-nowrap shrink-0"
              >
                Use Max
              </button>
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
              Create Gold Loan Requisition
            </button>
          </div>
        </form>

        <DataTable
          data={goldLoans}
          exportFileName="gold_loans"
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => l.memberName },
            { key: 'itemGroup', header: 'Ornament & Purity', render: (l) => `${l.itemGroup} (${l.purity})` },
            { key: 'netWeightGrams', header: 'Net Wt', align: 'right', render: (l) => <span className="font-mono">{l.netWeightGrams}g</span> },
            { key: 'lockerNo', header: 'Locker', render: (l) => <span className="font-mono text-xs">{l.lockerNo}</span> },
            { key: 'principalAmount', header: 'Principal', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.principalAmount)}</span> },
            { key: 'status', header: 'Status', render: (l) => <span className="text-xs font-medium">{l.status}</span> },
          ]}
        />
      </div>
    );
  }

  // 6.3 Loan Approval
  if (subRoute === 'loan-approval') {
    const queue = db.loans.filter((l) => l.status === 'Pending' || l.status === 'Approved');
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Loan Approval & Disbursement Desk</h2>
          <p className="text-xs text-slate-500">Sanction pending loan applications and disburse approved loans</p>
        </div>

        <DataTable
          data={queue}
          exportFileName="loan_approval_queue"
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => `${l.memberCode} · ${l.memberName}` },
            { key: 'loanCategory', header: 'Category', render: (l) => l.loanCategory },
            { key: 'principalAmount', header: 'Principal', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.principalAmount)}</span> },
            { key: 'emiAmount', header: 'EMI', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.emiAmount)}</span> },
            { key: 'status', header: 'Status', render: (l) => <span className="text-xs font-medium text-amber-700">{l.status}</span> },
            {
              key: 'actions',
              header: 'Decision',
              align: 'right',
              render: (l) => (
                <div className="inline-flex items-center gap-1.5">
                  {l.status === 'Pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await erpApi.approveLoan(l.id, 'Approve');
                            await onRefresh();
                            onNotify(`Loan ${l.loanNo} approved.`);
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : 'Approval failed.');
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded whitespace-nowrap shrink-0"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await erpApi.approveLoan(l.id, 'Reject');
                            await onRefresh();
                            onNotify(`Loan ${l.loanNo} rejected.`);
                          } catch (err) {
                            onNotify(err instanceof Error ? err.message : 'Rejection failed.');
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded whitespace-nowrap shrink-0"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </>
                  )}
                  {l.status === 'Approved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await erpApi.disburseLoan(l.id);
                          await onRefresh();
                          onNotify(`Loan ${l.loanNo} disbursed and voucher posted.`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Disbursement failed.');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded whitespace-nowrap shrink-0"
                    >
                      <Banknote className="w-3.5 h-3.5" />
                      Disburse Now
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />
      </div>
    );
  }

  // 6.4 Loan Payment (EMI Collection)
  if (subRoute === 'loan-payment') {
    const activeLoans = db.loans.filter((l) => l.status === 'Active');
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Loan Payment & EMI Collection</h2>
          <p className="text-xs text-slate-500">Receive scheduled EMIs or partial payments with automatic receipt voucher posting</p>
        </div>

        <DataTable
          data={activeLoans}
          exportFileName="active_loan_payments"
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => `${l.memberCode} · ${l.memberName}` },
            { key: 'paidEmis', header: 'EMIs Paid', align: 'right', render: (l) => <span className="font-mono">{l.paidEmis} / {l.tenureMonths}</span> },
            { key: 'outstandingAmount', header: 'Outstanding', align: 'right', render: (l) => <span className="font-mono font-semibold">{formatINR(l.outstandingAmount)}</span> },
            {
              key: 'payInput',
              header: 'Collection Amount',
              align: 'right',
              render: (l) => (
                <input
                  type="number"
                  value={emiAmounts[l.id] ?? l.emiAmount}
                  onChange={(e) => setEmiAmounts({ ...emiAmounts, [l.id]: Number(e.target.value) })}
                  className="w-28 px-2 py-1 text-xs font-mono text-right border border-slate-200 rounded"
                />
              ),
            },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (l) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const amt = emiAmounts[l.id] ?? l.emiAmount;
                      await erpApi.collectLoanEmi(l.id, amt, 'Cash');
                      await onRefresh();
                      onNotify(`Collected ${formatINR(amt)} for ${l.loanNo}.`);
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'EMI collection failed.');
                    }
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded whitespace-nowrap shrink-0"
                >
                  Collect EMI
                </button>
              ),
            },
          ]}
        />
      </div>
    );
  }

  // 6.5 Loan Settlement
  if (subRoute === 'loan-settlement') {
    const activeLoans = db.loans.filter((l) => l.status === 'Active');
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Loan Foreclosure & Settlement</h2>
          <p className="text-xs text-slate-500">Process early loan closure, interest waiver, and gold locker release</p>
        </div>

        <DataTable
          data={activeLoans}
          columns={[
            { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
            { key: 'memberName', header: 'Member', render: (l) => l.memberName },
            { key: 'loanCategory', header: 'Category', render: (l) => l.loanCategory },
            { key: 'outstandingAmount', header: 'Outstanding', align: 'right', render: (l) => <span className="font-mono font-semibold">{formatINR(l.outstandingAmount)}</span> },
            {
              key: 'waiver',
              header: 'Interest Waiver',
              align: 'right',
              render: (l) => (
                <input
                  type="number"
                  min={0}
                  value={waivers[l.id] ?? 0}
                  onChange={(e) => setWaivers({ ...waivers, [l.id]: Number(e.target.value) })}
                  className="w-24 px-2 py-1 text-xs font-mono text-right border border-slate-200 rounded"
                />
              ),
            },
            {
              key: 'actions',
              header: 'Settlement',
              align: 'right',
              render: (l) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const w = waivers[l.id] ?? 0;
                      await erpApi.settleLoan(l.id, w);
                      await onRefresh();
                      onNotify(`Loan ${l.loanNo} settled and closed.`);
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Loan settlement failed.');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded whitespace-nowrap shrink-0"
                >
                  <Scale className="w-3.5 h-3.5" />
                  Settle & Close
                </button>
              ),
            },
          ]}
        />
      </div>
    );
  }

  // 6.6 Delete Loan Requisition
  const deletable = db.loans.filter((l) => l.status === 'Pending' || l.status === 'Rejected');
  const cols: ColumnDef<Loan>[] = [
    { key: 'loanNo', header: 'Loan No', render: (l) => <span className="font-mono font-medium">{l.loanNo}</span> },
    { key: 'memberName', header: 'Member', render: (l) => l.memberName },
    { key: 'loanCategory', header: 'Category', render: (l) => l.loanCategory },
    { key: 'applyDate', header: 'Apply Date', render: (l) => <span className="font-mono text-xs">{l.applyDate}</span> },
    { key: 'principalAmount', header: 'Principal', align: 'right', render: (l) => <span className="font-mono">{formatINR(l.principalAmount)}</span> },
    { key: 'status', header: 'Status', render: (l) => <span className="text-xs font-medium">{l.status}</span> },
    {
      key: 'actions',
      header: 'Action',
      align: 'right',
      render: (l) => (
        <button
          type="button"
          onClick={async () => {
            try {
              await erpApi.deleteItem('loans', l.id);
              await onRefresh();
              onNotify(`Loan requisition ${l.loanNo} deleted.`);
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to delete requisition.');
            }
          }}
          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded whitespace-nowrap shrink-0"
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
        <h2 className="text-base font-semibold text-slate-900 font-display">Delete Loan Requisition</h2>
        <p className="text-xs text-slate-500">Remove unapproved or rejected loan requisitions before disbursement</p>
      </div>
      <DataTable
        data={deletable}
        columns={cols}
        emptyTitle="No pending or rejected requisitions"
        emptyDescription="Only Pending or Rejected loan requisitions can be deleted."
      />
    </div>
  );
};
