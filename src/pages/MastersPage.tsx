import React, { useEffect, useMemo, useState } from 'react';
import { Check, Eye, Pencil, Plus, Power, RotateCcw, Trash2, Upload } from 'lucide-react';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { erpApi, formatINR, INDIAN_STATES } from '../lib/api';
import {
  ALLOWED_FREQUENCIES,
  calculateDepositProjection,
  getDefaultFrequency,
} from '../lib/depositMath';
import type {
  AccessType,
  Branch,
  CompanyProfile,
  DepSchemeMaster,
  DepositFrequency,
  DepositPlanType,
  ErpDatabase,
  FinanceYear,
} from '../types/erp';

interface MastersPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

type OtherMasterKey =
  | 'systemUsers'
  | 'menuPermissions'
  | 'relations'
  | 'occupations'
  | 'codeSequences'
  | 'globalConfigs'
  | 'bankAccounts'
  | 'rankAccounts'
  | 'ranks'
  | 'commissions'
  | 'depSchemes'
  | 'savingPlans';

const SUBROUTE_TO_TAB: Record<string, OtherMasterKey> = {
  'masters-users': 'systemUsers',
  'masters-menu-perm': 'menuPermissions',
  'masters-relation': 'relations',
  'masters-occupation': 'occupations',
  'masters-sequence': 'codeSequences',
  'masters-global': 'globalConfigs',
  'masters-bank': 'bankAccounts',
  'masters-rank-account': 'rankAccounts',
  'masters-rank': 'ranks',
  'masters-commission': 'commissions',
  'masters-dep-scheme': 'depSchemes',
  'masters-saving-plan': 'savingPlans',
};

