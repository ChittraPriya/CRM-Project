import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Plus, Search, Download, Edit3, Trash2, Mail, MapPin, Briefcase } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { Contact } from '../../types/crm';
import { contactSchema } from '../../utils/validation';
import { downloadCsv, formatCurrency } from '../../utils/format';
import { canCreateSalesRecord, canWriteSalesRecord } from '../../utils/permissions';
import { Modal, ConfirmDialog } from '../../components/common/Modal';

type ContactFormValues = z.infer<typeof contactSchema>;

export function ContactsPage() {
  const { contacts, deals, activities, activeOrg, firebaseUser, profile, role, createRecord, updateRecord, deleteRecord, notify } =
    useCrm();
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [editing, setEditing] = useState<Contact | null>(null);
  const [viewing, setViewing] = useState<Contact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const uid = firebaseUser?.uid || '';
  const currency = activeOrg?.currency || 'USD';

  const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema) as never,
    defaultValues: { name: '', email: '', phone: '', companyName: '', jobTitle: '', location: '', lifetimeValue: 0, engagementScore: 70, notes: '' },
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.companyName || '').toLowerCase().includes(q) ||
        (c.location || '').toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const openCreate = () => {
    setEditing(null);
    reset({ name: '', email: '', phone: '', companyName: '', jobTitle: '', location: '', lifetimeValue: 0, engagementScore: 75, notes: '' });
    setModalOpen(true);
  };

  const openEdit = (c: Contact) => {
    setEditing(c);
    reset({
      name: c.name,
      email: c.email,
      phone: c.phone || '',
      companyName: c.companyName || '',
      jobTitle: c.jobTitle || '',
      location: c.location || '',
      lifetimeValue: c.lifetimeValue || 0,
      engagementScore: c.engagementScore || 70,
      notes: c.notes || '',
    });
    setModalOpen(true);
  };

  const onSubmit = async (values: ContactFormValues) => {
    setSubmitting(true);
    try {
      if (editing) {
        await updateRecord('contacts', editing.id, values, 'update_contact');
        notify(`Contact "${values.name}" updated`);
      } else {
        await createRecord('contacts', {
          ...values,
          ownerId: uid,
          ownerName: profile?.displayName || 'Owner',
          tags: ['Active'],
          isDemo: false,
        }, 'create_contact');
        notify(`Contact "${values.name}" created`);
      }
      setModalOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save contact', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setSubmitting(true);
    try {
      await deleteRecord('contacts', deleteTarget.id, 'delete_contact');
      notify(`Deleted contact "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Contacts</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            {filtered.length} contacts · Customer profiles, lifetime value, and communication history.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                'nexa-contacts.csv',
                ['Name', 'Email', 'Phone', 'Company', 'Title', 'Location', 'LTV'],
                filtered.map((c) => [c.name, c.email, c.phone, c.companyName, c.jobTitle, c.location, c.lifetimeValue])
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          {canCreateSalesRecord(role) && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Contact
            </button>
          )}
        </div>
      </div>

      <div className="nexa-card p-4">
        <div className="relative max-w-sm">
          <Search className="w-3.5 h-3.5 text-[var(--nexa-text-muted)] absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contacts by name, email, company..."
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
          />
        </div>
      </div>

      <div className="nexa-card overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--nexa-border)] text-[11px] font-semibold text-[var(--nexa-text-muted)]">
              <th className="py-3 px-4">Contact</th>
              <th className="py-3 px-3">Company & Role</th>
              <th className="py-3 px-3">Location</th>
              <th className="py-3 px-3 text-right">Engagement</th>
              <th className="py-3 px-3 text-right">Lifetime Value</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--nexa-border)] text-xs">
            {filtered.map((c) => {
              const canEdit = canWriteSalesRecord(role, c.ownerId, uid);
              return (
                <tr key={c.id} className="hover:bg-purple-50/40 dark:hover:bg-purple-900/15">
                  <td className="py-3.5 px-4">
                    <button type="button" onClick={() => setViewing(c)} className="text-left group cursor-pointer">
                      <p className="font-semibold text-[var(--nexa-text)] group-hover:text-[var(--nexa-primary)]">{c.name}</p>
                      <p className="text-[11px] text-[var(--nexa-text-muted)]">{c.email}</p>
                    </button>
                  </td>
                  <td className="py-3.5 px-3">
                    <p className="font-medium text-[var(--nexa-text)]">{c.companyName || '—'}</p>
                    <p className="text-[11px] text-[var(--nexa-text-muted)]">{c.jobTitle || '—'}</p>
                  </td>
                  <td className="py-3.5 px-3 text-[var(--nexa-text-muted)]">{c.location || '—'}</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-semibold">{c.engagementScore ?? 70}%</td>
                  <td className="py-3.5 px-3 text-right tabular-nums font-bold">
                    {formatCurrency(c.lifetimeValue || 0, currency)}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      {canEdit && (
                        <>
                          <button type="button" onClick={() => openEdit(c)} className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer" title="Edit contact">
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(c)} className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer" title="Delete contact">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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

      {/* Contact Profile Drawer Modal */}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={viewing?.name || ''} subtitle={viewing?.jobTitle}>
        {viewing && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-[var(--nexa-bg)]">
              <div className="flex items-center gap-2"><Mail className="w-3.5 h-3.5 text-[var(--nexa-primary)]" /> {viewing.email}</div>
              <div className="flex items-center gap-2"><Briefcase className="w-3.5 h-3.5 text-[var(--nexa-primary)]" /> {viewing.companyName || 'No company'}</div>
              <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 text-[var(--nexa-primary)]" /> {viewing.location || 'Remote'}</div>
              <div className="font-bold tabular-nums">LTV: {formatCurrency(viewing.lifetimeValue || 0, currency)}</div>
            </div>
            <div>
              <p className="font-bold mb-1.5">Related Deals</p>
              {deals.filter((d) => d.contactId === viewing.id || d.contactName === viewing.name).map((d) => (
                <div key={d.id} className="flex justify-between py-1.5 border-b border-[var(--nexa-border)]">
                  <span>{d.name} ({d.stage})</span>
                  <span className="font-bold tabular-nums">{formatCurrency(d.value, currency)}</span>
                </div>
              ))}
              {deals.filter((d) => d.contactId === viewing.id || d.contactName === viewing.name).length === 0 && (
                <p className="text-[var(--nexa-text-muted)]">No linked deals yet.</p>
              )}
            </div>
            <div>
              <p className="font-bold mb-1.5">Recent Communication</p>
              {activities.filter((a) => a.relatedId === viewing.id).map((a) => (
                <p key={a.id} className="py-1 text-[var(--nexa-text-muted)]">{a.occurredAt} · {a.type}: {a.subject}</p>
              ))}
            </div>
          </div>
        )}
      </Modal>

      {/* Create / Edit Modal */}
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Contact' : 'New Contact'}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Full Name *</label>
              <input {...register('name')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
              {errors.name && <p className="text-[11px] text-red-500 mt-1">{errors.name.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Email *</label>
              <input {...register('email')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
              {errors.email && <p className="text-[11px] text-red-500 mt-1">{errors.email.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Phone</label>
              <input {...register('phone')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Company</label>
              <input {...register('companyName')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Job Title</label>
              <input {...register('jobTitle')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Location</label>
              <input {...register('location')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Lifetime Value</label>
              <input type="number" {...register('lifetimeValue')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Engagement Score</label>
              <input type="number" {...register('engagementScore')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Notes</label>
            <textarea rows={2} {...register('notes')} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">Cancel</button>
            <button type="submit" disabled={submitting} className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
              {submitting ? 'Saving...' : 'Save Contact'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Contact"
        message={`Delete contact "${deleteTarget?.name}"?`}
        loading={submitting}
      />
    </div>
  );
}
