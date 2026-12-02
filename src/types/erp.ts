export type RoleType = 'Admin' | 'Branch' | 'Collector' | 'Member';

export interface AuthUserProfile {
  username: string;
  fullName: string;
  email: string;
  accessType: string;
  roleType: RoleType;
  branchName: string;
  financialYear: string;
}

export interface AuthStatusPayload {
  authConfigured: boolean;
  envPasscodeActive: boolean;
  company: Pick<
    CompanyProfile,
    'companyName' | 'shortName' | 'about' | 'regNo' | 'category' | 'companyLogo' | 'loginLogo'
  >;
  branches: Array<{ id: string; branchCode: string; branchName: string }>;
  financeYears: Array<{ id: string; financialYear: string; status: string }>;
  users: Array<{ username: string; fullName: string; accessType: string; branchName: string }>;
}

export interface CompanyProfile {
  companyName: string;
  shortName: string;
  about: string;
  regNo: string;
  pan: string;
  tan: string;
  gstin: string;
  category: string;
  companyClass: string;
  authCapital: number;
  paidUpCapital: number;
  stateOfRegn: string;
  dateOfIncorporation: string;
  address: string;
  email: string;
  phoneNo: string;
  landLine: string;
  companyLogo: string;
  signatory: string;
  loginLogo: string;
}

export interface Branch {
  id: string;
  branchCode: string;
  branchName: string;
  openingDate: string;
  branchAddress: string;
  managerName: string;
  prefix: string;
  mobileNumber: string;
  city: string;
  state: string;
  status: 'Active' | 'Inactive';
}

export interface FinanceYear {
  id: string;
  financialYear: string;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Closed' | 'Upcoming';
}

export interface AccessType {
  id: string;
  userType: string;
  designation: string;
  backDate: boolean;
  extension: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  maxRank: number;
  allPlan: boolean;
  reprint: boolean;
  allBranchReport: boolean;
}

export interface SystemUser {
  id: string;
  username: string;
  fullName: string;
  email: string;
  mobile: string;
  accessType: string;
  branchName: string;
  status: 'Active' | 'Inactive';
}

export interface RelationMaster {
  id: string;
  code: string;
  relationName: string;
  status: 'Active' | 'Inactive';
}

export interface BankAccountMaster {
  id: string;
  bankName: string;
  branchName: string;
  accountNo: string;
  ifscCode: string;
  accountType: 'Current' | 'Savings' | 'OD/CC';
  openingBalance: number;
  status: 'Active' | 'Inactive';
}

export interface MenuPermission {
  id: string;
  accessTypeId: string;
  userType: string;
  moduleName: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canPrint: boolean;
}

export interface Occupation {
  id: string;
  code: string;
  name: string;
  riskCategory: 'Low' | 'Medium' | 'High';
  status: 'Active' | 'Inactive';
}

export interface CodeSequence {
  id: string;
  moduleName: string;
  prefix: string;
  currentNumber: number;
  paddingLength: number;
  sampleCode: string;
}

export interface GlobalConfig {
  id: string;
  configKey: string;
  configValue: string;
  category: string;
  description: string;
}

export interface RankMaster {
  id: string;
  rankLevel: number;
  rankName: string;
  targetBusiness: number;
  promotionCriteria: string;
  directPercent: number;
  teamPercent: number;
}

export interface RankAccountMaster {
  id: string;
  rankCode: string;
  rankName: string;
  accountHead: string;
  ledgerCode: string;
  status: 'Active' | 'Inactive';
}

export type DepositPlanType = 'FD' | 'RD' | 'DRD' | 'DD' | 'MIS';
export type DepositFrequency = 'Daily' | 'Weekly' | 'Monthly';

export interface CommissionMaster {
  id: string;
  planType: DepositPlanType | 'Loan';
  rankName: string;
  termMonths: number;
  commissionPercent: number;
  renewalPercent: number;
}

export interface DepSchemeMaster {
  id: string;
  schemeCode: string;
  schemeName: string;
  type: DepositPlanType;
  frequency: DepositFrequency;
  payoutMode?: 'Cumulative' | 'Monthly Payout';
  minAmount: number;
  maxAmount?: number;
  tenureMonths: number;
  roiPercent: number;
  seniorBonusPercent: number;
  lockInMonths: number;
  graceDays?: number;
  lateFeePercent?: number;
  status: 'Active' | 'Inactive';
}

