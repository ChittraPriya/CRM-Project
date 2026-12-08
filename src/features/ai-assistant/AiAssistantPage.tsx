import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, Send, AlertTriangle, Search, TrendingUp, Mail, Users, FileText } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { AiAssistMode, checkAiHealth, requestAiAssist } from '../../services/aiService';

interface Message {
  role: 'user' | 'assistant';
  text: string;
  mode?: AiAssistMode;
}

const PRESET_ACTIONS: { label: string; mode: AiAssistMode; prompt: string; icon: React.ComponentType<{ className?: string }> }[] = [
  {
    label: 'Weekly Executive Summary',
    mode: 'executive_summary',
    prompt: 'Generate an executive summary of our current revenue, active campaigns, pipeline health, and top 3 recommended actions.',
    icon: FileText,
  },
  {
    label: 'Campaign Budget Optimizer',
    mode: 'campaign_analysis',
    prompt: 'Identify our highest-ROAS campaigns and underperforming campaigns, and suggest specific budget reallocations.',
    icon: TrendingUp,
  },
  {
    label: 'Sales Pipeline At-Risk Review',
    mode: 'sales_insights',
    prompt: 'Summarize our open sales pipeline, highlight high-value deals needing immediate attention, and suggest next actions.',
    icon: Sparkles,
  },
  {
    label: 'Customer Re-Engagement Strategy',
    mode: 'customer_insights',
    prompt: 'Analyze our customer engagement scores and segments, identify inactive accounts, and recommend retention tactics.',
    icon: Users,
  },
  {
    label: 'Draft Personalized Email',
    mode: 'email_generation',
    prompt: 'Draft a personalized follow-up email for our highest-scoring qualified lead highlighting measurable ROI.',
    icon: Mail,
  },
];

