import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Kanban, List, Edit3, Trash2, Search } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { Deal, DealStage } from '../../types/crm';
import { dealSchema } from '../../utils/validation';
import { formatCurrency } from '../../utils/format';
import { canCreateSalesRecord, canManageAllSales, canWriteSalesRecord } from '../../utils/permissions';
import { Modal, ConfirmDialog } from '../../components/common/Modal';

type DealFormValues = z.infer<typeof dealSchema>;

const STAGES: DealStage[] = [
  'New Opportunity',
  'Qualified',
  'Discovery',
  'Proposal',
  'Negotiation',
  'Won',
  'Lost',
];

const STAGE_DEFAULT_PROB: Record<DealStage, number> = {
  'New Opportunity': 20,
  Qualified: 35,
  Discovery: 50,
  Proposal: 65,
  Negotiation: 80,
  Won: 100,
  Lost: 0,
};

export function DealsPage({ defaultView = 'pipeline' }: { defaultView?: 'pipeline' | 'table' }) {
  const { deals, activeOrg, firebaseUser, profile, role, createRecord, updateRecord, deleteRecord, notify } = useCrm();
  const [searchParams] = useSearchParams();

  const [view, setView] = useState<'pipeline' | 'table'>(defaultView);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [editing, setEditing] = useState<Deal | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Deal | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const uid = firebaseUser?.uid || '';
  const currency = activeOrg?.currency || 'USD';

  const { register, handleSubmit, reset, formState: { errors } } = useForm<DealFormValues>({
    resolver: zodResolver(dealSchema) as never,
    defaultValues: { name: '', companyName: '', contactName: '', value: 15000, expectedCloseDate: '', stage: 'New Opportunity', probability: 20, source: 'Website', notes: '' },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return deals;
    return deals.filter(
      (d) =>
        d.name.toLowerCase().includes(q) ||
        (d.companyName || '').toLowerCase().includes(q) ||
        (d.contactName || '').toLowerCase().includes(q)
    );
  }, [deals, search]);

  const metrics = useMemo(() => {
    const open = filtered.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
    const won = filtered.filter((d) => d.stage === 'Won');
    const lost = filtered.filter((d) => d.stage === 'Lost');
    const totalPipeline = open.reduce((s, d) => s + d.value, 0);
    const weightedForecast = open.reduce((s, d) => s + (d.value * (d.probability || 0)) / 100, 0);
    const wonRevenue = won.reduce((s, d) => s + d.value, 0);
    const lostRevenue = lost.reduce((s, d) => s + d.value, 0);
    return { totalPipeline, weightedForecast, wonRevenue, lostRevenue };
  }, [filtered]);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', companyName: '', contactName: '', value: 15000, expectedCloseDate: '', stage: 'New Opportunity', probability: 20, source: 'Website', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (d: Deal) => {
    setEditing(d);
    reset({
      name: d.name,
      companyName: d.companyName || '',
      contactName: d.contactName || '',
      value: d.value,
      expectedCloseDate: d.expectedCloseDate || '',
      stage: d.stage,
      probability: d.probability,
      source: d.source || '',
      notes: d.notes || '',
    });
    setModalOpen(true);
  };

  const handleMoveStage = async (dealId: string, nextStage: DealStage) => {
    const target = deals.find((d) => d.id === dealId);
    if (!target) return;
    if (!canWriteSalesRecord(role, target.ownerId, uid)) {
      notify('You do not have permission to update this deal.', 'error');
      return;
    }
    if ((target.stage === 'Won' || target.stage === 'Lost') && !canManageAllSales(role)) {
      notify('Closed Won/Lost deals can only be reopened by a Sales Manager or Admin.', 'error');
      return;
    }
    await updateRecord(
      'deals',
      dealId,
      { stage: nextStage, probability: STAGE_DEFAULT_PROB[nextStage] },
      'move_deal_stage'
    );
    notify(`Moved "${target.name}" to ${nextStage}`);
  };

  const onSubmit = async (values: DealFormValues) => {
    setSubmitting(true);
    try {
      if (editing) {
        await updateRecord('deals', editing.id, values, 'update_deal');
        notify(`Deal "${values.name}" updated`);
      } else {
        await createRecord('deals', {
          ...values,
          ownerId: uid,
          ownerName: profile?.displayName || 'Owner',
          isDemo: false,
        }, 'create_deal');
        notify(`Deal "${values.name}" created`);
      }
      setModalOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save deal', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await deleteRecord('deals', deleteTarget.id, 'delete_deal');
      notify(`Deleted deal "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">
            {view === 'pipeline' ? 'Sales Pipeline' : 'Deals & Opportunities'}
          </h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            Drag and drop opportunities across pipeline stages to update live revenue forecasts.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)]">
            <button
              type="button"
              onClick={() => setView('pipeline')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                view === 'pipeline' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" /> Pipeline
            </button>
            <button
              type="button"
              onClick={() => setView('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                view === 'table' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Table
            </button>
          </div>
          {canCreateSalesRecord(role) && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
            >
              <Plus className="w-4 h-4" /> New Deal
            </button>
          )}
        </div>
      </div>

      {/* Pipeline Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="nexa-card p-4">
          <p className="text-xs text-[var(--nexa-text-muted)]">Total Open Pipeline</p>
          <p className="text-xl font-extrabold tabular-nums mt-1">{formatCurrency(metrics.totalPipeline, currency)}</p>
        </div>
        <div className="nexa-card p-4">
          <p className="text-xs text-[var(--nexa-text-muted)]">Weighted Forecast</p>
          <p className="text-xl font-extrabold tabular-nums mt-1 text-[var(--nexa-primary)]">
            {formatCurrency(metrics.weightedForecast, currency)}
          </p>
        </div>
        <div className="nexa-card p-4">
          <p className="text-xs text-[var(--nexa-text-muted)]">Won Revenue</p>
          <p className="text-xl font-extrabold tabular-nums mt-1 text-[#16A36A]">
            {formatCurrency(metrics.wonRevenue, currency)}
          </p>
        </div>
        <div className="nexa-card p-4">
          <p className="text-xs text-[var(--nexa-text-muted)]">Lost Revenue</p>
          <p className="text-xl font-extrabold tabular-nums mt-1 text-[#EF4444]">
            {formatCurrency(metrics.lostRevenue, currency)}
          </p>
        </div>
      </div>

      <div className="nexa-card p-4">
        <div className="relative max-w-sm">
          <Search className="w-3.5 h-3.5 text-[var(--nexa-text-muted)] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search deals, companies, or contacts..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
          />
        </div>
      </div>

      {view === 'pipeline' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
          {STAGES.map((stage) => {
            const stageDeals = filtered.filter((d) => d.stage === stage);
            const stageSum = stageDeals.reduce((s, d) => s + d.value, 0);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const id = e.dataTransfer.getData('text/deal-id');
                  if (id) handleMoveStage(id, stage);
                }}
                className="nexa-card p-3 flex flex-col min-h-[420px]"
              >
                <div className="pb-2.5 mb-2.5 border-b border-[var(--nexa-border)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[var(--nexa-text)]">{stage}</span>
                    <span className="text-[11px] font-semibold text-[var(--nexa-text-muted)] tabular-nums">
                      {stageDeals.length}
                    </span>
                  </div>
                  <p className="text-[11px] font-semibold text-[var(--nexa-primary)] tabular-nums mt-0.5">
                    {formatCurrency(stageSum, currency)}
                  </p>
                </div>

                <div className="space-y-2.5 flex-1">
                  {stageDeals.map((deal) => (
                    <div
                      key={deal.id}
                      draggable={canWriteSalesRecord(role, deal.ownerId, uid)}
                      onDragStart={(e) => e.dataTransfer.setData('text/deal-id', deal.id)}
                      className="p-3 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] hover:border-purple-300 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <p className="text-xs font-bold text-[var(--nexa-text)] leading-snug">{deal.name}</p>
                        {canWriteSalesRecord(role, deal.ownerId, uid) && (
                          <button type="button" onClick={() => openEdit(deal)} className="p-1 text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] cursor-pointer" title="Edit deal">
                            <Edit3 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--nexa-text-muted)] mt-0.5 truncate">
                        {deal.companyName || deal.contactName || 'Direct Opportunity'}
                      </p>
                      <div className="flex items-center justify-between mt-2.5 text-[11px]">
                        <span className="font-extrabold text-[var(--nexa-text)] tabular-nums">
                          {formatCurrency(deal.value, currency)}
                        </span>
                        <span className="text-[var(--nexa-text-muted)] tabular-nums">{deal.probability}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="nexa-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--nexa-border)] text-[11px] font-semibold text-[var(--nexa-text-muted)]">
                <th className="py-3 px-4">Deal</th>
                <th className="py-3 px-3">Company</th>
                <th className="py-3 px-3">Stage</th>
                <th className="py-3 px-3 text-right">Probability</th>
                <th className="py-3 px-3 text-right">Value</th>
                <th className="py-3 px-3">Close Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--nexa-border)] text-xs">
              {filtered.map((deal) => (
                <tr key={deal.id} className="hover:bg-purple-50/40 dark:hover:bg-purple-900/15">
                  <td className="py-3.5 px-4 font-semibold">{deal.name}</td>
                  <td className="py-3.5 px-3 text-[var(--nexa-text-muted)]">{deal.companyName || '—'}</td>
                  <td className="py-3.5 px-3 font-semibold text-[var(--nexa-primary)]">{deal.stage}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums">{deal.probability}%</td>
                  <td className="py-3.5 px-3 text-right font-bold tabular-nums">{formatCurrency(deal.value, currency)}</td>
                  <td className="py-3.5 px-3 tabular-nums text-[var(--nexa-text-muted)]">{deal.expectedCloseDate || '—'}</td>
                  <td className="py-3.5 px-4 text-right">
                    {canWriteSalesRecord(role, deal.ownerId, uid) && (
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => openEdit(deal)} className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer" title="Edit deal">
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => setDeleteTarget(deal)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer" title="Delete deal">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit Deal: ${editing.name}` : 'Create Deal'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Deal Name *</label>
              <input {...register('name')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
              {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Value *</label>
              <input type="number" {...register('value')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Company</label>
              <input {...register('companyName')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Contact</label>
              <input {...register('contactName')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Stage</label>
              <select {...register('stage')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Probability (%)</label>
              <input type="number" {...register('probability')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Expected Close Date</label>
              <input type="date" {...register('expectedCloseDate')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Source</label>
              <input {...register('source')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Notes</label>
            <textarea rows={2} {...register('notes')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">Cancel</button>
            <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">Save Deal</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Deal"
        message={`Delete deal "${deleteTarget?.name}"?`}
        loading={submitting}
      />
    </div>
  );
}