export interface SavingPlanMaster {
  id: string;
  planCode: string;
  planName: string;
  minBalance: number;
  interestRatePercent: number;
  dailyWithdrawalLimit: number;
  smsCharge: number;
  status: 'Active' | 'Inactive';
}

export interface Member {
  id: string;
  memberCode: string;
  fullName: string;
  guardianName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  mobile: string;
  email: string;
  address: string;
  city: string;
  state: string;
  branchId: string;
  branchName: string;
  collectorId: string;
  collectorName: string;
  occupation: string;
  nomineeName: string;
  nomineeRelation: string;
  joiningDate: string;
  kycStatus: 'Pending' | 'Uploaded' | 'Approved' | 'Rejected';
  aadhaarNo: string;
  panNo: string;
  photoUrl: string;
  cibilScore: number | null;
  cibilCheckedAt: string | null;
  cibilRemarks: string | null;
  cdBalance: number;
  shareCount: number;
  status: 'Active' | 'Blocked' | 'Closed';
  blockReason?: string;
}

export interface MemberLedgerEntry {
  id: string;
  date: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  branchName: string;
  entryType: 'Free Entry' | 'Ledger Entry' | 'Loan EMI' | 'CD Interest' | 'CD Withdrawal' | 'Share Allotment';
  particulars: string;
  debit: number;
  credit: number;
  balance: number;
  voucherNo: string;
}

export interface CdTransaction {
  id: string;
  date: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  type: 'Interest Credit' | 'Withdrawal' | 'Deposit';
  amount: number;
  ratePercent: number;
  balanceAfter: number;
  remarks: string;
}

export interface Collector {
  id: string;
  collectorCode: string;
  fullName: string;
  mobile: string;
  email: string;
  branchId: string;
  branchName: string;
  rankLevel: number;
  rankName: string;
  sponsorId: string | null;
  sponsorName: string | null;
  joiningDate: string;
  totalBusiness: number;
  selfCollection: number;
  photoUrl: string;
  status: 'Active' | 'Blocked';
}

export interface Loan {
  id: string;
  loanNo: string;
  loanCategory: 'Personal Loan' | 'Gold Loan' | 'Group Loan';
  memberId: string;
  memberCode: string;
  memberName: string;
  branchId: string;
  branchName: string;
  collectorId: string;
  collectorName: string;
  schemeName: string;
  applyDate: string;
  disburseDate: string | null;
  principalAmount: number;
  interestRate: number;
  rateType: 'Flat' | 'Reducing';
  tenureMonths: number;
  emiAmount: number;
  paidEmis: number;
  totalPayable: number;
  outstandingAmount: number;
  nextDueDate: string;
  overdueDays: number;
  status: 'Pending' | 'Approved' | 'Active' | 'Closed' | 'Rejected';
  // Gold loan fields
  itemGroup?: string;
  purity?: string;
  grossWeightGrams?: number;
  netWeightGrams?: number;
  goldValuation?: number;
  lockerNo?: string;
  valuerName?: string;
  // Group loan fields
  centerName?: string;
  groupName?: string;
}

export interface LoanConfig {
  id: string;
  loanType: string;
  processingFeePercent: number;
  insurancePercent: number;
  penalInterestPercent: number;
  foreclosureChargePercent: number;
  graceDays: number;
}

export interface LoanScheme {
  id: string;
  schemeCode: string;
  schemeName: string;
  category: 'Personal Loan' | 'Gold Loan' | 'Group Loan' | 'Vehicle Loan';
  minAmount: number;
  maxAmount: number;
  roiPercent: number;
  rateType: 'Flat' | 'Reducing';
  maxTenureMonths: number;
  frequency: 'Monthly' | 'Weekly' | 'Daily';
  status: 'Active' | 'Inactive';
}

export interface ZoneSurvey {
  id: string;
  zoneCode: string;
  zoneName: string;
  branchName: string;
  areaCoverage: string;
  householdsSurveyed: number;
  riskRating: 'Low' | 'Moderate' | 'High';
}

