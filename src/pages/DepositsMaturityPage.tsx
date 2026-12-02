import React, { useEffect, useMemo, useState } from 'react';
import { Banknote, CheckCircle2, Pencil, Plus, Printer, Trash2 } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { PrintModal } from '../components/PrintModal';
import { erpApi, formatINR } from '../lib/api';
import { calculateDepositProjection, getDefaultFrequency } from '../lib/depositMath';
import type {
  DepositAccount,
  DepositPlanType,
  ErpDatabase,
  PreMaturitySetting,
} from '../types/erp';

interface DepositsMaturityPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const DepositsMaturityPage: React.FC<DepositsMaturityPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  const activeSchemes = useMemo(
    () => db.depSchemes.filter((s) => s.status === 'Active'),
    [db.depSchemes]
  );

  const [typeFilter, setTypeFilter] = useState<'ALL' | DepositPlanType>('ALL');
  const filteredSchemes = useMemo(() => {
    const base = activeSchemes.length > 0 ? activeSchemes : db.depSchemes;
    if (typeFilter === 'ALL') return base;
    return base.filter((s) => s.type === typeFilter);
  }, [activeSchemes, db.depSchemes, typeFilter]);

  const [depForm, setDepForm] = useState({
    memberId: db.members[0]?.id || '',
    schemeId: db.depSchemes[0]?.id || '',
    installmentAmount: db.depSchemes[0]?.minAmount || 10000,
    openDate: new Date().toISOString().slice(0, 10),
    isSeniorCitizen: false,
  });

  const [printDep, setPrintDep] = useState<DepositAccount | null>(null);
  const [matReqForm, setMatReqForm] = useState({
    depositId: db.deposits[0]?.id || '',
    requestType: 'Regular Maturity' as 'Regular Maturity' | 'Pre-Maturity',
  });

  // Pre-Maturity settings editor state
  const [editingPmId, setEditingPmId] = useState<string | null>(null);
  const [pmForm, setPmForm] = useState<{
    depositType: DepositPlanType;
    minLockInMonths: number;
    penaltyPercent: number;
    revisedRoiPercent: number;
    autoDeductCharges: number;
  }>({
    depositType: 'DRD',
    minLockInMonths: 3,
    penaltyPercent: 1.0,
    revisedRoiPercent: 5.5,
    autoDeductCharges: 100,
  });

  const [reportTab, setReportTab] = useState<'projection' | 'budget' | 'status' | 'payment'>('projection');

  useEffect(() => {
    if (subRoute === 'mat-projection') setReportTab('projection');
    else if (subRoute === 'mat-budget') setReportTab('budget');
    else if (subRoute === 'mat-status') setReportTab('status');
    else if (subRoute === 'mat-payment-report') setReportTab('payment');
  }, [subRoute]);

  const selectedScheme =
    filteredSchemes.find((s) => s.id === depForm.schemeId) ||
    filteredSchemes[0] ||
    db.depSchemes[0];

  const effectiveRoi =
    (selectedScheme?.roiPercent || 8.5) +
    (depForm.isSeniorCitizen ? selectedScheme?.seniorBonusPercent || 0 : 0);

  const selectedFreq =
    selectedScheme?.frequency ||
    (selectedScheme ? getDefaultFrequency(selectedScheme.type) : 'Monthly');

  const calcMaturity = useMemo(() => {
    if (!selectedScheme) {
      return {
        totalInstallments: 1,
        installmentUnit: 'Lump Sum',
        totalDeposited: 0,
        estimatedInterest: 0,
        maturityAmount: 0,
        monthlyPayout: 0,
      };
    }
    return calculateDepositProjection({
      type: selectedScheme.type,
      frequency: selectedFreq,
      payoutMode: selectedScheme.payoutMode,
      amount: Number(depForm.installmentAmount) || 0,
      tenureMonths: selectedScheme.tenureMonths,
      roiPercent: effectiveRoi,
    });
  }, [depForm.installmentAmount, selectedScheme, selectedFreq, effectiveRoi]);

  // 9.1 New Deposit
  if (subRoute === 'dep-new') {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              New Deposit Opening (FD-Monthly · RD-Weekly/Monthly · DRD-Daily/Weekly/Monthly)
            </h2>
            <p className="text-xs text-slate-500">
              Issue fixed, recurring, daily recurring, and monthly income deposits linked to active schemes
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md">
            {(['ALL', 'FD', 'RD', 'DRD', 'MIS'] as const).map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => {
                  setTypeFilter(tp);
                  const nextList =
                    tp === 'ALL'
                      ? activeSchemes
                      : activeSchemes.filter((s) => s.type === tp);
                  if (nextList[0]) {
                    setDepForm((prev) => ({
                      ...prev,
                      schemeId: nextList[0].id,
                      installmentAmount: nextList[0].minAmount,
                    }));
                  }
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  typeFilter === tp
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tp === 'ALL' ? 'All Plans' : tp}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              const member = db.members.find((m) => m.id === depForm.memberId);
              if (!member || !selectedScheme) {
                onNotify('Please select a valid member and deposit scheme.');
                return;
              }
              const open = new Date(depForm.openDate);
              const mat = new Date(open);
              mat.setMonth(mat.getMonth() + selectedScheme.tenureMonths);
              await erpApi.createItem('deposits', {
                memberId: member.id,
                memberCode: member.memberCode,
                memberName: member.fullName,
                branchName: member.branchName,
                collectorName: member.collectorName,
                schemeName: selectedScheme.schemeName,
                depositType: selectedScheme.type,
                frequency: selectedFreq,
                openDate: depForm.openDate,
                maturityDate: mat.toISOString().slice(0, 10),
                installmentAmount: Number(depForm.installmentAmount),
                totalInstallments: calcMaturity.totalInstallments,
                totalDeposited: Number(depForm.installmentAmount),
                roiPercent: effectiveRoi,
                tenureMonths: selectedScheme.tenureMonths,
                maturityAmount: calcMaturity.maturityAmount,
                monthlyPayout: calcMaturity.monthlyPayout || undefined,
                status: 'Active',
              });
              await onRefresh();
              onNotify(
                `${selectedScheme.type} (${selectedFreq}) deposit opened for ${member.fullName}.`
              );
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to open deposit account.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Member</label>
              <select
                value={depForm.memberId}
                onChange={(e) => setDepForm({ ...depForm, memberId: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
              >
                {db.members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.memberCode} — {m.fullName}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-2">
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Deposit Scheme & Frequency
              </label>
              <select
                value={selectedScheme?.id || ''}
                onChange={(e) => {
                  const chosen = db.depSchemes.find((s) => s.id === e.target.value);
                  setDepForm({
                    ...depForm,
                    schemeId: e.target.value,
                    installmentAmount: chosen ? chosen.minAmount : depForm.installmentAmount,
                  });
                }}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
              >
                {filteredSchemes.map((s) => (
                  <option key={s.id} value={s.id}>
                    [{s.type} · {s.frequency || getDefaultFrequency(s.type)}] {s.schemeName} ({s.tenureMonths}M @ {s.roiPercent}%)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                {selectedScheme?.type === 'FD' || selectedScheme?.type === 'MIS'
                  ? 'Deposit Amount (₹)'
                  : `${selectedFreq} Installment (₹)`}
              </label>
              <input
                type="number"
                min={selectedScheme?.minAmount || 50}
                required
                value={depForm.installmentAmount}
                onChange={(e) =>
                  setDepForm({ ...depForm, installmentAmount: Number(e.target.value) })
                }
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Open Date</label>
              <input
                type="date"
                required
                value={depForm.openDate}
                onChange={(e) => setDepForm({ ...depForm, openDate: e.target.value })}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md"
              />
            </div>
          </div>

          <div className="bg-slate-50 rounded-md p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 flex-1 min-w-[300px] text-xs">
              <div>
                <div className="text-slate-500">Schedule</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {calcMaturity.totalInstallments} {calcMaturity.installmentUnit} ({selectedFreq})
                </div>
              </div>
              <div>
                <div className="text-slate-500">Total Principal</div>
                <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                  {formatINR(calcMaturity.totalDeposited)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">Interest ({effectiveRoi}% p.a.)</div>
                <div className="font-mono font-semibold text-emerald-700 mt-0.5 tabular-nums">
                  +{formatINR(calcMaturity.estimatedInterest)}
                </div>
              </div>
              <div>
                <div className="text-slate-500">
                  {calcMaturity.monthlyPayout > 0 &&
                  selectedScheme?.payoutMode === 'Monthly Payout'
                    ? 'Monthly Payout'
                    : 'Projected Maturity'}
                </div>
                <div className="font-mono font-semibold text-teal-700 mt-0.5 tabular-nums text-sm">
                  {calcMaturity.monthlyPayout > 0 &&
                  selectedScheme?.payoutMode === 'Monthly Payout'
                    ? `${formatINR(calcMaturity.monthlyPayout)}/mo`
                    : formatINR(calcMaturity.maturityAmount)}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer whitespace-nowrap">
                <input
                  type="checkbox"
                  checked={depForm.isSeniorCitizen}
                  onChange={(e) =>
                    setDepForm({ ...depForm, isSeniorCitizen: e.target.checked })
                  }
                  className="rounded border-slate-300 text-teal-700"
                />
                Senior Citizen (+{selectedScheme?.seniorBonusPercent || 0}%)
              </label>
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                Open Deposit Account
              </button>
            </div>
          </div>
        </form>

        <DataTable
          data={db.deposits}
          exportFileName="deposits_register"
          searchPlaceholder="Search account no, member, scheme..."
          columns={[
            {
              key: 'accountNo',
              header: 'Account No',
              render: (d) => <span className="font-mono font-medium text-slate-900">{d.accountNo}</span>,
            },
            {
              key: 'memberName',
              header: 'Member',
              render: (d) => `${d.memberCode} · ${d.memberName}`,
            },
            {
              key: 'depositType',
              header: 'Plan & Freq.',
              csvValue: (d) => `${d.depositType} · ${d.frequency || 'Monthly'}`,
              render: (d) => (
                <span className="font-mono text-xs whitespace-nowrap">
                  <span className="font-semibold text-teal-800">{d.depositType}</span>
                  <span className="text-slate-400 mx-1">·</span>
                  <span className="text-slate-700">{d.frequency || 'Monthly'}</span>
                </span>
              ),
            },
            { key: 'schemeName', header: 'Scheme', render: (d) => d.schemeName },
            {
              key: 'installmentAmount',
              header: 'Installment / Amt',
              align: 'right',
              render: (d) => <span className="font-mono tabular-nums">{formatINR(d.installmentAmount)}</span>,
            },
            {
              key: 'totalDeposited',
              header: 'Deposited',
              align: 'right',
              render: (d) => <span className="font-mono tabular-nums">{formatINR(d.totalDeposited)}</span>,
            },
            {
              key: 'maturityAmount',
              header: 'Maturity Value',
              align: 'right',
              render: (d) => (
                <span className="font-mono font-semibold text-teal-700 tabular-nums">
                  {formatINR(d.maturityAmount)}
                </span>
              ),
            },
            {
              key: 'maturityDate',
              header: 'Maturity Date',
              render: (d) => <span className="font-mono text-xs">{d.maturityDate}</span>,
            },
            {
              key: 'status',
              header: 'Status',
              render: (d) => (
                <span
                  className={`text-xs font-medium ${
                    d.status === 'Active' ? 'text-emerald-700' : 'text-slate-500'
                  }`}
                >
                  {d.status}
                </span>
              ),
            },
          ]}
        />
      </div>
    );
  }

  // 9.2 Deposit Passbook & Passbook Print
  if (subRoute === 'dep-passbook' || subRoute === 'dep-passbook-print') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {subRoute === 'dep-passbook-print'
              ? 'Deposit Passbook Print'
              : 'Deposit Passbook Register'}
          </h2>
          <p className="text-xs text-slate-500">
            {subRoute === 'dep-passbook-print'
              ? 'Select any FD, RD, DRD, or MIS account to preview and print formatted deposit passbook slips'
              : 'Inspect active FD, RD, DRD & MIS deposit balances, interest yields, and maturity dates'}
          </p>
        </div>

        <DataTable
          data={db.deposits}
          exportFileName="deposit_passbooks"
          columns={[
            { key: 'accountNo', header: 'Account No', render: (d) => <span className="font-mono font-medium">{d.accountNo}</span> },
            { key: 'memberName', header: 'Member', render: (d) => d.memberName },
            {
              key: 'depositType',
              header: 'Plan & Frequency',
              render: (d) => (
                <span className="text-xs">
                  {d.depositType} · {d.frequency || 'Monthly'} ({d.roiPercent}%)
                </span>
              ),
            },
            { key: 'openDate', header: 'Open Date', render: (d) => <span className="font-mono text-xs">{d.openDate}</span> },
            { key: 'maturityDate', header: 'Maturity', render: (d) => <span className="font-mono text-xs">{d.maturityDate}</span> },
            { key: 'totalDeposited', header: 'Balance', align: 'right', render: (d) => <span className="font-mono font-semibold">{formatINR(d.totalDeposited)}</span> },
            {
              key: 'actions',
              header: 'Passbook Print',
              align: 'right',
              render: (d) => (
                <button
                  type="button"
                  onClick={() => setPrintDep(d)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Print Passbook
                </button>
              ),
            },
          ]}
        />

        <PrintModal
          open={Boolean(printDep)}
          title="Deposit Passbook & Certificate"
          company={db.company}
          onClose={() => setPrintDep(null)}
        >
          {printDep && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 border border-slate-200 p-4 rounded">
                <div><strong>Deposit A/C No:</strong> {printDep.accountNo}</div>
                <div><strong>Scheme:</strong> {printDep.schemeName}</div>
                <div><strong>Plan & Frequency:</strong> {printDep.depositType} · {printDep.frequency || 'Monthly'}</div>
                <div><strong>Branch:</strong> {printDep.branchName}</div>
                <div><strong>Member:</strong> {printDep.memberName} ({printDep.memberCode})</div>
                <div><strong>ROI:</strong> {printDep.roiPercent}% p.a.</div>
                <div><strong>Open Date:</strong> {printDep.openDate}</div>
                <div><strong>Maturity Date:</strong> {printDep.maturityDate}</div>
                <div><strong>Installment:</strong> {formatINR(printDep.installmentAmount)}</div>
                <div><strong>Maturity Value:</strong> {formatINR(printDep.maturityAmount)}</div>
              </div>
              <table className="w-full border border-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-2 border-b text-left">Date</th>
                    <th className="p-2 border-b text-left">Particulars</th>
                    <th className="p-2 border-b text-right">Deposited</th>
                    <th className="p-2 border-b text-right">Projected Maturity</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="p-2 font-mono">{printDep.openDate}</td>
                    <td className="p-2">
                      Initial Deposit & Ledger Posting ({printDep.depositType} · {printDep.frequency || 'Monthly'})
                    </td>
                    <td className="p-2 text-right font-mono">{formatINR(printDep.totalDeposited)}</td>
                    <td className="p-2 text-right font-mono font-semibold">{formatINR(printDep.maturityAmount)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          )}
        </PrintModal>
      </div>
    );
  }

  // 9.3 Pre-Maturity Settings
  if (subRoute === 'mat-settings') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Pre-Maturity Settings</h2>
          <p className="text-xs text-slate-500">
            Configure penalty rules, minimum lock-in months, and revised interest rates across FD, RD, DRD, DD, and MIS
          </p>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (editingPmId) {
              await erpApi.updateItem('preMaturitySettings', editingPmId, pmForm);
              setEditingPmId(null);
              onNotify(`Pre-maturity rule updated for ${pmForm.depositType}.`);
            } else {
              await erpApi.createItem('preMaturitySettings', pmForm);
              onNotify(`Pre-maturity rule added for ${pmForm.depositType}.`);
            }
            await onRefresh();
          }}
          className="bg-white border border-slate-200 rounded-lg p-4 grid grid-cols-2 sm:grid-cols-6 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Deposit Type</label>
            <select
              value={pmForm.depositType}
              onChange={(e) => setPmForm({ ...pmForm, depositType: e.target.value as DepositPlanType })}
              className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
            >
              <option value="FD">FD</option>
              <option value="RD">RD</option>
              <option value="DRD">DRD</option>
              <option value="DD">DD</option>
              <option value="MIS">MIS</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Lock-in (M)</label>
            <input
              type="number"
              min={0}
              required
              value={pmForm.minLockInMonths}
              onChange={(e) => setPmForm({ ...pmForm, minLockInMonths: Number(e.target.value) })}
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Penalty %</label>
            <input
              type="number"
              step="0.1"
              min={0}
              required
              value={pmForm.penaltyPercent}
              onChange={(e) => setPmForm({ ...pmForm, penaltyPercent: Number(e.target.value) })}
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Revised ROI %</label>
            <input
              type="number"
              step="0.1"
              min={0}
              required
              value={pmForm.revisedRoiPercent}
              onChange={(e) => setPmForm({ ...pmForm, revisedRoiPercent: Number(e.target.value) })}
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Fee (₹)</label>
            <input
              type="number"
              min={0}
              required
              value={pmForm.autoDeductCharges}
              onChange={(e) => setPmForm({ ...pmForm, autoDeductCharges: Number(e.target.value) })}
              className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap shrink-0"
          >
            {editingPmId ? 'Update Rule' : 'Save Rule'}
          </button>
        </form>

        <DataTable
          data={db.preMaturitySettings}
          exportFileName="pre_maturity_settings"
          columns={[
            { key: 'depositType', header: 'Deposit Type', render: (r) => <span className="font-mono font-semibold">{r.depositType}</span> },
            { key: 'minLockInMonths', header: 'Min Lock-In', align: 'right', render: (r) => <span className="font-mono">{r.minLockInMonths} Months</span> },
            { key: 'penaltyPercent', header: 'Penalty %', align: 'right', render: (r) => <span className="font-mono text-red-700">{r.penaltyPercent}%</span> },
            { key: 'revisedRoiPercent', header: 'Revised ROI %', align: 'right', render: (r) => <span className="font-mono">{r.revisedRoiPercent}%</span> },
            { key: 'autoDeductCharges', header: 'Processing Fee', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.autoDeductCharges)}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r: PreMaturitySetting) => (
                <div className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPmId(r.id);
                      setPmForm({
                        depositType: r.depositType,
                        minLockInMonths: r.minLockInMonths,
                        penaltyPercent: r.penaltyPercent,
                        revisedRoiPercent: r.revisedRoiPercent,
                        autoDeductCharges: r.autoDeductCharges,
                      });
                    }}
                    className="p-1.5 text-teal-700 hover:bg-teal-50 rounded"
                    title="Edit"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await erpApi.deleteItem('preMaturitySettings', r.id);
                      await onRefresh();
                      onNotify('Pre-maturity rule removed.');
                    }}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>
    );
  }

  // 9.4 Maturity Requisition, Approval & Payment
  if (
    subRoute === 'mat-workflow' ||
    subRoute === 'mat-req' ||
    subRoute === 'mat-approval' ||
    subRoute === 'mat-payment'
  ) {
    const matTitle =
      subRoute === 'mat-req'
        ? 'Maturity Requisition'
        : subRoute === 'mat-approval'
          ? 'Maturity Approval Queue'
          : subRoute === 'mat-payment'
            ? 'Maturity Payment Disbursement'
            : 'Maturity Requisition, Approval & Payment';

    const matSubtitle =
      subRoute === 'mat-req'
        ? 'Raise regular or pre-maturity redemption claims for active deposit accounts'
        : subRoute === 'mat-approval'
          ? 'Review pending maturity requisitions and authorize payout approval'
          : subRoute === 'mat-payment'
            ? 'Release bank/cash maturity payouts and auto-post accounting vouchers'
            : 'Raise regular or pre-maturity claims, sanction payouts, and release funds';

    const matRows =
      subRoute === 'mat-approval'
        ? db.maturityRequests.filter((m) => m.status === 'Pending')
        : subRoute === 'mat-payment'
          ? db.maturityRequests.filter((m) => m.status === 'Approved' || m.status === 'Paid')
          : db.maturityRequests;

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">{matTitle}</h2>
          <p className="text-xs text-slate-500">{matSubtitle}</p>
        </div>

        {(subRoute === 'mat-req' || subRoute === 'mat-workflow') && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const dep = db.deposits.find((d) => d.id === matReqForm.depositId);
            if (!dep) return;
            const pmRule = db.preMaturitySettings.find((p) => p.depositType === dep.depositType);
            const isPre = matReqForm.requestType === 'Pre-Maturity';
            const interest = dep.maturityAmount - dep.totalDeposited;
            const penalty = isPre
              ? Math.round((dep.totalDeposited * (pmRule?.penaltyPercent || 1)) / 100) +
                (pmRule?.autoDeductCharges || 0)
              : 0;
            const netPayable = Math.max(
              dep.totalDeposited,
              dep.totalDeposited + (isPre ? Math.round(interest * 0.5) : interest) - penalty
            );

            await erpApi.createItem('maturityRequests', {
              requestNo: `MAT-2026-0${db.maturityRequests.length + 15}`,
              depositId: dep.id,
              accountNo: dep.accountNo,
              memberName: dep.memberName,
              branchName: dep.branchName,
              depositType: dep.depositType,
              requestType: matReqForm.requestType,
              requestDate: new Date().toISOString().slice(0, 10),
              principalDeposited: dep.totalDeposited,
              interestPayable: isPre ? Math.round(interest * 0.5) : interest,
              penaltyDeducted: penalty,
              netPayable,
              status: 'Pending',
            });
            await onRefresh();
            onNotify(`Maturity requisition raised for ${dep.accountNo}.`);
          }}
          className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap gap-3 items-end"
        >
          <div className="flex-1 min-w-[220px]">
            <label className="block text-xs font-medium text-slate-600 mb-1">Select Active Deposit</label>
            <select
              value={matReqForm.depositId}
              onChange={(e) => setMatReqForm({ ...matReqForm, depositId: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
            >
              {db.deposits
                .filter((d) => d.status === 'Active')
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.accountNo} — {d.memberName} ({d.depositType} · {d.frequency || 'Monthly'} · {formatINR(d.totalDeposited)})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Claim Type</label>
            <select
              value={matReqForm.requestType}
              onChange={(e) =>
                setMatReqForm({
                  ...matReqForm,
                  requestType: e.target.value as 'Regular Maturity' | 'Pre-Maturity',
                })
              }
              className="px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
            >
              <option value="Regular Maturity">Regular Maturity</option>
              <option value="Pre-Maturity">Pre-Maturity</option>
            </select>
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap shrink-0"
          >
            Raise Maturity Requisition
          </button>
        </form>
        )}

        <DataTable
          data={matRows}
          exportFileName={`maturity_${subRoute}`}
          columns={[
            { key: 'requestNo', header: 'Req No', render: (m) => <span className="font-mono font-medium">{m.requestNo}</span> },
            { key: 'accountNo', header: 'Deposit A/C', render: (m) => <span className="font-mono">{m.accountNo}</span> },
            { key: 'memberName', header: 'Member', render: (m) => m.memberName },
            { key: 'requestType', header: 'Type', render: (m) => m.requestType },
            { key: 'netPayable', header: 'Net Payable', align: 'right', render: (m) => <span className="font-mono font-semibold">{formatINR(m.netPayable)}</span> },
            {
              key: 'status',
              header: 'Status',
              render: (m) => (
                <span className={`text-xs font-medium ${m.status === 'Paid' ? 'text-emerald-700' : 'text-amber-700'}`}>
                  {m.status}
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Workflow Action',
              align: 'right',
              render: (m) => (
                <div className="inline-flex items-center gap-1.5">
                  {m.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await erpApi.decideMaturity(m.id, 'Approve');
                          await onRefresh();
                          onNotify(`Maturity ${m.requestNo} approved.`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Maturity approval failed.');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve
                    </button>
                  )}
                  {m.status === 'Approved' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await erpApi.decideMaturity(m.id, 'Pay', 'Bank Transfer');
                          await onRefresh();
                          onNotify(`Maturity ${m.requestNo} paid and voucher generated.`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Maturity payment failed.');
                        }
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded whitespace-nowrap shrink-0"
                    >
                      <Banknote className="w-3.5 h-3.5" />
                      Pay Maturity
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

  // 9.5 Maturity Projection, Budget Report, Status Report, Payment Report
  const reportTitleMap: Record<string, string> = {
    'mat-projection': 'Maturity Projection Report',
    'mat-budget': 'Maturity Budget Report',
    'mat-status': 'Maturity Status Report',
    'mat-payment-report': 'Maturity Payment Report',
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">
          {reportTitleMap[subRoute] || 'Maturity Projection, Budget, Status & Payment Reports'}
        </h2>
        <p className="text-xs text-slate-500">Liquidity forecasting for upcoming deposit redemptions and settled payouts</p>
      </div>

      {!(subRoute in reportTitleMap) && (
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              ['projection', 'Maturity Projection'],
              ['budget', 'Maturity Budget Report'],
              ['status', 'Maturity Status Report'],
              ['payment', 'Maturity Payment Report'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setReportTab(k)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 ${
                reportTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {(reportTab === 'projection' || reportTab === 'budget') && (
        <DataTable
          data={db.deposits}
          exportFileName={`maturity_${reportTab}`}
          columns={[
            { key: 'accountNo', header: 'Deposit A/C', render: (d) => <span className="font-mono">{d.accountNo}</span> },
            { key: 'memberName', header: 'Member', render: (d) => d.memberName },
            { key: 'depositType', header: 'Plan & Freq.', render: (d) => <span className="font-mono text-xs">{d.depositType} · {d.frequency || 'Monthly'}</span> },
            { key: 'branchName', header: 'Branch', render: (d) => d.branchName },
            { key: 'maturityDate', header: 'Due Date', render: (d) => <span className="font-mono text-xs">{d.maturityDate}</span> },
            { key: 'totalDeposited', header: 'Principal', align: 'right', render: (d) => <span className="font-mono">{formatINR(d.totalDeposited)}</span> },
            { key: 'maturityAmount', header: 'Projected Outflow', align: 'right', render: (d) => <span className="font-mono font-semibold text-teal-700">{formatINR(d.maturityAmount)}</span> },
          ]}
        />
      )}

      {(reportTab === 'status' || reportTab === 'payment') && (
        <DataTable
          data={
            reportTab === 'payment'
              ? db.maturityRequests.filter((m) => m.status === 'Paid')
              : db.maturityRequests
          }
          exportFileName={`maturity_${reportTab}`}
          columns={[
            { key: 'requestNo', header: 'Req No', render: (m) => <span className="font-mono">{m.requestNo}</span> },
            { key: 'accountNo', header: 'Deposit A/C', render: (m) => <span className="font-mono">{m.accountNo}</span> },
            { key: 'memberName', header: 'Member', render: (m) => m.memberName },
            { key: 'requestType', header: 'Type', render: (m) => m.requestType },
            { key: 'netPayable', header: 'Net Payable', align: 'right', render: (m) => <span className="font-mono font-semibold">{formatINR(m.netPayable)}</span> },
            { key: 'status', header: 'Status', render: (m) => m.status },
            { key: 'paymentDate', header: 'Paid On', render: (m) => <span className="font-mono text-xs">{m.paymentDate || '—'}</span> },
          ]}
        />
      )}
    </div>
  );
};
