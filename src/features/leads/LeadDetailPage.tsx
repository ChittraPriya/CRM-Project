import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, Building2, Sparkles, Plus, Clock } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { formatCurrency } from '../../utils/format';
import { ActivityType } from '../../types/crm';
import { requestAiAssist } from '../../services/aiService';

export function LeadDetailPage() {
  const { leadId } = useParams();
  const navigate = useNavigate();
  const { leads, activities, activeOrg, firebaseUser, profile, role, createRecord, notify } = useCrm();

  const lead = leads.find((l) => l.id === leadId);
  const currency = activeOrg?.currency || 'USD';

  const [activityType, setActivityType] = useState<ActivityType>('Note');
  const [activitySubject, setActivitySubject] = useState('');
  const [activitySummary, setActivitySummary] = useState('');
  const [aiAnalysis, setAiAnalysis] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const leadActivities = useMemo(
    () =>
      activities
        .filter((a) => a.relatedId === leadId)
        .sort((a, b) => (b.occurredAt || '').localeCompare(a.occurredAt || '')),
    [activities, leadId]
  );

  if (!lead) {
    return (
      <div className="nexa-card p-8 text-center space-y-3">
        <p className="text-sm font-semibold">Lead not found.</p>
        <button
          type="button"
          onClick={() => navigate('/leads')}
          className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
        >
          Back to Leads
        </button>
      </div>
    );
  }

  const handleLogActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activitySubject.trim() || !firebaseUser) return;
    await createRecord(
      'activities',
      {
        type: activityType,
        subject: activitySubject.trim(),
        summary: activitySummary.trim(),
        relatedType: 'Lead',
        relatedId: lead.id,
        relatedName: lead.name,
        actorId: firebaseUser.uid,
        actorName: profile?.displayName || 'User',
        occurredAt: new Date().toISOString().slice(0, 10),
        isDemo: false,
      },
      'log_lead_activity',
      { noUpdatedAt: true }
    );
    setActivitySubject('');
    setActivitySummary('');
    notify(`${activityType} logged on timeline`);
  };

  const handleRunAiLeadAnalysis = async () => {
    setAiLoading(true);
    try {
      const res = await requestAiAssist({
        mode: 'lead_analysis',
        prompt: `Analyze this lead, assess conversion priority, and recommend 3 concrete next follow-up steps.`,
        orgName: activeOrg?.name,
        userRole: role,
        crmContext: {
          lead,
          recentActivities: leadActivities.slice(0, 10),
        },
      });
      setAiAnalysis(res.text);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'AI analysis failed', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => navigate('/leads')}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Leads
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="nexa-card p-6 space-y-4">
          <div>
            <span className="text-xs font-semibold text-[var(--nexa-primary)]">{lead.status}</span>
            <h1 className="text-xl font-extrabold text-[var(--nexa-text)] mt-1">{lead.name}</h1>
            <p className="text-xs text-[var(--nexa-text-muted)]">{lead.title || 'Prospect'}</p>
          </div>

          <div className="space-y-2.5 pt-2 border-t border-[var(--nexa-border)] text-xs">
            <div className="flex items-center gap-2 text-[var(--nexa-text)]">
              <Mail className="w-3.5 h-3.5 text-[var(--nexa-text-muted)]" />
              <span>{lead.email}</span>
            </div>
            {lead.phone && (
              <div className="flex items-center gap-2 text-[var(--nexa-text)]">
                <Phone className="w-3.5 h-3.5 text-[var(--nexa-text-muted)]" />
                <span>{lead.phone}</span>
              </div>
            )}
            {lead.company && (
              <div className="flex items-center gap-2 text-[var(--nexa-text)]">
                <Building2 className="w-3.5 h-3.5 text-[var(--nexa-text-muted)]" />
                <span>{lead.company}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--nexa-border)]">
            <div className="p-3 rounded-xl bg-[var(--nexa-bg)]">
              <p className="text-[11px] text-[var(--nexa-text-muted)]">Lead Score</p>
              <p className="text-lg font-extrabold tabular-nums">{lead.score}/100</p>
            </div>
            <div className="p-3 rounded-xl bg-[var(--nexa-bg)]">
              <p className="text-[11px] text-[var(--nexa-text-muted)]">Expected Value</p>
              <p className="text-lg font-extrabold tabular-nums">
                {formatCurrency(lead.expectedRevenue, currency)}
              </p>
            </div>
          </div>

          <div className="text-xs space-y-1 pt-2">
            <p><span className="text-[var(--nexa-text-muted)]">Source:</span> {lead.source}</p>
            <p><span className="text-[var(--nexa-text-muted)]">Priority:</span> {lead.priority}</p>
            <p><span className="text-[var(--nexa-text-muted)]">Owner:</span> {lead.ownerName || 'Assigned'}</p>
            <p><span className="text-[var(--nexa-text-muted)]">Next Follow-Up:</span> {lead.nextFollowUpAt || 'Unscheduled'}</p>
          </div>

          <button
            type="button"
            onClick={handleRunAiLeadAnalysis}
            disabled={aiLoading}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            {aiLoading ? 'Analyzing with Gemini...' : 'Run AI Lead Analysis'}
          </button>

          {aiAnalysis && (
            <div className="p-4 rounded-xl bg-purple-50/70 dark:bg-purple-900/20 border border-purple-200/60 dark:border-purple-800/40 text-xs whitespace-pre-wrap leading-relaxed">
              {aiAnalysis}
            </div>
          )}
        </div>

        {/* Activity Timeline + Logger */}
        <div className="lg:col-span-2 space-y-5">
          <div className="nexa-card p-6">
            <h2 className="text-base font-bold mb-3">Log Communication or Follow-Up</h2>
            <p className="text-[11px] text-[var(--nexa-text-muted)] mb-3">
              Recording an email activity logs it on the CRM timeline (external email delivery requires a connected email provider).
            </p>
            <form onSubmit={handleLogActivity} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={activityType}
                  onChange={(e) => setActivityType(e.target.value as ActivityType)}
                  className="px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
                >
                  {(['Note', 'Call', 'Email', 'Meeting', 'Follow-up'] as ActivityType[]).map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={activitySubject}
                  onChange={(e) => setActivitySubject(e.target.value)}
                  placeholder="Subject or call outcome..."
                  className="sm:col-span-2 px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
                />
              </div>
              <textarea
                rows={2}
                value={activitySummary}
                onChange={(e) => setActivitySummary(e.target.value)}
                placeholder="Details, objections, or next action..."
                className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add to Timeline
              </button>
            </form>
          </div>

          <div className="nexa-card p-6">
            <h2 className="text-base font-bold mb-4">Activity Timeline ({leadActivities.length})</h2>
            {leadActivities.length === 0 ? (
              <p className="text-xs text-[var(--nexa-text-muted)] py-6 text-center">
                No activities recorded for this lead yet.
              </p>
            ) : (
              <div className="space-y-4">
                {leadActivities.map((act) => (
                  <div key={act.id} className="flex gap-3 pb-4 border-b border-[var(--nexa-border)] last:border-b-0 last:pb-0">
                    <div className="w-8 h-8 rounded-xl bg-[#F3E8FF] dark:bg-purple-900/40 text-[var(--nexa-primary)] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[var(--nexa-primary)]">{act.type}</span>
                        <span className="font-semibold text-[var(--nexa-text)]">{act.subject}</span>
                        <span className="text-[11px] text-[var(--nexa-text-muted)]">· {act.occurredAt}</span>
                      </div>
                      {act.summary && (
                        <p className="text-xs text-[var(--nexa-text-muted)] mt-1">{act.summary}</p>
                      )}
                      <p className="text-[11px] text-[var(--nexa-text-muted)] mt-1">
                        Logged by {act.actorName || 'Team Member'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
