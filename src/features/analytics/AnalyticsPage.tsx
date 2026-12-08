import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useCrm } from '../../contexts/CrmContext';
import { DateRangePreset } from '../../types/crm';
import { formatCompactNumber, formatCurrency } from '../../utils/format';

type AnalyticsSection = 'marketing' | 'sales' | 'customers' | 'funnel';

const COLORS = ['#8B5CF6', '#EC4899', '#A855F7', '#F472B6', '#6366F1', '#16A36A'];

export function AnalyticsPage({ section = 'marketing' }: { section?: AnalyticsSection }) {
  const { campaigns, deals, leads, contacts, activeOrg, dateRange, setDateRange } = useCrm();
  const [activeTab, setActiveTab] = useState<AnalyticsSection>(section);
  const [channelFilter, setChannelFilter] = useState('ALL');
  const currency = activeOrg?.currency || 'USD';

  const mult = dateRange === '7D' ? 0.28 : dateRange === '30D' ? 1 : dateRange === '3M' ? 2.6 : 9.4;

  const filteredCampaigns = useMemo(
    () => campaigns.filter((c) => (channelFilter === 'ALL' ? true : c.channel === channelFilter)),
    [campaigns, channelFilter]
  );

  const channelChart = useMemo(() => {
    const byChannel: Record<string, { channel: string; spend: number; revenue: number; conversions: number }> = {};
    filteredCampaigns.forEach((c) => {
      if (!byChannel[c.channel]) {
        byChannel[c.channel] = { channel: c.channel, spend: 0, revenue: 0, conversions: 0 };
      }
      byChannel[c.channel].spend += Math.round(c.spend * mult);
      byChannel[c.channel].revenue += Math.round(c.revenue * mult);
      byChannel[c.channel].conversions += Math.round(c.conversions * mult);
    });
    return Object.values(byChannel);
  }, [filteredCampaigns, mult]);

  const salesByStage = useMemo(() => {
    const stages: Record<string, number> = {};
    deals.forEach((d) => {
      stages[d.stage] = (stages[d.stage] || 0) + d.value;
    });
    return Object.entries(stages).map(([stage, value]) => ({ stage, value }));
  }, [deals]);

  const leadAttribution = useMemo(() => {
    const map: Record<string, number> = {};
    leads.forEach((l) => {
      map[l.source] = (map[l.source] || 0) + 1;
    });
    return Object.entries(map).map(([name, value], i) => ({
      name,
      value,
      color: COLORS[i % COLORS.length],
    }));
  }, [leads]);

  const customerMetrics = useMemo(() => {
    const totalLtv = contacts.reduce((s, c) => s + (c.lifetimeValue || 0), 0);
    const avgLtv = contacts.length > 0 ? totalLtv / contacts.length : 0;
    const highEng = contacts.filter((c) => (c.engagementScore || 0) >= 80).length;
    const inactive = contacts.filter((c) => (c.engagementScore || 0) < 55).length;
    const retentionRate = contacts.length > 0 ? ((contacts.length - inactive) / contacts.length) * 100 : 0;
    return { totalLtv, avgLtv, highEng, inactive, retentionRate };
  }, [contacts]);

  const funnelStages = useMemo(() => {
    const imp = Math.round(filteredCampaigns.reduce((s, c) => s + c.impressions, 0) * mult);
    const clicks = Math.round(filteredCampaigns.reduce((s, c) => s + c.clicks, 0) * mult);
    const leadsCount = leads.length * Math.round(mult * 10);
    const conv = Math.round(filteredCampaigns.reduce((s, c) => s + c.conversions, 0) * mult);
    return [
      { stage: 'Impressions', count: imp, dropOff: '—' },
      { stage: 'Clicks', count: clicks, dropOff: imp > 0 ? `${(100 - (clicks / imp) * 100).toFixed(1)}%` : '0%' },
      { stage: 'Qualified Leads', count: leadsCount, dropOff: clicks > 0 ? `${Math.max(0, 100 - (leadsCount / clicks) * 100).toFixed(1)}%` : '0%' },
      { stage: 'Conversions', count: conv, dropOff: leadsCount > 0 ? `${Math.max(0, 100 - (conv / leadsCount) * 100).toFixed(1)}%` : '0%' },
    ];
  }, [filteredCampaigns, leads.length, mult]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Analytics & Business Intelligence</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            Interactive multi-touch marketing, sales velocity, customer LTV, and funnel conversion metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            aria-label="Filter channel"
            className="px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs cursor-pointer"
          >
            <option value="ALL">All Channels</option>
            {Array.from(new Set(campaigns.map((c) => c.channel))).map((ch) => (
              <option key={ch} value={ch}>{ch}</option>
            ))}
          </select>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as DateRangePreset)}
            aria-label="Select date range"
            className="px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs cursor-pointer"
          >
            <option value="7D">Last 7 Days</option>
            <option value="30D">Last 30 Days</option>
            <option value="3M">Last 3 Months</option>
            <option value="1Y">Last 1 Year</option>
          </select>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-1.5 p-1.5 rounded-2xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] w-fit">
        {[
          { key: 'marketing', label: 'Marketing Analytics' },
          { key: 'sales', label: 'Sales Analytics' },
          { key: 'customers', label: 'Customer Analytics' },
          { key: 'funnel', label: 'Conversion Funnel' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as AnalyticsSection)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
              activeTab === t.key ? 'nexa-active-nav text-[var(--nexa-deep)]' : 'text-[var(--nexa-text-muted)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'marketing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="nexa-card p-6">
            <h2 className="text-base font-bold mb-4">Revenue vs Spend by Channel</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" vertical={false} />
                  <XAxis dataKey="channel" tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="revenue" name="Revenue" fill="#EC4899" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="spend" name="Spend" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="nexa-card p-6">
            <h2 className="text-base font-bold mb-4">Conversions by Channel</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={channelChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" vertical={false} />
                  <XAxis dataKey="channel" tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
                  <Tooltip />
                  <Bar dataKey="conversions" name="Conversions" fill="#A855F7" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'sales' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="nexa-card p-6">
            <h2 className="text-base font-bold mb-4">Pipeline Value by Stage</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={salesByStage}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" vertical={false} />
                  <XAxis dataKey="stage" tick={{ fontSize: 10, fill: '#81768F' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(v: unknown) => formatCurrency(Number(v), currency)} />
                  <Bar dataKey="value" fill="#8B5CF6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="nexa-card p-6 space-y-4">
            <h2 className="text-base font-bold">Sales Velocity Summary</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[var(--nexa-bg)]">
                <p className="text-xs text-[var(--nexa-text-muted)]">Average Deal Size</p>
                <p className="text-xl font-extrabold tabular-nums mt-1">
                  {formatCurrency(deals.length > 0 ? deals.reduce((s, d) => s + d.value, 0) / deals.length : 0, currency)}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[var(--nexa-bg)]">
                <p className="text-xs text-[var(--nexa-text-muted)]">Win Rate</p>
                <p className="text-xl font-extrabold tabular-nums mt-1 text-[#16A36A]">
                  {deals.length > 0 ? ((deals.filter((d) => d.stage === 'Won').length / deals.length) * 100).toFixed(1) : '0.0'}%
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'customers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="nexa-card p-5">
            <p className="text-xs text-[var(--nexa-text-muted)]">Total Customer LTV</p>
            <p className="text-2xl font-extrabold tabular-nums mt-1">{formatCurrency(customerMetrics.totalLtv, currency)}</p>
          </div>
          <div className="nexa-card p-5">
            <p className="text-xs text-[var(--nexa-text-muted)]">Average Account LTV</p>
            <p className="text-2xl font-extrabold tabular-nums mt-1">{formatCurrency(customerMetrics.avgLtv, currency)}</p>
          </div>
          <div className="nexa-card p-5">
            <p className="text-xs text-[var(--nexa-text-muted)]">Retention Rate</p>
            <p className="text-2xl font-extrabold tabular-nums mt-1 text-[#16A36A]">{customerMetrics.retentionRate.toFixed(1)}%</p>
          </div>
          <div className="nexa-card p-5">
            <p className="text-xs text-[var(--nexa-text-muted)]">High-Engagement VIPs</p>
            <p className="text-2xl font-extrabold tabular-nums mt-1 text-[var(--nexa-primary)]">{customerMetrics.highEng}</p>
          </div>
        </div>
      )}

      {activeTab === 'funnel' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="nexa-card p-6 space-y-3">
            <h2 className="text-base font-bold">Multi-Stage Conversion & Drop-Off</h2>
            {funnelStages.map((st) => (
              <div key={st.stage} className="p-3.5 rounded-xl bg-[var(--nexa-bg)] flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[var(--nexa-text)]">{st.stage}</p>
                  <p className="text-[11px] text-[var(--nexa-text-muted)]">Drop-off from prior step: {st.dropOff}</p>
                </div>
                <span className="text-base font-extrabold tabular-nums text-[var(--nexa-primary)]">
                  {formatCompactNumber(st.count)}
                </span>
              </div>
            ))}
          </div>

          <div className="nexa-card p-6">
            <h2 className="text-base font-bold mb-4">Lead Source Attribution</h2>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={leadAttribution} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80}>
                    {leadAttribution.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