export const MastersPage: React.FC<MastersPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  // 2.1 Company Profile state
  const [companyForm, setCompanyForm] = useState<CompanyProfile>(db.company);
  const [editingCompany, setEditingCompany] = useState(false);

  // 2.2 Branch Master state
  const [showBranchForm, setShowBranchForm] = useState(false);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [viewBranch, setViewBranch] = useState<Branch | null>(null);
  const [branchForm, setBranchForm] = useState({
    branchCode: '',
    branchName: '',
    openingDate: new Date().toISOString().slice(0, 10),
    branchAddress: '',
    managerName: '',
    prefix: '',
    mobileNumber: '',
    city: '',
    state: 'Maharashtra',
  });

  // 2.3 Finance Year state
  const [showFyForm, setShowFyForm] = useState(false);
  const [editingFyId, setEditingFyId] = useState<string | null>(null);
  const [fyForm, setFyForm] = useState<{
    financialYear: string;
    startDate: string;
    endDate: string;
    status: 'Active' | 'Closed' | 'Upcoming';
  }>({
    financialYear: '2027-2028',
    startDate: '2027-04-01',
    endDate: '2028-03-31',
    status: 'Upcoming',
  });

  // 2.4 Access Type state
  const [showAccessForm, setShowAccessForm] = useState(false);
  const [editingAccessId, setEditingAccessId] = useState<string | null>(null);
  const [accessForm, setAccessForm] = useState({
    userType: '',
    designation: '',
    backDate: false,
    extension: false,
    canUpdate: true,
    canDelete: false,
    maxRank: 3,
    allPlan: true,
    reprint: false,
    allBranchReport: false,
  });

  // 2.5 Other Masters
  const [otherTab, setOtherTab] = useState<OtherMasterKey>(
    SUBROUTE_TO_TAB[subRoute] || 'menuPermissions'
  );
  const [newOtherForm, setNewOtherForm] = useState<Record<string, string>>({});

  // Dedicated Dep. Scheme Master state (FD-Monthly, RD-Weekly/Monthly, DRD-Daily/Weekly/Monthly, MIS)
  const [schemeTypeFilter, setSchemeTypeFilter] = useState<'ALL' | DepositPlanType>('ALL');
  const [schemeFreqFilter, setSchemeFreqFilter] = useState<'ALL' | DepositFrequency>('ALL');
  const [editingSchemeId, setEditingSchemeId] = useState<string | null>(null);
  const [schemeFormOpen, setSchemeFormOpen] = useState(true);
  const [schemeForm, setSchemeForm] = useState<{
    schemeCode: string;
    schemeName: string;
    type: DepositPlanType;
    frequency: DepositFrequency;
    payoutMode: 'Cumulative' | 'Monthly Payout';
    minAmount: number;
    maxAmount: number;
    tenureMonths: number;
    roiPercent: number;
    seniorBonusPercent: number;
    lockInMonths: number;
    graceDays: number;
    lateFeePercent: number;
    status: 'Active' | 'Inactive';
  }>({
    schemeCode: '',
    schemeName: '',
    type: 'DRD',
    frequency: 'Daily',
    payoutMode: 'Cumulative',
    minAmount: 100,
    maxAmount: 50000,
    tenureMonths: 12,
    roiPercent: 8.0,
    seniorBonusPercent: 0.5,
    lockInMonths: 3,
    graceDays: 3,
    lateFeePercent: 0.5,
    status: 'Active',
  });

  const resetSchemeForm = (nextType: DepositPlanType = 'DRD') => {
    setEditingSchemeId(null);
    const freq = getDefaultFrequency(nextType);
    setSchemeForm({
      schemeCode: `${nextType}-${freq[0]}${db.depSchemes.length + 1}`,
      schemeName: '',
      type: nextType,
      frequency: freq,
      payoutMode: nextType === 'MIS' ? 'Monthly Payout' : 'Cumulative',
      minAmount: nextType === 'FD' ? 10000 : nextType === 'MIS' ? 50000 : freq === 'Daily' ? 100 : 500,
      maxAmount: nextType === 'FD' || nextType === 'MIS' ? 5000000 : 100000,
      tenureMonths: nextType === 'MIS' ? 36 : 12,
      roiPercent: nextType === 'FD' ? 8.5 : nextType === 'RD' ? 9.0 : 8.0,
      seniorBonusPercent: 0.5,
      lockInMonths: 3,
      graceDays: nextType === 'FD' || nextType === 'MIS' ? 0 : 3,
      lateFeePercent: nextType === 'FD' || nextType === 'MIS' ? 0 : 1.0,
      status: 'Active',
    });
  };

  const schemePreview = useMemo(
    () =>
      calculateDepositProjection({
        type: schemeForm.type,
        frequency: schemeForm.frequency,
        payoutMode: schemeForm.payoutMode,
        amount: schemeForm.minAmount,
        tenureMonths: schemeForm.tenureMonths,
        roiPercent: schemeForm.roiPercent,
      }),
    [schemeForm]
  );

  const filteredDepSchemes = useMemo(() => {
    return db.depSchemes.filter((s) => {
      if (schemeTypeFilter !== 'ALL' && s.type !== schemeTypeFilter) return false;
      if (schemeFreqFilter !== 'ALL' && (s.frequency || 'Monthly') !== schemeFreqFilter) return false;
      return true;
    });
  }, [db.depSchemes, schemeTypeFilter, schemeFreqFilter]);

  useEffect(() => {
    const mapped = SUBROUTE_TO_TAB[subRoute];
    if (mapped) {
      setOtherTab(mapped);
      setNewOtherForm({});
    }
  }, [subRoute]);

  const handleImageUpload = (
    field: 'companyLogo' | 'signatory' | 'loginLogo',
    file: File | undefined
  ) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCompanyForm((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await erpApi.updateCompany(companyForm);
      setEditingCompany(false);
      await onRefresh();
      onNotify('Company profile saved.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save company profile.');
    }
  };

  // Branch handlers
  const openAddBranch = () => {
    setEditingBranchId(null);
    setBranchForm({
      branchCode: `BR-00${db.branches.length + 1}`,
      branchName: '',
      openingDate: new Date().toISOString().slice(0, 10),
      branchAddress: '',
      managerName: '',
      prefix: '',
      mobileNumber: '',
      city: '',
      state: 'Maharashtra',
    });
    setShowBranchForm(true);
  };

  const openEditBranch = (b: Branch) => {
    setEditingBranchId(b.id);
    setBranchForm({
      branchCode: b.branchCode,
      branchName: b.branchName,
      openingDate: b.openingDate,
      branchAddress: b.branchAddress,
      managerName: b.managerName,
      prefix: b.prefix,
      mobileNumber: b.mobileNumber,
      city: b.city,
      state: b.state,
    });
    setShowBranchForm(true);
  };

  const saveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingBranchId) {
        await erpApi.updateItem('branches', editingBranchId, branchForm);
        onNotify('Branch updated.');
      } else {
        await erpApi.createItem('branches', { ...branchForm, status: 'Active' });
        onNotify('New branch created.');
      }
      setShowBranchForm(false);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save branch.');
    }
  };

  const deleteBranch = async (id: string) => {
    try {
      await erpApi.deleteItem('branches', id);
      await onRefresh();
      onNotify('Branch deleted.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to delete branch.');
    }
  };

  // FY handlers
  const saveFy = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingFyId) {
        await erpApi.updateItem('financeYears', editingFyId, fyForm);
        onNotify('Financial year updated.');
      } else {
        await erpApi.createItem('financeYears', fyForm);
        onNotify('Financial year added.');
      }
      setShowFyForm(false);
      setEditingFyId(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save financial year.');
    }
  };

  // Access Type handlers
  const saveAccessType = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingAccessId) {
        await erpApi.updateItem('accessTypes', editingAccessId, accessForm);
        onNotify('Access type updated.');
      } else {
        await erpApi.createItem('accessTypes', accessForm);
        onNotify('Access type created.');
      }
      setShowAccessForm(false);
      setEditingAccessId(null);
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save access type.');
    }
  };

  // 2.1 Company Profile
  if (subRoute === 'masters-company') {
    return (
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-semibold text-slate-900 font-display">
                Company Profile & Corporate Branding
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Statutory registration particulars, capital structure, and authorized logos
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!editingCompany ? (
                <button
                  type="button"
                  onClick={() => {
                    setCompanyForm(db.company);
                    setEditingCompany(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  Edit Profile
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setEditingCompany(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>

          <form onSubmit={handleSaveCompany} className="mt-5 space-y-6">
            {/* Image Uploads */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 border border-slate-200 rounded-md bg-slate-50/50 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-slate-900">Company Logo</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Recommended: 96 × 96 px</div>
                  <label className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-teal-800 bg-white border border-slate-200 rounded cursor-pointer hover:bg-slate-50">
                    <Upload className="w-3 h-3" />
                    Add / Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload('companyLogo', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <img
                  src={companyForm.companyLogo}
                  alt="Company Logo"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-contain border border-slate-200 rounded bg-white p-1"
                />
              </div>

              <div className="p-4 border border-slate-200 rounded-md bg-slate-50/50 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-slate-900">Signatory</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Recommended: 150 × 50 px</div>
                  <label className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-teal-800 bg-white border border-slate-200 rounded cursor-pointer hover:bg-slate-50">
                    <Upload className="w-3 h-3" />
                    Add / Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload('signatory', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <img
                  src={companyForm.signatory}
                  alt="Authorized Signatory"
                  referrerPolicy="no-referrer"
                  className="w-36 h-12 object-contain border border-slate-200 rounded bg-white p-1"
                />
              </div>

              <div className="p-4 border border-slate-200 rounded-md bg-slate-50/50 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-slate-900">Login Logo</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Recommended: 550 × 550 px</div>
                  <label className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-teal-800 bg-white border border-slate-200 rounded cursor-pointer hover:bg-slate-50">
                    <Upload className="w-3 h-3" />
                    Add / Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleImageUpload('loginLogo', e.target.files?.[0])}
                    />
                  </label>
                </div>
                <img
                  src={companyForm.loginLogo}
                  alt="Login Logo"
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 object-contain border border-slate-200 rounded bg-white p-1"
                />
              </div>
            </div>

            {/* 17 Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[
                { key: 'companyName', label: 'Company Name' },
                { key: 'shortName', label: 'Short Name' },
                { key: 'regNo', label: 'REG No' },
                { key: 'pan', label: 'PAN' },
                { key: 'tan', label: 'TAN' },
                { key: 'gstin', label: 'GSTIN' },
                { key: 'category', label: 'Category' },
                { key: 'companyClass', label: 'Class' },
                { key: 'authCapital', label: 'Auth Capital (INR)', type: 'number' },
                { key: 'paidUpCapital', label: 'Paid-Up Capital (INR)', type: 'number' },
                { key: 'stateOfRegn', label: 'State of Regn' },
                { key: 'dateOfIncorporation', label: 'Date of Incorporation', type: 'date' },
                { key: 'email', label: 'Email', type: 'email' },
                { key: 'phoneNo', label: 'Phone No' },
                { key: 'landLine', label: 'LandLine' },
              ].map((f) => (
                <div key={f.key}>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    {f.label}
                  </label>
                  <input
                    type={f.type || 'text'}
                    disabled={!editingCompany}
                    value={String(companyForm[f.key as keyof CompanyProfile] ?? '')}
                    onChange={(e) =>
                      setCompanyForm((prev) => ({
                        ...prev,
                        [f.key]: f.type === 'number' ? Number(e.target.value) : e.target.value,
                      }))
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white disabled:bg-slate-50 disabled:text-slate-700 focus:outline-none focus:border-teal-600"
                  />
                </div>
              ))}

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-medium text-slate-600 mb-1">Address</label>
                <input
                  type="text"
                  disabled={!editingCompany}
                  value={companyForm.address}
                  onChange={(e) =>
                    setCompanyForm((prev) => ({ ...prev, address: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white disabled:bg-slate-50"
                />
              </div>

              <div className="sm:col-span-2 lg:col-span-3">
                <label className="block text-xs font-medium text-slate-600 mb-1">About</label>
                <textarea
                  rows={2}
                  disabled={!editingCompany}
                  value={companyForm.about}
                  onChange={(e) =>
                    setCompanyForm((prev) => ({ ...prev, about: e.target.value }))
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white disabled:bg-slate-50"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
              >
                Save Company Profile & Assets
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // 2.2 Branch Master
  if (subRoute === 'masters-branch') {
    const branchCols: ColumnDef<Branch>[] = [
      { key: 'branchCode', header: 'Branch Code', render: (b) => <span className="font-mono font-medium text-slate-900">{b.branchCode}</span> },
      { key: 'branchName', header: 'Branch Name', render: (b) => <span className="font-medium text-slate-900">{b.branchName}</span> },
      { key: 'openingDate', header: 'Opening Date', render: (b) => <span className="font-mono text-xs">{b.openingDate}</span> },
      { key: 'branchAddress', header: 'Branch Address', render: (b) => <span className="text-xs text-slate-600">{b.branchAddress}</span> },
      { key: 'managerName', header: 'Manager Name', render: (b) => b.managerName },
      { key: 'prefix', header: 'Prefix', render: (b) => <span className="font-mono text-xs">{b.prefix}</span> },
      { key: 'mobileNumber', header: 'Mobile Number', render: (b) => <span className="font-mono text-xs">{b.mobileNumber}</span> },
      { key: 'city', header: 'City', render: (b) => b.city },
      { key: 'state', header: 'State', render: (b) => b.state },
      {
        key: 'actions',
        header: 'Action',
        align: 'right',
        render: (b) => (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setViewBranch(b)}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded hover:bg-slate-100"
              title="View"
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => openEditBranch(b)}
              className="p-1.5 text-teal-700 hover:text-teal-900 rounded hover:bg-teal-50"
              title="Edit"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => deleteBranch(b.id)}
              className="p-1.5 text-red-600 hover:text-red-800 rounded hover:bg-red-50"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">Branch Master</h2>
            <p className="text-xs text-slate-500">Manage operating branches, prefixes, and branch heads</p>
          </div>
          <button
            type="button"
            onClick={openAddBranch}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New Branch
          </button>
        </div>

        {showBranchForm && (
          <form
            onSubmit={saveBranch}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
          >
            <h3 className="text-sm font-semibold text-slate-900">
              {editingBranchId ? 'Edit Branch' : 'Add New Branch'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Branch Code</label>
                <input
                  required
                  value={branchForm.branchCode}
                  onChange={(e) => setBranchForm({ ...branchForm, branchCode: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Branch Name</label>
                <input
                  required
                  value={branchForm.branchName}
                  onChange={(e) => setBranchForm({ ...branchForm, branchName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Prefix</label>
                <input
                  required
                  value={branchForm.prefix}
                  onChange={(e) => setBranchForm({ ...branchForm, prefix: e.target.value.toUpperCase() })}
                  placeholder="e.g. SUR"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Opening Date</label>
                <input
                  type="date"
                  required
                  value={branchForm.openingDate}
                  onChange={(e) => setBranchForm({ ...branchForm, openingDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Manager Name</label>
                <input
                  required
                  value={branchForm.managerName}
                  onChange={(e) => setBranchForm({ ...branchForm, managerName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Mobile No</label>
                <input
                  required
                  value={branchForm.mobileNumber}
                  onChange={(e) => setBranchForm({ ...branchForm, mobileNumber: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
                <input
                  required
                  value={branchForm.city}
                  onChange={(e) => setBranchForm({ ...branchForm, city: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">State</label>
                <select
                  value={branchForm.state}
                  onChange={(e) => setBranchForm({ ...branchForm, state: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
                >
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2 lg:col-span-4">
                <label className="block text-xs font-medium text-slate-600 mb-1">Address</label>
                <input
                  required
                  value={branchForm.branchAddress}
                  onChange={(e) => setBranchForm({ ...branchForm, branchAddress: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBranchForm(false)}
                className="px-3.5 py-2 text-xs font-medium border border-slate-200 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
              >
                Save Branch
              </button>
            </div>
          </form>
        )}

        {viewBranch && (
          <div className="bg-white border border-slate-200 rounded-lg p-4 flex items-center justify-between">
            <div className="text-xs text-slate-700">
              <span className="font-semibold text-slate-900">{viewBranch.branchName}</span> ({viewBranch.branchCode}) · Manager: {viewBranch.managerName} · {viewBranch.branchAddress}, {viewBranch.city}, {viewBranch.state} · Mobile: {viewBranch.mobileNumber}
            </div>
            <button
              type="button"
              onClick={() => setViewBranch(null)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Dismiss
            </button>
          </div>
        )}

        <DataTable
          data={db.branches}
          columns={branchCols}
          exportFileName="branch_master"
          searchPlaceholder="Search branch code, name, city..."
        />
      </div>
    );
  }

  // 2.3 Finance Year
  if (subRoute === 'masters-fy') {
    const fyCols: ColumnDef<FinanceYear>[] = [
      { key: 'financialYear', header: 'Financial Year', render: (f) => <span className="font-mono font-semibold text-slate-900">{f.financialYear}</span> },
      { key: 'startDate', header: 'Start Date', render: (f) => <span className="font-mono text-xs">{f.startDate}</span> },
      { key: 'endDate', header: 'End Date', render: (f) => <span className="font-mono text-xs">{f.endDate}</span> },
      {
        key: 'status',
        header: 'Status',
        render: (f) => (
          <span
            className={`text-xs font-medium ${
              f.status === 'Active'
                ? 'text-emerald-700'
                : f.status === 'Closed'
                  ? 'text-slate-500'
                  : 'text-amber-700'
            }`}
          >
            {f.status}
          </span>
        ),
      },
      {
        key: 'actions',
        header: 'Action',
        align: 'right',
        render: (f) => (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingFyId(f.id);
                setFyForm({
                  financialYear: f.financialYear,
                  startDate: f.startDate,
                  endDate: f.endDate,
                  status: f.status,
                });
                setShowFyForm(true);
              }}
              className="p-1.5 text-teal-700 hover:bg-teal-50 rounded"
              title="Edit"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await erpApi.deleteItem('financeYears', f.id);
                  await onRefresh();
                  onNotify('Financial year deleted.');
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'Unable to delete financial year.');
                }
              }}
              className="p-1.5 text-red-600 hover:bg-red-50 rounded"
              title="Delete"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ];

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">Finance Year Master</h2>
            <p className="text-xs text-slate-500">Define statutory accounting periods and active fiscal year</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingFyId(null);
              setShowFyForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New
          </button>
        </div>

        {showFyForm && (
          <form onSubmit={saveFy} className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Financial Year</label>
              <input
                required
                value={fyForm.financialYear}
                onChange={(e) => setFyForm({ ...fyForm, financialYear: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Start Date</label>
              <input
                type="date"
                required
                value={fyForm.startDate}
                onChange={(e) => setFyForm({ ...fyForm, startDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">End Date</label>
              <input
                type="date"
                required
                value={fyForm.endDate}
                onChange={(e) => setFyForm({ ...fyForm, endDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
              />
            </div>
            <div className="flex gap-2">
              <select
                value={fyForm.status}
                onChange={(e) =>
                  setFyForm({ ...fyForm, status: e.target.value as 'Active' | 'Closed' | 'Upcoming' })
                }
                className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
              >
                <option value="Active">Active</option>
                <option value="Upcoming">Upcoming</option>
                <option value="Closed">Closed</option>
              </select>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <DataTable data={db.financeYears} columns={fyCols} exportFileName="finance_years" />
      </div>
    );
  }

  // 2.4 Access Type Master
  if (subRoute === 'masters-access') {
    const yesNo = (v: boolean) => (v ? 'Yes' : 'No');
    const accessCols: ColumnDef<AccessType>[] = [
      { key: 'userType', header: 'User Type', render: (a) => <span className="font-medium text-slate-900">{a.userType}</span> },
      { key: 'designation', header: 'Desig.', render: (a) => a.designation },
      { key: 'backDate', header: 'Back Date', align: 'center', render: (a) => yesNo(a.backDate) },
      { key: 'extension', header: 'Exten.', align: 'center', render: (a) => yesNo(a.extension) },
      { key: 'canUpdate', header: 'Update', align: 'center', render: (a) => yesNo(a.canUpdate) },
      { key: 'canDelete', header: 'Delete', align: 'center', render: (a) => yesNo(a.canDelete) },
      { key: 'maxRank', header: 'Max Rank', align: 'right', render: (a) => <span className="font-mono">{a.maxRank}</span> },
      { key: 'allPlan', header: 'All Plan', align: 'center', render: (a) => yesNo(a.allPlan) },
      { key: 'reprint', header: 'Reprint', align: 'center', render: (a) => yesNo(a.reprint) },
      { key: 'allBranchReport', header: 'All Br. Report', align: 'center', render: (a) => yesNo(a.allBranchReport) },
      {
        key: 'actions',
        header: 'Action',
        align: 'right',
        render: (a) => (
          <div className="inline-flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingAccessId(a.id);
                setAccessForm({
                  userType: a.userType,
                  designation: a.designation,
                  backDate: a.backDate,
                  extension: a.extension,
                  canUpdate: a.canUpdate,
                  canDelete: a.canDelete,
                  maxRank: a.maxRank,
                  allPlan: a.allPlan,
                  reprint: a.reprint,
                  allBranchReport: a.allBranchReport,
                });
                setShowAccessForm(true);
              }}
              className="p-1.5 text-teal-700 hover:bg-teal-50 rounded"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={async () => {
                try {
                  await erpApi.deleteItem('accessTypes', a.id);
                  await onRefresh();
                  onNotify('Access type removed.');
                } catch (err) {
                  onNotify(err instanceof Error ? err.message : 'Unable to remove access type.');
                }
              }}
              className="p-1.5 text-red-600 hover:bg-red-50 rounded"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ),
      },
    ];

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">Access Type Master</h2>
            <p className="text-xs text-slate-500">Role capabilities, back-date permissions, and reporting scope</p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingAccessId(null);
              setShowAccessForm(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
          >
            <Plus className="w-3.5 h-3.5" />
            Add New
          </button>
        </div>

        {showAccessForm && (
          <form onSubmit={saveAccessType} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">User Type</label>
                <input
                  required
                  value={accessForm.userType}
                  onChange={(e) => setAccessForm({ ...accessForm, userType: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Designation</label>
                <input
                  required
                  value={accessForm.designation}
                  onChange={(e) => setAccessForm({ ...accessForm, designation: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Max Rank</label>
                <input
                  type="number"
                  value={accessForm.maxRank}
                  onChange={(e) => setAccessForm({ ...accessForm, maxRank: Number(e.target.value) })}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-slate-700">
              {(
                [
                  ['backDate', 'Back Date'],
                  ['extension', 'Extension'],
                  ['canUpdate', 'Update'],
                  ['canDelete', 'Delete'],
                  ['allPlan', 'All Plan'],
                  ['reprint', 'Reprint'],
                  ['allBranchReport', 'All Br. Report'],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(accessForm[key])}
                    onChange={(e) => setAccessForm({ ...accessForm, [key]: e.target.checked })}
                    className="rounded border-slate-300 text-teal-700"
                  />
                  {label}
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAccessForm(false)}
                className="px-3.5 py-2 text-xs border border-slate-200 rounded-md"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
              >
                Save Access Type
              </button>
            </div>
          </form>
        )}

        <DataTable data={db.accessTypes} columns={accessCols} exportFileName="access_types" />
      </div>
    );
  }

  // 2.5 Other Masters (All 12 CRUD masters including User, Relation, Bank Account)
  const otherTabs: Array<{ key: OtherMasterKey; label: string }> = [
    { key: 'systemUsers', label: 'User Master' },
    { key: 'menuPermissions', label: 'Menu Permission' },
    { key: 'relations', label: 'Relation Master' },
    { key: 'occupations', label: 'Occupation Master' },
    { key: 'codeSequences', label: 'Code Sequence' },
    { key: 'globalConfigs', label: 'Global Configuration' },
    { key: 'bankAccounts', label: 'Bank Account Master' },
    { key: 'rankAccounts', label: 'Rank Account Master' },
    { key: 'ranks', label: 'Rank Master' },
    { key: 'commissions', label: 'Commission Master' },
    { key: 'depSchemes', label: 'Dep. Scheme Master' },
    { key: 'savingPlans', label: 'Saving Account Master' },
  ];

  const handleAddOther = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
    if (otherTab === 'systemUsers') {
      await erpApi.createItem('systemUsers', {
        username: newOtherForm.username || `user${db.systemUsers.length + 1}`,
        fullName: newOtherForm.fullName || 'ERP Operator',
        email: newOtherForm.email || 'operator@fortressnbfc.in',
        mobile: newOtherForm.mobile || '9820001000',
        accessType: newOtherForm.accessType || 'Branch Manager',
        branchName: newOtherForm.branchName || db.branches[0]?.branchName || 'Head Office - Mumbai',
        status: 'Active',
      });
    } else if (otherTab === 'relations') {
      await erpApi.createItem('relations', {
        code: newOtherForm.code || `REL-0${db.relations.length + 1}`,
        relationName: newOtherForm.relationName || 'Guardian',
        status: 'Active',
      });
    } else if (otherTab === 'bankAccounts') {
      await erpApi.createItem('bankAccounts', {
        bankName: newOtherForm.bankName || 'HDFC Bank Ltd.',
        branchName: newOtherForm.branchName || 'Fort Branch',
        accountNo: newOtherForm.accountNo || '502000000000',
        ifscCode: newOtherForm.ifscCode || 'HDFC0000060',
        accountType: (newOtherForm.accountType as 'Current' | 'Savings' | 'OD/CC') || 'Current',
        openingBalance: Number(newOtherForm.openingBalance || 0),
        status: 'Active',
      });
    } else if (otherTab === 'menuPermissions') {
      await erpApi.createItem('menuPermissions', {
        accessTypeId: 'at-1',
        userType: newOtherForm.userType || 'Branch Manager',
        moduleName: newOtherForm.moduleName || 'New Module',
        canView: true,
        canCreate: true,
        canEdit: true,
        canDelete: false,
        canPrint: true,
      });
    } else if (otherTab === 'occupations') {
      await erpApi.createItem('occupations', {
        code: newOtherForm.code || `OCC-0${db.occupations.length + 1}`,
        name: newOtherForm.name || 'New Occupation',
        riskCategory: newOtherForm.riskCategory || 'Low',
        status: 'Active',
      });
    } else if (otherTab === 'codeSequences') {
      const num = Number(newOtherForm.currentNumber || 100);
      const pad = Number(newOtherForm.paddingLength || 5);
      const prefix = newOtherForm.prefix || 'SEQ';
      await erpApi.createItem('codeSequences', {
        moduleName: newOtherForm.moduleName || 'Custom Sequence',
        prefix,
        currentNumber: num,
        paddingLength: pad,
        sampleCode: `${prefix}${String(num).padStart(pad, '0')}`,
      });
    } else if (otherTab === 'globalConfigs') {
      await erpApi.createItem('globalConfigs', {
        configKey: newOtherForm.configKey || 'NEW_CONFIG_KEY',
        configValue: newOtherForm.configValue || '0',
        category: newOtherForm.category || 'General',
        description: newOtherForm.description || 'Custom policy rule',
      });
    } else if (otherTab === 'rankAccounts') {
      await erpApi.createItem('rankAccounts', {
        rankCode: newOtherForm.rankCode || `RK-0${db.rankAccounts.length + 1}`,
        rankName: newOtherForm.rankName || 'Field Advisor',
        accountHead: newOtherForm.accountHead || 'Advisor Payable',
        ledgerCode: newOtherForm.ledgerCode || '210499',
        status: 'Active',
      });
    } else if (otherTab === 'ranks') {
      await erpApi.createItem('ranks', {
        rankLevel: Number(newOtherForm.rankLevel || db.ranks.length + 1),
        rankName: newOtherForm.rankName || 'Executive Advisor',
        targetBusiness: Number(newOtherForm.targetBusiness || 500000),
        promotionCriteria: newOtherForm.promotionCriteria || 'Target achievement',
        directPercent: Number(newOtherForm.directPercent || 3.0),
        teamPercent: Number(newOtherForm.teamPercent || 1.0),
      });
    } else if (otherTab === 'commissions') {
      await erpApi.createItem('commissions', {
        planType: (newOtherForm.planType as DepositPlanType | 'Loan') || 'RD',
        rankName: newOtherForm.rankName || 'Field Advisor',
        termMonths: Number(newOtherForm.termMonths || 12),
        commissionPercent: Number(newOtherForm.commissionPercent || 2.5),
        renewalPercent: Number(newOtherForm.renewalPercent || 1.0),
      });
    } else if (otherTab === 'depSchemes') {
      const payload = {
        schemeCode:
          schemeForm.schemeCode.trim() ||
          `${schemeForm.type}-${schemeForm.frequency[0]}${db.depSchemes.length + 1}`,
        schemeName:
          schemeForm.schemeName.trim() ||
          `${schemeForm.type} ${schemeForm.frequency} ${schemeForm.tenureMonths}M Plan`,
        type: schemeForm.type,
        frequency: schemeForm.frequency,
        payoutMode: schemeForm.payoutMode,
        minAmount: Number(schemeForm.minAmount) || 100,
        maxAmount: Number(schemeForm.maxAmount) || 500000,
        tenureMonths: Number(schemeForm.tenureMonths) || 12,
        roiPercent: Number(schemeForm.roiPercent) || 8.0,
        seniorBonusPercent: Number(schemeForm.seniorBonusPercent) || 0,
        lockInMonths: Number(schemeForm.lockInMonths) || 0,
        graceDays: Number(schemeForm.graceDays) || 0,
        lateFeePercent: Number(schemeForm.lateFeePercent) || 0,
        status: schemeForm.status,
      };
      if (editingSchemeId) {
        await erpApi.updateItem('depSchemes', editingSchemeId, payload);
        setEditingSchemeId(null);
      } else {
        await erpApi.createItem('depSchemes', payload);
      }
      resetSchemeForm(schemeForm.type);
    } else if (otherTab === 'savingPlans') {
      await erpApi.createItem('savingPlans', {
        planCode: newOtherForm.planCode || `SB-0${db.savingPlans.length + 1}`,
        planName: newOtherForm.planName || 'Smart Member Savings',
        minBalance: Number(newOtherForm.minBalance || 1000),
        interestRatePercent: Number(newOtherForm.interestRatePercent || 4.5),
        dailyWithdrawalLimit: Number(newOtherForm.dailyWithdrawalLimit || 25000),
        smsCharge: 15,
        status: 'Active',
      });
    }
    setNewOtherForm({});
    await onRefresh();
    onNotify('Master record saved.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save master record.');
    }
  };

  const activeTabLabel = otherTabs.find((t) => t.key === otherTab)?.label || 'Other Masters';

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">{activeTabLabel}</h2>
        <p className="text-xs text-slate-500">Full CRUD configuration for {activeTabLabel.toLowerCase()}</p>
      </div>

      {!SUBROUTE_TO_TAB[subRoute] && (
        <div className="flex flex-wrap gap-1.5 p-1 bg-slate-100 rounded-lg">
          {otherTabs.map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setOtherTab(t.key);
                setNewOtherForm({});
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                otherTab === t.key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Quick Create Bar (hidden for depSchemes which has its own full configurator) */}
      {otherTab !== 'depSchemes' && (
      <form
        onSubmit={handleAddOther}
        className="bg-white border border-slate-200 rounded-lg p-4 flex flex-wrap items-end gap-3"
      >
        {otherTab === 'systemUsers' && (
          <>
            <input
              required
              placeholder="Username"
              value={newOtherForm.username || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, username: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-36"
            />
            <input
              required
              placeholder="Full Name"
              value={newOtherForm.fullName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, fullName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1 min-w-[160px]"
            />
            <input
              required
              placeholder="Mobile"
              value={newOtherForm.mobile || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, mobile: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32"
            />
            <select
              value={newOtherForm.accessType || db.accessTypes[0]?.userType || 'Branch Manager'}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, accessType: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
            >
              {db.accessTypes.map((a) => (
                <option key={a.id} value={a.userType}>
                  {a.userType}
                </option>
              ))}
            </select>
            <select
              value={newOtherForm.branchName || db.branches[0]?.branchName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, branchName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
            >
              {db.branches.map((b) => (
                <option key={b.id} value={b.branchName}>
                  {b.branchName}
                </option>
              ))}
            </select>
          </>
        )}
        {otherTab === 'relations' && (
          <>
            <input
              required
              placeholder="Code (REL-08)"
              value={newOtherForm.code || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, code: e.target.value.toUpperCase() })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-36"
            />
            <input
              required
              placeholder="Relation Name (e.g. Maternal Uncle)"
              value={newOtherForm.relationName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, relationName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
          </>
        )}
        {otherTab === 'bankAccounts' && (
          <>
            <input
              required
              placeholder="Bank Name"
              value={newOtherForm.bankName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, bankName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1 min-w-[150px]"
            />
            <input
              required
              placeholder="Branch Name"
              value={newOtherForm.branchName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, branchName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-36"
            />
            <input
              required
              placeholder="Account No"
              value={newOtherForm.accountNo || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, accountNo: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-40"
            />
            <input
              required
              placeholder="IFSC Code"
              value={newOtherForm.ifscCode || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, ifscCode: e.target.value.toUpperCase() })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32"
            />
            <input
              type="number"
              placeholder="Opening Balance"
              value={newOtherForm.openingBalance || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, openingBalance: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-36"
            />
          </>
        )}
        {otherTab === 'menuPermissions' && (
          <>
            <input
              required
              placeholder="User Type (e.g. Branch Manager)"
              value={newOtherForm.userType || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, userType: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
            <input
              required
              placeholder="Module Name"
              value={newOtherForm.moduleName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, moduleName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
          </>
        )}
        {otherTab === 'occupations' && (
          <>
            <input
              required
              placeholder="Code (OCC-06)"
              value={newOtherForm.code || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, code: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32"
            />
            <input
              required
              placeholder="Occupation Name"
              value={newOtherForm.name || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, name: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
            <select
              value={newOtherForm.riskCategory || 'Low'}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, riskCategory: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
            >
              <option value="Low">Low Risk</option>
              <option value="Medium">Medium Risk</option>
              <option value="High">High Risk</option>
            </select>
          </>
        )}
        {otherTab === 'codeSequences' && (
          <>
            <input
              required
              placeholder="Module Name"
              value={newOtherForm.moduleName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, moduleName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
            <input
              required
              placeholder="Prefix"
              value={newOtherForm.prefix || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, prefix: e.target.value.toUpperCase() })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28"
            />
            <input
              type="number"
              required
              placeholder="Start No"
              value={newOtherForm.currentNumber || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, currentNumber: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28"
            />
          </>
        )}
        {otherTab === 'globalConfigs' && (
          <>
            <input
              required
              placeholder="Config Key"
              value={newOtherForm.configKey || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, configKey: e.target.value.toUpperCase() })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-52"
            />
            <input
              required
              placeholder="Value"
              value={newOtherForm.configValue || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, configValue: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32"
            />
            <input
              required
              placeholder="Description"
              value={newOtherForm.description || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, description: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
          </>
        )}
        {otherTab === 'rankAccounts' && (
          <>
            <input
              required
              placeholder="Rank Code"
              value={newOtherForm.rankCode || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, rankCode: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32"
            />
            <input
              required
              placeholder="Rank Name"
              value={newOtherForm.rankName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, rankName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md"
            />
            <input
              required
              placeholder="Account Head"
              value={newOtherForm.accountHead || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, accountHead: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
            <input
              required
              placeholder="Ledger Code"
              value={newOtherForm.ledgerCode || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, ledgerCode: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32"
            />
          </>
        )}
        {otherTab === 'ranks' && (
          <>
            <input
              type="number"
              required
              placeholder="Level"
              value={newOtherForm.rankLevel || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, rankLevel: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-20"
            />
            <input
              required
              placeholder="Rank Name"
              value={newOtherForm.rankName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, rankName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
            <input
              type="number"
              required
              placeholder="Target Business"
              value={newOtherForm.targetBusiness || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, targetBusiness: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-40"
            />
            <input
              type="number"
              step="0.1"
              required
              placeholder="Direct %"
              value={newOtherForm.directPercent || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, directPercent: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28"
            />
          </>
        )}
        {otherTab === 'commissions' && (
          <>
            <select
              value={newOtherForm.planType || 'RD'}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, planType: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md bg-white"
            >
              <option value="FD">FD</option>
              <option value="RD">RD</option>
              <option value="DRD">DRD</option>
              <option value="DD">DD</option>
              <option value="MIS">MIS</option>
              <option value="Loan">Loan</option>
            </select>
            <input
              required
              placeholder="Rank Name"
              value={newOtherForm.rankName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, rankName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
            <input
              type="number"
              required
              placeholder="Term (M)"
              value={newOtherForm.termMonths || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, termMonths: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28"
            />
            <input
              type="number"
              step="0.1"
              required
              placeholder="Comm %"
              value={newOtherForm.commissionPercent || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, commissionPercent: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28"
            />
          </>
        )}
        {otherTab === 'savingPlans' && (
          <>
            <input
              required
              placeholder="Plan Code"
              value={newOtherForm.planCode || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, planCode: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-32"
            />
            <input
              required
              placeholder="Plan Name"
              value={newOtherForm.planName || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, planName: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md flex-1"
            />
            <input
              type="number"
              required
              placeholder="Min Bal"
              value={newOtherForm.minBalance || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, minBalance: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-28"
            />
            <input
              type="number"
              step="0.1"
              required
              placeholder="Int %"
              value={newOtherForm.interestRatePercent || ''}
              onChange={(e) => setNewOtherForm({ ...newOtherForm, interestRatePercent: e.target.value })}
              className="px-3 py-1.5 text-sm border border-slate-200 rounded-md w-24"
            />
          </>
        )}
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Entry
        </button>
      </form>
      )}

      {/* Table Views for all 12 Other Masters */}
      {otherTab === 'systemUsers' && (
        <DataTable
          data={db.systemUsers}
          exportFileName="system_users"
          columns={[
            { key: 'username', header: 'Username', render: (r) => <span className="font-mono font-medium text-slate-900">{r.username}</span> },
            { key: 'fullName', header: 'Full Name', render: (r) => <span className="font-medium text-slate-900">{r.fullName}</span> },
            { key: 'accessType', header: 'Access Type', render: (r) => r.accessType },
            { key: 'branchName', header: 'Branch', render: (r) => r.branchName },
            { key: 'mobile', header: 'Mobile', render: (r) => <span className="font-mono text-xs">{r.mobile}</span> },
            { key: 'status', header: 'Status', render: (r) => <span className="text-emerald-700 text-xs font-medium">{r.status}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('systemUsers', r.id);
                      await onRefresh();
                      onNotify('System user deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'relations' && (
        <DataTable
          data={db.relations}
          exportFileName="relation_master"
          columns={[
            { key: 'code', header: 'Code', render: (r) => <span className="font-mono">{r.code}</span> },
            { key: 'relationName', header: 'Relation Name', render: (r) => <span className="font-medium text-slate-900">{r.relationName}</span> },
            { key: 'status', header: 'Status', render: (r) => <span className="text-emerald-700 text-xs font-medium">{r.status}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('relations', r.id);
                      await onRefresh();
                      onNotify('Relation deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'bankAccounts' && (
        <DataTable
          data={db.bankAccounts}
          exportFileName="bank_accounts_master"
          columns={[
            { key: 'bankName', header: 'Bank Name', render: (r) => <span className="font-medium text-slate-900">{r.bankName}</span> },
            { key: 'branchName', header: 'Branch', render: (r) => r.branchName },
            { key: 'accountNo', header: 'Account No', render: (r) => <span className="font-mono text-xs">{r.accountNo}</span> },
            { key: 'ifscCode', header: 'IFSC Code', render: (r) => <span className="font-mono text-xs">{r.ifscCode}</span> },
            { key: 'accountType', header: 'Type', render: (r) => r.accountType },
            { key: 'openingBalance', header: 'Balance', align: 'right', render: (r) => <span className="font-mono font-semibold text-teal-700">{formatINR(r.openingBalance)}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('bankAccounts', r.id);
                      await onRefresh();
                      onNotify('Bank account deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'menuPermissions' && (
        <DataTable
          data={db.menuPermissions}
          exportFileName="menu_permissions"
          columns={[
            { key: 'userType', header: 'Access Type', render: (r) => <span className="font-medium text-slate-900">{r.userType}</span> },
            { key: 'moduleName', header: 'Menu Module', render: (r) => r.moduleName },
            { key: 'canView', header: 'View', align: 'center', render: (r) => (r.canView ? 'Yes' : 'No') },
            { key: 'canCreate', header: 'Create', align: 'center', render: (r) => (r.canCreate ? 'Yes' : 'No') },
            { key: 'canEdit', header: 'Edit', align: 'center', render: (r) => (r.canEdit ? 'Yes' : 'No') },
            { key: 'canPrint', header: 'Print', align: 'center', render: (r) => (r.canPrint ? 'Yes' : 'No') },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('menuPermissions', r.id);
                      await onRefresh();
                      onNotify('Menu permission deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'occupations' && (
        <DataTable
          data={db.occupations}
          exportFileName="occupations"
          columns={[
            { key: 'code', header: 'Code', render: (r) => <span className="font-mono">{r.code}</span> },
            { key: 'name', header: 'Occupation Name', render: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
            { key: 'riskCategory', header: 'Risk Tier', render: (r) => r.riskCategory },
            { key: 'status', header: 'Status', render: (r) => <span className="text-emerald-700 text-xs font-medium">{r.status}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('occupations', r.id);
                      await onRefresh();
                      onNotify('Occupation deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'codeSequences' && (
        <DataTable
          data={db.codeSequences}
          exportFileName="code_sequences"
          columns={[
            { key: 'moduleName', header: 'Module', render: (r) => <span className="font-medium text-slate-900">{r.moduleName}</span> },
            { key: 'prefix', header: 'Prefix', render: (r) => <span className="font-mono">{r.prefix}</span> },
            { key: 'currentNumber', header: 'Current No', align: 'right', render: (r) => <span className="font-mono">{r.currentNumber}</span> },
            { key: 'paddingLength', header: 'Pad Length', align: 'right', render: (r) => <span className="font-mono">{r.paddingLength}</span> },
            { key: 'sampleCode', header: 'Last Generated', render: (r) => <span className="font-mono text-teal-700">{r.sampleCode}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('codeSequences', r.id);
                      await onRefresh();
                      onNotify('Code sequence deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'globalConfigs' && (
        <DataTable
          data={db.globalConfigs}
          exportFileName="global_configs"
          columns={[
            { key: 'configKey', header: 'Config Key', render: (r) => <span className="font-mono text-xs font-medium text-slate-900">{r.configKey}</span> },
            { key: 'configValue', header: 'Value', align: 'right', render: (r) => <span className="font-mono font-semibold text-teal-700">{r.configValue}</span> },
            { key: 'category', header: 'Category', render: (r) => r.category },
            { key: 'description', header: 'Description', render: (r) => <span className="text-xs text-slate-600">{r.description}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('globalConfigs', r.id);
                      await onRefresh();
                      onNotify('Config deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'rankAccounts' && (
        <DataTable
          data={db.rankAccounts}
          exportFileName="rank_accounts"
          columns={[
            { key: 'rankCode', header: 'Rank Code', render: (r) => <span className="font-mono">{r.rankCode}</span> },
            { key: 'rankName', header: 'Rank Name', render: (r) => <span className="font-medium text-slate-900">{r.rankName}</span> },
            { key: 'accountHead', header: 'Account Head', render: (r) => r.accountHead },
            { key: 'ledgerCode', header: 'Ledger Code', render: (r) => <span className="font-mono">{r.ledgerCode}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('rankAccounts', r.id);
                      await onRefresh();
                      onNotify('Rank account deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'ranks' && (
        <DataTable
          data={db.ranks}
          exportFileName="rank_master"
          columns={[
            { key: 'rankLevel', header: 'Level', align: 'right', render: (r) => <span className="font-mono">{r.rankLevel}</span> },
            { key: 'rankName', header: 'Rank Name', render: (r) => <span className="font-medium text-slate-900">{r.rankName}</span> },
            { key: 'targetBusiness', header: 'Target Business', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.targetBusiness)}</span> },
            { key: 'promotionCriteria', header: 'Promotion Criteria', render: (r) => r.promotionCriteria },
            { key: 'directPercent', header: 'Direct %', align: 'right', render: (r) => <span className="font-mono">{r.directPercent}%</span> },
            { key: 'teamPercent', header: 'Team %', align: 'right', render: (r) => <span className="font-mono">{r.teamPercent}%</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('ranks', r.id);
                      await onRefresh();
                      onNotify('Rank deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'commissions' && (
        <DataTable
          data={db.commissions}
          exportFileName="commission_master"
          columns={[
            { key: 'planType', header: 'Plan Type', render: (r) => <span className="font-mono font-medium">{r.planType}</span> },
            { key: 'rankName', header: 'Rank', render: (r) => r.rankName },
            { key: 'termMonths', header: 'Term (Months)', align: 'right', render: (r) => <span className="font-mono">{r.termMonths}</span> },
            { key: 'commissionPercent', header: 'Fresh %', align: 'right', render: (r) => <span className="font-mono">{r.commissionPercent}%</span> },
            { key: 'renewalPercent', header: 'Renewal %', align: 'right', render: (r) => <span className="font-mono">{r.renewalPercent}%</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('commissions', r.id);
                      await onRefresh();
                      onNotify('Commission deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}

      {otherTab === 'depSchemes' && (
        <div className="space-y-5">
          {/* Scheme Summary Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">Total Active Schemes</div>
              <div className="text-2xl font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.depSchemes.filter((s) => s.status === 'Active').length}
                <span className="text-xs font-normal text-slate-400 ml-1.5">
                  / {db.depSchemes.length} total
                </span>
              </div>
              <div className="text-xs text-teal-700 mt-1.5">FD · RD · DRD · MIS</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">FD (Monthly)</div>
              <div className="text-2xl font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.depSchemes.filter((s) => s.type === 'FD').length}
              </div>
              <div className="text-xs text-slate-500 mt-1.5">Cumulative & Monthly Payout</div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">RD (Weekly / Monthly)</div>
              <div className="text-2xl font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.depSchemes.filter((s) => s.type === 'RD').length}
              </div>
              <div className="text-xs text-slate-500 mt-1.5">
                {db.depSchemes.filter((s) => s.type === 'RD' && s.frequency === 'Weekly').length} Weekly ·{' '}
                {db.depSchemes.filter((s) => s.type === 'RD' && s.frequency === 'Monthly').length} Monthly
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="text-xs font-medium text-slate-500">DRD (Daily / Weekly / Monthly)</div>
              <div className="text-2xl font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.depSchemes.filter((s) => s.type === 'DRD' || s.type === 'DD').length}
              </div>
              <div className="text-xs text-slate-500 mt-1.5">
                {db.depSchemes.filter((s) => (s.type === 'DRD' || s.type === 'DD') && s.frequency === 'Daily').length}D ·{' '}
                {db.depSchemes.filter((s) => (s.type === 'DRD' || s.type === 'DD') && s.frequency === 'Weekly').length}W ·{' '}
                {db.depSchemes.filter((s) => (s.type === 'DRD' || s.type === 'DD') && s.frequency === 'Monthly').length}M
              </div>
            </div>
          </div>

          {/* Full Create / Edit Deposit Scheme Configurator */}
          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 font-display">
                  {editingSchemeId ? 'Edit Deposit Scheme' : 'Configure Deposit Scheme (FD / RD / DRD / MIS)'}
                </h3>
                <p className="text-xs text-slate-500">
                  FD supports Monthly frequency; RD supports Weekly & Monthly; DRD supports Daily, Weekly & Monthly
                </p>
              </div>
              <div className="flex items-center gap-2">
                {editingSchemeId && (
                  <button
                    type="button"
                    onClick={() => resetSchemeForm('DRD')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Cancel Edit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setSchemeFormOpen((o) => !o)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  {schemeFormOpen ? 'Hide Form' : 'New Scheme'}
                </button>
              </div>
            </div>

            {schemeFormOpen && (
              <form onSubmit={handleAddOther} className="p-5 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Scheme Type
                    </label>
                    <select
                      value={schemeForm.type}
                      onChange={(e) => {
                        const nextType = e.target.value as DepositPlanType;
                        const allowed = ALLOWED_FREQUENCIES[nextType];
                        const nextFreq = allowed.includes(schemeForm.frequency)
                          ? schemeForm.frequency
                          : getDefaultFrequency(nextType);
                        setSchemeForm((prev) => ({
                          ...prev,
                          type: nextType,
                          frequency: nextFreq,
                          payoutMode: nextType === 'MIS' ? 'Monthly Payout' : prev.payoutMode,
                          schemeCode:
                            editingSchemeId
                              ? prev.schemeCode
                              : `${nextType}-${nextFreq[0]}${db.depSchemes.length + 1}`,
                        }));
                      }}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-teal-600"
                    >
                      <option value="FD">FD — Fixed Deposit</option>
                      <option value="RD">RD — Recurring Deposit</option>
                      <option value="DRD">DRD — Daily Recurring Deposit</option>
                      <option value="MIS">MIS — Monthly Income Scheme</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Collection / Payout Frequency
                    </label>
                    <select
                      value={schemeForm.frequency}
                      onChange={(e) =>
                        setSchemeForm((prev) => ({
                          ...prev,
                          frequency: e.target.value as DepositFrequency,
                        }))
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-teal-600"
                    >
                      {ALLOWED_FREQUENCIES[schemeForm.type].map((freq) => (
                        <option key={freq} value={freq}>
                          {freq}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Scheme Code
                    </label>
                    <input
                      required
                      value={schemeForm.schemeCode}
                      onChange={(e) =>
                        setSchemeForm({ ...schemeForm, schemeCode: e.target.value.toUpperCase() })
                      }
                      placeholder="e.g. DRD-D12"
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Scheme Name
                    </label>
                    <input
                      required
                      value={schemeForm.schemeName}
                      onChange={(e) =>
                        setSchemeForm({ ...schemeForm, schemeName: e.target.value })
                      }
                      placeholder="e.g. Daily Micro DRD 12M"
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Min {schemeForm.type === 'FD' || schemeForm.type === 'MIS' ? 'Deposit' : 'Installment'} (₹)
                    </label>
                    <input
                      type="number"
                      min={10}
                      required
                      value={schemeForm.minAmount}
                      onChange={(e) =>
                        setSchemeForm({ ...schemeForm, minAmount: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Tenure (Months)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      required
                      value={schemeForm.tenureMonths}
                      onChange={(e) =>
                        setSchemeForm({ ...schemeForm, tenureMonths: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      ROI (% p.a.)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min={1}
                      max={24}
                      required
                      value={schemeForm.roiPercent}
                      onChange={(e) =>
                        setSchemeForm({ ...schemeForm, roiPercent: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Senior Citizen Bonus (%)
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      min={0}
                      max={3}
                      value={schemeForm.seniorBonusPercent}
                      onChange={(e) =>
                        setSchemeForm({ ...schemeForm, seniorBonusPercent: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Lock-in Period (Months)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={schemeForm.lockInMonths}
                      onChange={(e) =>
                        setSchemeForm({ ...schemeForm, lockInMonths: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md focus:outline-none focus:border-teal-600"
                    />
                  </div>

                  {(schemeForm.type === 'FD' || schemeForm.type === 'MIS') ? (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Interest Payout Mode
                      </label>
                      <select
                        value={schemeForm.payoutMode}
                        onChange={(e) =>
                          setSchemeForm({
                            ...schemeForm,
                            payoutMode: e.target.value as 'Cumulative' | 'Monthly Payout',
                          })
                        }
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-teal-600"
                      >
                        <option value="Cumulative">Cumulative (Compounded Monthly)</option>
                        <option value="Monthly Payout">Monthly Interest Payout</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">
                        Grace Days / Late Fee %
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min={0}
                          value={schemeForm.graceDays}
                          onChange={(e) =>
                            setSchemeForm({ ...schemeForm, graceDays: Number(e.target.value) })
                          }
                          placeholder="Days"
                          className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md"
                        />
                        <input
                          type="number"
                          step="0.1"
                          min={0}
                          value={schemeForm.lateFeePercent}
                          onChange={(e) =>
                            setSchemeForm({ ...schemeForm, lateFeePercent: Number(e.target.value) })
                          }
                          placeholder="Fee %"
                          className="w-full px-3 py-2 text-sm font-mono border border-slate-200 rounded-md"
                        />
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      Scheme Status
                    </label>
                    <select
                      value={schemeForm.status}
                      onChange={(e) =>
                        setSchemeForm({
                          ...schemeForm,
                          status: e.target.value as 'Active' | 'Inactive',
                        })
                      }
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-teal-600"
                    >
                      <option value="Active">Active</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      {editingSchemeId ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Update Scheme
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          Save Deposit Scheme
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Live Maturity Simulator Preview */}
                <div className="bg-slate-50 rounded-md px-4 py-3 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                  <div>
                    <div className="text-slate-500">Schedule</div>
                    <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {schemePreview.totalInstallments} {schemePreview.installmentUnit} ({schemeForm.frequency})
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Sample Principal</div>
                    <div className="font-mono font-semibold text-slate-900 mt-0.5 tabular-nums">
                      {formatINR(schemePreview.totalDeposited)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">Estimated Interest</div>
                    <div className="font-mono font-semibold text-emerald-700 mt-0.5 tabular-nums">
                      +{formatINR(schemePreview.estimatedInterest)}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500">
                      {schemeForm.payoutMode === 'Monthly Payout' && (schemeForm.type === 'FD' || schemeForm.type === 'MIS')
                        ? 'Monthly Payout / Maturity'
                        : 'Projected Maturity'}
                    </div>
                    <div className="font-mono font-semibold text-teal-700 mt-0.5 tabular-nums">
                      {schemeForm.payoutMode === 'Monthly Payout' && (schemeForm.type === 'FD' || schemeForm.type === 'MIS')
                        ? `${formatINR(schemePreview.monthlyPayout)}/mo`
                        : formatINR(schemePreview.maturityAmount)}
                    </div>
                  </div>
                </div>
              </form>
            )}
          </div>

          {/* Filter Strip + DataTable */}
          <DataTable
            data={filteredDepSchemes}
            exportFileName="deposit_schemes_master"
            searchPlaceholder="Search scheme code or name..."
            toolbarExtra={
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-md">
                  {(['ALL', 'FD', 'RD', 'DRD', 'MIS'] as const).map((tp) => (
                    <button
                      key={tp}
                      type="button"
                      onClick={() => setSchemeTypeFilter(tp)}
                      className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                        schemeTypeFilter === tp
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tp === 'ALL' ? 'All Plans' : tp}
                    </button>
                  ))}
                </div>
                <select
                  value={schemeFreqFilter}
                  onChange={(e) => setSchemeFreqFilter(e.target.value as 'ALL' | DepositFrequency)}
                  className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-700"
                >
                  <option value="ALL">All Frequencies</option>
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                </select>
              </div>
            }
            columns={[
              {
                key: 'schemeCode',
                header: 'Code',
                render: (r) => <span className="font-mono font-semibold text-slate-900">{r.schemeCode}</span>,
              },
              {
                key: 'schemeName',
                header: 'Scheme Name',
                render: (r) => (
                  <div>
                    <div className="font-medium text-slate-900">{r.schemeName}</div>
                    {r.payoutMode && (r.type === 'FD' || r.type === 'MIS') && (
                      <div className="text-[11px] text-slate-500">{r.payoutMode}</div>
                    )}
                  </div>
                ),
              },
              {
                key: 'type',
                header: 'Plan & Frequency',
                csvValue: (r) => `${r.type} - ${r.frequency || 'Monthly'}`,
                render: (r) => (
                  <span className="text-xs font-medium text-slate-800 whitespace-nowrap">
                    <span className="font-mono font-semibold text-teal-800">{r.type}</span>
                    <span className="text-slate-400 mx-1">·</span>
                    <span>{r.frequency || 'Monthly'}</span>
                  </span>
                ),
              },
              {
                key: 'minAmount',
                header: 'Min Amount',
                align: 'right',
                render: (r) => <span className="font-mono tabular-nums">{formatINR(r.minAmount)}</span>,
              },
              {
                key: 'tenureMonths',
                header: 'Tenure',
                align: 'right',
                render: (r) => <span className="font-mono tabular-nums">{r.tenureMonths}M</span>,
              },
              {
                key: 'roiPercent',
                header: 'ROI %',
                align: 'right',
                render: (r) => (
                  <div className="font-mono tabular-nums">
                    <span className="text-teal-700 font-semibold">{r.roiPercent}%</span>
                    {r.seniorBonusPercent > 0 && (
                      <span className="text-[11px] text-slate-400 ml-1">(+{r.seniorBonusPercent}%)</span>
                    )}
                  </div>
                ),
              },
              {
                key: 'sampleMaturity',
                header: 'Sample Maturity',
                align: 'right',
                csvValue: (r) =>
                  calculateDepositProjection({
                    type: r.type,
                    frequency: r.frequency || getDefaultFrequency(r.type),
                    payoutMode: r.payoutMode,
                    amount: r.minAmount,
                    tenureMonths: r.tenureMonths,
                    roiPercent: r.roiPercent,
                  }).maturityAmount,
                render: (r) => {
                  const proj = calculateDepositProjection({
                    type: r.type,
                    frequency: r.frequency || getDefaultFrequency(r.type),
                    payoutMode: r.payoutMode,
                    amount: r.minAmount,
                    tenureMonths: r.tenureMonths,
                    roiPercent: r.roiPercent,
                  });
                  return (
                    <span className="font-mono text-xs text-slate-700 tabular-nums">
                      {formatINR(proj.maturityAmount)}
                    </span>
                  );
                },
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => (
                  <span
                    className={`text-xs font-medium ${
                      r.status === 'Active' ? 'text-emerald-700' : 'text-slate-400'
                    }`}
                  >
                    {r.status}
                  </span>
                ),
              },
              {
                key: 'actions',
                header: 'Action',
                align: 'right',
                render: (r: DepSchemeMaster) => (
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingSchemeId(r.id);
                        setSchemeFormOpen(true);
                        setSchemeForm({
                          schemeCode: r.schemeCode,
                          schemeName: r.schemeName,
                          type: r.type,
                          frequency: r.frequency || getDefaultFrequency(r.type),
                          payoutMode: r.payoutMode || (r.type === 'MIS' ? 'Monthly Payout' : 'Cumulative'),
                          minAmount: r.minAmount,
                          maxAmount: r.maxAmount || 500000,
                          tenureMonths: r.tenureMonths,
                          roiPercent: r.roiPercent,
                          seniorBonusPercent: r.seniorBonusPercent,
                          lockInMonths: r.lockInMonths,
                          graceDays: r.graceDays ?? 0,
                          lateFeePercent: r.lateFeePercent ?? 0,
                          status: r.status,
                        });
                      }}
                      className="p-1.5 text-teal-700 hover:bg-teal-50 rounded"
                      title="Edit Scheme"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await erpApi.updateItem('depSchemes', r.id, {
                            status: r.status === 'Active' ? 'Inactive' : 'Active',
                          });
                          await onRefresh();
                          onNotify(`Scheme ${r.schemeCode} status updated.`);
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Unable to update scheme status.');
                        }
                      }}
                      className="p-1.5 text-slate-600 hover:bg-slate-100 rounded"
                      title="Toggle Active/Inactive"
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await erpApi.deleteItem('depSchemes', r.id);
                          await onRefresh();
                          onNotify('Deposit scheme removed.');
                        } catch (err) {
                          onNotify(err instanceof Error ? err.message : 'Unable to remove deposit scheme.');
                        }
                      }}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded"
                      title="Delete Scheme"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />
        </div>
      )}

      {otherTab === 'savingPlans' && (
        <DataTable
          data={db.savingPlans}
          exportFileName="saving_plans"
          columns={[
            { key: 'planCode', header: 'Code', render: (r) => <span className="font-mono">{r.planCode}</span> },
            { key: 'planName', header: 'Plan Name', render: (r) => <span className="font-medium text-slate-900">{r.planName}</span> },
            { key: 'minBalance', header: 'Min Balance', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.minBalance)}</span> },
            { key: 'interestRatePercent', header: 'Interest %', align: 'right', render: (r) => <span className="font-mono">{r.interestRatePercent}%</span> },
            { key: 'dailyWithdrawalLimit', header: 'Daily Limit', align: 'right', render: (r) => <span className="font-mono">{formatINR(r.dailyWithdrawalLimit)}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (r) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await erpApi.deleteItem('savingPlans', r.id);
                      await onRefresh();
                      onNotify('Saving plan deleted.');
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Delete failed.');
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
      )}
    </div>
  );
};
