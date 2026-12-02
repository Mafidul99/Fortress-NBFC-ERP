import { useCallback, useEffect, useState } from 'react';
import { getRouteLabel, normalizeRoute, Shell } from './components/Shell';
import {
  erpApi,
  setAuthToken,
  setUnauthorizedHandler,
  type DashboardPayload,
} from './lib/api';
import { AccountsVouchersPage } from './pages/AccountsVouchersPage';
import { AppAndSharesPage } from './pages/AppAndSharesPage';
import { CollectorsPage } from './pages/CollectorsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DepositsMaturityPage } from './pages/DepositsMaturityPage';
import { LoanConfigPage } from './pages/LoanConfigPage';
import { LoansPage } from './pages/LoansPage';
import { LoginPage } from './pages/LoginPage';
import { MastersPage } from './pages/MastersPage';
import { MembersPage } from './pages/MembersPage';
import { ReportsPrintPage } from './pages/ReportsPrintPage';
import { SavingsPage } from './pages/SavingsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import type {
  AuthStatusPayload,
  AuthUserProfile,
  ErpDatabase,
  RoleType,
} from './types/erp';

function getInitialRouteFromLocation(): { route: string; intendedRoute: string } {
  const path = window.location.pathname.replace(/^\/+|\/+$/g, '').trim();
  if (!path || path === 'login') {
    return { route: 'dashboard', intendedRoute: 'dashboard' };
  }
  const normalized = normalizeRoute(path);
  return { route: normalized, intendedRoute: normalized };
}

