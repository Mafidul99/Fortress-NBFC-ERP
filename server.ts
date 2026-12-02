import express from 'express';
import crypto from 'crypto';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { getDb, saveDb, makeId, createSeedDatabase } from './src/server/db.ts';
import type { AuthUserProfile, ErpDatabase, RoleType } from './src/types/erp.ts';

const PORT = Number(process.env.PORT || 3000);
const AUTH_FILE = path.resolve(process.cwd(), 'data', 'nbfc-auth.json');
const SESSION_SECRET = process.env.ERP_SESSION_SECRET || crypto.randomBytes(32).toString('hex');

interface StoredAuthRecord {
  passwordHash: string;
  claimedBy: string;
  claimedAt: string;
}

function readStoredAuth(): StoredAuthRecord | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const raw = fs.readFileSync(AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredAuthRecord;
    return parsed?.passwordHash ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredAuth(record: StoredAuthRecord): void {
  const dir = path.dirname(AUTH_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  fs.writeFileSync(AUTH_FILE, JSON.stringify(record, null, 2), 'utf8');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasswordHash(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const keyBuf = Buffer.from(keyHex, 'hex');
  const derived = crypto.scryptSync(password, salt, 64);
  if (keyBuf.length !== derived.length) return false;
  return crypto.timingSafeEqual(keyBuf, derived);
}

function verifyEnvPasscode(password: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function mapRoleType(accessType: string): RoleType {
  const lower = accessType.toLowerCase();
  if (lower.includes('branch')) return 'Branch';
  if (lower.includes('collector')) return 'Collector';
  if (lower.includes('member')) return 'Member';
  return 'Admin';
}

function signAuthToken(user: AuthUserProfile): string {
  const payload = {
    user,
    exp: Date.now() + 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyAuthToken(token: string): AuthUserProfile | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      user: AuthUserProfile;
      exp: number;
    };
    if (!parsed?.exp || parsed.exp < Date.now() || !parsed?.user?.username) {
      return null;
    }
    return parsed.user;
  } catch {
    return null;
  }
}

function resolveUserProfile(
  db: ErpDatabase,
  usernameInput: string,
  branchName?: string,
  financialYear?: string
): AuthUserProfile | null {
  const needle = usernameInput.trim().toLowerCase();
  if (!needle) return null;
  const activeFy =
    financialYear ||
    db.financeYears.find((f) => f.status === 'Active')?.financialYear ||
    '2026-2027';

  const sysUser = db.systemUsers.find(
    (u) =>
      u.status === 'Active' &&
      (u.username.toLowerCase() === needle || u.email.toLowerCase() === needle)
  );
  if (sysUser) {
    return {
      username: sysUser.username,
      fullName: sysUser.fullName,
      email: sysUser.email,
      accessType: sysUser.accessType,
      roleType: mapRoleType(sysUser.accessType),
      branchName: branchName || sysUser.branchName || db.branches[0]?.branchName || '',
      financialYear: activeFy,
    };
  }

  const appUser = db.appUsers.find(
    (u) => u.deviceStatus === 'Active' && u.username.toLowerCase() === needle
  );
  if (appUser) {
    return {
      username: appUser.username,
      fullName: appUser.fullName,
      email: `${appUser.username}@fortressfinance.in`,
      accessType: appUser.role,
      roleType: mapRoleType(appUser.role),
      branchName: branchName || appUser.branchName || db.branches[0]?.branchName || '',
      financialYear: activeFy,
    };
  }

  return null;
}

const COLLECTION_KEYS: Array<keyof ErpDatabase> = [
  'branches',
  'financeYears',
  'accessTypes',
  'systemUsers',
  'menuPermissions',
  'relations',
  'occupations',
  'codeSequences',
  'globalConfigs',
  'bankAccounts',
  'ranks',
  'rankAccounts',
  'commissions',
  'depSchemes',
  'savingPlans',
  'members',
  'memberLedgers',
  'cdTransactions',
  'collectors',
  'loans',
  'loanConfigs',
  'loanSchemes',
  'zones',
  'centers',
  'groups',
  'itemGroups',
  'purities',
  'goldRates',
  'lockers',
  'valuers',
  'vehicles',
  'dealers',
  'deposits',
  'preMaturitySettings',
  'maturityRequests',
  'savingsAccounts',
  'savingsTransactions',
  'savingsTransfers',
  'voucherMasters',
  'vouchers',
  'accountGroups',
  'ledgerMasters',
  'cheques',
  'appUsers',
  'mobileApprovals',
  'shares',
];

function isCollectionKey(name: string): name is keyof ErpDatabase {
  return COLLECTION_KEYS.includes(name as keyof ErpDatabase);
}

function nextCode(db: ErpDatabase, moduleName: string, fallbackPrefix: string): string {
  const seq = db.codeSequences.find((s) => s.moduleName === moduleName);
  if (seq) {
    seq.currentNumber += 1;
    const formatted = `${seq.prefix}${String(seq.currentNumber).padStart(seq.paddingLength, '0')}`;
    seq.sampleCode = formatted;
    return formatted;
  }
  return `${fallbackPrefix}${Math.floor(10000 + Math.random() * 89999)}`;
}

function applyVoucherToLedgers(
  db: ErpDatabase,
  debitLedgerName: string,
  creditLedgerName: string,
  amount: number
): void {
  if (!amount || amount <= 0) return;
  const drLedger = db.ledgerMasters.find((l) => l.ledgerName === debitLedgerName);
  if (drLedger) {
    drLedger.currentBalance =
      drLedger.balanceType === 'Dr'
        ? drLedger.currentBalance + amount
        : Math.max(0, drLedger.currentBalance - amount);
  }
  const crLedger = db.ledgerMasters.find((l) => l.ledgerName === creditLedgerName);
  if (crLedger) {
    crLedger.currentBalance =
      crLedger.balanceType === 'Cr'
        ? crLedger.currentBalance + amount
        : Math.max(0, crLedger.currentBalance - amount);
  }
}

function postVoucher(
  db: ErpDatabase,
  voucher: Omit<ErpDatabase['vouchers'][number], 'id'>
): ErpDatabase['vouchers'][number] {
  const entry = { id: makeId('vch'), ...voucher };
  db.vouchers.unshift(entry);
  applyVoucherToLedgers(db, entry.debitLedger, entry.creditLedger, Number(entry.amount) || 0);
  return entry;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Health (Public)
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'Fortress NBFC ERP' });
  });

  // Authentication Routes (Public)
  app.get('/api/auth/status', (_req, res) => {
    const db = getDb();
    const envPasscode = (process.env.ERP_ADMIN_PASSCODE || '').trim();
    const stored = readStoredAuth();
    res.json({
      authConfigured: Boolean(envPasscode || stored),
      envPasscodeActive: Boolean(envPasscode),
      company: {
        companyName: db.company.companyName,
        shortName: db.company.shortName,
        about: db.company.about,
        regNo: db.company.regNo,
        category: db.company.category,
        companyLogo: db.company.companyLogo,
        loginLogo: db.company.loginLogo,
      },
      branches: db.branches
        .filter((b) => b.status === 'Active')
        .map((b) => ({ id: b.id, branchCode: b.branchCode, branchName: b.branchName })),
      financeYears: db.financeYears.map((f) => ({
        id: f.id,
        financialYear: f.financialYear,
        status: f.status,
      })),
      users: [
        ...db.systemUsers
          .filter((u) => u.status === 'Active')
          .map((u) => ({
            username: u.username,
            fullName: u.fullName,
            accessType: u.accessType,
            branchName: u.branchName,
          })),
        ...db.appUsers
          .filter((u) => u.deviceStatus === 'Active' && u.role === 'Collector')
          .slice(0, 2)
          .map((u) => ({
            username: u.username,
            fullName: u.fullName,
            accessType: u.role,
            branchName: u.branchName,
          })),
      ],
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    const envPasscode = (process.env.ERP_ADMIN_PASSCODE || '').trim();
    const existing = readStoredAuth();
    if (envPasscode || existing) {
      res.status(409).json({ error: 'Workspace passcode is already configured. Please sign in.' });
      return;
    }

    const { username = 'admin.rajesh', password = '', branchName, financialYear } = req.body || {};
    if (typeof password !== 'string' || password.trim().length < 6) {
      res.status(400).json({ error: 'Passcode must be at least 6 characters.' });
      return;
    }

    const db = getDb();
    const profile = resolveUserProfile(db, String(username), branchName, financialYear);
    if (!profile) {
      res.status(404).json({ error: 'Selected user profile was not found.' });
      return;
    }

    writeStoredAuth({
      passwordHash: hashPassword(password),
      claimedBy: profile.username,
      claimedAt: new Date().toISOString(),
    });

    const token = signAuthToken(profile);
    res.status(201).json({ token, user: profile });
  });

  app.post('/api/auth/login', (req, res) => {
    const { username = '', password = '', branchName, financialYear } = req.body || {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      res.status(400).json({ error: 'Username and password are required.' });
      return;
    }

    const db = getDb();
    const profile = resolveUserProfile(db, username, branchName, financialYear);
    if (!profile) {
      res.status(401).json({ error: 'Invalid user ID or inactive account.' });
      return;
    }

    const envPasscode = (process.env.ERP_ADMIN_PASSCODE || '').trim();
    const stored = readStoredAuth();

    if (envPasscode) {
      if (!verifyEnvPasscode(password, envPasscode)) {
        res.status(401).json({ error: 'Invalid workspace passcode.' });
        return;
      }
    } else if (stored) {
      if (!verifyPasswordHash(password, stored.passwordHash)) {
        res.status(401).json({ error: 'Invalid password.' });
        return;
      }
    } else {
      res.status(403).json({ error: 'Workspace passcode is not initialized. Complete first-run setup first.' });
      return;
    }

    const token = signAuthToken(profile);
    res.json({ token, user: profile });
  });

  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const user = token ? verifyAuthToken(token) : null;
    if (!user) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    res.json({ user });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({ ok: true });
  });

  // Require valid Bearer session for all remaining /api/* endpoints
  app.use('/api', (req, res, next) => {
    if (req.path === '/health' || req.path.startsWith('/auth/')) {
      next();
      return;
    }
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const user = token ? verifyAuthToken(token) : null;
    if (!user) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    next();
  });

  // Bootstrap
  app.get('/api/bootstrap', (_req, res) => {
    const db = getDb();
    res.json(db);
  });

  // Live Computed Dashboard KPIs & Charts
  app.get('/api/dashboard', (_req, res) => {
    const db = getDb();
    const today = new Date().toISOString().slice(0, 10);

    const totalMembers = db.members.filter((m) => m.status !== 'Closed').length;
    const activeLoansList = db.loans.filter((l) => l.status === 'Active');
    const activeLoansCount = activeLoansList.length;
    const activeLoansPortfolio = activeLoansList.reduce((acc, l) => acc + l.outstandingAmount, 0);

    const collectionsToday =
      db.vouchers
        .filter((v) => v.voucherType === 'Receipt' && (v.date === today || v.date === '2026-12-01'))
        .reduce((acc, v) => acc + v.amount, 0) +
      db.memberLedgers
        .filter((l) => l.entryType === 'Loan EMI' && (l.date === today || l.date === '2026-12-01'))
        .reduce((acc, l) => acc + l.credit, 0);

    const totalDeposits = db.deposits
      .filter((d) => d.status === 'Active')
      .reduce((acc, d) => acc + d.totalDeposited, 0);
    const totalSavings = db.savingsAccounts
      .filter((s) => s.status === 'Active')
      .reduce((acc, s) => acc + s.balance, 0);

    const maturityDueCount =
      db.maturityRequests.filter((m) => m.status === 'Pending' || m.status === 'Approved').length +
      db.deposits.filter((d) => d.status === 'Active' && d.maturityDate <= '2027-01-31').length;

    const maturityDueAmount = db.deposits
      .filter((d) => d.status === 'Active' && d.maturityDate <= '2027-01-31')
      .reduce((acc, d) => acc + d.maturityAmount, 0);

    const pendingApprovals =
      db.mobileApprovals.filter((a) => a.status === 'Pending').length +
      db.loans.filter((l) => l.status === 'Pending').length +
      db.members.filter((m) => m.kycStatus === 'Uploaded' || m.kycStatus === 'Pending').length +
      db.maturityRequests.filter((m) => m.status === 'Pending').length +
      db.savingsTransfers.filter((t) => t.status === 'Pending').length;

    const collectionTrends = [
      { label: 'Jul', emi: 285000, deposit: 190000, savings: 112000 },
      { label: 'Aug', emi: 312000, deposit: 215000, savings: 128000 },
      { label: 'Sep', emi: 348000, deposit: 230000, savings: 141000 },
      { label: 'Oct', emi: 389000, deposit: 268000, savings: 155000 },
      { label: 'Nov', emi: 421000, deposit: 295000, savings: 169000 },
      {
        label: 'Dec',
        emi: 445000 + Math.round(collectionsToday),
        deposit: 310000,
        savings: 173500,
      },
    ];

    const loanDisbursement = [
      {
        category: 'Personal Loan',
        amount: db.loans
          .filter((l) => l.loanCategory === 'Personal Loan' && l.status !== 'Rejected')
          .reduce((a, b) => a + b.principalAmount, 0),
        count: db.loans.filter((l) => l.loanCategory === 'Personal Loan').length,
      },
      {
        category: 'Gold Loan',
        amount: db.loans
          .filter((l) => l.loanCategory === 'Gold Loan' && l.status !== 'Rejected')
          .reduce((a, b) => a + b.principalAmount, 0),
        count: db.loans.filter((l) => l.loanCategory === 'Gold Loan').length,
      },
      {
        category: 'Group Loan',
        amount: db.loans
          .filter((l) => l.loanCategory === 'Group Loan' && l.status !== 'Rejected')
          .reduce((a, b) => a + b.principalAmount, 0),
        count: db.loans.filter((l) => l.loanCategory === 'Group Loan').length,
      },
    ];

    const businessGrowth = [
      { month: 'Jul', aum: 1120000, deposits: 620000 },
      { month: 'Aug', aum: 1280000, deposits: 710000 },
      { month: 'Sep', aum: 1410000, deposits: 790000 },
      { month: 'Oct', aum: 1590000, deposits: 860000 },
      { month: 'Nov', aum: 1780000, deposits: 930000 },
      {
        month: 'Dec',
        aum: Math.max(1950000, activeLoansPortfolio + totalDeposits + totalSavings),
        deposits: totalDeposits + totalSavings,
      },
    ];

    res.json({
      kpis: {
        totalMembers,
        activeLoansCount,
        activeLoansPortfolio,
        collectionsToday,
        totalDeposits: totalDeposits + totalSavings,
        maturityDueCount,
        maturityDueAmount,
        pendingApprovals,
      },
      charts: {
        collectionTrends,
        loanDisbursement,
        businessGrowth,
      },
    });
  });

  // Company Profile
  app.put('/api/company', (req, res) => {
    const db = getDb();
    db.company = { ...db.company, ...req.body };
    saveDb(db);
    res.json(db.company);
  });

  // Generic Collection CRUD
  app.get('/api/collection/:name', (req, res) => {
    const { name } = req.params;
    if (!isCollectionKey(name)) {
      res.status(404).json({ error: `Unknown collection: ${name}` });
      return;
    }
    const db = getDb();
    res.json(db[name]);
  });

  app.post('/api/collection/:name', (req, res) => {
    const { name } = req.params;
    if (!isCollectionKey(name)) {
      res.status(404).json({ error: `Unknown collection: ${name}` });
      return;
    }
    const db = getDb();
    const list = db[name] as unknown as Array<Record<string, unknown>>;
    const payload = { ...req.body };
    if (!payload.id) {
      payload.id = makeId(name.slice(0, 3));
    }

    // Auto-sequence codes if omitted
    if (name === 'members' && !payload.memberCode) {
      payload.memberCode = nextCode(db, 'Member Code', 'MEM');
    } else if (name === 'collectors' && !payload.collectorCode) {
      payload.collectorCode = nextCode(db, 'Collector Code', 'COL');
    } else if (name === 'loans' && !payload.loanNo) {
      payload.loanNo = nextCode(db, 'Loan Account', 'LN');
    } else if (name === 'deposits' && !payload.accountNo) {
      payload.accountNo = nextCode(db, 'Deposit Account', 'DEP');
    } else if (name === 'savingsAccounts' && !payload.accountNo) {
      payload.accountNo = nextCode(db, 'Savings Account', 'SB');
    } else if (name === 'vouchers') {
      const amt = Number(payload.amount || 0);
      if (amt <= 0) {
        res.status(400).json({ error: 'Voucher amount must be greater than zero' });
        return;
      }
      if (!payload.voucherNo) {
        payload.voucherNo = nextCode(db, 'Voucher No', 'VCH');
      }
      applyVoucherToLedgers(
        db,
        String(payload.debitLedger || ''),
        String(payload.creditLedger || ''),
        amt
      );
    }

    list.unshift(payload);
    saveDb(db);
    res.status(201).json(payload);
  });

  app.put('/api/collection/:name/:id', (req, res) => {
    const { name, id } = req.params;
    if (!isCollectionKey(name)) {
      res.status(404).json({ error: `Unknown collection: ${name}` });
      return;
    }
    const db = getDb();
    const list = db[name] as unknown as Array<Record<string, unknown>>;
    const idx = list.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }
    list[idx] = { ...list[idx], ...req.body, id };
    saveDb(db);
    res.json(list[idx]);
  });

  app.delete('/api/collection/:name/:id', (req, res) => {
    const { name, id } = req.params;
    if (!isCollectionKey(name)) {
      res.status(404).json({ error: `Unknown collection: ${name}` });
      return;
    }
    const db = getDb();
    const list = db[name] as unknown as Array<Record<string, unknown>>;
    const idx = list.findIndex((item) => item.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Record not found' });
      return;
    }
    const [removed] = list.splice(idx, 1);
    saveDb(db);
    res.json({ deleted: removed });
  });

  // Member CIBIL Check
  app.post('/api/members/:id/cibil', (req, res) => {
    const db = getDb();
    const member = db.members.find((m) => m.id === req.params.id);
    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }
    const seed = member.memberCode
      .split('')
      .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
    const score = 650 + (seed % 185);
    const band =
      score >= 750
        ? 'Prime Tier — Eligible for expedited sanction & base ROI'
        : score >= 700
          ? 'Standard Tier — Approved subject to income/gold collateral check'
          : 'Sub-Prime Watch — Co-applicant or gold collateral mandatory';
    member.cibilScore = score;
    member.cibilCheckedAt = new Date().toISOString().slice(0, 10);
    member.cibilRemarks = band;
    saveDb(db);
    res.json(member);
  });

  // Member Ledger Entry (updates CD / Ledger atomically)
  app.post('/api/transactions/member-ledger', (req, res) => {
    const db = getDb();
    const { memberId, entryType, particulars, debit = 0, credit = 0, date } = req.body;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }
    const dAmt = Number(debit) || 0;
    const cAmt = Number(credit) || 0;
    member.cdBalance = Math.max(0, member.cdBalance + cAmt - dAmt);
    const voucherNo = nextCode(db, 'Voucher No', 'VCH');
    const entry = {
      id: makeId('ml'),
      date: date || new Date().toISOString().slice(0, 10),
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      branchName: member.branchName,
      entryType: entryType || 'Ledger Entry',
      particulars: particulars || 'Manual Ledger Posting',
      debit: dAmt,
      credit: cAmt,
      balance: member.cdBalance,
      voucherNo,
    };
    db.memberLedgers.unshift(entry);
    saveDb(db);
    res.status(201).json(entry);
  });

  // CD Interest Generation Batch
  app.post('/api/cd/generate-interest', (req, res) => {
    const db = getDb();
    const rate = Number(req.body.ratePercent || 6.5);
    const today = new Date().toISOString().slice(0, 10);
    const created: Array<unknown> = [];

    for (const member of db.members) {
      if (member.status === 'Active' && member.cdBalance > 0) {
        const interest = Math.round((member.cdBalance * (rate / 100)) / 4);
        if (interest > 0) {
          member.cdBalance += interest;
          const cdTxn = {
            id: makeId('cd'),
            date: today,
            memberId: member.id,
            memberCode: member.memberCode,
            memberName: member.fullName,
            type: 'Interest Credit' as const,
            amount: interest,
            ratePercent: rate,
            balanceAfter: member.cdBalance,
            remarks: `Quarterly CD Interest Batch @ ${rate}%`,
          };
          db.cdTransactions.unshift(cdTxn);
          db.memberLedgers.unshift({
            id: makeId('ml'),
            date: today,
            memberId: member.id,
            memberCode: member.memberCode,
            memberName: member.fullName,
            branchName: member.branchName,
            entryType: 'CD Interest',
            particulars: `CD Interest @ ${rate}% p.a.`,
            debit: 0,
            credit: interest,
            balance: member.cdBalance,
            voucherNo: nextCode(db, 'Voucher No', 'VCH'),
          });
          created.push(cdTxn);
        }
      }
    }
    saveDb(db);
    res.json({ generatedCount: created.length, transactions: created });
  });

  // CD Withdrawal
  app.post('/api/cd/withdraw', (req, res) => {
    const db = getDb();
    const { memberId, amount, remarks } = req.body;
    const amt = Number(amount) || 0;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }
    if (amt <= 0 || amt > member.cdBalance) {
      res.status(400).json({ error: 'Invalid withdrawal amount or insufficient CD balance' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    member.cdBalance -= amt;
    const cdTxn = {
      id: makeId('cd'),
      date: today,
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      type: 'Withdrawal' as const,
      amount: amt,
      ratePercent: 0,
      balanceAfter: member.cdBalance,
      remarks: remarks || 'Compulsory Deposit Withdrawal',
    };
    db.cdTransactions.unshift(cdTxn);
    db.memberLedgers.unshift({
      id: makeId('ml'),
      date: today,
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      branchName: member.branchName,
      entryType: 'CD Withdrawal',
      particulars: remarks || 'CD Withdrawal payout',
      debit: amt,
      credit: 0,
      balance: member.cdBalance,
      voucherNo: nextCode(db, 'Voucher No', 'VCH'),
    });
    saveDb(db);
    res.status(201).json(cdTxn);
  });

  // Loan Lifecycle Actions
  app.post('/api/loans/:id/approve', (req, res) => {
    const db = getDb();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan) {
      res.status(404).json({ error: 'Loan not found' });
      return;
    }
    const { decision } = req.body;
    loan.status = decision === 'Reject' ? 'Rejected' : 'Approved';
    saveDb(db);
    res.json(loan);
  });

  app.post('/api/loans/:id/disburse', (req, res) => {
    const db = getDb();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan) {
      res.status(404).json({ error: 'Loan not found' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    loan.status = 'Active';
    loan.disburseDate = today;

    if (loan.lockerNo) {
      const locker = db.lockers.find((lk) => lk.lockerNo === loan.lockerNo);
      if (locker) {
        locker.occupiedPackets = Math.min(locker.capacityPackets, locker.occupiedPackets + 1);
        if (locker.occupiedPackets >= locker.capacityPackets) locker.status = 'Full';
      }
    }

    postVoucher(db, {
      voucherNo: nextCode(db, 'Voucher No', 'PMT'),
      date: today,
      voucherType: 'Payment',
      branchName: loan.branchName,
      debitLedger: 'Retail & Gold Loan Principal',
      creditLedger: 'HDFC Current Account',
      amount: loan.principalAmount,
      paymentMode: 'Bank',
      narration: `Loan Disbursement ${loan.loanNo} to ${loan.memberName}`,
      status: 'Approved',
    });
    saveDb(db);
    res.json(loan);
  });

  app.post('/api/loans/:id/collect-emi', (req, res) => {
    const db = getDb();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan) {
      res.status(404).json({ error: 'Loan not found' });
      return;
    }
    const payAmt = Number(req.body.amount ?? loan.emiAmount);
    if (!payAmt || payAmt <= 0) {
      res.status(400).json({ error: 'EMI collection amount must be greater than zero' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    loan.paidEmis += 1;
    loan.outstandingAmount = Math.max(0, loan.outstandingAmount - payAmt);
    loan.overdueDays = 0;
    if (loan.outstandingAmount === 0) {
      loan.status = 'Closed';
    }
    const voucherNo = nextCode(db, 'Voucher No', 'RCT');
    postVoucher(db, {
      voucherNo,
      date: today,
      voucherType: 'Receipt',
      branchName: loan.branchName,
      debitLedger: 'Cash in Hand - Head Office',
      creditLedger: 'Retail & Gold Loan Principal',
      amount: payAmt,
      paymentMode: req.body.mode || 'Cash',
      narration: `EMI #${loan.paidEmis} collected for ${loan.loanNo} (${loan.memberName})`,
      status: 'Approved',
    });
    db.memberLedgers.unshift({
      id: makeId('ml'),
      date: today,
      memberId: loan.memberId,
      memberCode: loan.memberCode,
      memberName: loan.memberName,
      branchName: loan.branchName,
      entryType: 'Loan EMI',
      particulars: `EMI #${loan.paidEmis} for ${loan.loanNo}`,
      debit: 0,
      credit: payAmt,
      balance: loan.outstandingAmount,
      voucherNo,
    });
    saveDb(db);
    res.json(loan);
  });

  app.post('/api/loans/:id/settle', (req, res) => {
    const db = getDb();
    const loan = db.loans.find((l) => l.id === req.params.id);
    if (!loan) {
      res.status(404).json({ error: 'Loan not found' });
      return;
    }
    const waiver = Math.max(0, Number(req.body.waiverAmount || 0));
    const settledAmt = Math.max(0, loan.outstandingAmount - waiver);
    const today = new Date().toISOString().slice(0, 10);
    loan.outstandingAmount = 0;
    loan.overdueDays = 0;
    loan.status = 'Closed';

    if (loan.lockerNo) {
      const locker = db.lockers.find((lk) => lk.lockerNo === loan.lockerNo);
      if (locker && locker.occupiedPackets > 0) {
        locker.occupiedPackets -= 1;
        locker.status = 'Available';
      }
    }

    const voucherNo = nextCode(db, 'Voucher No', 'RCT');
    postVoucher(db, {
      voucherNo,
      date: today,
      voucherType: 'Receipt',
      branchName: loan.branchName,
      debitLedger: 'HDFC Current Account',
      creditLedger: 'Retail & Gold Loan Principal',
      amount: settledAmt,
      paymentMode: 'Bank',
      narration: `Full Foreclosure & Settlement for ${loan.loanNo} (Waiver: ₹${waiver})`,
      status: 'Approved',
    });
    saveDb(db);
    res.json(loan);
  });

  // Group EMI Batch Payment
  app.post('/api/loans/group-emi', (req, res) => {
    const db = getDb();
    const { loanIds } = req.body as { loanIds: string[] };
    const today = new Date().toISOString().slice(0, 10);
    let totalCollected = 0;
    let count = 0;
    for (const id of loanIds || []) {
      const loan = db.loans.find((l) => l.id === id && l.status === 'Active');
      if (loan) {
        const payAmt = Math.min(loan.emiAmount, loan.outstandingAmount);
        loan.paidEmis += 1;
        loan.outstandingAmount = Math.max(0, loan.outstandingAmount - payAmt);
        loan.overdueDays = 0;
        if (loan.outstandingAmount === 0) loan.status = 'Closed';
        totalCollected += payAmt;
        count += 1;
        db.memberLedgers.unshift({
          id: makeId('ml'),
          date: today,
          memberId: loan.memberId,
          memberCode: loan.memberCode,
          memberName: loan.memberName,
          branchName: loan.branchName,
          entryType: 'Loan EMI',
          particulars: `Group EMI #${loan.paidEmis} for ${loan.loanNo}`,
          debit: 0,
          credit: payAmt,
          balance: loan.outstandingAmount,
          voucherNo: nextCode(db, 'Voucher No', 'RCT'),
        });
      }
    }
    if (totalCollected > 0) {
      postVoucher(db, {
        voucherNo: nextCode(db, 'Voucher No', 'RCT'),
        date: today,
        voucherType: 'Receipt',
        branchName: 'Mumbai Corporate HQ',
        debitLedger: 'Cash in Hand - Head Office',
        creditLedger: 'Retail & Gold Loan Principal',
        amount: totalCollected,
        paymentMode: 'Cash',
        narration: `Group Center EMI Batch (${count} accounts)`,
        status: 'Approved',
      });
    }
    saveDb(db);
    res.json({ count, totalCollected });
  });

  // Maturity Approval & Payment
  app.post('/api/maturity/:id/decide', (req, res) => {
    const db = getDb();
    const m = db.maturityRequests.find((item) => item.id === req.params.id);
    if (!m) {
      res.status(404).json({ error: 'Maturity request not found' });
      return;
    }
    const { action, paymentMode } = req.body;
    const today = new Date().toISOString().slice(0, 10);
    if (action === 'Approve') {
      m.status = 'Approved';
    } else if (action === 'Reject') {
      m.status = 'Rejected';
    } else if (action === 'Pay') {
      m.status = 'Paid';
      m.paymentMode = paymentMode || 'Bank Transfer';
      m.paymentDate = today;
      const dep = db.deposits.find((d) => d.id === m.depositId || d.accountNo === m.accountNo);
      if (dep) {
        dep.status = m.requestType === 'Pre-Maturity' ? 'Pre-Matured' : 'Matured';
      }
      postVoucher(db, {
        voucherNo: nextCode(db, 'Voucher No', 'PMT'),
        date: today,
        voucherType: 'Payment',
        branchName: m.branchName,
        debitLedger: 'Member Fixed & RD Deposits',
        creditLedger: 'HDFC Current Account',
        amount: m.netPayable,
        paymentMode: 'Bank',
        narration: `Maturity Payout ${m.requestNo} for ${m.accountNo} (${m.memberName})`,
        status: 'Approved',
      });
    }
    saveDb(db);
    res.json(m);
  });

  // Savings Account Transaction
  app.post('/api/savings/transaction', (req, res) => {
    const db = getDb();
    const { accountId, type, amount, mode, remarks } = req.body;
    const amt = Number(amount) || 0;
    if (amt <= 0) {
      res.status(400).json({ error: 'Transaction amount must be greater than zero' });
      return;
    }
    const acct = db.savingsAccounts.find((a) => a.id === accountId);
    if (!acct) {
      res.status(404).json({ error: 'Savings account not found' });
      return;
    }
    if (acct.status !== 'Active') {
      res.status(400).json({ error: 'Account is not active' });
      return;
    }
    if (type === 'Withdrawal' && amt > acct.balance) {
      res.status(400).json({ error: 'Insufficient savings balance' });
      return;
    }
    acct.balance = type === 'Withdrawal' ? acct.balance - amt : acct.balance + amt;
    const today = new Date().toISOString().slice(0, 10);
    const txn = {
      id: makeId('sbt'),
      date: today,
      accountId: acct.id,
      accountNo: acct.accountNo,
      memberName: acct.memberName,
      type: type as 'Deposit' | 'Withdrawal',
      amount: amt,
      balanceAfter: acct.balance,
      mode: mode || 'Cash',
      remarks: remarks || `${type} via Branch Desk`,
    };
    db.savingsTransactions.unshift(txn);
    postVoucher(db, {
      voucherNo: nextCode(db, 'Voucher No', type === 'Deposit' ? 'RCT' : 'PMT'),
      date: today,
      voucherType: type === 'Deposit' ? 'Receipt' : 'Payment',
      branchName: acct.branchName,
      debitLedger: type === 'Deposit' ? 'Cash in Hand - Head Office' : 'Member Savings Balances',
      creditLedger: type === 'Deposit' ? 'Member Savings Balances' : 'Cash in Hand - Head Office',
      amount: amt,
      paymentMode: mode === 'NEFT/IMPS' ? 'Bank' : 'Cash',
      narration: `Savings ${type} on ${acct.accountNo} (${acct.memberName})`,
      status: 'Approved',
    });
    saveDb(db);
    res.status(201).json(txn);
  });

  // Savings A/C to A/C Transfer Approval
  app.post('/api/savings/transfer/:id/decide', (req, res) => {
    const db = getDb();
    const trf = db.savingsTransfers.find((t) => t.id === req.params.id);
    if (!trf) {
      res.status(404).json({ error: 'Transfer requisition not found' });
      return;
    }
    if (req.body.decision === 'Reject') {
      trf.status = 'Rejected';
      saveDb(db);
      res.json(trf);
      return;
    }
    const fromAcct = db.savingsAccounts.find((a) => a.accountNo === trf.fromAccountNo);
    const toAcct = db.savingsAccounts.find((a) => a.accountNo === trf.toAccountNo);
    if (!fromAcct || !toAcct) {
      res.status(404).json({ error: 'Source or destination account not found' });
      return;
    }
    if (fromAcct.balance < trf.amount) {
      res.status(400).json({ error: 'Insufficient balance in source account' });
      return;
    }
    const today = new Date().toISOString().slice(0, 10);
    fromAcct.balance -= trf.amount;
    toAcct.balance += trf.amount;
    trf.status = 'Approved';
    db.savingsTransactions.unshift(
      {
        id: makeId('sbt'),
        date: today,
        accountId: fromAcct.id,
        accountNo: fromAcct.accountNo,
        memberName: fromAcct.memberName,
        type: 'Transfer Out',
        amount: trf.amount,
        balanceAfter: fromAcct.balance,
        mode: 'Internal',
        remarks: `Transfer to ${toAcct.accountNo} (${trf.requisitionNo})`,
      },
      {
        id: makeId('sbt'),
        date: today,
        accountId: toAcct.id,
        accountNo: toAcct.accountNo,
        memberName: toAcct.memberName,
        type: 'Transfer In',
        amount: trf.amount,
        balanceAfter: toAcct.balance,
        mode: 'Internal',
        remarks: `Transfer from ${fromAcct.accountNo} (${trf.requisitionNo})`,
      }
    );
    saveDb(db);
    res.json(trf);
  });

  // Mobile App Approval Decision (mutates real ERP entities!)
  app.post('/api/mobile-approvals/:id/decide', (req, res) => {
    const db = getDb();
    const item = db.mobileApprovals.find((m) => m.id === req.params.id);
    if (!item) {
      res.status(404).json({ error: 'Approval request not found' });
      return;
    }
    const { decision } = req.body;
    item.status = decision === 'Reject' ? 'Rejected' : 'Approved';
    const today = new Date().toISOString().slice(0, 10);

    if (item.status === 'Approved') {
      if (item.category === 'Member Joining') {
        const branch = db.branches.find((b) => b.branchName === item.branchName) || db.branches[0];
        db.members.unshift({
          id: makeId('mem'),
          memberCode: nextCode(db, 'Member Code', 'MEM'),
          fullName: item.memberName,
          guardianName: 'Verified via Mobile KYC',
          dob: '1992-01-15',
          gender: 'Male',
          mobile: '9820012345',
          email: `${item.memberName.toLowerCase().replace(/\s+/g, '.')}@example.in`,
          address: branch.branchAddress,
          city: branch.city,
          state: branch.state,
          branchId: branch.id,
          branchName: branch.branchName,
          collectorId: 'col-1',
          collectorName: item.submittedBy,
          occupation: 'Self-Employed Artisan / Tailor',
          nomineeName: 'Family Nominee',
          nomineeRelation: 'Spouse',
          joiningDate: today,
          kycStatus: 'Approved',
          aadhaarNo: 'XXXX-XXXX-8291',
          panNo: 'MOBPK8291A',
          photoUrl: '/src/assets/images/avatar_admin_executive_1796121738581.jpg',
          cibilScore: null,
          cibilCheckedAt: null,
          cibilRemarks: null,
          cdBalance: item.amount,
          shareCount: 10,
          status: 'Active',
        });
      } else if (item.category === 'Collector Joining') {
        const branch = db.branches.find((b) => b.branchName === item.branchName) || db.branches[0];
        db.collectors.unshift({
          id: makeId('col'),
          collectorCode: nextCode(db, 'Collector Code', 'COL'),
          fullName: item.memberName,
          mobile: '9823009911',
          email: `${item.memberName.toLowerCase().replace(/\s+/g, '.')}@fortressfinance.in`,
          branchId: branch.id,
          branchName: branch.branchName,
          rankLevel: 1,
          rankName: 'Field Advisor',
          sponsorId: 'col-2',
          sponsorName: item.submittedBy,
          joiningDate: today,
          totalBusiness: 0,
          selfCollection: 0,
          photoUrl: '/src/assets/images/avatar_field_collector_1796121739023.jpg',
          status: 'Active',
        });
      } else if (item.amount > 0) {
        postVoucher(db, {
          voucherNo: nextCode(db, 'Voucher No', 'RCT'),
          date: today,
          voucherType: 'Receipt',
          branchName: item.branchName,
          debitLedger: 'Cash in Hand - Head Office',
          creditLedger: 'Loan Interest Earned',
          amount: item.amount,
          paymentMode: 'Cash',
          narration: `Mobile App Approved (${item.requestCode}): ${item.details}`,
          status: 'Approved',
        });
      }
    }
    saveDb(db);
    res.json(item);
  });

  // Share Allotment & Distinctive No Generation
  app.post('/api/shares/allot', (req, res) => {
    const db = getDb();
    const { memberId, numShares, faceValuePerShare = 100 } = req.body;
    const count = Number(numShares) || 0;
    const face = Number(faceValuePerShare) || 100;
    const member = db.members.find((m) => m.id === memberId);
    if (!member) {
      res.status(404).json({ error: 'Member not found' });
      return;
    }
    if (count <= 0) {
      res.status(400).json({ error: 'Number of shares must be positive' });
      return;
    }
    const from = db.nextDistinctiveNo;
    const to = from + count - 1;
    db.nextDistinctiveNo = to + 1;
    member.shareCount += count;

    const certIndex = db.shares.length + 1;
    const allotment = {
      id: makeId('shr'),
      folioNo: `FOL-${String(certIndex).padStart(3, '0')}`,
      certificateNo: `SC-2026-${String(certIndex).padStart(4, '0')}`,
      memberId: member.id,
      memberCode: member.memberCode,
      memberName: member.fullName,
      allotmentDate: new Date().toISOString().slice(0, 10),
      numShares: count,
      faceValuePerShare: face,
      totalValue: count * face,
      distinctiveFrom: from,
      distinctiveTo: to,
      status: 'Active' as const,
    };
    db.shares.unshift(allotment);
    saveDb(db);
    res.status(201).json(allotment);
  });

  // Reset Demo Data
  app.post('/api/reset-demo', (_req, res) => {
    const fresh = createSeedDatabase();
    saveDb(fresh);
    res.json(fresh);
  });

  // Vite Middleware in Dev / Static in Prod
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Fortress NBFC ERP running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
