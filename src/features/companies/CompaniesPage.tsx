import React, { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Building2, Globe, Edit3, Trash2 } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { Company, CompanySize } from '../../types/crm';
import { companySchema } from '../../utils/validation';
import { canCreateSalesRecord, canManageAllSales, canWriteSalesRecord } from '../../utils/permissions';
import { formatCurrency } from '../../utils/format';
import { Modal, ConfirmDialog } from '../../components/common/Modal';

type CompanyFormValues = z.infer<typeof companySchema>;
const SIZES: CompanySize[] = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'];

export function CompaniesPage() {
  const { companies, contacts, deals, activeOrg, firebaseUser, profile, role, createRecord, updateRecord, deleteRecord, notify } =
    useCrm();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Company | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const uid = firebaseUser?.uid || '';
  const currency = activeOrg?.currency || 'USD';

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema) as never,
    defaultValues: { name: '', industry: '', website: '', size: '51-200', address: '', revenueRange: '$10M–$25M', notes: '' },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter(
      (c) => c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q)
    );
  }, [companies, search]);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', industry: 'SaaS', website: '', size: '51-200', address: '', revenueRange: '$10M–$25M', notes: '' });
    setModalOpen(true);
  };

  const openEdit = (c: Company) => {
    setEditing(c);
    reset({
      name: c.name,
      industry: c.industry,
      website: c.website || '',
      size: c.size,
      address: c.address || '',
      revenueRange: c.revenueRange || '',
      notes: c.notes || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: CompanyFormValues) => {
    setSubmitting(true);
    try {
      if (editing) {
        await updateRecord('companies', editing.id, values, 'update_company');
        notify(`Company "${values.name}" updated`);
      } else {
        await createRecord('companies', {
          ...values,
          ownerId: uid,
          ownerName: profile?.displayName || 'Owner',
          isDemo: false,
        }, 'create_company');
        notify(`Company "${values.name}" created`);
      }
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await deleteRecord('companies', deleteTarget.id, 'delete_company');
      notify(`Company "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Companies</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            {filtered.length} B2B accounts · Track account size, associated contacts, and deal value.
          </p>
        </div>
        {canCreateSalesRecord(role) && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Company
          </button>
        )}
      </div>

      <div className="nexa-card p-4">
        <div className="relative max-w-sm">
          <Search className="w-3.5 h-3.5 text-[var(--nexa-text-muted)] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search companies or industries..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {filtered.map((comp) => {
          const linkedContacts = contacts.filter((ct) => ct.companyId === comp.id || ct.companyName === comp.name).length;
          const linkedDeals = deals.filter((dl) => dl.companyId === comp.id || dl.companyName === comp.name);
          const totalDealVal = linkedDeals.reduce((s, d) => s + d.value, 0);
          return (
            <div key={comp.id} className="nexa-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F3E8FF] dark:bg-purple-900/40 text-[var(--nexa-primary)] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--nexa-text)]">{comp.name}</h3>
                      <p className="text-xs text-[var(--nexa-text-muted)]">{comp.industry} · {comp.size} employees</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    {canWriteSalesRecord(role, comp.ownerId, uid) && (
                      <button type="button" onClick={() => openEdit(comp)} className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer" title="Edit company">
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {canManageAllSales(role) && (
                      <button type="button" onClick={() => setDeleteTarget(comp)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer" title="Delete company">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                {comp.website && (
                  <p className="text-xs text-[var(--nexa-primary)] flex items-center gap-1.5 mt-3">
                    <Globe className="w-3.5 h-3.5" /> {comp.website}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[var(--nexa-border)] text-xs">
                <div>
                  <p className="text-[11px] text-[var(--nexa-text-muted)]">Contacts</p>
                  <p className="font-bold tabular-nums">{linkedContacts}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--nexa-text-muted)]">Deals</p>
                  <p className="font-bold tabular-nums">{linkedDeals.length}</p>
                </div>
                <div>
                  <p className="text-[11px] text-[var(--nexa-text-muted)]">Pipeline</p>
                  <p className="font-bold tabular-nums">{formatCurrency(totalDealVal, currency)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Company' : 'New Company'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Company Name *</label>
              <input {...register('name')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
              {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Industry *</label>
              <input {...register('industry')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Size</label>
              <select {...register('size')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                {SIZES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Revenue Range</label>
              <input {...register('revenueRange')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Website</label>
              <input {...register('website')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Location</label>
              <input {...register('address')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">Cancel</button>
            <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">Save Company</button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Company"
        message={`Delete company "${deleteTarget?.name}"?`}
        loading={submitting}
      />
    </div>
  );
}
