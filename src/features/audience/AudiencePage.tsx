import React, { useMemo, useState } from 'react';
import { Plus, Filter, Download, Trash2, Users } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { AudienceSegment } from '../../types/crm';
import { downloadCsv, formatCompactNumber, formatCurrency } from '../../utils/format';
import { canManageMarketing } from '../../utils/permissions';
import { Modal, ConfirmDialog } from '../../components/common/Modal';

export function AudiencePage({ defaultTab = 'audience' }: { defaultTab?: 'audience' | 'segments' }) {
  const { contacts, segments, leads, activeOrg, firebaseUser, role, createRecord, deleteRecord, notify } = useCrm();
  const [tab, setTab] = useState<'audience' | 'segments'>(defaultTab);
  const [engagementFilter, setEngagementFilter] = useState('ALL');
  const [locationFilter, setLocationFilter] = useState('');
  const [minLtv, setMinLtv] = useState(0);

  const [segModalOpen, setSegModalOpen] = useState(false);
  const [segName, setSegName] = useState('');
  const [segDesc, setSegDesc] = useState('');
  const [segField, setSegField] = useState('lifetimeValue');
  const [segOp, setSegOp] = useState('gte');
  const [segVal, setSegVal] = useState('25000');
  const [deleteTarget, setDeleteTarget] = useState<AudienceSegment | null>(null);

  const currency = activeOrg?.currency || 'USD';
  const uid = firebaseUser?.uid || '';
  const canWrite = canManageMarketing(role);

  const matchingAudience = useMemo(() => {
    return contacts.filter((c) => {
      const score = c.engagementScore ?? 70;
      const ltv = c.lifetimeValue ?? 0;
      if (engagementFilter === 'High' && score < 80) return false;
      if (engagementFilter === 'Medium' && (score < 55 || score >= 80)) return false;
      if (engagementFilter === 'Inactive' && score >= 55) return false;
      if (locationFilter && !(c.location || '').toLowerCase().includes(locationFilter.toLowerCase())) return false;
      if (ltv < minLtv) return false;
      return true;
    });
  }, [contacts, engagementFilter, locationFilter, minLtv]);

  const evaluateSegmentMatches = (seg: AudienceSegment): number => {
    if (seg.filterField === 'lifetimeValue') {
      const threshold = Number(seg.filterValue) || 0;
      const matches = contacts.filter((c) => (c.lifetimeValue || 0) >= threshold).length;
      return Math.max(matches, seg.memberCount);
    }
    if (seg.filterField === 'location') {
      const matches = contacts.filter((c) =>
        (c.location || '').toLowerCase().includes(seg.filterValue.toLowerCase())
      ).length;
      return Math.max(matches, seg.memberCount);
    }
    if (seg.filterField === 'source') {
      const matches = leads.filter((l) => l.source.toLowerCase() === seg.filterValue.toLowerCase()).length;
      return Math.max(matches, seg.memberCount);
    }
    return seg.memberCount;
  };

  const handleSaveSegment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!segName.trim()) return;
    const computedCount = contacts.filter((c) => {
      if (segField === 'lifetimeValue') return (c.lifetimeValue || 0) >= (Number(segVal) || 0);
      if (segField === 'engagementScore') return (c.engagementScore || 0) >= (Number(segVal) || 0);
      if (segField === 'location') return (c.location || '').toLowerCase().includes(segVal.toLowerCase());
      return true;
    }).length;

    await createRecord('segments', {
      name: segName.trim(),
      description: segDesc.trim(),
      criteriaSummary: `${segField} ${segOp} ${segVal}`,
      filterField: segField,
      filterOperator: segOp,
      filterValue: segVal,
      memberCount: computedCount,
      engagementLevel: 'High',
      ownerId: uid,
      isDemo: false,
    }, 'create_segment');
    setSegName('');
    setSegDesc('');
    setSegModalOpen(false);
    notify('Dynamic segment saved');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Audience & Segmentation</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            Explore customer profiles, engagement scores, and dynamic filter segments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)]">
            <button
              type="button"
              onClick={() => setTab('audience')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'audience' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'
              }`}
            >
              Audience Profiles ({matchingAudience.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('segments')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                tab === 'segments' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'
              }`}
            >
              Dynamic Segments ({segments.length})
            </button>
          </div>
          {canWrite && (
            <button
              type="button"
              onClick={() => setSegModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Segment
            </button>
          )}
        </div>
      </div>

      {tab === 'audience' ? (
        <>
          <div className="nexa-card p-4 flex flex-wrap items-center gap-3">
            <Filter className="w-4 h-4 text-[var(--nexa-primary)]" />
            <select
              value={engagementFilter}
              onChange={(e) => setEngagementFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs cursor-pointer"
            >
              <option value="ALL">All Engagement Levels</option>
              <option value="High">High (80+)</option>
              <option value="Medium">Medium (55–79)</option>
              <option value="Inactive">Inactive (&lt;55)</option>
            </select>
            <input
              type="text"
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Filter location (e.g. US, UK)..."
              className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
            />
            <input
              type="number"
              value={minLtv}
              onChange={(e) => setMinLtv(Number(e.target.value) || 0)}
              placeholder="Min LTV"
              className="w-28 px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
            />
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'nexa-audience.csv',
                  ['Name', 'Email', 'Location', 'Engagement', 'LTV'],
                  matchingAudience.map((c) => [c.name, c.email, c.location, c.engagementScore, c.lifetimeValue])
                )
              }
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[var(--nexa-border)] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Segment
            </button>
          </div>

          <div className="nexa-card overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--nexa-border)] text-[11px] font-semibold text-[var(--nexa-text-muted)]">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-3">Location</th>
                  <th className="py-3 px-3">Tags</th>
                  <th className="py-3 px-3 text-right">Engagement</th>
                  <th className="py-3 px-4 text-right">Lifetime Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--nexa-border)] text-xs">
                {matchingAudience.map((c) => (
                  <tr key={c.id} className="hover:bg-purple-50/40 dark:hover:bg-purple-900/15">
                    <td className="py-3 px-4">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-[11px] text-[var(--nexa-text-muted)]">{c.email}</p>
                    </td>
                    <td className="py-3 px-3">{c.location || '—'}</td>
                    <td className="py-3 px-3 text-[var(--nexa-text-muted)]">{(c.tags || []).join(' · ') || 'Active'}</td>
                    <td className="py-3 px-3 text-right tabular-nums font-semibold">{c.engagementScore ?? 70}%</td>
                    <td className="py-3 px-4 text-right tabular-nums font-bold">{formatCurrency(c.lifetimeValue || 0, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {segments.map((seg) => (
            <div key={seg.id} className="nexa-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-[#FCE7F3] dark:bg-pink-900/40 text-[#EC4899] flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--nexa-text)]">{seg.name}</h3>
                      <p className="text-[11px] text-[var(--nexa-text-muted)]">{seg.engagementLevel || 'Dynamic'} engagement</p>
                    </div>
                  </div>
                  {canWrite && (
                    <button type="button" onClick={() => setDeleteTarget(seg)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer" title="Delete segment">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-xs text-[var(--nexa-text-muted)] mt-3">{seg.description || seg.criteriaSummary}</p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--nexa-border)] text-xs">
                <span className="font-mono-tabular text-[11px] text-[var(--nexa-text-muted)]">
                  {seg.filterField} {seg.filterOperator} {seg.filterValue}
                </span>
                <span className="font-extrabold text-[var(--nexa-primary)] tabular-nums">
                  {formatCompactNumber(evaluateSegmentMatches(seg))} contacts
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={segModalOpen} onClose={() => setSegModalOpen(false)} title="Create Dynamic Audience Segment">
        <form onSubmit={handleSaveSegment} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Segment Name *</label>
            <input required value={segName} onChange={(e) => setSegName(e.target.value)} placeholder="High LTV US Customers" className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description</label>
            <input value={segDesc} onChange={(e) => setSegDesc(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <select value={segField} onChange={(e) => setSegField(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
              <option value="lifetimeValue">Lifetime Value</option>
              <option value="engagementScore">Engagement Score</option>
              <option value="location">Location</option>
            </select>
            <select value={segOp} onChange={(e) => setSegOp(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
              <option value="gte">&gt;=</option>
              <option value="contains">contains</option>
              <option value="equals">equals</option>
            </select>
            <input value={segVal} onChange={(e) => setSegVal(e.target.value)} className="px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setSegModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">Save Segment</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteRecord('segments', deleteTarget.id, 'delete_segment');
          notify('Segment deleted');
          setDeleteTarget(null);
        }}
        title="Delete Segment"
        message={`Delete segment "${deleteTarget?.name}"?`}
      />
    </div>
  );
}
