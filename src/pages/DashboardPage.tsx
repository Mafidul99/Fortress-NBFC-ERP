import React, { useState } from 'react';
import {
  ArrowUpRight,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  Coins,
  FileSpreadsheet,
  HandCoins,
  Landmark,
  Layers,
  Printer,
  Settings2,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
} from 'lucide-react';
import type { DashboardPayload } from '../lib/api';
import { formatINR } from '../lib/api';
import type { AuthUserProfile, ErpDatabase, RoleType } from '../types/erp';

interface DashboardPageProps {
  db: ErpDatabase;
  dashboard: DashboardPayload | null;
  activeRole: RoleType;
  onRoleChange: (role: RoleType) => void;
  onNavigate: (routeId: string) => void;
  currentUser?: AuthUserProfile;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  db,
  dashboard,
  activeRole,
  onRoleChange,
  onNavigate,
  currentUser,
}) => {
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null);
  const [hoveredGrowthIdx, setHoveredGrowthIdx] = useState<number | null>(null);
  const [selectedBranchId, setSelectedBranchId] = useState<string>(db.branches[0]?.id || '');

  const kpis = dashboard?.kpis;
  const trends = dashboard?.charts.collectionTrends || [];
  const disbursement = dashboard?.charts.loanDisbursement || [];
  const growth = dashboard?.charts.businessGrowth || [];

  const maxTrend = Math.max(
    1,
    ...trends.map((t) => Math.max(t.emi, t.deposit, t.savings))
  );
  const totalDisbursed = Math.max(
    1,
    disbursement.reduce((acc, d) => acc + d.amount, 0)
  );
  const maxGrowth = Math.max(1, ...growth.map((g) => g.aum));

  const selectedBranch = db.branches.find((b) => b.id === selectedBranchId) || db.branches[0];
  const primaryCollector = db.collectors[0];
  const primaryMember = db.members[0];

  const depositPlanStats = [
    {
      label: 'FD · Monthly',
      schemes: db.depSchemes.filter((s) => s.type === 'FD').length,
      accounts: db.deposits.filter((d) => d.depositType === 'FD').length,
      volume: db.deposits
        .filter((d) => d.depositType === 'FD')
        .reduce((a, b) => a + b.totalDeposited, 0),
    },
    {
      label: 'RD · Weekly / Monthly',
      schemes: db.depSchemes.filter((s) => s.type === 'RD').length,
      accounts: db.deposits.filter((d) => d.depositType === 'RD').length,
      volume: db.deposits
        .filter((d) => d.depositType === 'RD')
        .reduce((a, b) => a + b.totalDeposited, 0),
    },
    {
      label: 'DRD · Daily / Weekly / Monthly',
      schemes: db.depSchemes.filter((s) => s.type === 'DRD' || s.type === 'DD').length,
      accounts: db.deposits.filter((d) => d.depositType === 'DRD' || d.depositType === 'DD').length,
      volume: db.deposits
        .filter((d) => d.depositType === 'DRD' || d.depositType === 'DD')
        .reduce((a, b) => a + b.totalDeposited, 0),
    },
    {
      label: 'MIS · Monthly Income',
      schemes: db.depSchemes.filter((s) => s.type === 'MIS').length,
      accounts: db.deposits.filter((d) => d.depositType === 'MIS').length,
      volume: db.deposits
        .filter((d) => d.depositType === 'MIS')
        .reduce((a, b) => a + b.totalDeposited, 0),
    },
  ];

  const quickShortcuts = [
    { id: 'masters-dep-scheme', label: 'Dep. Scheme Master', icon: Layers },
    { id: 'masters-company', label: 'Company Profile', icon: Building2 },
    { id: 'members-new', label: 'New Member', icon: Users },
    { id: 'txn-group-emi', label: 'Group EMI Payment', icon: Coins },
    { id: 'col-downline', label: 'Collector Downline', icon: ShieldCheck },
    { id: 'loan-gold', label: 'Gold Loan', icon: HandCoins },
    { id: 'lcfg-calc', label: 'Loan Calculator', icon: Settings2 },
    { id: 'dep-new', label: 'New Deposit', icon: Landmark },
    { id: 'sb-txn', label: 'Savings Transaction', icon: Wallet },
    { id: 'vch-gen', label: 'Voucher Generation', icon: FileSpreadsheet },
    { id: 'acc-trial', label: 'Trial Balance', icon: BookOpen },
    { id: 'print-docs', label: 'Print Documents', icon: Printer },
    { id: 'rep-loan-overdue', label: 'Overdue Loan Report', icon: BarChart3 },
    { id: 'app-mem-approve', label: 'Mobile Approvals', icon: Smartphone },
    { id: 'shr-cert', label: 'Share Certificate', icon: Award },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Workspace Header */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={
              activeRole === 'Collector'
                ? primaryCollector?.photoUrl
                : '/src/assets/images/avatar_admin_executive_1796121738581.jpg'
            }
            alt="Active User Profile"
            referrerPolicy="no-referrer"
            className="w-12 h-12 rounded-lg object-cover border border-slate-200 shrink-0"
          />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-slate-900 font-display truncate">
              {db.company.companyName}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 truncate">
              <span>{currentUser ? `${currentUser.fullName} (${currentUser.accessType})` : db.company.category}</span>
              <span className="mx-1.5">·</span>
              <span>{currentUser?.branchName || `${db.branches.length} Active Branches`}</span>
              <span className="mx-1.5">·</span>
              <span className="text-teal-700 font-medium">Role: {activeRole}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md md:hidden">
            {(['Admin', 'Branch', 'Collector', 'Member'] as RoleType[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onRoleChange(r)}
                className={`px-2 py-1 text-xs rounded whitespace-nowrap shrink-0 ${
                  activeRole === r ? 'bg-white text-slate-900 font-medium shadow-sm' : 'text-slate-600'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('masters-dep-scheme')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            Dep. Scheme Master
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dep-new')}
            className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            New Deposit
          </button>
          <button
            type="button"
            onClick={() => onNavigate('loan-personal')}
            className="px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            New Loan Requisition
          </button>
        </div>
      </div>

      {/* Live 6-KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('members-new')}
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-teal-600/60 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Total Members</span>
            <Users className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 transition-colors" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums font-mono">
            {kpis ? kpis.totalMembers : db.members.length}
          </div>
          <div className="text-xs text-emerald-700 mt-2">
            {db.members.filter((m) => m.kycStatus === 'Approved').length} KYC Verified
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('loan-payment')}
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-teal-600/60 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Active Loans</span>
            <HandCoins className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 transition-colors" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums font-mono">
            {kpis ? kpis.activeLoansCount : 0}
          </div>
          <div className="text-xs text-slate-600 mt-2 tabular-nums font-mono">
            {formatINR(kpis?.activeLoansPortfolio || 0)} O/S
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('rep-emi-collection')}
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-teal-600/60 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Collections Today</span>
            <Coins className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 transition-colors" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums font-mono">
            {formatINR(kpis?.collectionsToday || 0)}
          </div>
          <div className="text-xs text-emerald-700 mt-2">EMI & Cash Receipts</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('dep-new')}
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-teal-600/60 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Deposits & Savings</span>
            <Landmark className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 transition-colors" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums font-mono">
            {formatINR(kpis?.totalDeposits || 0)}
          </div>
          <div className="text-xs text-slate-600 mt-2">
            {db.deposits.length} Deposits · {db.savingsAccounts.length} Savings
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('mat-req')}
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-teal-600/60 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Maturity Due</span>
            <BarChart3 className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 transition-colors" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums font-mono">
            {kpis?.maturityDueCount || 0}
          </div>
          <div className="text-xs text-amber-700 mt-2 tabular-nums font-mono">
            {formatINR(kpis?.maturityDueAmount || 0)} Payable
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('app-mem-approve')}
          className="text-left bg-white border border-slate-200 rounded-lg p-4 hover:border-teal-600/60 transition-colors group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Pending Approvals</span>
            <Smartphone className="w-3.5 h-3.5 text-slate-400 group-hover:text-teal-700 transition-colors" />
          </div>
          <div className="text-2xl font-semibold text-slate-900 mt-1.5 tabular-nums font-mono">
            {kpis?.pendingApprovals || 0}
          </div>
          <div className="text-xs text-amber-700 mt-2">Loans, KYC & Mobile App</div>
        </button>
      </div>

      {/* Deposit Schemes & Portfolio Mix Strip */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              Deposit Product Matrix (FD · RD · DRD · MIS)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Live deposit mobilization across Monthly FD, Weekly/Monthly RD, and Daily/Weekly/Monthly DRD plans
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('masters-dep-scheme')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Configure Schemes <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('dep-new')}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Open Deposit <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
          {depositPlanStats.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate('masters-dep-scheme')}
              className="text-left p-3.5 rounded-md bg-slate-50/90 hover:bg-teal-50/60 transition-colors"
            >
              <div className="text-xs font-medium text-slate-600">{item.label}</div>
              <div className="text-lg font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {formatINR(item.volume)}
              </div>
              <div className="text-xs text-slate-500 mt-1 tabular-nums">
                {item.schemes} Active Schemes · {item.accounts} Accounts
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Role-Based Access Widget Panel */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              {activeRole} Workspace View
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Operational controls tailored for the active {activeRole.toLowerCase()} role
            </p>
          </div>
          {activeRole === 'Branch' && (
            <select
              value={selectedBranch?.id}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="px-3 py-1.5 text-xs border border-slate-200 rounded-md bg-white text-slate-800"
            >
              {db.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.branchCode} — {b.branchName}
                </option>
              ))}
            </select>
          )}
        </div>

        {activeRole === 'Admin' && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Paid-Up Share Capital</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {formatINR(db.company.paidUpCapital)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                Authorized: {formatINR(db.company.authCapital)}
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Mobile App Queue</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.mobileApprovals.filter((m) => m.status === 'Pending').length} Pending
              </div>
              <button
                type="button"
                onClick={() => onNavigate('app-mem-approve')}
                className="text-xs text-teal-700 font-medium mt-1 inline-flex items-center gap-1 hover:underline"
              >
                Review Queue <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Overdue Loan Accounts</div>
              <div className="text-base font-semibold text-red-700 mt-1 font-mono tabular-nums">
                {db.loans.filter((l) => l.overdueDays > 0 && l.status === 'Active').length} Accounts
              </div>
              <button
                type="button"
                onClick={() => onNavigate('rep-loan-overdue')}
                className="text-xs text-teal-700 font-medium mt-1 inline-flex items-center gap-1 hover:underline"
              >
                Inspect Overdue <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Pending Cheque Clearing</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.cheques.filter((c) => c.status === 'Pending').length} Instruments
              </div>
              <button
                type="button"
                onClick={() => onNavigate('acc-cheque')}
                className="text-xs text-teal-700 font-medium mt-1 inline-flex items-center gap-1 hover:underline"
              >
                Clear Cheques <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {activeRole === 'Branch' && selectedBranch && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Branch Manager</div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                {selectedBranch.managerName}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {selectedBranch.city}, {selectedBranch.state}
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Branch Members</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.members.filter((m) => m.branchId === selectedBranch.id).length}
              </div>
              <div className="text-xs text-slate-500 mt-1">Prefix: {selectedBranch.prefix}</div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Branch Active Loans</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {formatINR(
                  db.loans
                    .filter((l) => l.branchId === selectedBranch.id && l.status === 'Active')
                    .reduce((a, b) => a + b.outstandingAmount, 0)
                )}
              </div>
              <div className="text-xs text-slate-500 mt-1">Outstanding Principal</div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Gold Lockers</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.lockers.filter((lk) => lk.branchName === selectedBranch.branchName).length} Vaults
              </div>
              <button
                type="button"
                onClick={() => onNavigate('print-collection')}
                className="text-xs text-teal-700 font-medium mt-1 inline-flex items-center gap-1 hover:underline"
              >
                Print Collection Sheet <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {activeRole === 'Collector' && primaryCollector && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Collector Profile</div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                {primaryCollector.fullName} ({primaryCollector.collectorCode})
              </div>
              <div className="text-xs text-teal-700 mt-1">{primaryCollector.rankName}</div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Total Business Mobilized</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {formatINR(primaryCollector.totalBusiness)}
              </div>
              <div className="text-xs text-slate-500 mt-1">Branch: {primaryCollector.branchName}</div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Self Collection</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {formatINR(primaryCollector.selfCollection)}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('txn-group-emi')}
                className="text-xs text-teal-700 font-medium mt-1 inline-flex items-center gap-1 hover:underline"
              >
                Collect Group EMI <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Direct Downline Team</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {db.collectors.filter((c) => c.sponsorId === primaryCollector.id).length} Advisors
              </div>
              <button
                type="button"
                onClick={() => onNavigate('col-downline')}
                className="text-xs text-teal-700 font-medium mt-1 inline-flex items-center gap-1 hover:underline"
              >
                Open Downline Tree <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {activeRole === 'Member' && primaryMember && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4">
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Member Account</div>
              <div className="text-sm font-semibold text-slate-900 mt-1">
                {primaryMember.fullName} ({primaryMember.memberCode})
              </div>
              <div className="text-xs text-emerald-700 mt-1">
                KYC {primaryMember.kycStatus} · CIBIL {primaryMember.cibilScore || 'N/A'}
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Compulsory Deposit & Shares</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {formatINR(primaryMember.cdBalance)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {primaryMember.shareCount} Equity Shares Held
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Savings Balance</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {formatINR(
                  db.savingsAccounts
                    .filter((s) => s.memberId === primaryMember.id)
                    .reduce((a, b) => a + b.balance, 0)
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('sb-passbook')}
                className="text-xs text-teal-700 font-medium mt-1 inline-flex items-center gap-1 hover:underline"
              >
                View Savings Passbook <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-md">
              <div className="text-xs text-slate-500">Active Loan Outstanding</div>
              <div className="text-base font-semibold text-slate-900 mt-1 font-mono tabular-nums">
                {formatINR(
                  db.loans
                    .filter((l) => l.memberId === primaryMember.id && l.status === 'Active')
                    .reduce((a, b) => a + b.outstandingAmount, 0)
                )}
              </div>
              <button
                type="button"
                onClick={() => onNavigate('members-synopsis')}
                className="text-xs text-teal-700 font-medium mt-1 inline-flex items-center gap-1 hover:underline"
              >
                Full Member Synopsis <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 3 Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Chart 1: Collection Trends */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 font-display">
                Collection Trends
              </h3>
              <p className="text-xs text-slate-500">Monthly EMI, Deposit & Savings inflows</p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-teal-700 inline-block" /> EMI
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-slate-700 inline-block" /> Deposit
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-600 inline-block" /> Savings
              </span>
            </div>
          </div>

          <div className="relative h-52 flex items-end gap-3 pt-6 pb-1">
            {trends.map((item, idx) => {
              const emiH = Math.max(8, Math.round((item.emi / maxTrend) * 145));
              const depH = Math.max(8, Math.round((item.deposit / maxTrend) * 145));
              const savH = Math.max(8, Math.round((item.savings / maxTrend) * 145));
              return (
                <div
                  key={item.label}
                  onMouseEnter={() => setHoveredTrendIdx(idx)}
                  onMouseLeave={() => setHoveredTrendIdx(null)}
                  className="flex-1 flex flex-col items-center gap-1.5 relative cursor-pointer"
                >
                  {hoveredTrendIdx === idx && (
                    <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-10 bg-slate-900 text-white text-[10px] px-2 py-1 rounded whitespace-nowrap font-mono tabular-nums">
                      EMI {formatINR(item.emi)} · Dep {formatINR(item.deposit)}
                    </div>
                  )}
                  <div className="w-full flex items-end justify-center gap-1 h-[150px]">
                    <div
                      style={{ height: `${emiH}px` }}
                      className="w-2.5 bg-teal-700 rounded-t-sm transition-opacity"
                    />
                    <div
                      style={{ height: `${depH}px` }}
                      className="w-2.5 bg-slate-700 rounded-t-sm transition-opacity"
                    />
                    <div
                      style={{ height: `${savH}px` }}
                      className="w-2.5 bg-amber-600 rounded-t-sm transition-opacity"
                    />
                  </div>
                  <span className="text-xs text-slate-500">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Loan Disbursement Breakdown */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="mb-4">
            <h3 className="text-sm font-semibold text-slate-900 font-display">
              Loan Disbursement Mix
            </h3>
            <p className="text-xs text-slate-500">Sanctioned principal by loan vertical</p>
          </div>

          <div className="space-y-4 pt-2">
            {disbursement.map((d, i) => {
              const pct = Math.round((d.amount / totalDisbursed) * 100);
              const barColor =
                i === 0 ? 'bg-teal-700' : i === 1 ? 'bg-amber-600' : 'bg-slate-700';
              return (
                <div key={d.category} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {d.category} ({d.count} accounts)
                    </span>
                    <span className="font-mono tabular-nums text-slate-700">
                      {formatINR(d.amount)} · {pct}%
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded overflow-hidden">
                    <div
                      style={{ width: `${Math.max(4, pct)}%` }}
                      className={`h-full ${barColor} rounded`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Total Sanctioned Book</span>
            <span className="font-semibold text-slate-900 font-mono tabular-nums">
              {formatINR(totalDisbursed)}
            </span>
          </div>
        </div>

        {/* Chart 3: Business Growth Trajectory */}
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 font-display">
                Business Growth (AUM)
              </h3>
              <p className="text-xs text-slate-500">Combined Loan & Deposit portfolio</p>
            </div>
            <span className="text-xs font-mono tabular-nums text-teal-700 font-medium">
              {growth.length > 0 ? formatINR(growth[growth.length - 1].aum) : '₹0'}
            </span>
          </div>

          <div className="relative h-52 pt-4">
            <svg viewBox="0 0 320 150" className="w-full h-40 overflow-visible">
              {[30, 70, 110].map((y) => (
                <line
                  key={y}
                  x1="10"
                  y1={y}
                  x2="310"
                  y2={y}
                  stroke="#e2e8f0"
                  strokeDasharray="3 3"
                />
              ))}
              {growth.length > 1 && (
                <>
                  <polyline
                    fill="none"
                    stroke="#0f766e"
                    strokeWidth="2.5"
                    points={growth
                      .map((g, i) => {
                        const x = 18 + (i * 284) / (growth.length - 1);
                        const y = 130 - Math.round((g.aum / maxGrowth) * 105);
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                  <polyline
                    fill="none"
                    stroke="#64748b"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                    points={growth
                      .map((g, i) => {
                        const x = 18 + (i * 284) / (growth.length - 1);
                        const y = 130 - Math.round((g.deposits / maxGrowth) * 105);
                        return `${x},${y}`;
                      })
                      .join(' ')}
                  />
                  {growth.map((g, i) => {
                    const x = 18 + (i * 284) / (growth.length - 1);
                    const y = 130 - Math.round((g.aum / maxGrowth) * 105);
                    return (
                      <g
                        key={g.month}
                        onMouseEnter={() => setHoveredGrowthIdx(i)}
                        onMouseLeave={() => setHoveredGrowthIdx(null)}
                        className="cursor-pointer"
                      >
                        <circle
                          cx={x}
                          cy={y}
                          r={hoveredGrowthIdx === i ? 5 : 3.5}
                          fill="#0f766e"
                          stroke="#ffffff"
                          strokeWidth="1.5"
                        />
                        <text
                          x={x}
                          y="146"
                          textAnchor="middle"
                          fontSize="10"
                          fill="#64748b"
                        >
                          {g.month}
                        </text>
                      </g>
                    );
                  })}
                </>
              )}
            </svg>
            {hoveredGrowthIdx !== null && growth[hoveredGrowthIdx] && (
              <div className="text-xs text-slate-700 font-mono tabular-nums mt-1 text-center">
                {growth[hoveredGrowthIdx].month}: AUM {formatINR(growth[hoveredGrowthIdx].aum)} · Deposits{' '}
                {formatINR(growth[hoveredGrowthIdx].deposits)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick-Action Shortcuts to All Modules */}
      <div className="bg-white border border-slate-200 rounded-lg p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-900 font-display">
            Module Quick-Action Shortcuts
          </h3>
          <p className="text-xs text-slate-500">
            Direct access to every NBFC ERP operational desk
          </p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
          {quickShortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="flex items-center gap-2.5 p-2.5 text-left rounded-md bg-slate-50/80 hover:bg-teal-50 text-xs font-medium text-slate-800 transition-colors"
              >
                <Icon className="w-4 h-4 text-teal-700 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
