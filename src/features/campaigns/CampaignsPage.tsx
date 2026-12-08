import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Copy, Pause, Play, Archive, Trash2, Edit3, Eye } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { Campaign, CampaignStatus, CampaignType } from '../../types/crm';
import { campaignSchema } from '../../utils/validation';
import { formatCompactNumber, formatCurrency } from '../../utils/format';
import { canManageMarketing, canManageOrg } from '../../utils/permissions';
import { Modal, ConfirmDialog } from '../../components/common/Modal';

type CampaignFormValues = z.infer<typeof campaignSchema>;

const CAMPAIGN_TYPES: CampaignType[] = [
  'Email',
  'Social Media',
  'Paid Search',
  'Display Ads',
  'Influencer Marketing',
  'Content Marketing',
  'Product Launch',
  'Brand Awareness',
];

const CAMPAIGN_STATUSES: CampaignStatus[] = [
  'Draft',
  'Scheduled',
  'Active',
  'Paused',
  'Completed',
  'Archived',
];

export function CampaignsPage() {
  const { campaigns, activeOrg, firebaseUser, profile, role, createRecord, updateRecord, deleteRecord, notify } =
    useCrm();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [editing, setEditing] = useState<Campaign | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Campaign | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const uid = firebaseUser?.uid || '';
  const currency = activeOrg?.currency || 'USD';
  const canWrite = canManageMarketing(role);

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CampaignFormValues>({
    resolver: zodResolver(campaignSchema) as never,
    defaultValues: {
      name: '',
      subtitle: '',
      type: 'Paid Search',
      channel: 'Paid Search',
      status: 'Draft',
      objective: '',
      targetAudience: '',
      budget: 5000,
      spend: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      revenue: 0,
      startDate: '',
      endDate: '',
    },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return campaigns.filter((c) => {
      if (q && !c.name.toLowerCase().includes(q) && !c.channel.toLowerCase().includes(q)) return false;
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      return true;
    });
  }, [campaigns, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    reset({
      name: '',
      subtitle: '',
      type: 'Paid Search',
      channel: 'Paid Search',
      status: 'Draft',
      objective: '',
      targetAudience: '',
      budget: 5000,
      spend: 0,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      revenue: 0,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: '',
    });
    setModalOpen(true);
  };

  const openEdit = (c: Campaign) => {
    setEditing(c);
    reset({
      name: c.name,
      subtitle: c.subtitle || '',
      type: c.type,
      channel: c.channel,
      status: c.status,
      objective: c.objective || '',
      targetAudience: c.targetAudience || '',
      budget: c.budget,
      spend: c.spend,
      impressions: c.impressions,
      clicks: c.clicks,
      conversions: c.conversions,
      revenue: c.revenue,
      startDate: c.startDate || '',
      endDate: c.endDate || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: CampaignFormValues) => {
    setSubmitting(true);
    try {
      if (editing) {
        await updateRecord('campaigns', editing.id, values, 'update_campaign');
        notify(`Campaign "${values.name}" updated`);
      } else {
        await createRecord('campaigns', {
          ...values,
          reach: Math.round(values.impressions * 0.14),
          ownerId: uid,
          ownerName: profile?.displayName || 'Owner',
          isDemo: false,
        }, 'create_campaign');
        notify(`Campaign "${values.name}" created`);
      }
      setModalOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save campaign', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDuplicate = async (c: Campaign) => {
    await createRecord('campaigns', {
      name: `${c.name} (Copy)`,
      subtitle: c.subtitle || '',
      type: c.type,
      channel: c.channel,
      status: 'Draft',
      objective: c.objective || '',
      targetAudience: c.targetAudience || '',
      budget: c.budget,
      spend: 0,
      impressions: 0,
      reach: 0,
      clicks: 0,
      conversions: 0,
      revenue: 0,
      startDate: c.startDate || '',
      endDate: c.endDate || '',
      ownerId: uid,
      ownerName: profile?.displayName || 'Owner',
      isDemo: false,
    }, 'duplicate_campaign');
    notify(`Duplicated "${c.name}" as Draft`);
  };

  const handleStatusChange = async (c: Campaign, next: CampaignStatus) => {
    if (c.status === 'Archived' && !canManageOrg(role)) {
      notify('Only Admins can unarchive archived campaigns.', 'error');
      return;
    }
    await updateRecord('campaigns', c.id, { status: next }, `campaign_${next.toLowerCase()}`);
    notify(`"${c.name}" is now ${next}`);
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await deleteRecord('campaigns', deleteTarget.id, 'delete_campaign');
      notify(`Deleted campaign "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Marketing Campaigns</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            {filtered.length} campaigns · Manage budgets, channels, ROAS, and lifecycle states.
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Campaign
          </button>
        )}
      </div>

      <div className="nexa-card p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-xs">
          <Search className="w-3.5 h-3.5 text-[var(--nexa-text-muted)] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaigns..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter status"
          className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs cursor-pointer"
        >
          <option value="ALL">All Statuses</option>
          {CAMPAIGN_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="nexa-card overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--nexa-border)] text-[11px] font-semibold text-[var(--nexa-text-muted)]">
              <th className="py-3 px-4">Campaign</th>
              <th className="py-3 px-3">Type / Channel</th>
              <th className="py-3 px-3 text-right">Budget</th>
              <th className="py-3 px-3 text-right">Spend</th>
              <th className="py-3 px-3 text-right">CTR</th>
              <th className="py-3 px-3 text-right">Conv.</th>
              <th className="py-3 px-3 text-right">Revenue</th>
              <th className="py-3 px-3 text-right">ROAS</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--nexa-border)] text-xs">
            {filtered.map((c) => {
              const ctr = c.impressions > 0 ? ((c.clicks / c.impressions) * 100).toFixed(2) : '0.00';
              const roas = c.spend > 0 ? (c.revenue / c.spend).toFixed(1) : '0.0';
              return (
                <tr key={c.id} className="hover:bg-purple-50/40 dark:hover:bg-purple-900/15">
                  <td className="py-3.5 px-4">
                    <button type="button" onClick={() => navigate(`/campaigns/${c.id}`)} className="text-left group cursor-pointer">
                      <p className="font-semibold text-[var(--nexa-text)] group-hover:text-[var(--nexa-primary)]">{c.name}</p>
                      <p className="text-[11px] text-[var(--nexa-text-muted)]">{c.subtitle || c.objective || '—'}</p>
                    </button>
                  </td>
                  <td className="py-3.5 px-3">
                    <p className="font-medium text-[var(--nexa-primary)]">{c.channel}</p>
                    <p className="text-[11px] text-[var(--nexa-text-muted)]">{c.type}</p>
                  </td>
                  <td className="py-3.5 px-3 text-right tabular-nums">{formatCurrency(c.budget, currency)}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums">{formatCurrency(c.spend, currency)}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums">{ctr}%</td>
                  <td className="py-3.5 px-3 text-right tabular-nums">{formatCompactNumber(c.conversions)}</td>
                  <td className="py-3.5 px-3 text-right font-bold tabular-nums">{formatCurrency(c.revenue, currency)}</td>
                  <td className="py-3.5 px-3 text-right font-bold tabular-nums">{roas}x</td>
                  <td className="py-3.5 px-3">
                    <span className={`font-semibold ${c.status === 'Active' ? 'text-[#16A36A]' : c.status === 'Paused' ? 'text-[#D97706]' : 'text-[var(--nexa-text-muted)]'}`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => navigate(`/campaigns/${c.id}`)} title="View analytics" className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                      {canWrite && (
                        <>
                          {c.status === 'Active' ? (
                            <button type="button" onClick={() => handleStatusChange(c, 'Paused')} title="Pause" className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer"><Pause className="w-3.5 h-3.5" /></button>
                          ) : c.status !== 'Archived' ? (
                            <button type="button" onClick={() => handleStatusChange(c, 'Active')} title="Resume / Activate" className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer"><Play className="w-3.5 h-3.5" /></button>
                          ) : null}
                          <button type="button" onClick={() => handleDuplicate(c)} title="Duplicate" className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                          {c.status !== 'Archived' && (
                            <>
                              <button type="button" onClick={() => openEdit(c)} title="Edit" className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer"><Edit3 className="w-3.5 h-3.5" /></button>
                              <button type="button" onClick={() => handleStatusChange(c, 'Archived')} title="Archive" className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer"><Archive className="w-3.5 h-3.5" /></button>
                            </>
                          )}
                          <button type="button" onClick={() => setDeleteTarget(c)} title="Delete" className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Campaign: ${editing.name}` : 'Create Campaign'} maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Campaign Name *</label>
              <input {...register('name')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
              {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Subtitle</label>
              <input {...register('subtitle')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Campaign Type</label>
              <select {...register('type')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {CAMPAIGN_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Channel *</label>
              <input {...register('channel')} placeholder="Paid Search, Social Media, Email..." className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select {...register('status')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {CAMPAIGN_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Budget</label>
              <input type="number" {...register('budget')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Spend</label>
              <input type="number" {...register('spend')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Impressions</label>
              <input type="number" {...register('impressions')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Clicks</label>
              <input type="number" {...register('clicks')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Conversions</label>
              <input type="number" {...register('conversions')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Revenue</label>
              <input type="number" {...register('revenue')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Target Audience</label>
              <input {...register('targetAudience')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Campaign Objective</label>
            <input {...register('objective')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">Cancel</button>
            <button type="submit" disabled={submitting} className="px-5 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
              {submitting ? 'Saving...' : 'Save Campaign'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Campaign"
        message={`Delete campaign "${deleteTarget?.name}"? This cannot be undone.`}
        loading={submitting}
      />
    </div>
  );
}
