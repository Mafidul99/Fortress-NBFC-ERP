import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BarChart3,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronRight,
  Coins,
  FileSpreadsheet,
  HandCoins,
  Landmark,
  LayoutDashboard,
  LogOut,
  Menu,
  Printer,
  Search,
  Settings2,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type { AuthUserProfile, CompanyProfile, FinanceYear, RoleType } from '../types/erp';

export interface NavItem {
  id: string;
  label: string;
  group: string;
}

export interface NavGroup {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    items: [{ id: 'dashboard', label: 'Dashboard', group: 'Dashboard' }],
  },
  {
    id: 'masters',
    label: 'Master',
    icon: Building2,
    items: [
      { id: 'masters-company', label: 'Company Profile', group: 'Master' },
      { id: 'masters-branch', label: 'Branch Master', group: 'Master' },
      { id: 'masters-fy', label: 'Finance Year', group: 'Master' },
      { id: 'masters-access', label: 'Access Type Master', group: 'Master' },
      { id: 'masters-users', label: 'User Master', group: 'Master' },
      { id: 'masters-menu-perm', label: 'Menu Permission', group: 'Master' },
      { id: 'masters-relation', label: 'Relation Master', group: 'Master' },
      { id: 'masters-occupation', label: 'Occupation Master', group: 'Master' },
      { id: 'masters-sequence', label: 'Code Sequence', group: 'Master' },
      { id: 'masters-global', label: 'Global Configuration', group: 'Master' },
      { id: 'masters-bank', label: 'Bank Account Master', group: 'Master' },
      { id: 'masters-rank-account', label: 'Rank Account Master', group: 'Master' },
      { id: 'masters-rank', label: 'Rank Master', group: 'Master' },
      { id: 'masters-commission', label: 'Commission Master', group: 'Master' },
      { id: 'masters-dep-scheme', label: 'Dep. Scheme Master', group: 'Master' },
      { id: 'masters-saving-plan', label: 'Saving Account Master', group: 'Master' },
    ],
  },
  {
    id: 'members',
    label: 'Member',
    icon: Users,
    items: [
      { id: 'members-new', label: 'New Member', group: 'Member' },
      { id: 'members-kyc-upload', label: 'KYC Upload', group: 'Member' },
      { id: 'members-kyc-approval', label: 'KYC Approval', group: 'Member' },
      { id: 'members-cibil', label: 'CIBIL Check', group: 'Member' },
      { id: 'members-synopsis', label: 'Member Synopsis', group: 'Member' },
      { id: 'members-details', label: 'Member Details Report', group: 'Member' },
      { id: 'members-block', label: 'Member Block/Unlock', group: 'Member' },
      { id: 'members-close', label: 'Member Close', group: 'Member' },
    ],
  },
  {
    id: 'transactions',
    label: 'Transactions',
    icon: Coins,
    items: [
      { id: 'txn-free', label: 'Member Free Entry', group: 'Transactions' },
      { id: 'txn-ledger', label: 'Member Ledger Entry', group: 'Transactions' },
      { id: 'txn-delete', label: 'Delete Ledger', group: 'Transactions' },
      { id: 'txn-passbook', label: 'Member Passbook', group: 'Transactions' },
      { id: 'txn-group-emi', label: 'Group EMI Payment', group: 'Transactions' },
      { id: 'txn-cd-gen', label: 'CD Interest Generate', group: 'Transactions' },
      { id: 'txn-cd-txn', label: 'CD Interest Transaction', group: 'Transactions' },
      { id: 'txn-cd-withdraw', label: 'CD Withdrawal', group: 'Transactions' },
    ],
  },
  {
    id: 'collectors',
    label: 'Collector',
    icon: ShieldCheck,
    items: [
      { id: 'col-new', label: 'New Collector', group: 'Collector' },
      { id: 'col-downline', label: 'Collector Downline', group: 'Collector' },
      { id: 'col-block', label: 'Collector Block/Unblock', group: 'Collector' },
      { id: 'col-icard', label: 'Collector ICard Print', group: 'Collector' },
      { id: 'col-promo', label: 'Collector Promotion/Demotion', group: 'Collector' },
    ],
  },
  {
    id: 'loans',
    label: 'Loan Section',
    icon: HandCoins,
    items: [
      { id: 'loan-personal', label: 'Personal Loan', group: 'Loan Section' },
      { id: 'loan-gold', label: 'Gold Loan', group: 'Loan Section' },
      { id: 'loan-approval', label: 'Loan Approval', group: 'Loan Section' },
      { id: 'loan-payment', label: 'Loan Payment', group: 'Loan Section' },
      { id: 'loan-settlement', label: 'Loan Settlement', group: 'Loan Section' },
      { id: 'loan-delete', label: 'Delete Loan Requisition', group: 'Loan Section' },
    ],
  },
  {
    id: 'print',
    label: 'Print Section',
    icon: Printer,
    items: [
      { id: 'print-docs', label: 'Print Documents', group: 'Print Section' },
      { id: 'print-collection', label: 'Collection Sheet Print', group: 'Print Section' },
      { id: 'print-noc', label: 'NOC Report', group: 'Print Section' },
      { id: 'print-cert', label: 'Certificate', group: 'Print Section' },
    ],
  },
  {
    id: 'loan-config',
    label: 'Loan Configuration',
    icon: Settings2,
    items: [
      { id: 'lcfg-calc', label: 'Loan Calculator Flat Rate', group: 'Loan Configuration' },
      { id: 'lcfg-scheme', label: 'Loan Scheme', group: 'Loan Configuration' },
      { id: 'lcfg-zone', label: 'Zone Survey', group: 'Loan Configuration' },
      { id: 'lcfg-center', label: 'Center Master', group: 'Loan Configuration' },
      { id: 'lcfg-group', label: 'Group Master', group: 'Loan Configuration' },
      { id: 'lcfg-item-group', label: 'Item Group Master', group: 'Loan Configuration' },
      { id: 'lcfg-purity', label: 'Purity Master', group: 'Loan Configuration' },
      { id: 'lcfg-gold-rate', label: 'Gold Rate Master', group: 'Loan Configuration' },
      { id: 'lcfg-locker', label: 'Locker Master', group: 'Loan Configuration' },
      { id: 'lcfg-valuer', label: 'Valuer Master', group: 'Loan Configuration' },
      { id: 'lcfg-vehicle', label: 'Vehicle Master', group: 'Loan Configuration' },
      { id: 'lcfg-dealer', label: 'Dealer Master', group: 'Loan Configuration' },
    ],
  },
  {
    id: 'deposits',
    label: 'Deposit',
    icon: Landmark,
    items: [
      { id: 'dep-new', label: 'New Deposit', group: 'Deposit' },
      { id: 'dep-passbook-print', label: 'Deposit Passbook Print', group: 'Deposit' },
      { id: 'dep-passbook', label: 'Deposit Passbook', group: 'Deposit' },
    ],
  },
  {
    id: 'maturity',
    label: 'Maturity',
    icon: Landmark,
    items: [
      { id: 'mat-settings', label: 'Pre Maturity Settings', group: 'Maturity' },
      { id: 'mat-req', label: 'Maturity Requisition', group: 'Maturity' },
      { id: 'mat-approval', label: 'Maturity Approval', group: 'Maturity' },
      { id: 'mat-payment', label: 'Maturity Payment', group: 'Maturity' },
      { id: 'mat-projection', label: 'Maturity Projection', group: 'Maturity' },
      { id: 'mat-budget', label: 'Maturity Budget Report', group: 'Maturity' },
      { id: 'mat-status', label: 'Maturity Status Report', group: 'Maturity' },
      { id: 'mat-payment-report', label: 'Maturity Payment Report', group: 'Maturity' },
    ],
  },
  {
    id: 'savings',
    label: 'Savings Account',
    icon: Wallet,
    items: [
      { id: 'sb-new', label: 'New Account', group: 'Savings Account' },
      { id: 'sb-txn', label: 'Account Transaction', group: 'Savings Account' },
      { id: 'sb-passbook', label: 'Account Passbook', group: 'Savings Account' },
      { id: 'sb-ledger', label: 'Account Ledger', group: 'Savings Account' },
      { id: 'sb-transfer-req', label: 'A/C to A/C Transfer Requisition', group: 'Savings Account' },
      { id: 'sb-transfer-app', label: 'A/C to A/C Transfer Approval', group: 'Savings Account' },
      { id: 'sb-close', label: 'Close Account', group: 'Savings Account' },
    ],
  },
  {
    id: 'vouchers',
    label: 'Voucher',
    icon: FileSpreadsheet,
    items: [
      { id: 'vch-master', label: 'Voucher Master', group: 'Voucher' },
      { id: 'vch-gen', label: 'Voucher Generation', group: 'Voucher' },
      { id: 'vch-print', label: 'Voucher Print', group: 'Voucher' },
    ],
  },
  {
    id: 'accounts',
    label: 'Accounts',
    icon: BookOpen,
    items: [
      { id: 'acc-ledger-master', label: 'Ledger Master', group: 'Accounts' },
      { id: 'acc-group-master', label: 'Account Group Master', group: 'Accounts' },
      { id: 'acc-payment', label: 'Payment Voucher Entry', group: 'Accounts' },
      { id: 'acc-receive', label: 'Receive Voucher Entry', group: 'Accounts' },
      { id: 'acc-journal', label: 'Journal Voucher Entry', group: 'Accounts' },
      { id: 'acc-contra', label: 'Contra Voucher Entry', group: 'Accounts' },
      { id: 'acc-bank-deposit', label: 'Bank Deposit Entry', group: 'Accounts' },
      { id: 'acc-bank-withdraw', label: 'Bank Withdrawal Entry', group: 'Accounts' },
      { id: 'acc-journal-rep', label: 'Journal Report', group: 'Accounts' },
      { id: 'acc-ledger-rep', label: 'Ledger Report', group: 'Accounts' },
      { id: 'acc-trial', label: 'Trial Balance', group: 'Accounts' },
      { id: 'acc-cash-book', label: 'Cash Book', group: 'Accounts' },
      { id: 'acc-bank-book', label: 'Bank Book', group: 'Accounts' },
      { id: 'acc-day-book', label: 'Day Book', group: 'Accounts' },
      { id: 'acc-pl', label: 'Profit & Loss', group: 'Accounts' },
      { id: 'acc-bs', label: 'Balance Sheet', group: 'Accounts' },
      { id: 'acc-cheque', label: 'Cheque Clear', group: 'Accounts' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    items: [
      { id: 'rep-loan-ledger', label: 'Loan Account Ledger', group: 'Reports' },
      { id: 'rep-loan-non-emi', label: 'Loan Account Ledger Non EMI', group: 'Reports' },
      { id: 'rep-loan-req', label: 'Loan Requisition Report', group: 'Reports' },
      { id: 'rep-loan-approve', label: 'Loan Approve Report', group: 'Reports' },
      { id: 'rep-loan-disburse', label: 'Loan Disbursement Report', group: 'Reports' },
      { id: 'rep-loan-due', label: 'Loan Due Report', group: 'Reports' },
      { id: 'rep-loan-overdue', label: 'Loan Over Due Report', group: 'Reports' },
      { id: 'rep-loan-outstanding', label: 'Loan Outstanding Report', group: 'Reports' },
      { id: 'rep-emi-collection', label: 'Loan EMI Collection Report', group: 'Reports' },
      { id: 'rep-non-emi-collection', label: 'Loan Non EMI Collection Report', group: 'Reports' },
      { id: 'rep-business', label: 'Business Report', group: 'Reports' },
      { id: 'rep-business-plan', label: 'Business Report Planwise', group: 'Reports' },
      { id: 'rep-col-branch', label: 'Collector Collection Report Branch', group: 'Reports' },
      { id: 'rep-col-rank', label: 'Collector Collection Report RankWise', group: 'Reports' },
      { id: 'rep-col-self', label: 'Collector Self Collection', group: 'Reports' },
      { id: 'rep-col-code', label: 'Collector Collection Report Codewise', group: 'Reports' },
      { id: 'rep-renewal', label: 'Due Renewal Report', group: 'Reports' },
    ],
  },
  {
    id: 'app',
    label: 'App Section',
    icon: Smartphone,
    items: [
      { id: 'app-users', label: 'App User Creation', group: 'App Section' },
      { id: 'app-mem-approve', label: 'Member Joining Approve', group: 'App Section' },
      { id: 'app-col-approve', label: 'Collector Joining Approve', group: 'App Section' },
      { id: 'app-dep-approve', label: 'Deposit Approve', group: 'App Section' },
      { id: 'app-ren-approve', label: 'Renewal Approve', group: 'App Section' },
      { id: 'app-emi-approve', label: 'Loan EMI Collection Approve', group: 'App Section' },
      { id: 'app-nonemi-approve', label: 'Loan Non-EMI Collection Approve', group: 'App Section' },
      { id: 'app-sb-approve', label: 'Savings Account Approve', group: 'App Section' },
      { id: 'app-collection', label: 'Collection Report', group: 'App Section' },
    ],
  },
  {
    id: 'shares',
    label: 'Share',
    icon: Award,
    items: [
      { id: 'shr-register', label: 'Member Share Register', group: 'Share' },
      { id: 'shr-distinctive', label: 'Distinctive No. Gen', group: 'Share' },
      { id: 'shr-cert', label: 'Share Certificate', group: 'Share' },
    ],
  },
];

const ROUTE_ALIASES = new Set([
  'app-approvals',
  'mat-workflow',
  'acc-statements',
  'rep-collections',
  'rep-due',
  'lcfg-general',
  'lcfg-field',
  'lcfg-gold',
  'members-kyc',
  'col-status',
  'sb-transfer',
  'acc-masters',
  'acc-entries',
  'acc-books',
]);

export const VALID_ERP_ROUTES = new Set<string>([
  ...NAV_GROUPS.flatMap((g) => g.items.map((i) => i.id)),
  ...ROUTE_ALIASES,
]);

export function normalizeRoute(raw: string): string {
  const cleaned = raw.replace(/^\/+|\/+$/g, '').trim();
  if (!cleaned || cleaned === 'index.html') return 'dashboard';
  if (VALID_ERP_ROUTES.has(cleaned)) return cleaned;
  return 'dashboard';
}

export function getRouteLabel(routeId: string): string {
  if (routeId === 'app-approvals') return 'Approvals Queue';
  if (routeId === 'mat-workflow') return 'Maturity Workflow';
  if (routeId === 'acc-statements') return 'Financial Statements';
  if (routeId === 'rep-collections') return 'Collection Report';
  if (routeId === 'rep-due') return 'Overdue Loan Report';
  for (const g of NAV_GROUPS) {
    const found = g.items.find((i) => i.id === routeId);
    if (found) return found.label;
  }
  return routeId;
}

interface ShellProps {
  activeRoute: string;
  onNavigate: (routeId: string) => void;
  company: CompanyProfile;
  activeRole: RoleType;
  onRoleChange: (role: RoleType) => void;
  financeYears: FinanceYear[];
  pendingCount: number;
  currentUser: AuthUserProfile;
  onLogout: () => void;
  children: React.ReactNode;
}

export const Shell: React.FC<ShellProps> = ({
  activeRoute,
  onNavigate,
  company,
  activeRole,
  onRoleChange,
  financeYears,
  pendingCount,
  currentUser,
  onLogout,
  children,
}) => {
  const [sidebarFilter, setSidebarFilter] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentGroup = useMemo(() => {
    for (const g of NAV_GROUPS) {
      if (g.items.some((i) => i.id === activeRoute)) return g;
    }
    if (activeRoute.startsWith('app-')) return NAV_GROUPS.find((g) => g.id === 'app') || NAV_GROUPS[0];
    if (activeRoute.startsWith('mat-')) return NAV_GROUPS.find((g) => g.id === 'maturity') || NAV_GROUPS[0];
    if (activeRoute.startsWith('acc-')) return NAV_GROUPS.find((g) => g.id === 'accounts') || NAV_GROUPS[0];
    if (activeRoute.startsWith('rep-')) return NAV_GROUPS.find((g) => g.id === 'reports') || NAV_GROUPS[0];
    return NAV_GROUPS[0];
  }, [activeRoute]);

  const currentItem = useMemo(() => {
    for (const g of NAV_GROUPS) {
      const found = g.items.find((i) => i.id === activeRoute);
      if (found) return found;
    }
    return { id: activeRoute, label: getRouteLabel(activeRoute), group: currentGroup.label };
  }, [activeRoute, currentGroup.label]);

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    dashboard: true,
    masters: true,
    members: false,
    transactions: false,
    collectors: false,
    loans: true,
    print: false,
    'loan-config': false,
    deposits: false,
    maturity: false,
    savings: false,
    vouchers: false,
    accounts: false,
    reports: false,
    app: true,
    shares: false,
  });

  useEffect(() => {
    setExpandedGroups((prev) => (prev[currentGroup.id] ? prev : { ...prev, [currentGroup.id]: true }));
  }, [currentGroup.id]);

  const activeFy =
    currentUser.financialYear ||
    financeYears.find((f) => f.status === 'Active')?.financialYear ||
    '2026-2027';

  const filteredGroups = useMemo(() => {
    const q = sidebarFilter.trim().toLowerCase();
    if (!q) return NAV_GROUPS;
    return NAV_GROUPS.map((g) => ({
      ...g,
      items: g.items.filter(
        (i) => i.label.toLowerCase().includes(q) || g.label.toLowerCase().includes(q)
      ),
    })).filter((g) => g.items.length > 0);
  }, [sidebarFilter]);

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleLinkClick = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      onNavigate(id);
      setMobileOpen(false);
    }
  };

  const SidebarContent = (
    <div className="flex flex-col h-full bg-[#0B131E] text-slate-200 select-none">
      <div className="px-4 py-4 border-b border-slate-800/90 flex items-center gap-3">
        <img
          src={company.companyLogo}
          alt={company.shortName}
          referrerPolicy="no-referrer"
          className="w-9 h-9 rounded-md object-contain bg-white p-0.5 shrink-0 ring-1 ring-white/10"
        />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-white truncate font-display tracking-tight">
            {company.shortName || 'FORTRESS NBFC'}
          </div>
          <div className="text-[11px] text-teal-400/90 font-mono truncate">
            FY {activeFy}
          </div>
        </div>
      </div>

      <div className="px-3 py-2.5 border-b border-slate-800/80">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={sidebarFilter}
            onChange={(e) => setSidebarFilter(e.target.value)}
            placeholder="Search module page..."
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-slate-900/90 border border-slate-700/80 rounded-md text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500 transition-colors"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-0.5">
        {filteredGroups.map((group) => {
          const Icon = group.icon;
          const isOpen =
            sidebarFilter.trim().length > 0 ||
            expandedGroups[group.id] ||
            currentGroup.id === group.id;
          const isSingle = group.items.length === 1;

          if (isSingle) {
            const item = group.items[0];
            const active = activeRoute === item.id;
            return (
              <a
                key={group.id}
                href={`/${item.id}`}
                onClick={(e) => handleLinkClick(e, item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-teal-700 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{group.label}</span>
              </a>
            );
          }

          return (
            <div key={group.id} className="pt-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  currentGroup.id === group.id
                    ? 'text-white bg-slate-800/90'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      currentGroup.id === group.id ? 'text-teal-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">{group.label}</span>
                </span>
                {isOpen ? (
                  <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
              </button>

              {isOpen && (
                <div className="mt-1 ml-4 pl-3 border-l border-slate-800 space-y-0.5">
                  {group.items.map((item) => {
                    const active = activeRoute === item.id;
                    return (
                      <a
                        key={item.id}
                        href={`/${item.id}`}
                        onClick={(e) => handleLinkClick(e, item.id)}
                        className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs transition-colors truncate block ${
                          active
                            ? 'bg-teal-700 text-white font-medium'
                            : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                        }`}
                      >
                        {item.label}
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="px-4 py-3 border-t border-slate-800/90 text-xs text-slate-400 bg-slate-950/40">
        <div className="font-medium text-slate-200 truncate">{company.companyName}</div>
        <div className="mt-0.5 truncate font-mono text-[11px] text-slate-400">
          Reg: {company.regNo}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F4F6F9] text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="no-print hidden lg:block w-[264px] shrink-0 border-r border-slate-800 h-screen sticky top-0">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 h-full">{SidebarContent}</div>
          <div
            className="flex-1 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="absolute top-3 right-3 p-2 bg-white rounded-md text-slate-800"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Strict 3-Zone Top Navigation Bar */}
        <header className="no-print h-14 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between gap-8 sticky top-0 z-30">
          {/* Zone 1: Brand / Context Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap hidden sm:inline font-medium">
                {currentGroup.label}
              </span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-semibold text-slate-900 truncate font-display whitespace-nowrap">
                {currentItem.label}
              </h1>
            </div>
          </div>

          {/* Zone 2: Clean Single-Line Typographic Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs font-medium text-slate-600">
            <a
              href="/dashboard"
              onClick={(e) => handleLinkClick(e, 'dashboard')}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activeRoute === 'dashboard' ? 'text-teal-700 font-semibold underline' : ''
              }`}
            >
              Dashboard
            </a>
            <a
              href="/masters-dep-scheme"
              onClick={(e) => handleLinkClick(e, 'masters-dep-scheme')}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 ${
                activeRoute === 'masters-dep-scheme' ? 'text-teal-700 font-semibold underline' : ''
              }`}
            >
              Dep. Schemes
            </a>
            <a
              href="/app-mem-approve"
              onClick={(e) => handleLinkClick(e, 'app-mem-approve')}
              className={`hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                activeRoute.startsWith('app-') && activeRoute !== 'app-users' && activeRoute !== 'app-collection'
                  ? 'text-teal-700 font-semibold underline'
                  : ''
              }`}
            >
              Approvals ({pendingCount})
            </a>
          </nav>

          {/* Zone 3: Primary Session Action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
              title={`Signed in as ${currentUser.fullName} (${currentUser.accessType})`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{currentUser.fullName} ·</span>
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Dedicated Page Context Strip (Replaces Multi-Tab Bar) */}
        <div className="no-print bg-slate-50/90 border-b border-slate-200 px-4 lg:px-6 py-2 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs text-slate-600 min-w-0">
            {activeRoute !== 'dashboard' && (
              <a
                href="/dashboard"
                onClick={(e) => handleLinkClick(e, 'dashboard')}
                className="inline-flex items-center gap-1 text-teal-700 hover:text-teal-900 font-medium whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Dashboard
              </a>
            )}
            <span className="font-mono text-[11px] text-slate-500 truncate">
              /{activeRoute}
            </span>
            <span className="hidden md:inline text-slate-300">·</span>
            <span className="hidden md:inline text-slate-600 truncate">
              {currentUser.branchName} · FY {activeFy}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md shrink-0">
            {(['Admin', 'Branch', 'Collector', 'Member'] as RoleType[]).map((role) => (
              <button
                key={role}
                type="button"
                onClick={() => onRoleChange(role)}
                className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 ${
                  activeRole === role
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {role}
              </button>
            ))}
          </div>
        </div>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
};
