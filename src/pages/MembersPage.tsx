import React, { useState } from 'react';
import { CheckCircle2, FileCheck2, Lock, Plus, Printer, ShieldAlert, Unlock, Upload, XCircle } from 'lucide-react';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { PrintModal } from '../components/PrintModal';
import { erpApi, formatINR, INDIAN_STATES } from '../lib/api';
import type { ErpDatabase, Member } from '../types/erp';

interface MembersPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const MembersPage: React.FC<MembersPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  const [showNewForm, setShowNewForm] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string>(db.members[0]?.id || '');
  const [printOpen, setPrintOpen] = useState(false);
  const [blockReason, setBlockReason] = useState('Pending compliance verification');
  const [kycMemberId, setKycMemberId] = useState<string>(db.members[0]?.id || '');
  const [kycForm, setKycForm] = useState({ aadhaarNo: '', panNo: '', photoUrl: '' });

  const [form, setForm] = useState({
    fullName: '',
    guardianName: '',
    dob: '1990-01-01',
    gender: 'Male' as 'Male' | 'Female' | 'Other',
    mobile: '',
    email: '',
    address: '',
    city: '',
    state: 'Maharashtra',
    branchId: db.branches[0]?.id || '',
    collectorId: db.collectors[0]?.id || '',
    occupation: db.occupations[0]?.name || 'Retail Merchant / Kirana',
    nomineeName: '',
    nomineeRelation: 'Spouse',
    aadhaarNo: '',
    panNo: '',
  });

  const handleCreateMember = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const branch = db.branches.find((b) => b.id === form.branchId) || db.branches[0];
      const collector = db.collectors.find((c) => c.id === form.collectorId) || db.collectors[0];
      await erpApi.createItem('members', {
        ...form,
        branchName: branch?.branchName || '',
        collectorName: collector?.fullName || '',
        joiningDate: new Date().toISOString().slice(0, 10),
        kycStatus: form.aadhaarNo && form.panNo ? 'Uploaded' : 'Pending',
        photoUrl: '/src/assets/images/avatar_admin_executive_1796121738581.jpg',
        cibilScore: null,
        cibilCheckedAt: null,
        cibilRemarks: null,
        cdBalance: 500,
        shareCount: 10,
        status: 'Active',
      });
      setShowNewForm(false);
      setForm({
        ...form,
        fullName: '',
        guardianName: '',
        mobile: '',
        email: '',
        address: '',
        city: '',
        nomineeName: '',
        aadhaarNo: '',
        panNo: '',
      });
      await onRefresh();
      onNotify('New member registered and allocated 10 initial shares.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to register member.');
    }
  };

  // 3.1 New Member & Directory
  if (subRoute === 'members-new') {
    const cols: ColumnDef<Member>[] = [
      { key: 'memberCode', header: 'Member Code', render: (m) => <span className="font-mono font-medium text-slate-900">{m.memberCode}</span> },
      { key: 'fullName', header: 'Member Name', render: (m) => <span className="font-medium text-slate-900">{m.fullName}</span> },
      { key: 'branchName', header: 'Branch', render: (m) => m.branchName },
      { key: 'collectorName', header: 'Collector', render: (m) => m.collectorName },
      { key: 'mobile', header: 'Mobile', render: (m) => <span className="font-mono text-xs">{m.mobile}</span> },
      {
        key: 'kycStatus',
        header: 'KYC',
        render: (m) => (
          <span
            className={`text-xs font-medium ${
              m.kycStatus === 'Approved'
                ? 'text-emerald-700'
                : m.kycStatus === 'Rejected'
                  ? 'text-red-700'
                  : 'text-amber-700'
            }`}
          >
            {m.kycStatus}
          </span>
        ),
      },
      { key: 'cibilScore', header: 'CIBIL', align: 'right', render: (m) => <span className="font-mono">{m.cibilScore ?? '—'}</span> },
      { key: 'cdBalance', header: 'CD Balance', align: 'right', render: (m) => <span className="font-mono">{formatINR(m.cdBalance)}</span> },
      {
        key: 'status',
        header: 'Status',
        render: (m) => (
          <span
            className={`text-xs font-medium ${
              m.status === 'Active' ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {m.status}
          </span>
        ),
      },
    ];

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              Member Onboarding & Directory
            </h2>
            <p className="text-xs text-slate-500">
              Register new members, assign collectors & branches, and track KYC/CIBIL status
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNewForm((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
          >
            <Plus className="w-3.5 h-3.5" />
            {showNewForm ? 'Close Form' : 'New Member'}
          </button>
        </div>

        {showNewForm && (
          <form onSubmit={handleCreateMember} className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900">Member Registration Form</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
                <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Guardian / Father Name</label>
                <input required value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Date of Birth</label>
                <input type="date" required value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Gender</label>
                <select value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as 'Male' | 'Female' | 'Other' })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Mobile No</label>
                <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
                <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Branch</label>
                <select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  {db.branches.map((b) => (
                    <option key={b.id} value={b.id}>{b.branchName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Collector / Advisor</label>
                <select value={form.collectorId} onChange={(e) => setForm({ ...form, collectorId: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  {db.collectors.map((c) => (
                    <option key={c.id} value={c.id}>{c.collectorCode} — {c.fullName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Occupation</label>
                <select value={form.occupation} onChange={(e) => setForm({ ...form, occupation: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  {db.occupations.map((o) => (
                    <option key={o.id} value={o.name}>{o.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Aadhaar Number</label>
                <input placeholder="XXXX-XXXX-1234" value={form.aadhaarNo} onChange={(e) => setForm({ ...form, aadhaarNo: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">PAN Number</label>
                <input placeholder="ABCDE1234F" value={form.panNo} onChange={(e) => setForm({ ...form, panNo: e.target.value.toUpperCase() })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Nominee Name</label>
                <input required value={form.nomineeName} onChange={(e) => setForm({ ...form, nomineeName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">City</label>
                <input required value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">State</label>
                <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                  {INDIAN_STATES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">Address</label>
                <input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowNewForm(false)} className="px-3.5 py-2 text-xs border border-slate-200 rounded-md">Cancel</button>
              <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">Save & Register Member</button>
            </div>
          </form>
        )}

        <DataTable data={db.members} columns={cols} exportFileName="members_directory" searchPlaceholder="Search member code, name, mobile..." />
      </div>
    );
  }

  // 3.2 KYC Upload & Approval
  if (subRoute === 'members-kyc' || subRoute === 'members-kyc-upload' || subRoute === 'members-kyc-approval') {
    const kycMember = db.members.find((m) => m.id === kycMemberId) || db.members[0];

    const handleUploadKyc = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!kycMember) return;
      try {
        await erpApi.updateItem('members', kycMember.id, {
          aadhaarNo: kycForm.aadhaarNo || kycMember.aadhaarNo,
          panNo: kycForm.panNo || kycMember.panNo,
          photoUrl: kycForm.photoUrl || kycMember.photoUrl,
          kycStatus: 'Uploaded',
        });
        await onRefresh();
        onNotify(`KYC documents uploaded for ${kycMember.fullName}.`);
      } catch (err) {
        onNotify(err instanceof Error ? err.message : 'KYC upload failed.');
      }
    };

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {subRoute === 'members-kyc-approval'
              ? 'KYC Verification & Approval Desk'
              : 'KYC Document Upload & Verification Desk'}
          </h2>
          <p className="text-xs text-slate-500">Upload member identity documents and approve or reject KYC compliance</p>
        </div>

        <form onSubmit={handleUploadKyc} className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Select Member</label>
            <select value={kycMemberId} onChange={(e) => setKycMemberId(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>{m.memberCode} — {m.fullName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Aadhaar No</label>
            <input placeholder={kycMember?.aadhaarNo || 'XXXX-XXXX-0000'} value={kycForm.aadhaarNo} onChange={(e) => setKycForm({ ...kycForm, aadhaarNo: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">PAN No</label>
            <input placeholder={kycMember?.panNo || 'ABCDE1234F'} value={kycForm.panNo} onChange={(e) => setKycForm({ ...kycForm, panNo: e.target.value.toUpperCase() })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
          </div>
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3 py-2 text-xs border border-slate-200 rounded-md cursor-pointer hover:bg-slate-50">
              <Upload className="w-3.5 h-3.5" />
              Photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const r = new FileReader();
                  r.onload = () => setKycForm((p) => ({ ...p, photoUrl: String(r.result || '') }));
                  r.readAsDataURL(file);
                }}
              />
            </label>
            <button type="submit" className="flex-1 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
              Upload KYC
            </button>
          </div>
        </form>

        <DataTable
          data={db.members}
          exportFileName="member_kyc_register"
          columns={[
            { key: 'memberCode', header: 'Code', render: (m) => <span className="font-mono">{m.memberCode}</span> },
            { key: 'fullName', header: 'Member Name', render: (m) => <span className="font-medium text-slate-900">{m.fullName}</span> },
            { key: 'aadhaarNo', header: 'Aadhaar', render: (m) => <span className="font-mono text-xs">{m.aadhaarNo}</span> },
            { key: 'panNo', header: 'PAN', render: (m) => <span className="font-mono text-xs">{m.panNo}</span> },
            {
              key: 'kycStatus',
              header: 'KYC Status',
              render: (m) => (
                <span className={`text-xs font-medium ${m.kycStatus === 'Approved' ? 'text-emerald-700' : m.kycStatus === 'Rejected' ? 'text-red-700' : 'text-amber-700'}`}>
                  {m.kycStatus}
                </span>
              ),
            },
            {
              key: 'actions',
              header: 'Approval Action',
              align: 'right',
              render: (m) => (
                <div className="inline-flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await erpApi.updateItem('members', m.id, { kycStatus: 'Approved' });
                        await onRefresh();
                        onNotify(`KYC Approved for ${m.fullName}.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'KYC approval failed.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await erpApi.updateItem('members', m.id, { kycStatus: 'Rejected' });
                        await onRefresh();
                        onNotify(`KYC Rejected for ${m.fullName}.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'KYC rejection failed.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              ),
            },
          ]}
        />
      </div>
    );
  }

  // 3.3 CIBIL Check
  if (subRoute === 'members-cibil') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">CIBIL Bureau Screening</h2>
          <p className="text-xs text-slate-500">Pull credit bureau scores and underwriting remarks prior to loan sanction</p>
        </div>

        <DataTable
          data={db.members}
          exportFileName="cibil_report"
          columns={[
            { key: 'memberCode', header: 'Member Code', render: (m) => <span className="font-mono">{m.memberCode}</span> },
            { key: 'fullName', header: 'Member Name', render: (m) => <span className="font-medium text-slate-900">{m.fullName}</span> },
            { key: 'panNo', header: 'PAN', render: (m) => <span className="font-mono text-xs">{m.panNo}</span> },
            {
              key: 'cibilScore',
              header: 'CIBIL Score',
              align: 'right',
              render: (m) => (
                <span
                  className={`font-mono font-semibold ${
                    !m.cibilScore
                      ? 'text-slate-400'
                      : m.cibilScore >= 750
                        ? 'text-emerald-700'
                        : m.cibilScore >= 700
                          ? 'text-amber-700'
                          : 'text-red-700'
                  }`}
                >
                  {m.cibilScore ?? 'Not Checked'}
                </span>
              ),
            },
            { key: 'cibilCheckedAt', header: 'Checked Date', render: (m) => <span className="font-mono text-xs">{m.cibilCheckedAt || '—'}</span> },
            { key: 'cibilRemarks', header: 'Bureau Assessment', render: (m) => <span className="text-xs text-slate-600">{m.cibilRemarks || 'Pending Bureau Inquiry'}</span> },
            {
              key: 'actions',
              header: 'Action',
              align: 'right',
              render: (m) => (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const updated = await erpApi.runCibilCheck(m.id);
                      await onRefresh();
                      onNotify(`CIBIL Score ${updated.cibilScore} fetched for ${updated.fullName}.`);
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'CIBIL check failed.');
                    }
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded"
                >
                  <FileCheck2 className="w-3.5 h-3.5" />
                  Run CIBIL Check
                </button>
              ),
            },
          ]}
        />
      </div>
    );
  }

  // 3.4 Member Synopsis & Member Details Report
  if (subRoute === 'members-synopsis' || subRoute === 'members-details') {
    const member = db.members.find((m) => m.id === selectedMemberId) || db.members[0];
    const memberLoans = db.loans.filter((l) => l.memberId === member?.id);
    const memberDeposits = db.deposits.filter((d) => d.memberId === member?.id);
    const memberSavings = db.savingsAccounts.filter((s) => s.memberId === member?.id);
    const memberShares = db.shares.filter((sh) => sh.memberId === member?.id);

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">
              {subRoute === 'members-details'
                ? 'Member Details Report'
                : 'Member Synopsis & Details Report'}
            </h2>
            <p className="text-xs text-slate-500">360-degree consolidated portfolio and exposure view</p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={member?.id}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-200 rounded-md bg-white"
            >
              {db.members.map((m) => (
                <option key={m.id} value={m.id}>{m.memberCode} — {m.fullName}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setPrintOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Details Report
            </button>
          </div>
        </div>

        {member && (
          <div className="space-y-5">
            <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={member.photoUrl}
                  alt={member.fullName}
                  referrerPolicy="no-referrer"
                  className="w-16 h-16 rounded-lg object-cover border border-slate-200"
                />
                <div>
                  <h3 className="text-base font-semibold text-slate-900">{member.fullName}</h3>
                  <p className="text-xs text-slate-600 mt-0.5 font-mono">
                    {member.memberCode} · PAN: {member.panNo} · Aadhaar: {member.aadhaarNo}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {member.branchName} · Collector: {member.collectorName} · Mobile: {member.mobile}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-right">
                <div>
                  <div className="text-xs text-slate-500">CD Balance</div>
                  <div className="text-sm font-semibold font-mono text-slate-900">{formatINR(member.cdBalance)}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">Shares</div>
                  <div className="text-sm font-semibold font-mono text-slate-900">{member.shareCount}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">CIBIL Score</div>
                  <div className="text-sm font-semibold font-mono text-teal-700">{member.cibilScore ?? 'N/A'}</div>
                </div>
                <div>
                  <div className="text-xs text-slate-500">KYC & Status</div>
                  <div className="text-sm font-semibold text-emerald-700">{member.kycStatus} / {member.status}</div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-slate-900 mb-3">Loan Exposure ({memberLoans.length})</h4>
                {memberLoans.length === 0 ? (
                  <p className="text-xs text-slate-500">No loan accounts held by this member.</p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {memberLoans.map((l) => (
                      <div key={l.id} className="py-2 flex items-center justify-between">
                        <div>
                          <div className="font-medium text-slate-900 font-mono">{l.loanNo} · {l.loanCategory}</div>
                          <div className="text-slate-500">{l.schemeName} ({l.status})</div>
                        </div>
                        <div className="text-right font-mono">
                          <div className="font-semibold text-slate-900">{formatINR(l.outstandingAmount)} O/S</div>
                          <div className="text-slate-500">EMI {formatINR(l.emiAmount)}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-lg p-4">
                <h4 className="text-sm font-semibold text-slate-900 mb-3">
                  Deposits ({memberDeposits.length}), Savings ({memberSavings.length}) & Shares ({memberShares.length})
                </h4>
                <div className="divide-y divide-slate-100 text-xs">
                  {memberDeposits.map((d) => (
                    <div key={d.id} className="py-2 flex items-center justify-between">
                      <div>
                        <div className="font-medium text-slate-900 font-mono">{d.accountNo} · {d.depositType}</div>
                        <div className="text-slate-500">Matures {d.maturityDate}</div>
                      </div>
                      <div className="text-right font-mono font-semibold">{formatINR(d.totalDeposited)}</div>
                    </div>
                  ))}
                  {memberSavings.map((s) => (
                    <div key={s.id} className="py-2 flex items-center justify-between">
                      <div>
                        <div className="font-medium text-slate-900 font-mono">{s.accountNo} · Savings</div>
                        <div className="text-slate-500">{s.planName}</div>
                      </div>
                      <div className="text-right font-mono font-semibold">{formatINR(s.balance)}</div>
                    </div>
                  ))}
                  {memberShares.map((sh) => (
                    <div key={sh.id} className="py-2 flex items-center justify-between">
                      <div>
                        <div className="font-medium text-slate-900 font-mono">{sh.certificateNo} · Shares</div>
                        <div className="text-slate-500">{sh.numShares} shares ({sh.distinctiveFrom}–{sh.distinctiveTo})</div>
                      </div>
                      <div className="text-right font-mono font-semibold">{formatINR(sh.totalValue)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        <PrintModal open={printOpen} title="Member Details & Synopsis Report" company={db.company} onClose={() => setPrintOpen(false)}>
          {member && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 border border-slate-200 p-4 rounded">
                <div><strong>Member Name:</strong> {member.fullName}</div>
                <div><strong>Member Code:</strong> {member.memberCode}</div>
                <div><strong>Guardian:</strong> {member.guardianName}</div>
                <div><strong>Branch:</strong> {member.branchName}</div>
                <div><strong>Address:</strong> {member.address}, {member.city}, {member.state}</div>
                <div><strong>Nominee:</strong> {member.nomineeName} ({member.nomineeRelation})</div>
              </div>
              <h4 className="font-semibold text-sm">Active Portfolio Summary</h4>
              <table className="w-full border border-slate-200 text-left">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="p-2 border-b">Facility</th>
                    <th className="p-2 border-b">Account / Ref</th>
                    <th className="p-2 border-b text-right">Amount / O/S</th>
                    <th className="p-2 border-b">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {memberLoans.map((l) => (
                    <tr key={l.id} className="border-b">
                      <td className="p-2">{l.loanCategory}</td>
                      <td className="p-2 font-mono">{l.loanNo}</td>
                      <td className="p-2 text-right font-mono">{formatINR(l.outstandingAmount)}</td>
                      <td className="p-2">{l.status}</td>
                    </tr>
                  ))}
                  {memberDeposits.map((d) => (
                    <tr key={d.id} className="border-b">
                      <td className="p-2">Deposit ({d.depositType})</td>
                      <td className="p-2 font-mono">{d.accountNo}</td>
                      <td className="p-2 text-right font-mono">{formatINR(d.totalDeposited)}</td>
                      <td className="p-2">{d.status}</td>
                    </tr>
                  ))}
                  {memberSavings.map((s) => (
                    <tr key={s.id} className="border-b">
                      <td className="p-2">Savings Account</td>
                      <td className="p-2 font-mono">{s.accountNo}</td>
                      <td className="p-2 text-right font-mono">{formatINR(s.balance)}</td>
                      <td className="p-2">{s.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </PrintModal>
      </div>
    );
  }

  // 3.5 Member Block / Unlock / Close
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            Member Block / Unlock / Close Membership
          </h2>
          <p className="text-xs text-slate-500">Restrict member operations or process final membership closure</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-600">Action Reason:</span>
          <input
            value={blockReason}
            onChange={(e) => setBlockReason(e.target.value)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-md w-64"
          />
        </div>
      </div>

      <DataTable
        data={db.members}
        exportFileName="member_status_register"
        columns={[
          { key: 'memberCode', header: 'Member Code', render: (m) => <span className="font-mono">{m.memberCode}</span> },
          { key: 'fullName', header: 'Member Name', render: (m) => <span className="font-medium text-slate-900">{m.fullName}</span> },
          { key: 'branchName', header: 'Branch', render: (m) => m.branchName },
          {
            key: 'status',
            header: 'Status',
            render: (m) => (
              <span className={`text-xs font-medium ${m.status === 'Active' ? 'text-emerald-700' : m.status === 'Blocked' ? 'text-amber-700' : 'text-red-700'}`}>
                {m.status}
              </span>
            ),
          },
          { key: 'blockReason', header: 'Remarks', render: (m) => <span className="text-xs text-slate-500">{m.blockReason || '—'}</span> },
          {
            key: 'actions',
            header: 'Lifecycle Action',
            align: 'right',
            render: (m) => (
              <div className="inline-flex items-center gap-1.5">
                {m.status !== 'Active' ? (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await erpApi.updateItem('members', m.id, { status: 'Active', blockReason: '' });
                        await onRefresh();
                        onNotify(`${m.fullName} unlocked.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Unable to unlock member.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded"
                  >
                    <Unlock className="w-3.5 h-3.5" />
                    Unlock
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await erpApi.updateItem('members', m.id, { status: 'Blocked', blockReason });
                        await onRefresh();
                        onNotify(`${m.fullName} blocked.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Unable to block member.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 rounded"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Block
                  </button>
                )}
                {m.status !== 'Closed' && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await erpApi.updateItem('members', m.id, { status: 'Closed', blockReason: 'Membership Closed' });
                        await onRefresh();
                        onNotify(`Membership closed for ${m.fullName}.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Unable to close membership.');
                      }
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    Close A/C
                  </button>
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
};
