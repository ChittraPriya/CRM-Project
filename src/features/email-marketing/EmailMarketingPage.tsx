import React, { useState } from 'react';
import { Plus, Mail, Sparkles, Eye, Send, Trash2, AlertCircle } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { EmailTemplate } from '../../types/crm';
import { canManageMarketing } from '../../utils/permissions';
import { formatCompactNumber } from '../../utils/format';
import { requestAiAssist } from '../../services/aiService';
import { Modal } from '../../components/common/Modal';

export function EmailMarketingPage({ defaultTab = 'campaigns' }: { defaultTab?: 'campaigns' | 'templates' }) {
  const { emailCampaigns, emailTemplates, segments, integrations, activeOrg, firebaseUser, profile, role, createRecord, deleteRecord, notify } =
    useCrm();
  const [tab, setTab] = useState<'campaigns' | 'templates'>(defaultTab);
  const [editorOpen, setEditorOpen] = useState(false);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [name, setName] = useState('');
  const [subject, setSubject] = useState('');
  const [segmentId, setSegmentId] = useState('');
  const [bodyHtml, setBodyHtml] = useState('<p>Hi {{first_name}},</p><p>Here is what is new this month at Nexa.</p>');
  const [status, setStatus] = useState<'Draft' | 'Scheduled' | 'Sent (Demo)'>('Draft');

  const uid = firebaseUser?.uid || '';
  const canWrite = canManageMarketing(role);
  const emailProviderConnected = integrations.some((i) => i.provider === 'Email Provider' && i.status === 'connected');

  const handleUseTemplate = (tpl: EmailTemplate) => {
    setName(`${tpl.name} Broadcast`);
    setSubject(tpl.subject);
    setBodyHtml(tpl.body.replace(/\n/g, '<br/>'));
    setEditorOpen(true);
  };

  const handleAiGenerateEmail = async () => {
    setAiLoading(true);
    try {
      const res = await requestAiAssist({
        mode: 'email_generation',
        prompt: `Write a high-converting email campaign for "${name || 'Product Growth Update'}" targeting segment "${segments.find((s) => s.id === segmentId)?.name || 'Subscribers'}".`,
        orgName: activeOrg?.name,
        userRole: role,
        crmContext: { segments: segments.slice(0, 6) },
      });
      const structured = res.structured as { subjectLine?: string; body?: string } | undefined;
      if (structured?.subjectLine) setSubject(structured.subjectLine);
      if (structured?.body) setBodyHtml(structured.body.replace(/\n/g, '<br/>'));
      notify('Generated email copy with Gemini');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'AI generation failed', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !subject.trim()) return;
    const seg = segments.find((s) => s.id === segmentId);
    const estCount = seg?.memberCount || 1200;

    await createRecord('emailCampaigns', {
      name: name.trim(),
      subject: subject.trim(),
      senderName: profile?.displayName || 'Marketing Team',
      senderEmail: profile?.email || 'marketing@nexacrm-demo.app',
      segmentId: seg?.id || '',
      segmentName: seg?.name || 'All Subscribers',
      bodyHtml,
      status: status === 'Sent (Demo)' ? 'Sent (Demo)' : status,
      scheduledAt: new Date().toISOString().slice(0, 10),
      sentCount: status === 'Sent (Demo)' ? estCount : 0,
      deliveredCount: status === 'Sent (Demo)' ? Math.round(estCount * 0.98) : 0,
      bouncedCount: status === 'Sent (Demo)' ? Math.round(estCount * 0.02) : 0,
      openedCount: status === 'Sent (Demo)' ? Math.round(estCount * 0.34) : 0,
      clickedCount: status === 'Sent (Demo)' ? Math.round(estCount * 0.07) : 0,
      unsubscribedCount: status === 'Sent (Demo)' ? 4 : 0,
      ownerId: uid,
      isDemo: false,
    }, 'create_email_campaign');
    setEditorOpen(false);
    setName('');
    setSubject('');
    notify(status === 'Sent (Demo)' ? 'Demo email campaign logged (no real email dispatched)' : 'Email campaign saved');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Email Marketing</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            Build campaigns, customize reusable templates, and inspect open & click analytics.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)]">
            <button type="button" onClick={() => setTab('campaigns')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'campaigns' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'}`}>
              Campaigns ({emailCampaigns.length})
            </button>
            <button type="button" onClick={() => setTab('templates')} className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${tab === 'templates' ? 'bg-[#F3E8FF] text-[#32105F]' : 'text-[var(--nexa-text-muted)]'}`}>
              Templates ({emailTemplates.length})
            </button>
          </div>
          {canWrite && (
            <button type="button" onClick={() => setEditorOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
              <Plus className="w-4 h-4" /> New Email
            </button>
          )}
        </div>
      </div>

      {!emailProviderConnected && (
        <div className="nexa-card p-4 flex items-center gap-3 bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/50 text-xs">
          <AlertCircle className="w-4 h-4 text-[#D97706] shrink-0" />
          <p className="text-[var(--nexa-text)]">
            <strong>Demo Email Mode:</strong> No external SMTP/ESP provider is connected in Integrations. Sending or testing simulates delivery metrics locally and does not dispatch real emails.
          </p>
        </div>
      )}

      {tab === 'campaigns' ? (
        <div className="nexa-card overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--nexa-border)] text-[11px] font-semibold text-[var(--nexa-text-muted)]">
                <th className="py-3 px-4">Campaign / Subject</th>
                <th className="py-3 px-3">Segment</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Sent</th>
                <th className="py-3 px-3 text-right">Open Rate</th>
                <th className="py-3 px-3 text-right">Click Rate</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--nexa-border)] text-xs">
              {emailCampaigns.map((e) => {
                const openRate = e.sentCount ? (((e.openedCount || 0) / e.sentCount) * 100).toFixed(1) : '0.0';
                const clickRate = e.sentCount ? (((e.clickedCount || 0) / e.sentCount) * 100).toFixed(1) : '0.0';
                return (
                  <tr key={e.id} className="hover:bg-purple-50/40 dark:hover:bg-purple-900/15">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold">{e.name}</p>
                      <p className="text-[11px] text-[var(--nexa-text-muted)]">{e.subject}</p>
                    </td>
                    <td className="py-3.5 px-3 text-[var(--nexa-primary)] font-medium">{e.segmentName || 'All'}</td>
                    <td className="py-3.5 px-3 font-semibold">{e.status}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums">{formatCompactNumber(e.sentCount || 0)}</td>
                    <td className="py-3.5 px-3 text-right tabular-nums">{openRate}%</td>
                    <td className="py-3.5 px-3 text-right tabular-nums">{clickRate}%</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => setPreviewHtml(e.bodyHtml || '<p>No content</p>')} title="Preview" className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer"><Eye className="w-3.5 h-3.5" /></button>
                        {canWrite && (
                          <button type="button" onClick={() => deleteRecord('emailCampaigns', e.id, 'delete_email_campaign')} title="Delete" className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {emailTemplates.map((tpl) => (
            <div key={tpl.id} className="nexa-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--nexa-primary)] mb-1">
                  <Mail className="w-3.5 h-3.5" /> {tpl.category}
                </div>
                <h3 className="text-sm font-bold text-[var(--nexa-text)]">{tpl.name}</h3>
                <p className="text-xs text-[var(--nexa-text-muted)] mt-1">Subject: {tpl.subject}</p>
                <p className="text-xs text-[var(--nexa-text-muted)] mt-2 line-clamp-3">{tpl.body}</p>
              </div>
              {canWrite && (
                <button type="button" onClick={() => handleUseTemplate(tpl)} className="w-full py-2 rounded-xl text-xs font-semibold bg-[#F3E8FF] text-[#32105F] hover:opacity-90 cursor-pointer">
                  Use Template
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Email Editor Modal */}
      <Modal open={editorOpen} onClose={() => setEditorOpen(false)} title="Email Campaign Composer" maxWidth="max-w-2xl">
        <form onSubmit={handleSaveCampaign} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Campaign Name *</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Recipient Segment</label>
              <select value={segmentId} onChange={(e) => setSegmentId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                <option value="">All Contacts</option>
                {segments.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.memberCount})</option>)}
              </select>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="block text-xs font-semibold mb-1">Subject Line *</label>
              <input required value={subject} onChange={(e) => setSubject(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <button type="button" onClick={handleAiGenerateEmail} disabled={aiLoading} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-[#F3E8FF] text-[#32105F] cursor-pointer whitespace-nowrap">
              <Sparkles className="w-3.5 h-3.5" /> {aiLoading ? 'Drafting...' : 'AI Draft'}
            </button>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email Body (Structured Text/HTML)</label>
            <textarea rows={6} value={bodyHtml} onChange={(e) => setBodyHtml(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs font-mono-tabular" />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <select value={status} onChange={(e) => setStatus(e.target.value as typeof status)} className="px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
              <option value="Draft">Save as Draft</option>
              <option value="Scheduled">Schedule Send</option>
              <option value="Sent (Demo)">Send Now (Demo Simulation)</option>
            </select>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => notify('Test preview recorded in Demo Mode', 'info')} className="px-3 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">
                Test Email (Demo)
              </button>
              <button type="submit" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
                <Send className="w-3.5 h-3.5" /> Save Campaign
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(previewHtml)} onClose={() => setPreviewHtml(null)} title="Email Preview">
        <div className="p-4 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs whitespace-pre-wrap">
          {(previewHtml || '').replace(/<br\s*\/?>/gi, '\n').replace(/<\/?p>/gi, '\n')}
        </div>
      </Modal>
    </div>
  );
}
