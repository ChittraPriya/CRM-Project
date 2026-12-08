import React, { useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Plus,
  Search,
  Download,
  Upload,
  LayoutGrid,
  List,
  Trash2,
  Edit3,
  Eye,
  CheckSquare,
} from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { Lead, LeadSource, LeadStatus, PriorityLevel } from '../../types/crm';
import { leadSchema } from '../../utils/validation';
import { formatCurrency, downloadCsv } from '../../utils/format';
import { canCreateSalesRecord, canManageAllSales, canWriteSalesRecord } from '../../utils/permissions';
import { Modal, ConfirmDialog } from '../../components/common/Modal';

type LeadFormValues = z.infer<typeof leadSchema>;

const LEAD_STATUSES: LeadStatus[] = [
  'New',
  'Contacted',
  'Qualified',
  'Proposal Sent',
  'Negotiation',
  'Converted',
  'Lost',
];

const LEAD_SOURCES: LeadSource[] = [
  'Website',
  'Social Media',
  'Paid Ads',
  'Referral',
  'Email',
  'Events',
  'Manual Entry',
];

const PRIORITIES: PriorityLevel[] = ['Low', 'Medium', 'High', 'Urgent'];

export function LeadsPage() {
  const { leads, members, activeOrg, firebaseUser, profile, role, createRecord, updateRecord, deleteRecord, notify } =
    useCrm();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [editingLead, setEditingLead] = useState<Lead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [ownerOverride, setOwnerOverride] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const currency = activeOrg?.currency || 'USD';
  const uid = firebaseUser?.uid || '';

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema) as never,
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      company: '',
      title: '',
      source: 'Website',
      status: 'New',
      priority: 'Medium',
      score: 70,
      expectedRevenue: 10000,
      nextFollowUpAt: '',
      notes: '',
    },
  });

  const openCreateModal = () => {
    setEditingLead(null);
    setOwnerOverride(uid);
    reset({
      name: '',
      email: '',
      phone: '',
      company: '',
      title: '',
      source: 'Website',
      status: 'New',
      priority: 'Medium',
      score: 70,
      expectedRevenue: 10000,
      nextFollowUpAt: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (lead: Lead) => {
    setEditingLead(lead);
    setOwnerOverride(lead.ownerId);
    reset({
      name: lead.name,
      email: lead.email,
      phone: lead.phone || '',
      company: lead.company || '',
      title: lead.title || '',
      source: lead.source,
      status: lead.status,
      priority: lead.priority,
      score: lead.score,
      expectedRevenue: lead.expectedRevenue,
      nextFollowUpAt: lead.nextFollowUpAt || '',
      notes: lead.notes || '',
    });
    setModalOpen(true);
  };

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (q && !l.name.toLowerCase().includes(q) && !l.email.toLowerCase().includes(q) && !(l.company || '').toLowerCase().includes(q)) {
        return false;
      }
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (sourceFilter !== 'ALL' && l.source !== sourceFilter) return false;
      if (priorityFilter !== 'ALL' && l.priority !== priorityFilter) return false;
      return true;
    });
  }, [leads, search, statusFilter, sourceFilter, priorityFilter]);

  const onSubmit = async (values: LeadFormValues) => {
    setSubmitting(true);
    try {
      const assignedMember = members.find((m) => m.uid === ownerOverride);
      const ownerId = canManageAllSales(role) && ownerOverride ? ownerOverride : uid;
      const ownerName = assignedMember?.displayName || profile?.displayName || 'Owner';

      if (editingLead) {
        const patch: Record<string, unknown> = { ...values };
        if (canManageAllSales(role)) {
          patch.ownerId = ownerId;
          patch.ownerName = ownerName;
        }
        await updateRecord('leads', editingLead.id, patch, 'update_lead');
        notify(`Lead "${values.name}" updated`);
      } else {
        await createRecord('leads', {
          ...values,
          ownerId,
          ownerName,
          lastContactedAt: new Date().toISOString().slice(0, 10),
          isDemo: false,
        }, 'create_lead');
        notify(`Lead "${values.name}" created`);
      }
      setModalOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save lead', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await deleteRecord('leads', deleteTarget.id, 'delete_lead');
      notify(`Lead "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to delete lead', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkStatus = async (status: LeadStatus) => {
    if (selectedIds.length === 0) return;
    for (const id of selectedIds) {
      const target = leads.find((l) => l.id === id);
      if (target && canWriteSalesRecord(role, target.ownerId, uid)) {
        await updateRecord('leads', id, { status }, 'bulk_update_lead');
      }
    }
    setSelectedIds([]);
    notify(`Updated selected leads to ${status}`);
  };

  const handleExportCsv = () => {
    downloadCsv(
      'nexa-leads.csv',
      ['Name', 'Email', 'Phone', 'Company', 'Title', 'Source', 'Status', 'Priority', 'Score', 'Expected Revenue', 'Owner'],
      filteredLeads.map((l) => [
        l.name,
        l.email,
        l.phone,
        l.company,
        l.title,
        l.source,
        l.status,
        l.priority,
        l.score,
        l.expectedRevenue,
        l.ownerName,
      ])
    );
    notify('Exported leads CSV');
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    let imported = 0;
    for (const line of lines.slice(1, 26)) {
      const cols = line.split(',').map((c) => c.replace(/^"|"$/g, '').trim());
      if (cols[0] && cols[1] && cols[1].includes('@')) {
        await createRecord('leads', {
          name: cols[0].slice(0, 120),
          email: cols[1].slice(0, 200),
          company: (cols[2] || '').slice(0, 120),
          source: 'Manual Entry',
          status: 'New',
          priority: 'Medium',
          score: 65,
          expectedRevenue: Number(cols[3]) || 5000,
          ownerId: uid,
          ownerName: profile?.displayName || 'Owner',
          isDemo: false,
        }, 'import_lead_csv');
        imported++;
      }
    }
    notify(`Imported ${imported} lead(s) from CSV`);
    e.target.value = '';
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Leads Management</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            {filteredLeads.length} leads · Track qualification scores, sources, and follow-ups.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)]">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'table' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'
              }`}
            >
              <List className="w-3.5 h-3.5" /> Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'kanban' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" /> Kanban
            </button>
          </div>

          <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleImportCsv} />
          {canCreateSalesRecord(role) && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs font-semibold hover:border-purple-300 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" /> Import CSV
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs font-semibold hover:border-purple-300 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          {canCreateSalesRecord(role) && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg shadow-xs cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Lead
            </button>
          )}
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="nexa-card p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-[var(--nexa-text-muted)] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, company..."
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
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            aria-label="Filter source"
            className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs cursor-pointer"
          >
            <option value="ALL">All Sources</option>
            {LEAD_SOURCES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter priority"
            className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs cursor-pointer"
          >
            <option value="ALL">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[var(--nexa-primary)]">
              <CheckSquare className="w-3.5 h-3.5 inline mr-1" />
              {selectedIds.length} selected
            </span>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleBulkStatus(e.target.value as LeadStatus);
                e.target.value = '';
              }}
              aria-label="Bulk update lead status"
              className="px-3 py-1.5 rounded-xl bg-purple-50 dark:bg-purple-900/30 border border-purple-200 text-xs font-semibold cursor-pointer"
            >
              <option value="" disabled>Bulk Move Status...</option>
              {LEAD_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Table or Kanban */}
      {viewMode === 'table' ? (
        <div className="nexa-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--nexa-border)] text-[11px] font-semibold text-[var(--nexa-text-muted)]">
                <th className="py-3 px-4 w-8">
                  <input
                    type="checkbox"
                    aria-label="Select all leads"
                    checked={selectedIds.length > 0 && selectedIds.length === filteredLeads.length}
                    onChange={(e) =>
                      setSelectedIds(e.target.checked ? filteredLeads.map((l) => l.id) : [])
                    }
                  />
                </th>
                <th className="py-3 px-3">Lead</th>
                <th className="py-3 px-3">Company</th>
                <th className="py-3 px-3">Source</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Priority</th>
                <th className="py-3 px-3 text-right">Score</th>
                <th className="py-3 px-3 text-right">Exp. Revenue</th>
                <th className="py-3 px-3">Next Follow-Up</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--nexa-border)] text-xs">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-[var(--nexa-text-muted)]">
                    No leads found. Click “Add Lead” to create one.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const canEdit = canWriteSalesRecord(role, lead.ownerId, uid);
                  return (
                    <tr key={lead.id} className="hover:bg-purple-50/40 dark:hover:bg-purple-900/15">
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(lead.id)}
                          onChange={() => toggleSelect(lead.id)}
                          aria-label={`Select ${lead.name}`}
                        />
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/leads/${lead.id}`)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-semibold text-[var(--nexa-text)] group-hover:text-[var(--nexa-primary)]">
                            {lead.name}
                          </p>
                          <p className="text-[11px] text-[var(--nexa-text-muted)]">{lead.email}</p>
                        </button>
                      </td>
                      <td className="py-3 px-3 text-[var(--nexa-text)]">{lead.company || '—'}</td>
                      <td className="py-3 px-3 text-[var(--nexa-text-muted)]">{lead.source}</td>
                      <td className="py-3 px-3 font-semibold text-[var(--nexa-primary)]">{lead.status}</td>
                      <td className="py-3 px-3">
                        <span
                          className={`font-semibold ${
                            lead.priority === 'Urgent'
                              ? 'text-[#EF4444]'
                              : lead.priority === 'High'
                              ? 'text-[#D97706]'
                              : 'text-[var(--nexa-text-muted)]'
                          }`}
                        >
                          {lead.priority}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums">{lead.score}</td>
                      <td className="py-3 px-3 text-right font-semibold tabular-nums">
                        {formatCurrency(lead.expectedRevenue, currency)}
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[var(--nexa-text-muted)]">
                        {lead.nextFollowUpAt || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => navigate(`/leads/${lead.id}`)}
                            title="View lead details"
                            className="p-1.5 rounded-lg hover:bg-purple-100/60 dark:hover:bg-purple-900/30 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(lead)}
                                title="Edit lead"
                                className="p-1.5 rounded-lg hover:bg-purple-100/60 dark:hover:bg-purple-900/30 cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(lead)}
                                title="Delete lead"
                                className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-7 gap-3">
          {LEAD_STATUSES.map((status) => {
            const colLeads = filteredLeads.filter((l) => l.status === status);
            return (
              <div
                key={status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={async (e) => {
                  const id = e.dataTransfer.getData('text/lead-id');
                  const target = leads.find((l) => l.id === id);
                  if (target && canWriteSalesRecord(role, target.ownerId, uid) && target.status !== status) {
                    await updateRecord('leads', id, { status }, 'move_lead_status');
                    notify(`Moved "${target.name}" to ${status}`);
                  }
                }}
                className="nexa-card p-3 flex flex-col min-h-[360px]"
              >
                <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[var(--nexa-border)]">
                  <span className="text-xs font-bold text-[var(--nexa-text)]">{status}</span>
                  <span className="text-[11px] font-semibold text-[var(--nexa-text-muted)] tabular-nums">
                    {colLeads.length}
                  </span>
                </div>
                <div className="space-y-2 flex-1">
                  {colLeads.map((lead) => (
                    <div
                      key={lead.id}
                      draggable={canWriteSalesRecord(role, lead.ownerId, uid)}
                      onDragStart={(e) => e.dataTransfer.setData('text/lead-id', lead.id)}
                      onClick={() => navigate(`/leads/${lead.id}`)}
                      className="p-3 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] hover:border-purple-300 cursor-pointer transition-colors"
                    >
                      <p className="text-xs font-bold text-[var(--nexa-text)] truncate">{lead.name}</p>
                      <p className="text-[11px] text-[var(--nexa-text-muted)] truncate">
                        {lead.company || lead.email}
                      </p>
                      <div className="flex items-center justify-between mt-2 text-[11px]">
                        <span className="font-semibold text-[var(--nexa-primary)] tabular-nums">
                          {formatCurrency(lead.expectedRevenue, currency)}
                        </span>
                        <span className="text-[var(--nexa-text-muted)] tabular-nums">
                          Score {lead.score}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingLead ? `Edit Lead: ${editingLead.name}` : 'Create New Lead'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input
                {...register('name')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
              {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email *</label>
              <input
                {...register('email')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
              {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Company</label>
              <input
                {...register('company')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Job Title</label>
              <input
                {...register('title')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input
                {...register('phone')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Source</label>
              <select
                {...register('source')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              >
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Status</label>
              <select
                {...register('status')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              >
                {LEAD_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Priority</label>
              <select
                {...register('priority')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              >
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Lead Score (0-100)</label>
              <input
                type="number"
                {...register('score')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Expected Revenue</label>
              <input
                type="number"
                {...register('expectedRevenue')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Next Follow-Up Date</label>
              <input
                type="date"
                {...register('nextFollowUpAt')}
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
            </div>
            {canManageAllSales(role) && (
              <div>
                <label className="block text-xs font-semibold mb-1">Lead Owner</label>
                <select
                  value={ownerOverride}
                  onChange={(e) => setOwnerOverride(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
                >
                  {members.map((m) => (
                    <option key={m.uid} value={m.uid}>{m.displayName}</option>
                  ))}
                </select>
              </div>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Notes</label>
            <textarea
              rows={3}
              {...register('notes')}
              className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg disabled:opacity-50 cursor-pointer"
            >
              {submitting ? 'Saving...' : editingLead ? 'Save Changes' : 'Create Lead'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Lead"
        message={`Are you sure you want to delete "${deleteTarget?.name}"? This action cannot be undone.`}
        loading={submitting}
      />
    </div>
  );
}
