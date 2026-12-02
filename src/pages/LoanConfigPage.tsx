import React, { useEffect, useMemo, useState } from 'react';
import { Calculator, Pencil, Plus, Trash2 } from 'lucide-react';
import { DataTable } from '../components/DataTable';
import { erpApi, formatINR } from '../lib/api';
import type { ErpDatabase, LoanConfig } from '../types/erp';

interface LoanConfigPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const LoanConfigPage: React.FC<LoanConfigPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  // Calculator State
  const [calc, setCalc] = useState({
    principal: 100000,
    rate: 12,
    tenureMonths: 12,
    mode: 'Flat' as 'Flat' | 'Reducing',
  });

  // Generic inline add form state
  const [form, setForm] = useState<Record<string, string>>({});
  const [editingCfg, setEditingCfg] = useState<LoanConfig | null>(null);
  const [goldTab, setGoldTab] = useState<'itemGroups' | 'purities' | 'goldRates' | 'lockers' | 'valuers'>('goldRates');
  const [fieldTab, setFieldTab] = useState<'zones' | 'centers' | 'groups'>('zones');
  const [vehTab, setVehTab] = useState<'vehicles' | 'dealers'>('vehicles');

  useEffect(() => {
    if (subRoute === 'lcfg-zone') setFieldTab('zones');
    else if (subRoute === 'lcfg-center') setFieldTab('centers');
    else if (subRoute === 'lcfg-group') setFieldTab('groups');
    else if (subRoute === 'lcfg-item-group') setGoldTab('itemGroups');
    else if (subRoute === 'lcfg-purity') setGoldTab('purities');
    else if (subRoute === 'lcfg-gold-rate') setGoldTab('goldRates');
    else if (subRoute === 'lcfg-locker') setGoldTab('lockers');
    else if (subRoute === 'lcfg-valuer') setGoldTab('valuers');
    else if (subRoute === 'lcfg-vehicle') setVehTab('vehicles');
    else if (subRoute === 'lcfg-dealer') setVehTab('dealers');
    setForm({});
  }, [subRoute]);

  const schedule = useMemo(() => {
    const P = Number(calc.principal) || 0;
    const r = Number(calc.rate) || 0;
    const n = Math.max(1, Number(calc.tenureMonths) || 12);
    const rows: Array<{ month: number; emi: number; principal: number; interest: number; balance: number }> = [];

    if (calc.mode === 'Flat') {
      const totalInterest = P * (r / 100) * (n / 12);
      const monthlyPrincipal = P / n;
      const monthlyInterest = totalInterest / n;
      const emi = monthlyPrincipal + monthlyInterest;
      let bal = P;
      for (let m = 1; m <= n; m++) {
        bal = Math.max(0, bal - monthlyPrincipal);
        rows.push({
          month: m,
          emi: Math.round(emi),
          principal: Math.round(monthlyPrincipal),
          interest: Math.round(monthlyInterest),
          balance: Math.round(bal),
        });
      }
      return {
        emi: Math.round(emi),
        totalInterest: Math.round(totalInterest),
        totalPayable: Math.round(P + totalInterest),
        rows,
      };
    } else {
      const mr = r / 12 / 100;
      const emi = mr > 0 ? (P * mr * Math.pow(1 + mr, n)) / (Math.pow(1 + mr, n) - 1) : P / n;
      let bal = P;
      let totInt = 0;
      for (let m = 1; m <= n; m++) {
        const interest = bal * mr;
        const principal = emi - interest;
        bal = Math.max(0, bal - principal);
        totInt += interest;
        rows.push({
          month: m,
          emi: Math.round(emi),
          principal: Math.round(principal),
          interest: Math.round(interest),
          balance: Math.round(bal),
        });
      }
      return {
        emi: Math.round(emi),
        totalInterest: Math.round(totInt),
        totalPayable: Math.round(P + totInt),
        rows,
      };
    }
  }, [calc]);

  // 8.2 Flat Rate Calculator
  if (subRoute === 'lcfg-calc') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            Loan Calculator (Flat Rate & Reducing Balance)
          </h2>
          <p className="text-xs text-slate-500">Simulate EMI schedule, total interest yield, and principal amortization</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Calculator className="w-4 h-4 text-teal-700" />
              Parameters
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Principal Amount (INR)</label>
              <input type="number" min={1000} value={calc.principal} onChange={(e) => setCalc({ ...calc, principal: Number(e.target.value) })} className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Interest Rate (% p.a.)</label>
              <input type="number" step="0.25" min={1} value={calc.rate} onChange={(e) => setCalc({ ...calc, rate: Number(e.target.value) })} className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Tenure (Months)</label>
              <input type="number" min={1} max={120} value={calc.tenureMonths} onChange={(e) => setCalc({ ...calc, tenureMonths: Number(e.target.value) })} className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Calculation Method</label>
              <div className="flex gap-1 p-1 bg-slate-100 rounded-md">
                {(['Flat', 'Reducing'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCalc({ ...calc, mode: m })}
                    className={`flex-1 py-1.5 text-xs font-medium rounded ${calc.mode === m ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
                  >
                    {m} Rate
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Monthly EMI</span>
                <span className="font-mono font-semibold text-teal-700 text-sm">{formatINR(schedule.emi)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Interest</span>
                <span className="font-mono font-medium text-slate-900">{formatINR(schedule.totalInterest)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Total Repayment</span>
                <span className="font-mono font-semibold text-slate-900">{formatINR(schedule.totalPayable)}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2">
            <DataTable
              data={schedule.rows.map((r) => ({ ...r, id: String(r.month) }))}
              exportFileName="loan_amortization_schedule"
              pageSize={12}
              columns={[
                { key: 'month', header: 'Inst #', render: (r) => <span className="font-mono">{r.month}</span> },
                { key: 'emi', header: 'EMI', align: 'right', render: (r) => <span className="font-mono font-medium">{formatINR(r.emi)}</span> },
                { key: 'principal', header: 'Principal', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.principal)}</span> },
                { key: 'interest', header: 'Interest', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.interest)}</span> },
                { key: 'balance', header: 'Closing Balance', align: 'right', render: (r) => <span className="font-mono font-semibold">{formatINR(r.balance)}</span> },
              ]}
            />
          </div>
        </div>
      </div>
    );
  }

  // 8.1 Loan Config & Schemes
  if (subRoute === 'lcfg-general' || subRoute === 'lcfg-scheme') {
    return (
      <div className="space-y-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Loan Configuration & Schemes</h2>
          <p className="text-xs text-slate-500">Configure processing charges, penal interest, and product schemes</p>
        </div>

        {editingCfg && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await erpApi.updateItem('loanConfigs', editingCfg.id, editingCfg);
                setEditingCfg(null);
                await onRefresh();
                onNotify(`${editingCfg.loanType} configuration updated.`);
              } catch (err) {
                onNotify(err instanceof Error ? err.message : 'Unable to update loan configuration.');
              }
            }}
            className="bg-white border border-teal-200 rounded-lg p-4 grid grid-cols-2 sm:grid-cols-6 gap-3 items-end"
          >
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Loan Type</label>
              <input disabled value={editingCfg.loanType} className="w-full px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-slate-50" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Processing %</label>
              <input type="number" step="0.1" min={0} value={editingCfg.processingFeePercent} onChange={(e) => setEditingCfg({ ...editingCfg, processingFeePercent: Number(e.target.value) })} className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Insurance %</label>
              <input type="number" step="0.1" min={0} value={editingCfg.insurancePercent} onChange={(e) => setEditingCfg({ ...editingCfg, insurancePercent: Number(e.target.value) })} className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Penal %</label>
              <input type="number" step="0.1" min={0} value={editingCfg.penalInterestPercent} onChange={(e) => setEditingCfg({ ...editingCfg, penalInterestPercent: Number(e.target.value) })} className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Grace Days</label>
              <input type="number" min={0} value={editingCfg.graceDays} onChange={(e) => setEditingCfg({ ...editingCfg, graceDays: Number(e.target.value) })} className="w-full px-3 py-1.5 text-sm font-mono border border-slate-200 rounded-md" />
            </div>
            <div className="flex gap-1.5">
              <button type="submit" className="flex-1 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
                Save
              </button>
              <button type="button" onClick={() => setEditingCfg(null)} className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md">
                Cancel
              </button>
            </div>
          </form>
        )}

        <DataTable
          data={db.loanConfigs}
          exportFileName="loan_configs"
          columns={[
            { key: 'loanType', header: 'Loan Type', render: (r) => <span className="font-medium text-slate-900">{r.loanType}</span> },
            { key: 'processingFeePercent', header: 'Processing %', align: 'right', render: (r) => <span className="font-mono">{r.processingFeePercent}%</span> },
            { key: 'insurancePercent', header: 'Insurance %', align: 'right', render: (r) => <span className="font-mono">{r.insurancePercent}%</span> },
            { key: 'penalInterestPercent', header: 'Penal %', align: 'right', render: (r) => <span className="font-mono">{r.penalInterestPercent}%</span> },
            { key: 'foreclosureChargePercent', header: 'Foreclosure %', align: 'right', render: (r) => <span className="font-mono">{r.foreclosureChargePercent}%</span> },
            { key: 'graceDays', header: 'Grace Days', align: 'right', render: (r) => <span className="font-mono">{r.graceDays}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={() => setEditingCfg(r)}
                  className="p-1.5 text-teal-700 hover:bg-teal-50 rounded"
                  title="Edit Config"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
              ),
            },
          ]}
        />

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              await erpApi.createItem('loanSchemes', {
                schemeCode: form.schemeCode || `SCH-${db.loanSchemes.length + 1}`,
                schemeName: form.schemeName || 'Custom Loan Plan',
                category: (form.category as 'Personal Loan' | 'Gold Loan' | 'Group Loan' | 'Vehicle Loan') || 'Personal Loan',
                minAmount: Number(form.minAmount || 10000),
                maxAmount: Number(form.maxAmount || 500000),
                roiPercent: Number(form.roiPercent || 13.5),
                rateType: (form.rateType as 'Flat' | 'Reducing') || 'Reducing',
                maxTenureMonths: Number(form.maxTenureMonths || 24),
                frequency: 'Monthly',
                status: 'Active',
              });
              setForm({});
              await onRefresh();
              onNotify('Loan scheme added.');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to add loan scheme.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap gap-3 items-end"
        >
          <input required placeholder="Scheme Code" value={form.schemeCode || ''} onChange={(e) => setForm({ ...form, schemeCode: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32" />
          <input required placeholder="Scheme Name" value={form.schemeName || ''} onChange={(e) => setForm({ ...form, schemeName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
          <select value={form.category || 'Personal Loan'} onChange={(e) => setForm({ ...form, category: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white">
            <option value="Personal Loan">Personal Loan</option>
            <option value="Gold Loan">Gold Loan</option>
            <option value="Group Loan">Group Loan</option>
            <option value="Vehicle Loan">Vehicle Loan</option>
          </select>
          <input type="number" step="0.1" required placeholder="ROI %" value={form.roiPercent || ''} onChange={(e) => setForm({ ...form, roiPercent: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-24" />
          <button type="submit" className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <Plus className="w-3.5 h-3.5" />
            Add Scheme
          </button>
        </form>

        <DataTable
          data={db.loanSchemes}
          exportFileName="loan_schemes"
          columns={[
            { key: 'schemeCode', header: 'Code', render: (r) => <span className="font-mono">{r.schemeCode}</span> },
            { key: 'schemeName', header: 'Scheme Name', render: (r) => <span className="font-medium text-slate-900">{r.schemeName}</span> },
            { key: 'category', header: 'Category', render: (r) => r.category },
            { key: 'roiPercent', header: 'ROI %', align: 'right', render: (r) => <span className="font-mono">{r.roiPercent}% ({r.rateType})</span> },
            { key: 'maxAmount', header: 'Max Limit', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.maxAmount)}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('loanSchemes', r.id);
                      await onRefresh();
                      onNotify('Loan scheme deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Unable to delete loan scheme.');
                    }
                  }}
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              ),
            },
          ]}
        />
      </div>
    );
  }

  // 8.3 Zone Survey, Center Master, Group Master
  if (
    subRoute === 'lcfg-field' ||
    subRoute === 'lcfg-zone' ||
    subRoute === 'lcfg-center' ||
    subRoute === 'lcfg-group'
  ) {
    const fieldTitleMap: Record<string, string> = {
      'lcfg-zone': 'Zone Survey',
      'lcfg-center': 'Center Master',
      'lcfg-group': 'Group Master',
    };

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {fieldTitleMap[subRoute] || 'Zone Survey, Center & Group Master'}
          </h2>
          <p className="text-xs text-slate-500">Micro-lending geographical surveys, meeting centers, and JLG group formation</p>
        </div>

        {subRoute === 'lcfg-field' && (
        <div className="flex gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              ['zones', 'Zone Survey'],
              ['centers', 'Center Master'],
              ['groups', 'Group Master'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setFieldTab(k);
                setForm({});
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${fieldTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              if (fieldTab === 'zones') {
                await erpApi.createItem('zones', {
                  zoneCode: form.zoneCode || `ZN-${db.zones.length + 1}`,
                  zoneName: form.zoneName,
                  branchName: form.branchName || db.branches[0]?.branchName,
                  areaCoverage: form.areaCoverage || 'Urban Corridor',
                  householdsSurveyed: Number(form.householdsSurveyed || 500),
                  riskRating: 'Low',
                });
              } else if (fieldTab === 'centers') {
                await erpApi.createItem('centers', {
                  centerCode: form.centerCode || `CTR-0${db.centers.length + 1}`,
                  centerName: form.centerName,
                  zoneName: db.zones[0]?.zoneName || 'Main Zone',
                  branchName: db.branches[0]?.branchName || 'HO',
                  meetingDay: form.meetingDay || 'Monday',
                  meetingTime: '10:00 AM',
                  leaderName: form.leaderName || 'Center Leader',
                });
              } else {
                await erpApi.createItem('groups', {
                  groupCode: form.groupCode || `JLG-0${db.groups.length + 1}`,
                  groupName: form.groupName,
                  centerName: db.centers[0]?.centerName || 'Main Center',
                  maxMembers: 10,
                  activeMembers: 5,
                  formationDate: new Date().toISOString().slice(0, 10),
                });
              }
              setForm({});
              await onRefresh();
              onNotify('Record added.');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to save field master record.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap gap-3 items-end"
        >
          {fieldTab === 'zones' && (
            <>
              <input required placeholder="Zone Code" value={form.zoneCode || ''} onChange={(e) => setForm({ ...form, zoneCode: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32" />
              <input required placeholder="Zone Name" value={form.zoneName || ''} onChange={(e) => setForm({ ...form, zoneName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
              <input placeholder="Area Coverage" value={form.areaCoverage || ''} onChange={(e) => setForm({ ...form, areaCoverage: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
            </>
          )}
          {fieldTab === 'centers' && (
            <>
              <input required placeholder="Center Code" value={form.centerCode || ''} onChange={(e) => setForm({ ...form, centerCode: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32" />
              <input required placeholder="Center Name" value={form.centerName || ''} onChange={(e) => setForm({ ...form, centerName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
              <input placeholder="Leader Name" value={form.leaderName || ''} onChange={(e) => setForm({ ...form, leaderName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md" />
            </>
          )}
          {fieldTab === 'groups' && (
            <>
              <input required placeholder="Group Code" value={form.groupCode || ''} onChange={(e) => setForm({ ...form, groupCode: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32" />
              <input required placeholder="Group Name" value={form.groupName || ''} onChange={(e) => setForm({ ...form, groupName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
            </>
          )}
          <button type="submit" className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>

        {fieldTab === 'zones' && (
          <DataTable
            data={db.zones}
            columns={[
              { key: 'zoneCode', header: 'Code', render: (r) => <span className="font-mono">{r.zoneCode}</span> },
              { key: 'zoneName', header: 'Zone Name', render: (r) => <span className="font-medium text-slate-900">{r.zoneName}</span> },
              { key: 'branchName', header: 'Branch', render: (r) => r.branchName },
              { key: 'areaCoverage', header: 'Area Coverage', render: (r) => r.areaCoverage },
              { key: 'householdsSurveyed', header: 'Households', align: 'right', render: (r) => <span className="font-mono">{r.householdsSurveyed}</span> },
            ]}
          />
        )}
        {fieldTab === 'centers' && (
          <DataTable
            data={db.centers}
            columns={[
              { key: 'centerCode', header: 'Code', render: (r) => <span className="font-mono">{r.centerCode}</span> },
              { key: 'centerName', header: 'Center Name', render: (r) => <span className="font-medium text-slate-900">{r.centerName}</span> },
              { key: 'zoneName', header: 'Zone', render: (r) => r.zoneName },
              { key: 'meetingDay', header: 'Meeting', render: (r) => `${r.meetingDay} · ${r.meetingTime}` },
              { key: 'leaderName', header: 'Leader', render: (r) => r.leaderName },
            ]}
          />
        )}
        {fieldTab === 'groups' && (
          <DataTable
            data={db.groups}
            columns={[
              { key: 'groupCode', header: 'Code', render: (r) => <span className="font-mono">{r.groupCode}</span> },
              { key: 'groupName', header: 'Group Name', render: (r) => <span className="font-medium text-slate-900">{r.groupName}</span> },
              { key: 'centerName', header: 'Center', render: (r) => r.centerName },
              { key: 'activeMembers', header: 'Members', align: 'right', render: (r) => <span className="font-mono">{r.activeMembers} / {r.maxMembers}</span> },
              { key: 'formationDate', header: 'Formed', render: (r) => <span className="font-mono text-xs">{r.formationDate}</span> },
            ]}
          />
        )}
      </div>
    );
  }

  // 8.4 Gold Loan Masters (Item Group, Purity, Gold Rate, Locker, Valuer)
  if (
    subRoute === 'lcfg-gold' ||
    subRoute === 'lcfg-item-group' ||
    subRoute === 'lcfg-purity' ||
    subRoute === 'lcfg-gold-rate' ||
    subRoute === 'lcfg-locker' ||
    subRoute === 'lcfg-valuer'
  ) {
    const goldTitleMap: Record<string, string> = {
      'lcfg-item-group': 'Item Group Master',
      'lcfg-purity': 'Purity Master',
      'lcfg-gold-rate': 'Gold Rate Master',
      'lcfg-locker': 'Locker Master',
      'lcfg-valuer': 'Valuer Master',
    };

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {goldTitleMap[subRoute] || 'Gold Loan Configuration (Item Group, Purity, Gold Rate, Locker & Valuer)'}
          </h2>
          <p className="text-xs text-slate-500">Maintain daily bullion rates, purity LTV caps, safe-deposit lockers, and licensed valuers</p>
        </div>

        {subRoute === 'lcfg-gold' && (
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
          {(
            [
              ['goldRates', 'Gold Rate Master'],
              ['purities', 'Purity Master'],
              ['itemGroups', 'Item Group Master'],
              ['lockers', 'Locker Master'],
              ['valuers', 'Valuer Master'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setGoldTab(k);
                setForm({});
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md ${goldTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
            >
              {label}
            </button>
          ))}
        </div>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            try {
              if (goldTab === 'goldRates') {
                await erpApi.createItem('goldRates', {
                  effectiveDate: new Date().toISOString().slice(0, 10),
                  purityName: form.purityName || '22K (91.6%)',
                  ratePerGram: Number(form.ratePerGram || 7250),
                  updatedBy: 'HO Treasury',
                });
              } else if (goldTab === 'purities') {
                await erpApi.createItem('purities', {
                  code: form.code || '20K',
                  purityName: form.purityName || '20K (83.3%)',
                  finenessPercent: Number(form.finenessPercent || 83.3),
                  maxLtvPercent: Number(form.maxLtvPercent || 70),
                });
              } else if (goldTab === 'itemGroups') {
                await erpApi.createItem('itemGroups', {
                  code: form.code || `ORN-${db.itemGroups.length + 1}`,
                  name: form.name || 'Gold Ring',
                  metalType: 'Gold',
                  status: 'Active',
                });
              } else if (goldTab === 'lockers') {
                await erpApi.createItem('lockers', {
                  lockerNo: form.lockerNo || `LCK-NEW-0${db.lockers.length + 1}`,
                  branchName: db.branches[0]?.branchName || 'HO',
                  capacityPackets: Number(form.capacityPackets || 30),
                  occupiedPackets: 0,
                  status: 'Available',
                });
              } else {
                await erpApi.createItem('valuers', {
                  valuerCode: form.valuerCode || `VAL-0${db.valuers.length + 1}`,
                  name: form.name,
                  licenseNo: form.licenseNo || 'IBBI/GLD/NEW',
                  mobile: form.mobile || '9820001122',
                  branchName: db.branches[0]?.branchName || 'HO',
                  status: 'Active',
                });
              }
              setForm({});
              await onRefresh();
              onNotify('Gold master updated.');
            } catch (err) {
              onNotify(err instanceof Error ? err.message : 'Unable to save gold master record.');
            }
          }}
          className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap gap-3 items-end"
        >
          {goldTab === 'goldRates' && (
            <>
              <select value={form.purityName || '22K (91.6%)'} onChange={(e) => setForm({ ...form, purityName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white">
                {db.purities.map((p) => (
                  <option key={p.id} value={p.purityName}>{p.purityName}</option>
                ))}
              </select>
              <input type="number" required placeholder="Rate per Gram (INR)" value={form.ratePerGram || ''} onChange={(e) => setForm({ ...form, ratePerGram: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-48" />
            </>
          )}
          {goldTab === 'purities' && (
            <>
              <input required placeholder="Code (20K)" value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28" />
              <input required placeholder="Purity Name" value={form.purityName || ''} onChange={(e) => setForm({ ...form, purityName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
              <input type="number" required placeholder="Max LTV %" value={form.maxLtvPercent || ''} onChange={(e) => setForm({ ...form, maxLtvPercent: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28" />
            </>
          )}
          {goldTab === 'itemGroups' && (
            <>
              <input required placeholder="Code" value={form.code || ''} onChange={(e) => setForm({ ...form, code: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32" />
              <input required placeholder="Ornament Group Name" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
            </>
          )}
          {goldTab === 'lockers' && (
            <>
              <input required placeholder="Locker No" value={form.lockerNo || ''} onChange={(e) => setForm({ ...form, lockerNo: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-40" />
              <input type="number" required placeholder="Capacity Packets" value={form.capacityPackets || ''} onChange={(e) => setForm({ ...form, capacityPackets: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-40" />
            </>
          )}
          {goldTab === 'valuers' && (
            <>
              <input required placeholder="Valuer Name" value={form.name || ''} onChange={(e) => setForm({ ...form, name: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
              <input required placeholder="License No" value={form.licenseNo || ''} onChange={(e) => setForm({ ...form, licenseNo: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-44" />
              <input required placeholder="Mobile" value={form.mobile || ''} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-36" />
            </>
          )}
          <button type="submit" className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>

        {goldTab === 'goldRates' && (
          <DataTable
            data={db.goldRates}
            columns={[
              { key: 'effectiveDate', header: 'Effective Date', render: (r) => <span className="font-mono text-xs">{r.effectiveDate}</span> },
              { key: 'purityName', header: 'Purity', render: (r) => <span className="font-medium text-slate-900">{r.purityName}</span> },
              { key: 'ratePerGram', header: 'Rate / Gram', align: 'right', render: (r) => <span className="font-mono font-semibold text-teal-700">{formatINR(r.ratePerGram)}</span> },
              { key: 'updatedBy', header: 'Updated By', render: (r) => r.updatedBy },
            ]}
          />
        )}
        {goldTab === 'purities' && (
          <DataTable
            data={db.purities}
            columns={[
              { key: 'code', header: 'Code', render: (r) => <span className="font-mono">{r.code}</span> },
              { key: 'purityName', header: 'Purity', render: (r) => <span className="font-medium">{r.purityName}</span> },
              { key: 'finenessPercent', header: 'Fineness %', align: 'right', render: (r) => <span className="font-mono">{r.finenessPercent}%</span> },
              { key: 'maxLtvPercent', header: 'Max LTV %', align: 'right', render: (r) => <span className="font-mono">{r.maxLtvPercent}%</span> },
            ]}
          />
        )}
        {goldTab === 'itemGroups' && (
          <DataTable
            data={db.itemGroups}
            columns={[
              { key: 'code', header: 'Code', render: (r) => <span className="font-mono">{r.code}</span> },
              { key: 'name', header: 'Item Group', render: (r) => <span className="font-medium">{r.name}</span> },
              { key: 'metalType', header: 'Metal', render: (r) => r.metalType },
              { key: 'status', header: 'Status', render: (r) => r.status },
            ]}
          />
        )}
        {goldTab === 'lockers' && (
          <DataTable
            data={db.lockers}
            columns={[
              { key: 'lockerNo', header: 'Locker No', render: (r) => <span className="font-mono font-medium">{r.lockerNo}</span> },
              { key: 'branchName', header: 'Branch', render: (r) => r.branchName },
              { key: 'occupiedPackets', header: 'Occupied / Cap', align: 'right', render: (r) => <span className="font-mono">{r.occupiedPackets} / {r.capacityPackets}</span> },
              { key: 'status', header: 'Status', render: (r) => <span className={`text-xs font-medium ${r.status === 'Available' ? 'text-emerald-700' : 'text-amber-700'}`}>{r.status}</span> },
            ]}
          />
        )}
        {goldTab === 'valuers' && (
          <DataTable
            data={db.valuers}
            columns={[
              { key: 'valuerCode', header: 'Code', render: (r) => <span className="font-mono">{r.valuerCode}</span> },
              { key: 'name', header: 'Valuer Name', render: (r) => <span className="font-medium">{r.name}</span> },
              { key: 'licenseNo', header: 'License No', render: (r) => <span className="font-mono text-xs">{r.licenseNo}</span> },
              { key: 'mobile', header: 'Mobile', render: (r) => <span className="font-mono text-xs">{r.mobile}</span> },
              { key: 'branchName', header: 'Branch', render: (r) => r.branchName },
            ]}
          />
        )}
      </div>
    );
  }

  // 8.5 Vehicle & Dealer Master
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">
          {subRoute === 'lcfg-vehicle'
            ? 'Vehicle Master'
            : subRoute === 'lcfg-dealer'
              ? 'Dealer Master'
              : 'Vehicle & Dealer Master'}
        </h2>
        <p className="text-xs text-slate-500">Approved vehicle asset models, LTV caps, and empaneled auto dealers</p>
      </div>

      {subRoute !== 'lcfg-vehicle' && subRoute !== 'lcfg-dealer' && (
      <div className="flex gap-1.5 p-1 bg-slate-100 rounded-lg w-fit">
        {(
          [
            ['vehicles', 'Vehicle Master'],
            ['dealers', 'Dealer Master'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setVehTab(k);
              setForm({});
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-md ${vehTab === k ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'}`}
          >
            {label}
          </button>
        ))}
      </div>
      )}

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          try {
            if (vehTab === 'vehicles') {
              await erpApi.createItem('vehicles', {
                code: form.code || `VEH-0${db.vehicles.length + 1}`,
                make: form.make,
                model: form.model,
                category: (form.category as 'Two Wheeler' | 'Commercial' | 'Passenger') || 'Two Wheeler',
                maxLtvPercent: Number(form.maxLtvPercent || 75),
              });
            } else {
              await erpApi.createItem('dealers', {
                dealerCode: form.dealerCode || `DLR-0${db.dealers.length + 1}`,
                dealerName: form.dealerName,
                gstin: form.gstin || '27AABCS0000A1Z1',
                mobile: form.mobile || '9820001122',
                city: form.city || 'Mumbai',
                commissionPercent: Number(form.commissionPercent || 1.25),
              });
            }
            setForm({});
            await onRefresh();
            onNotify('Record saved.');
          } catch (err) {
            onNotify(err instanceof Error ? err.message : 'Unable to save vehicle or dealer record.');
          }
        }}
        className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap gap-3 items-end"
      >
        {vehTab === 'vehicles' ? (
          <>
            <input required placeholder="Make (e.g. Bajaj)" value={form.make || ''} onChange={(e) => setForm({ ...form, make: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md" />
            <input required placeholder="Model" value={form.model || ''} onChange={(e) => setForm({ ...form, model: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
            <input type="number" required placeholder="Max LTV %" value={form.maxLtvPercent || ''} onChange={(e) => setForm({ ...form, maxLtvPercent: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28" />
          </>
        ) : (
          <>
            <input required placeholder="Dealer Name" value={form.dealerName || ''} onChange={(e) => setForm({ ...form, dealerName: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1" />
            <input required placeholder="GSTIN" value={form.gstin || ''} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-44" />
            <input required placeholder="City" value={form.city || ''} onChange={(e) => setForm({ ...form, city: e.target.value })} className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32" />
          </>
        )}
        <button type="submit" className="inline-flex items-center gap-1 px-4 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
          <Plus className="w-3.5 h-3.5" /> Add
        </button>
      </form>

      {vehTab === 'vehicles' ? (
        <DataTable
          data={db.vehicles}
          columns={[
            { key: 'code', header: 'Code', render: (r) => <span className="font-mono">{r.code}</span> },
            { key: 'make', header: 'Make', render: (r) => <span className="font-medium">{r.make}</span> },
            { key: 'model', header: 'Model', render: (r) => r.model },
            { key: 'category', header: 'Category', render: (r) => r.category },
            { key: 'maxLtvPercent', header: 'Max LTV %', align: 'right', render: (r) => <span className="font-mono">{r.maxLtvPercent}%</span> },
          ]}
        />
      ) : (
        <DataTable
          data={db.dealers}
          columns={[
            { key: 'dealerCode', header: 'Code', render: (r) => <span className="font-mono">{r.dealerCode}</span> },
            { key: 'dealerName', header: 'Dealer Name', render: (r) => <span className="font-medium">{r.dealerName}</span> },
            { key: 'gstin', header: 'GSTIN', render: (r) => <span className="font-mono text-xs">{r.gstin}</span> },
            { key: 'city', header: 'City', render: (r) => r.city },
            { key: 'commissionPercent', header: 'Comm %', align: 'right', render: (r) => <span className="font-mono">{r.commissionPercent}%</span> },
          ]}
        />
      )}
    </div>
  );
};
