import React, { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CreditCard, Lock, Plus, Unlock } from 'lucide-react';
import { DataTable, type ColumnDef } from '../components/DataTable';
import { PrintModal } from '../components/PrintModal';
import { erpApi, formatINR } from '../lib/api';
import type { Collector, ErpDatabase } from '../types/erp';

interface CollectorsPageProps {
  subRoute: string;
  db: ErpDatabase;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export const CollectorsPage: React.FC<CollectorsPageProps> = ({
  subRoute,
  db,
  onRefresh,
  onNotify,
}) => {
  const [showForm, setShowForm] = useState(false);
  const [icardCollector, setIcardCollector] = useState<Collector | null>(null);
  const [form, setForm] = useState({
    fullName: '',
    mobile: '',
    email: '',
    branchId: db.branches[0]?.id || '',
    rankLevel: db.ranks[0]?.rankLevel || 1,
    sponsorId: db.collectors[0]?.id || '',
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const branch = db.branches.find((b) => b.id === form.branchId) || db.branches[0];
      const rank = db.ranks.find((r) => r.rankLevel === Number(form.rankLevel)) || db.ranks[0];
      const sponsor = db.collectors.find((c) => c.id === form.sponsorId) || null;
      await erpApi.createItem('collectors', {
        fullName: form.fullName,
        mobile: form.mobile,
        email: form.email,
        branchId: branch?.id || '',
        branchName: branch?.branchName || '',
        rankLevel: rank?.rankLevel || 1,
        rankName: rank?.rankName || 'Field Advisor',
        sponsorId: sponsor ? sponsor.id : null,
        sponsorName: sponsor ? sponsor.fullName : 'HO Direct',
        joiningDate: new Date().toISOString().slice(0, 10),
        totalBusiness: 0,
        selfCollection: 0,
        photoUrl: '/src/assets/images/avatar_field_collector_1796121739023.jpg',
        status: 'Active',
      });
      setShowForm(false);
      setForm({ ...form, fullName: '', mobile: '', email: '' });
      await onRefresh();
      onNotify('New collector registered.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to register collector.');
    }
  };

  // 5.1 New Collector & Directory
  if (subRoute === 'col-new') {
    const cols: ColumnDef<Collector>[] = [
      { key: 'collectorCode', header: 'Code', render: (c) => <span className="font-mono font-medium text-slate-900">{c.collectorCode}</span> },
      { key: 'fullName', header: 'Collector Name', render: (c) => <span className="font-medium text-slate-900">{c.fullName}</span> },
      { key: 'rankName', header: 'Rank', render: (c) => <span>L{c.rankLevel} · {c.rankName}</span> },
      { key: 'branchName', header: 'Branch', render: (c) => c.branchName },
      { key: 'sponsorName', header: 'Sponsor', render: (c) => c.sponsorName || 'HO Direct' },
      { key: 'totalBusiness', header: 'Total Business', align: 'right', render: (c) => <span className="font-mono">{formatINR(c.totalBusiness)}</span> },
      { key: 'selfCollection', header: 'Self Collection', align: 'right', render: (c) => <span className="font-mono">{formatINR(c.selfCollection)}</span> },
      { key: 'status', header: 'Status', render: (c) => <span className={`text-xs font-medium ${c.status === 'Active' ? 'text-emerald-700' : 'text-red-700'}`}>{c.status}</span> },
    ];

    return (
      <div className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-slate-900 font-display">New Collector & Advisor Directory</h2>
            <p className="text-xs text-slate-500">Onboard field collectors, assign rank hierarchies, and track mobilized business</p>
          </div>
          <button type="button" onClick={() => setShowForm((s) => !s)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">
            <Plus className="w-3.5 h-3.5" />
            New Collector
          </button>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded-lg p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
              <input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Mobile</label>
              <input required value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md" />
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
              <label className="block text-xs font-medium text-slate-600 mb-1">Initial Rank</label>
              <select value={form.rankLevel} onChange={(e) => setForm({ ...form, rankLevel: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                {db.ranks.map((r) => (
                  <option key={r.id} value={r.rankLevel}>Level {r.rankLevel} — {r.rankName}</option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <select value={form.sponsorId} onChange={(e) => setForm({ ...form, sponsorId: e.target.value })} className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-md bg-white">
                <option value="">HO Direct</option>
                {db.collectors.map((c) => (
                  <option key={c.id} value={c.id}>{c.collectorCode} — {c.fullName}</option>
                ))}
              </select>
              <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-md">Save</button>
            </div>
          </form>
        )}

        <DataTable data={db.collectors} columns={cols} exportFileName="collectors_directory" />
      </div>
    );
  }

  // 5.2 Collector Downline Tree
  if (subRoute === 'col-downline') {
    const renderTree = (parentId: string | null, depth = 0): React.ReactNode => {
      const children = db.collectors.filter((c) => (c.sponsorId || null) === parentId);
      if (children.length === 0) return null;
      return (
        <div className={depth > 0 ? 'ml-6 pl-4 border-l border-slate-200 space-y-2 mt-2' : 'space-y-3'}>
          {children.map((col) => (
            <div key={col.id} className="bg-white border border-slate-200 rounded-lg p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <img
                    src={col.photoUrl}
                    alt={col.fullName}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-md object-cover border border-slate-200"
                  />
                  <div>
                    <div className="text-sm font-semibold text-slate-900">
                      {col.fullName} <span className="font-mono text-xs text-slate-500">({col.collectorCode})</span>
                    </div>
                    <div className="text-xs text-slate-500">
                      Level {col.rankLevel} · {col.rankName} · {col.branchName}
                    </div>
                  </div>
                </div>
                <div className="text-right text-xs font-mono">
                  <div className="font-semibold text-slate-900">Team Business: {formatINR(col.totalBusiness)}</div>
                  <div className="text-teal-700">Self Collection: {formatINR(col.selfCollection)}</div>
                </div>
              </div>
              {renderTree(col.id, depth + 1)}
            </div>
          ))}
        </div>
      );
    };

    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">Collector Downline Network</h2>
          <p className="text-xs text-slate-500">Sponsor-to-advisor organizational hierarchy and team business roll-up</p>
        </div>
        {renderTree(null)}
      </div>
    );
  }

  // 5.3 Block/Unblock & I-Card Print
  if (subRoute === 'col-status' || subRoute === 'col-block' || subRoute === 'col-icard') {
    return (
      <div className="space-y-5">
        <div>
          <h2 className="text-base font-semibold text-slate-900 font-display">
            {subRoute === 'col-icard'
              ? 'Collector Identity Card (I-Card) Print'
              : 'Collector Block / Unblock & Identity Card Print'}
          </h2>
          <p className="text-xs text-slate-500">Manage field collector operational access and issue verified I-Cards</p>
        </div>

        <DataTable
          data={db.collectors}
          exportFileName="collector_status"
          columns={[
            { key: 'collectorCode', header: 'Code', render: (c) => <span className="font-mono">{c.collectorCode}</span> },
            { key: 'fullName', header: 'Name', render: (c) => <span className="font-medium text-slate-900">{c.fullName}</span> },
            { key: 'rankName', header: 'Rank', render: (c) => c.rankName },
            { key: 'branchName', header: 'Branch', render: (c) => c.branchName },
            { key: 'status', header: 'Status', render: (c) => <span className={`text-xs font-medium ${c.status === 'Active' ? 'text-emerald-700' : 'text-red-700'}`}>{c.status}</span> },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (c) => (
                <div className="inline-flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIcardCollector(c)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    I-Card Print
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const nextStatus = c.status === 'Active' ? 'Blocked' : 'Active';
                        await erpApi.updateItem('collectors', c.id, { status: nextStatus });
                        await onRefresh();
                        onNotify(`Collector ${c.fullName} is now ${nextStatus}.`);
                      } catch (err) {
                        onNotify(err instanceof Error ? err.message : 'Unable to update collector status.');
                      }
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded ${
                      c.status === 'Active'
                        ? 'text-red-700 bg-red-50 hover:bg-red-100'
                        : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100'
                    }`}
                  >
                    {c.status === 'Active' ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                    {c.status === 'Active' ? 'Block' : 'Unblock'}
                  </button>
                </div>
              ),
            },
          ]}
        />

        <PrintModal
          open={Boolean(icardCollector)}
          title="Authorized Collector Identity Card"
          company={db.company}
          onClose={() => setIcardCollector(null)}
        >
          {icardCollector && (
            <div className="max-w-md mx-auto border-2 border-slate-900 rounded-lg overflow-hidden">
              <div className="bg-slate-900 text-white px-5 py-3 flex items-center justify-between">
                <div>
                  <div className="text-sm font-bold">{db.company.shortName}</div>
                  <div className="text-[11px] text-slate-300">Official Field Representative</div>
                </div>
                <span className="font-mono text-xs border border-slate-600 px-2 py-0.5 rounded">
                  {icardCollector.collectorCode}
                </span>
              </div>
              <div className="p-5 flex items-center gap-5 bg-white">
                <img
                  src={icardCollector.photoUrl}
                  alt={icardCollector.fullName}
                  referrerPolicy="no-referrer"
                  className="w-24 h-28 object-cover rounded border border-slate-300"
                />
                <div className="text-xs space-y-1.5">
                  <div className="text-base font-bold text-slate-900">{icardCollector.fullName}</div>
                  <div><strong>Designation:</strong> {icardCollector.rankName}</div>
                  <div><strong>Branch:</strong> {icardCollector.branchName}</div>
                  <div><strong>Mobile:</strong> {icardCollector.mobile}</div>
                  <div><strong>Joining Date:</strong> {icardCollector.joiningDate}</div>
                  <div><strong>Status:</strong> {icardCollector.status}</div>
                </div>
              </div>
            </div>
          )}
        </PrintModal>
      </div>
    );
  }

  // 5.4 Collector Promotion / Demotion
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900 font-display">
          Collector Promotion / Demotion
        </h2>
        <p className="text-xs text-slate-500">Adjust advisor rank level based on business targets and appraisal</p>
      </div>

      <DataTable
        data={db.collectors}
        exportFileName="collector_ranks"
        columns={[
          { key: 'collectorCode', header: 'Code', render: (c) => <span className="font-mono">{c.collectorCode}</span> },
          { key: 'fullName', header: 'Collector Name', render: (c) => <span className="font-medium text-slate-900">{c.fullName}</span> },
          { key: 'rankLevel', header: 'Current Rank', render: (c) => <span>Level {c.rankLevel} — {c.rankName}</span> },
          { key: 'totalBusiness', header: 'Total Business', align: 'right', render: (c) => <span className="font-mono">{formatINR(c.totalBusiness)}</span> },
          {
            key: 'actions',
            header: 'Rank Adjustment',
            align: 'right',
            render: (c) => (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  disabled={c.rankLevel >= db.ranks.length}
                  onClick={async () => {
                    const nextRank = db.ranks.find((r) => r.rankLevel === c.rankLevel + 1);
                    if (!nextRank) return;
                    try {
                      await erpApi.updateItem('collectors', c.id, {
                        rankLevel: nextRank.rankLevel,
                        rankName: nextRank.rankName,
                      });
                      await onRefresh();
                      onNotify(`${c.fullName} promoted to ${nextRank.rankName}.`);
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Unable to promote collector.');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 disabled:opacity-40 rounded"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Promote
                </button>
                <button
                  type="button"
                  disabled={c.rankLevel <= 1}
                  onClick={async () => {
                    const prevRank = db.ranks.find((r) => r.rankLevel === c.rankLevel - 1);
                    if (!prevRank) return;
                    try {
                      await erpApi.updateItem('collectors', c.id, {
                        rankLevel: prevRank.rankLevel,
                        rankName: prevRank.rankName,
                      });
                      await onRefresh();
                      onNotify(`${c.fullName} demoted to ${prevRank.rankName}.`);
                    } catch (err) {
                      onNotify(err instanceof Error ? err.message : 'Unable to demote collector.');
                    }
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 disabled:opacity-40 rounded"
                >
                  <ArrowDownRight className="w-3.5 h-3.5" />
                  Demote
                </button>
              </div>
            ),
          },
        ]}
      />
    </div>
  );
};