export default function App() {
  const initial = getInitialRouteFromLocation();

  const [authStatus, setAuthStatus] = useState<AuthStatusPayload | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<AuthUserProfile | null>(null);

  const [db, setDb] = useState<ErpDatabase | null>(null);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [activeRoute, setActiveRoute] = useState<string>(initial.route);
  const [intendedRoute, setIntendedRoute] = useState<string>(initial.intendedRoute);
  const [activeRole, setActiveRole] = useState<RoleType>('Admin');
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3500);
  }, []);

  const loadAuthStatus = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const status = await erpApi.authStatus();
      setAuthStatus(status);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to reach ERP authentication server.');
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      setError(null);
      const [boot, dash] = await Promise.all([erpApi.bootstrap(), erpApi.dashboard()]);
      setDb(boot);
      setDashboard(dash);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to ERP server');
    } finally {
      setLoading(false);
    }
  }, []);

  const handleNavigate = useCallback((routeId: string, replace = false) => {
    const target = normalizeRoute(routeId);
    setActiveRoute(target);
    const nextUrl = `/${target}`;
    if (window.location.pathname !== nextUrl) {
      if (replace) {
        window.history.replaceState({ routeId: target }, '', nextUrl);
      } else {
        window.history.pushState({ routeId: target }, '', nextUrl);
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await erpApi.authLogout();
    } catch {
      // ignore network error during logout
    }
    setAuthToken(null);
    setCurrentUser(null);
    setDb(null);
    setDashboard(null);
    setActiveRoute('dashboard');
    setIntendedRoute('dashboard');
    if (window.location.pathname !== '/login') {
      window.history.pushState({ routeId: 'login' }, '', '/login');
    }
    void loadAuthStatus();
  }, [loadAuthStatus]);

  useEffect(() => {
    void loadAuthStatus();
  }, [loadAuthStatus]);

  // Keep unauthenticated view URL synced to /login and support Back/Forward navigation
  useEffect(() => {
    if (!currentUser && !authLoading && authStatus) {
      if (window.location.pathname !== '/login') {
        window.history.replaceState({ routeId: 'login' }, '', '/login');
      }
      document.title = `Sign In — ${authStatus.company.shortName || 'Fortress NBFC ERP'}`;
    } else if (currentUser && db) {
      document.title = `${getRouteLabel(activeRoute)} — ${db.company.shortName || 'Fortress NBFC ERP'}`;
    }
  }, [currentUser, authLoading, authStatus, db, activeRoute]);

  useEffect(() => {
    const onPopState = () => {
      const path = window.location.pathname.replace(/^\/+|\/+$/g, '').trim();
      if (!currentUser) {
        if (path && path !== 'login') {
          setIntendedRoute(normalizeRoute(path));
        }
        return;
      }
      if (path === 'login') {
        setActiveRoute('dashboard');
        window.history.replaceState({ routeId: 'dashboard' }, '', '/dashboard');
        return;
      }
      setActiveRoute(normalizeRoute(path));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      setCurrentUser(null);
      setDb(null);
      setDashboard(null);
      if (window.location.pathname !== '/login') {
        window.history.pushState({ routeId: 'login' }, '', '/login');
      }
      notify('Session expired. Please sign in again.');
      void loadAuthStatus();
    });
    return () => setUnauthorizedHandler(null);
  }, [loadAuthStatus, notify]);

  const handleAuthenticated = useCallback(
    (token: string, user: AuthUserProfile) => {
      setAuthToken(token);
      setCurrentUser(user);
      setActiveRole(user.roleType);
      const destination = intendedRoute && intendedRoute !== 'login' ? intendedRoute : 'dashboard';
      setActiveRoute(destination);
      window.history.pushState({ routeId: destination }, '', `/${destination}`);
      notify(`Signed in as ${user.fullName} (${user.branchName})`);
      void loadData();
    },
    [intendedRoute, loadData, notify]
  );

  // Loading auth status
  if (authLoading && !authStatus) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-64 bg-slate-100 rounded animate-pulse" />
          <div className="h-10 bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (authError || !authStatus) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-lg p-6 space-y-3">
          <h1 className="text-base font-semibold text-slate-900">ERP Service Unavailable</h1>
          <p className="text-xs text-red-700">{authError || 'Unable to verify authentication status.'}</p>
          <button
            type="button"
            onClick={() => void loadAuthStatus()}
            className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  // Dedicated Separate Login Page Route (/login)
  if (!currentUser) {
    return (
      <LoginPage
        authStatus={authStatus}
        intendedRoute={intendedRoute !== 'dashboard' ? intendedRoute : undefined}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  if (loading && !db) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-lg p-6 space-y-3">
          <div className="h-5 w-48 bg-slate-200 rounded animate-pulse" />
          <div className="h-3 w-64 bg-slate-100 rounded animate-pulse" />
          <div className="grid grid-cols-3 gap-3 pt-2">
            <div className="h-16 bg-slate-100 rounded animate-pulse" />
            <div className="h-16 bg-slate-100 rounded animate-pulse" />
            <div className="h-16 bg-slate-100 rounded animate-pulse" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !db) {
    return (
      <div className="min-h-screen bg-[#F4F6F9] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-red-200 rounded-lg p-6 space-y-3">
          <h1 className="text-base font-semibold text-slate-900">ERP Workspace Error</h1>
          <p className="text-xs text-red-700">{error || 'Database failed to initialize.'}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData()}
              className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
            >
              Retry Load
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              Back to Login
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pendingCount = dashboard?.kpis.pendingApprovals || 0;

  const renderPage = () => {
    if (activeRoute === 'dashboard') {
      return (
        <DashboardPage
          db={db}
          dashboard={dashboard}
          activeRole={activeRole}
          onRoleChange={setActiveRole}
          onNavigate={handleNavigate}
          currentUser={currentUser}
        />
      );
    }
    if (activeRoute.startsWith('masters-')) {
      return <MastersPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('members-')) {
      return <MembersPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('txn-')) {
      return <TransactionsPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('col-')) {
      return <CollectorsPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('loan-')) {
      return <LoansPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('lcfg-')) {
      return <LoanConfigPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('dep-') || activeRoute.startsWith('mat-')) {
      return <DepositsMaturityPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('sb-')) {
      return <SavingsPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('vch-') || activeRoute.startsWith('acc-')) {
      return <AccountsVouchersPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    if (activeRoute.startsWith('print-') || activeRoute.startsWith('rep-')) {
      return <ReportsPrintPage subRoute={activeRoute} db={db} />;
    }
    if (activeRoute.startsWith('app-') || activeRoute.startsWith('shr-')) {
      return <AppAndSharesPage subRoute={activeRoute} db={db} onRefresh={loadData} onNotify={notify} />;
    }
    return (
      <DashboardPage
        db={db}
        dashboard={dashboard}
        activeRole={activeRole}
        onRoleChange={setActiveRole}
        onNavigate={handleNavigate}
        currentUser={currentUser}
      />
    );
  };

  return (
    <Shell
      activeRoute={activeRoute}
      onNavigate={handleNavigate}
      company={db.company}
      activeRole={activeRole}
      onRoleChange={setActiveRole}
      financeYears={db.financeYears}
      pendingCount={pendingCount}
      currentUser={currentUser}
      onLogout={() => void handleLogout()}
    >
      {toast && (
        <div className="no-print fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-lg border border-slate-700">
          {toast}
        </div>
      )}
      <div key={activeRoute}>{renderPage()}</div>
    </Shell>
  );
}
