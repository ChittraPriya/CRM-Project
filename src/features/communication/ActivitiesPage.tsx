import React, { useMemo, useState } from 'react';
import { Plus, Phone, Mail, Calendar, MessageSquare, Clock } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { ActivityType } from '../../types/crm';
import { canManageTasks } from '../../utils/permissions';

export function ActivitiesPage({ mode = 'activities' }: { mode?: 'inbox' | 'activities' }) {
  const { activities, leads, contacts, deals, firebaseUser, profile, role, createRecord, notify } = useCrm();
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [type, setType] = useState<ActivityType>('Note');
  const [subject, setSubject] = useState('');
  const [summary, setSummary] = useState('');
  const [relatedType, setRelatedType] = useState<'Lead' | 'Contact' | 'Deal'>('Lead');
  const [relatedId, setRelatedId] = useState('');

  const canWrite = canManageTasks(role);

  const entityChoices = useMemo(() => {
    if (relatedType === 'Lead') return leads.map((l) => ({ id: l.id, name: l.name }));
    if (relatedType === 'Contact') return contacts.map((c) => ({ id: c.id, name: c.name }));
    return deals.map((d) => ({ id: d.id, name: d.name }));
  }, [relatedType, leads, contacts, deals]);

  const filtered = useMemo(() => {
    return activities
      .filter((a) => (mode === 'inbox' ? a.type === 'Email' || a.type === 'Follow-up' : true))
      .filter((a) => (typeFilter === 'ALL' ? true : a.type === typeFilter))
      .sort((a, b) => (b.occurredAt || '').localeCompare(a.occurredAt || ''));
  }, [activities, mode, typeFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !firebaseUser) return;
    const chosen = entityChoices.find((x) => x.id === relatedId) || entityChoices[0];
    if (!chosen) {
      notify('Create a lead, contact, or deal first to link an activity.', 'error');
      return;
    }
    await createRecord('activities', {
      type,
      subject: subject.trim(),
      summary: summary.trim(),
      relatedType,
      relatedId: chosen.id,
      relatedName: chosen.name,
      actorId: firebaseUser.uid,
      actorName: profile?.displayName || 'User',
      occurredAt: new Date().toISOString().slice(0, 10),
      isDemo: false,
    }, 'log_activity', { noUpdatedAt: true });
    setSubject('');
    setSummary('');
    notify('Activity logged to timeline');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">
          {mode === 'inbox' ? 'Communication Inbox (CRM Log)' : 'Activity Timeline'}
        </h1>
        <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
          {mode === 'inbox'
            ? 'Logged email and follow-up touchpoints across CRM records. External email sync requires a configured provider.'
            : 'Chronological record of calls, emails, meetings, and notes.'}
        </p>
      </div>

      {canWrite && (
        <form onSubmit={handleCreate} className="nexa-card p-5 space-y-3">
          <h2 className="text-sm font-bold">Record New Interaction</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select value={type} onChange={(e) => setType(e.target.value as ActivityType)} className="px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
              {(['Note', 'Call', 'Email', 'Meeting', 'Follow-up'] as ActivityType[]).map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <select value={relatedType} onChange={(e) => { setRelatedType(e.target.value as typeof relatedType); setRelatedId(''); }} className="px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
              <option value="Lead">Lead</option>
              <option value="Contact">Contact</option>
              <option value="Deal">Deal</option>
            </select>
            <select value={relatedId} onChange={(e) => setRelatedId(e.target.value)} className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
              <option value="">Select {relatedType}...</option>
              {entityChoices.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject or interaction title..." className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          <div className="flex flex-col sm:flex-row gap-3">
            <input value={summary} onChange={(e) => setSummary(e.target.value)} placeholder="Notes or summary..." className="flex-1 px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            <button type="submit" className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer shrink-0">
              <Plus className="w-3.5 h-3.5" /> Log Activity
            </button>
          </div>
        </form>
      )}

      <div className="nexa-card p-4 flex flex-wrap gap-2">
        {['ALL', 'Email', 'Call', 'Meeting', 'Note', 'Follow-up'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              typeFilter === t ? 'bg-[#F3E8FF] text-[#32105F]' : 'bg-[var(--nexa-bg)] text-[var(--nexa-text-muted)]'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="nexa-card divide-y divide-[var(--nexa-border)]">
        {filtered.map((a) => {
          const Icon = a.type === 'Email' ? Mail : a.type === 'Call' ? Phone : a.type === 'Meeting' ? Calendar : a.type === 'Note' ? MessageSquare : Clock;
          return (
            <div key={a.id} className="p-4 flex items-start gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#F3E8FF] dark:bg-purple-900/40 text-[var(--nexa-primary)] flex items-center justify-center shrink-0">
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[var(--nexa-text)]">{a.subject}</span>
                  <span className="text-[11px] text-[var(--nexa-text-muted)] tabular-nums">{a.occurredAt}</span>
                </div>
                <p className="text-xs text-[var(--nexa-text-muted)] mt-1">{a.summary}</p>
                <p className="text-[11px] text-[var(--nexa-primary)] font-medium mt-1">
                  {a.type} · {a.relatedType}: {a.relatedName || a.relatedId} · Logged by {a.actorName}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
