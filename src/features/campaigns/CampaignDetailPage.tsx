import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCrm } from '../../contexts/CrmContext';
import { formatCompactNumber, formatCurrency } from '../../utils/format';
import { requestAiAssist } from '../../services/aiService';

export function CampaignDetailPage() {
  const { campaignId } = useParams();
  const navigate = useNavigate();
  const { campaigns, activeOrg, role, notify } = useCrm();
  const [aiAdvice, setAiAdvice] = useState('');
  const [loadingAi, setLoadingAi] = useState(false);

  const camp = campaigns.find((c) => c.id === campaignId);
  const currency = activeOrg?.currency || 'USD';

  const history = useMemo(() => {
    if (!camp) return [];
    const baseRev = Math.max(camp.revenue / 7, 400);
    const baseClicks = Math.max(camp.clicks / 7, 50);
    return ['Day 1', 'Day 5', 'Day 10', 'Day 15', 'Day 20', 'Day 25', 'Day 30'].map((d, i) => ({
      day: d,
      revenue: Math.round(baseRev * (0.7 + i * 0.1)),
      clicks: Math.round(baseClicks * (0.75 + i * 0.08)),
    }));
  }, [camp]);

  if (!camp) {
    return (
      <div className="nexa-card p-8 text-center">
        <p className="text-sm font-semibold mb-3">Campaign not found.</p>
        <button type="button" onClick={() => navigate('/campaigns')} className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
          Back to Campaigns
        </button>
      </div>
    );
  }

  const ctr = camp.impressions > 0 ? ((camp.clicks / camp.impressions) * 100).toFixed(2) : '0.00';
  const cpc = camp.clicks > 0 ? (camp.spend / camp.clicks).toFixed(2) : '0.00';
  const cpa = camp.conversions > 0 ? (camp.spend / camp.conversions).toFixed(2) : '0.00';
  const roas = camp.spend > 0 ? (camp.revenue / camp.spend).toFixed(1) : '0.0';
  const roi = camp.spend > 0 ? (((camp.revenue - camp.spend) / camp.spend) * 100).toFixed(0) : '0';

  const handleAnalyzeCampaign = async () => {
    setLoadingAi(true);
    try {
      const res = await requestAiAssist({
        mode: 'campaign_analysis',
        prompt: `Analyze "${camp.name}" performance against the rest of our campaigns and suggest budget or channel optimizations.`,
        orgName: activeOrg?.name,
        userRole: role,
        crmContext: { campaign: camp, peerCampaigns: campaigns.slice(0, 8) },
      });
      setAiAdvice(res.text);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'AI analysis failed', 'error');
    } finally {
      setLoadingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <button type="button" onClick={() => navigate('/campaigns')} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] cursor-pointer">
        <ArrowLeft className="w-4 h-4" /> Back to Campaigns
      </button>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold text-[var(--nexa-primary)]">{camp.channel} · {camp.type} · {camp.status}</span>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)] mt-1">{camp.name}</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">{camp.objective || camp.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={handleAnalyzeCampaign}
          disabled={loadingAi}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer disabled:opacity-60"
        >
          <Sparkles className="w-4 h-4" />
          {loadingAi ? 'Analyzing...' : 'AI Optimization Insights'}
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {[
          { label: 'Impressions', val: formatCompactNumber(camp.impressions) },
          { label: 'Clicks / CTR', val: `${formatCompactNumber(camp.clicks)} (${ctr}%)` },
          { label: 'CPC / CPA', val: `$${cpc} / $${cpa}` },
          { label: 'Conversions', val: formatCompactNumber(camp.conversions) },
          { label: 'Revenue', val: formatCurrency(camp.revenue, currency) },
          { label: 'ROAS / ROI', val: `${roas}x (${roi}%)` },
        ].map((m) => (
          <div key={m.label} className="nexa-card p-4">
            <p className="text-[11px] text-[var(--nexa-text-muted)]">{m.label}</p>
            <p className="text-base font-extrabold tabular-nums mt-1">{m.val}</p>
          </div>
        ))}
      </div>

      {aiAdvice && (
        <div className="nexa-card p-6 bg-purple-50/50 dark:bg-purple-950/30">
          <h2 className="text-sm font-bold mb-2">Gemini Campaign Optimization Analysis</h2>
          <div className="text-xs whitespace-pre-wrap leading-relaxed text-[var(--nexa-text)]">{aiAdvice}</div>
        </div>
      )}

      <div className="nexa-card p-6">
        <h2 className="text-base font-bold mb-4">Performance Trajectory</h2>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={history}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" vertical={false} />
              <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Area type="monotone" dataKey="revenue" stroke="#EC4899" fill="#FCE7F3" strokeWidth={2.5} />
              <Area type="monotone" dataKey="clicks" stroke="#8B5CF6" fill="#F3E8FF" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