export function AiAssistantPage() {
  const { activeOrg, role, leads, contacts, deals, campaigns, segments, tasks, notify } = useCrm();
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [input, setInput] = useState('');
  const [mode, setMode] = useState<AiAssistMode>('chat');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    checkAiHealth().then((res) => setAiConfigured(res.aiConfigured));
  }, []);

  const crmContext = useMemo(
    () => ({
      organization: { name: activeOrg?.name, currency: activeOrg?.currency, plan: activeOrg?.plan },
      summaryCounts: {
        leads: leads.length,
        contacts: contacts.length,
        deals: deals.length,
        campaigns: campaigns.length,
        tasks: tasks.length,
      },
      topCampaigns: campaigns.slice(0, 8).map((c) => ({
        id: c.id,
        name: c.name,
        channel: c.channel,
        status: c.status,
        spend: c.spend,
        revenue: c.revenue,
        conversions: c.conversions,
      })),
      topLeads: leads.slice(0, 15).map((l) => ({
        id: l.id,
        name: l.name,
        company: l.company,
        status: l.status,
        score: l.score,
        expectedRevenue: l.expectedRevenue,
        nextFollowUpAt: l.nextFollowUpAt,
      })),
      openDeals: deals.slice(0, 12).map((d) => ({
        id: d.id,
        name: d.name,
        companyName: d.companyName,
        stage: d.stage,
        value: d.value,
        probability: d.probability,
        expectedCloseDate: d.expectedCloseDate,
      })),
      segments: segments.slice(0, 6).map((s) => ({ name: s.name, memberCount: s.memberCount, engagementLevel: s.engagementLevel })),
      tasks: tasks.slice(0, 10).map((t) => ({ title: t.title, status: t.status, priority: t.priority, dueDate: t.dueDate })),
    }),
    [activeOrg, leads, contacts, deals, campaigns, segments, tasks]
  );

  const runPrompt = async (promptText: string, chosenMode: AiAssistMode) => {
    if (!promptText.trim()) return;
    setMessages((prev) => [...prev, { role: 'user', text: promptText, mode: chosenMode }]);
    setLoading(true);
    try {
      const res = await requestAiAssist({
        mode: chosenMode,
        prompt: promptText,
        orgName: activeOrg?.name,
        userRole: role,
        crmContext,
      });

      let formatted = res.text;
      if (res.structured) {
        if (chosenMode === 'nl_search') {
          const s = res.structured as { answer?: string; matchedIds?: string[]; suggestedAction?: string };
          formatted = `${s.answer || ''}\n\nMatched IDs: ${(s.matchedIds || []).join(', ') || 'None'}\nRecommended Next Step (requires confirmation): ${s.suggestedAction || 'Review matched records.'}`;
        } else if (chosenMode === 'email_generation') {
          const s = res.structured as { subjectLine?: string; body?: string; personalizationNotes?: string };
          formatted = `Subject: ${s.subjectLine || ''}\n\n${s.body || ''}\n\nPersonalization Note: ${s.personalizationNotes || ''}`;
        }
      }

      setMessages((prev) => [...prev, { role: 'assistant', text: formatted, mode: chosenMode }]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'AI request failed';
      notify(msg, 'error');
      setMessages((prev) => [...prev, { role: 'assistant', text: `Error: ${msg}` }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    if (!q) return;
    setInput('');
    runPrompt(q, mode);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Nexa AI CRM Strategist</h1>
        <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
          Grounded strictly in your live workspace records for {activeOrg?.name}. Recommendations never modify records without confirmation.
        </p>
      </div>

      {aiConfigured === false && (
        <div className="nexa-card p-4 flex items-center gap-3 bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/40 text-xs">
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
          <p>
            <strong>Gemini AI key not configured:</strong> Add <code className="font-mono-tabular">GEMINI_API_KEY</code> in the AI Studio <strong>Settings &gt; Secrets</strong> panel to enable live AI analysis.
          </p>
        </div>
      )}

      {/* Preset Analytical Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {PRESET_ACTIONS.map((preset) => {
          const Icon = preset.icon;
          return (
            <button
              key={preset.label}
              type="button"
              disabled={loading}
              onClick={() => runPrompt(preset.prompt, preset.mode)}
              className="nexa-card p-4 text-left hover:border-purple-400 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Icon className="w-4 h-4 text-[var(--nexa-primary)] mb-2" />
              <p className="text-xs font-bold text-[var(--nexa-text)]">{preset.label}</p>
            </button>
          );
        })}
      </div>

      {/* Natural Language CRM Search Quick Examples */}
      <div className="nexa-card p-4 flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--nexa-text-muted)]">
          <Search className="w-3.5 h-3.5" /> Natural Language Search:
        </span>
        {[
          'Which campaigns generated the highest revenue?',
          'Show deals waiting for follow-up or in Negotiation.',
          'Which leads have score >= 85?',
        ].map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => runPrompt(sample, 'nl_search')}
            className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] hover:border-purple-300 cursor-pointer"
          >
            {sample}
          </button>
        ))}
      </div>

      {/* Conversation Canvas */}
      <div className="nexa-card p-6 flex flex-col min-h-[380px]">
        <div className="flex-1 space-y-4 overflow-y-auto max-h-[460px] mb-4">
          {messages.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <Sparkles className="w-8 h-8 text-[var(--nexa-primary)] mx-auto" />
              <p className="text-sm font-bold text-[var(--nexa-text)]">Ask anything about your CRM & Campaigns</p>
              <p className="text-xs text-[var(--nexa-text-muted)] max-w-md mx-auto">
                Click a quick analysis card above or ask a custom question below. All answers reference only your authenticated organization data.
              </p>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-2xl text-xs whitespace-pre-wrap leading-relaxed ${
                  m.role === 'user'
                    ? 'ml-auto max-w-2xl bg-[#F3E8FF] dark:bg-purple-900/40 text-[var(--nexa-text)] font-medium'
                    : 'mr-auto max-w-3xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-[var(--nexa-text)]'
                }`}
              >
                {m.text}
              </div>
            ))
          )}
          {loading && (
            <div className="p-4 rounded-2xl bg-[var(--nexa-bg)] text-xs text-[var(--nexa-text-muted)] animate-pulse max-w-xs">
              Analyzing workspace metrics with Gemini...
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2 pt-3 border-t border-[var(--nexa-border)]">
          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as AiAssistMode)}
            aria-label="Select AI mode"
            className="px-3 py-2.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs"
          >
            <option value="chat">General Strategist</option>
            <option value="nl_search">CRM Search</option>
            <option value="lead_analysis">Lead Analysis</option>
            <option value="campaign_analysis">Campaign Analysis</option>
            <option value="sales_insights">Sales Insights</option>
            <option value="email_generation">Email Draft</option>
            <option value="executive_summary">Executive Summary</option>
          </select>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about campaigns, leads, pipeline risk, or draft an email..."
            className="flex-1 min-w-[220px] px-4 py-2.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold text-white nexa-gradient-bg disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" /> Send
          </button>
        </form>
      </div>
    </div>
  );
}