export interface CenterMaster {
  id: string;
  centerCode: string;
  centerName: string;
  zoneName: string;
  branchName: string;
  meetingDay: string;
  meetingTime: string;
  leaderName: string;
}

export interface GroupMaster {
  id: string;
  groupCode: string;
  groupName: string;
  centerName: string;
  maxMembers: number;
  activeMembers: number;
  formationDate: string;
}

export interface ItemGroupMaster {
  id: string;
  code: string;
  name: string;
  metalType: 'Gold' | 'Silver';
  status: 'Active' | 'Inactive';
}

export interface PurityMaster {
  id: string;
  code: string;
  purityName: string;
  finenessPercent: number;
  maxLtvPercent: number;
}

export interface GoldRateMaster {
  id: string;
  effectiveDate: string;
  purityName: string;
  ratePerGram: number;
  updatedBy: string;
}

export interface LockerMaster {
  id: string;
  lockerNo: string;
  branchName: string;
  capacityPackets: number;
  occupiedPackets: number;
  status: 'Available' | 'Full' | 'Maintenance';
}

export interface ValuerMaster {
  id: string;
  valuerCode: string;
  name: string;
  licenseNo: string;
  mobile: string;
  branchName: string;
  status: 'Active' | 'Inactive';
}

export interface VehicleMaster {
  id: string;
  code: string;
  make: string;
  model: string;
  category: 'Two Wheeler' | 'Commercial' | 'Passenger';
  maxLtvPercent: number;
}

export interface DealerMaster {
  id: string;
  dealerCode: string;
  dealerName: string;
  gstin: string;
  mobile: string;
  city: string;
  commissionPercent: number;
}

export interface DepositAccount {
  id: string;
  accountNo: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  branchName: string;
  collectorName: string;
  schemeName: string;
  depositType: DepositPlanType;
  frequency: DepositFrequency;
  openDate: string;
  maturityDate: string;
  installmentAmount: number;
  totalInstallments?: number;
  totalDeposited: number;
  roiPercent: number;
  tenureMonths: number;
  maturityAmount: number;
  monthlyPayout?: number;
  status: 'Active' | 'Matured' | 'Pre-Matured' | 'Closed';
}

export interface PreMaturitySetting {
  id: string;
  depositType: DepositPlanType;
  minLockInMonths: number;
  penaltyPercent: number;
  revisedRoiPercent: number;
  autoDeductCharges: number;
}

export interface MaturityRequest {
  id: string;
  requestNo: string;
  depositId: string;
  accountNo: string;
  memberName: string;
  branchName: string;
  depositType: DepositPlanType;
  requestType: 'Regular Maturity' | 'Pre-Maturity';
  requestDate: string;
  principalDeposited: number;
  interestPayable: number;
  penaltyDeducted: number;
  netPayable: number;
  status: 'Pending' | 'Approved' | 'Paid' | 'Rejected';
  paymentMode?: 'Bank Transfer' | 'Cheque' | 'Cash';
  paymentDate?: string;
}

export interface SavingsAccount {
  id: string;
  accountNo: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  branchName: string;
  planName: string;
  openDate: string;
  balance: number;
  interestRate: number;
  status: 'Active' | 'Frozen' | 'Closed';
}

export interface SavingsTransaction {
  id: string;
  date: string;
  accountId: string;
  accountNo: string;
  memberName: string;
  type: 'Deposit' | 'Withdrawal' | 'Transfer In' | 'Transfer Out' | 'Interest';
  amount: number;
  balanceAfter: number;
  mode: 'Cash' | 'NEFT/IMPS' | 'Cheque' | 'Internal';
  remarks: string;
}

