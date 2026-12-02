import React, { useState } from 'react';
import { Building2, Eye, EyeOff, KeyRound, Lock, ShieldCheck, UserCheck } from 'lucide-react';
import { getRouteLabel } from '../components/Shell';
import { erpApi } from '../lib/api';
import type { AuthStatusPayload, AuthUserProfile } from '../types/erp';

interface LoginPageProps {
  authStatus: AuthStatusPayload;
  intendedRoute?: string;
  onAuthenticated: (token: string, user: AuthUserProfile) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  authStatus,
  intendedRoute,
  onAuthenticated,
}) => {
  const defaultUser = authStatus.users[0]?.username || 'admin.rajesh';
  const defaultBranch = authStatus.branches[0]?.branchName || '';
  const defaultFy =
    authStatus.financeYears.find((f) => f.status === 'Active')?.financialYear ||
    authStatus.financeYears[0]?.financialYear ||
    '2026-2027';

  const [username, setUsername] = useState(defaultUser);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [branchName, setBranchName] = useState(defaultBranch);
  const [financialYear, setFinancialYear] = useState(defaultFy);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isFirstRun = !authStatus.authConfigured;

  const handleSelectProfile = (u: AuthStatusPayload['users'][number]) => {
    setUsername(u.username);
    if (u.branchName) setBranchName(u.branchName);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (isFirstRun) {
      if (password.trim().length < 6) {
        setError('Workspace passcode must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passcodes do not match.');
        return;
      }
    } else if (!username.trim() || !password) {
      setError('Please enter your User ID and password.');
      return;
    }

    setSubmitting(true);
    try {
      const result = isFirstRun
        ? await erpApi.authSetup({
            username: username.trim(),
            password,
            branchName,
            financialYear,
          })
        : await erpApi.authLogin({
            username: username.trim(),
            password,
            branchName,
            financialYear,
          });
      onAuthenticated(result.token, result.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-[1080px] grid grid-cols-1 lg:grid-cols-12 items-stretch bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        {/* Left Institutional Brand Showcase */}
        <div className="lg:col-span-5 bg-[#0B131E] text-white p-7 sm:p-9 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-lg bg-white p-1.5 shrink-0 flex items-center justify-center">
                <img
                  src={authStatus.company.loginLogo || authStatus.company.companyLogo}
                  alt={authStatus.company.shortName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="text-base font-semibold font-display text-white tracking-tight truncate">
                  {authStatus.company.shortName}
                </div>
                <div className="text-xs text-teal-400 font-mono mt-0.5 truncate">
                  Reg. {authStatus.company.regNo}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl font-semibold text-white font-display leading-snug text-balance">
                {authStatus.company.companyName}
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                {authStatus.company.about}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-800 space-y-3 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-teal-400 shrink-0" />
                <span>{authStatus.branches.length} Active Regional Branches</span>
              </div>
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Double-Entry General Ledger & Role Controls</span>
              </div>
              <div className="flex items-center gap-2.5">
                <UserCheck className="w-4 h-4 text-teal-400 shrink-0" />
                <span>Dedicated Module Pages · {authStatus.company.category}</span>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 font-mono">
            Authorized Personnel Portal · FY {financialYear}
          </div>
        </div>

        {/* Right Sign-In / First-Run Security Setup Form */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center">
          <div className="max-w-md w-full mx-auto space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-slate-900 font-display">
                {isFirstRun ? 'Initialize Workspace Security & Sign In' : 'Sign In to NBFC ERP'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {isFirstRun
                  ? 'First-run setup: set your workspace passcode once to protect all ERP operations.'
                  : 'Enter your registered officer User ID and workspace password to access all modules.'}
              </p>
              {intendedRoute && (
                <div className="mt-2.5 px-3 py-1.5 rounded-md bg-teal-50 border border-teal-200/80 text-xs text-teal-900">
                  Destination after sign-in: <span className="font-semibold">{getRouteLabel(intendedRoute)}</span>{' '}
                  <span className="font-mono text-[11px] text-teal-700">(/{intendedRoute})</span>
                </div>
              )}
            </div>

            {/* Directory Profile Selector */}
            {authStatus.users.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-600">Select Active Officer Account</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {authStatus.users.map((u) => {
                    const selected = username.toLowerCase() === u.username.toLowerCase();
                    return (
                      <button
                        key={u.username}
                        type="button"
                        onClick={() => handleSelectProfile(u)}
                        className={`text-left px-3 py-2 rounded-md border text-xs transition-colors ${
                          selected
                            ? 'border-teal-700 bg-teal-50/70 text-slate-900'
                            : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <div className="font-medium truncate">{u.fullName}</div>
                        <div className="text-[11px] text-slate-500 font-mono truncate mt-0.5">
                          {u.username} · {u.accessType}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="erp-username" className="block text-xs font-medium text-slate-700 mb-1">
                  User ID / Corporate Email
                </label>
                <input
                  id="erp-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin.rajesh"
                  className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-teal-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="erp-branch" className="block text-xs font-medium text-slate-700 mb-1">
                    Branch Desk
                  </label>
                  <select
                    id="erp-branch"
                    value={branchName}
                    onChange={(e) => setBranchName(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-teal-700"
                  >
                    {authStatus.branches.map((b) => (
                      <option key={b.id} value={b.branchName}>
                        {b.branchCode} — {b.branchName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="erp-fy" className="block text-xs font-medium text-slate-700 mb-1">
                    Financial Year
                  </label>
                  <select
                    id="erp-fy"
                    value={financialYear}
                    onChange={(e) => setFinancialYear(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-teal-700"
                  >
                    {authStatus.financeYears.map((fy) => (
                      <option key={fy.id} value={fy.financialYear}>
                        {fy.financialYear} ({fy.status})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="erp-password" className="block text-xs font-medium text-slate-700 mb-1">
                  {isFirstRun ? 'Create Workspace Passcode (min 6 characters)' : 'Password / Workspace Passcode'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="erp-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete={isFirstRun ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isFirstRun ? 'Enter a new passcode' : 'Enter your passcode'}
                    className="w-full pl-9 pr-10 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-teal-700"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {isFirstRun && (
                <div>
                  <label htmlFor="erp-confirm-password" className="block text-xs font-medium text-slate-700 mb-1">
                    Confirm Workspace Passcode
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="erp-confirm-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your passcode"
                      className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-teal-700"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-md transition-colors"
              >
                {submitting
                  ? 'Verifying Credentials...'
                  : isFirstRun
                    ? 'Save Passcode & Open ERP Workspace'
                    : 'Sign In to Workspace'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