export interface SavingsTransfer {
  id: string;
  requisitionNo: string;
  date: string;
  fromAccountNo: string;
  fromMemberName: string;
  toAccountNo: string;
  toMemberName: string;
  amount: number;
  remarks: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface VoucherMaster {
  id: string;
  voucherType: 'Payment' | 'Receipt' | 'Journal' | 'Contra';
  prefix: string;
  startingNo: number;
  autoNumbering: boolean;
  approvalRequired: boolean;
}

export interface VoucherEntry {
  id: string;
  voucherNo: string;
  date: string;
  voucherType: 'Payment' | 'Receipt' | 'Journal' | 'Contra';
  branchName: string;
  debitLedger: string;
  creditLedger: string;
  amount: number;
  paymentMode: 'Cash' | 'Bank' | 'Cheque' | 'Adjustment';
  narration: string;
  status: 'Approved' | 'Pending';
}

export interface AccountGroup {
  id: string;
  groupCode: string;
  groupName: string;
  nature: 'Assets' | 'Liabilities' | 'Income' | 'Expenses';
  parentGroup: string;
}

export interface LedgerMaster {
  id: string;
  ledgerCode: string;
  ledgerName: string;
  groupName: string;
  nature: 'Assets' | 'Liabilities' | 'Income' | 'Expenses';
  openingBalance: number;
  currentBalance: number;
  balanceType: 'Dr' | 'Cr';
}

export interface ChequeRecord {
  id: string;
  chequeNo: string;
  chequeDate: string;
  bankName: string;
  partyName: string;
  voucherNo: string;
  type: 'Received' | 'Issued';
  amount: number;
  status: 'Pending' | 'Cleared' | 'Bounced';
  clearedDate?: string;
}

export interface AppUser {
  id: string;
  username: string;
  fullName: string;
  role: 'Collector' | 'Member' | 'Branch Manager';
  linkedCode: string;
  mobile: string;
  branchName: string;
  deviceStatus: 'Active' | 'Pending' | 'Suspended';
  lastSync: string;
}

export interface MobileApproval {
  id: string;
  requestCode: string;
  category:
    | 'Member Joining'
    | 'Collector Joining'
    | 'Deposit'
    | 'Renewal'
    | 'Loan EMI Collection'
    | 'Loan Non-EMI Collection'
    | 'Savings Account';
  submittedBy: string;
  collectorCode: string;
  branchName: string;
  memberName: string;
  amount: number;
  submittedAt: string;
  details: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface ShareAllotment {
  id: string;
  folioNo: string;
  certificateNo: string;
  memberId: string;
  memberCode: string;
  memberName: string;
  allotmentDate: string;
  numShares: number;
  faceValuePerShare: number;
  totalValue: number;
  distinctiveFrom: number;
  distinctiveTo: number;
  status: 'Active' | 'Transferred' | 'Surrendered';
}

export interface ErpDatabase {
  company: CompanyProfile;
  branches: Branch[];
  financeYears: FinanceYear[];
  accessTypes: AccessType[];
  systemUsers: SystemUser[];
  menuPermissions: MenuPermission[];
  relations: RelationMaster[];
  occupations: Occupation[];
  codeSequences: CodeSequence[];
  globalConfigs: GlobalConfig[];
  bankAccounts: BankAccountMaster[];
  ranks: RankMaster[];
  rankAccounts: RankAccountMaster[];
  commissions: CommissionMaster[];
  depSchemes: DepSchemeMaster[];
  savingPlans: SavingPlanMaster[];
  members: Member[];
  memberLedgers: MemberLedgerEntry[];
  cdTransactions: CdTransaction[];
  collectors: Collector[];
  loans: Loan[];
  loanConfigs: LoanConfig[];
  loanSchemes: LoanScheme[];
  zones: ZoneSurvey[];
  centers: CenterMaster[];
  groups: GroupMaster[];
  itemGroups: ItemGroupMaster[];
  purities: PurityMaster[];
  goldRates: GoldRateMaster[];
  lockers: LockerMaster[];
  valuers: ValuerMaster[];
  vehicles: VehicleMaster[];
  dealers: DealerMaster[];
  deposits: DepositAccount[];
  preMaturitySettings: PreMaturitySetting[];
  maturityRequests: MaturityRequest[];
  savingsAccounts: SavingsAccount[];
  savingsTransactions: SavingsTransaction[];
  savingsTransfers: SavingsTransfer[];
  voucherMasters: VoucherMaster[];
  vouchers: VoucherEntry[];
  accountGroups: AccountGroup[];
  ledgerMasters: LedgerMaster[];
  cheques: ChequeRecord[];
  appUsers: AppUser[];
  mobileApprovals: MobileApproval[];
  shares: ShareAllotment[];
  nextDistinctiveNo: number;
}
