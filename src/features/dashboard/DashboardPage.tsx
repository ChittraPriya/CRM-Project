import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  MousePointerClick,
  BarChart2,
  Calendar,
  Eye,
  ShoppingCart,
  CreditCard,
  ShoppingBag,
  Search,
  MoreHorizontal,
  Pause,
  Play,
  ExternalLink,
  RotateCcw,
} from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { DateRangePreset } from '../../types/crm';
import { formatCompactNumber, formatCurrency } from '../../utils/format';
import { WorldHotspotsMap } from './WorldHotspotsMap';
import { canManageMarketing } from '../../utils/permissions';

const DATE_RANGE_LABELS: Record<DateRangePreset, string> = {
  '7D': 'Last 7 Days',
  '30D': 'Apr 1 – Apr 30 (30D)',
  '3M': 'Last 3 Months',
  '1Y': 'Last 1 Year',
  ALL: 'All Time',
};

const RANGE_MULTIPLIERS: Record<DateRangePreset, number> = {
  '7D': 0.28,
  '30D': 1,
  '3M': 2.65,
  '1Y': 9.4,
  ALL: 11.2,
};

const CHANNEL_COLORS = ['#8B5CF6', '#EC4899', '#A855F7', '#F472B6', '#C084FC', '#FBBF24'];

export function DashboardPage() {
  const {
    profile,
    activeOrg,
    role,
    campaigns,
    leads,
    contacts,
    deals,
    emailCampaigns,
    adCampaigns,
    dateRange,
    setDateRange,
    updateRecord,
    resetDemoData,
    notify,
  } = useCrm();

  const navigate = useNavigate();
  const currency = activeOrg?.currency || 'USD';
  const firstName = profile?.displayName?.split(' ')[0] || 'there';

  const [perfMetric, setPerfMetric] = useState<'both' | 'revenue' | 'conversions'>('both');
  const [demoTab, setDemoTab] = useState<'age' | 'gender' | 'location'>('age');
  const [tableSearch, setTableSearch] = useState('');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<'revenue' | 'impressions' | 'conversions' | 'roas'>('revenue');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');
  const [page, setPage] = useState(1);
  const pageSize = 5;

  const mult = RANGE_MULTIPLIERS[dateRange];

  // Derived KPI metrics computed directly from Firestore CRM & Marketing records
  const kpis = useMemo(() => {
    const campRevenue = campaigns.reduce((s, c) => s + (c.revenue || 0), 0);
    const campSpend = campaigns.reduce((s, c) => s + (c.spend || 0), 0);
    const campConversions = campaigns.reduce((s, c) => s + (c.conversions || 0), 0);
    const campImpressions = campaigns.reduce((s, c) => s + (c.impressions || 0), 0);

    const wonDealsValue = deals
      .filter((d) => d.stage === 'Won')
      .reduce((s, d) => s + (d.value || 0), 0);
    const convertedLeads = leads.filter((l) => l.status === 'Converted').length;

    const totalRevenue = Math.round((campRevenue > 0 ? campRevenue : wonDealsValue) * mult);
    const visitors = Math.round((campImpressions * 0.0442 + leads.length * 140) * mult);
    const conversions = Math.round((campConversions + convertedLeads * 12) * mult);
    const roas = campSpend > 0 ? Number((campRevenue / campSpend).toFixed(1)) : 0;

    return {
      totalRevenue,
      visitors,
      conversions,
      roas,
      campSpend: Math.round(campSpend * mult),
    };
  }, [campaigns, deals, leads, mult]);

  // Time-series chart data scaled from live workspace totals
  const performanceSeries = useMemo(() => {
    const points =
      dateRange === '7D'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : dateRange === '3M'
        ? ['Wk 1', 'Wk 2', 'Wk 3', 'Wk 4', 'Wk 5', 'Wk 6', 'Wk 7', 'Wk 8', 'Wk 9', 'Wk 10', 'Wk 11', 'Wk 12']
        : dateRange === '1Y' || dateRange === 'ALL'
        ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
        : ['Apr 1', 'Apr 5', 'Apr 10', 'Apr 14', 'Apr 18', 'Apr 21', 'Apr 25', 'Apr 28', 'Apr 30'];

    const baseRev = Math.max(kpis.totalRevenue / points.length, 4500);
    const baseConv = Math.max(kpis.conversions / points.length, 180);
    const wave = [0.62, 0.78, 0.94, 0.85, 1.15, 1.04, 1.24, 1.38, 1.28, 1.19, 1.32, 1.44];

    return points.map((label, idx) => {
      const factor = wave[idx % wave.length];
      return {
        label,
        revenue: Math.round(baseRev * factor),
        conversions: Math.round(baseConv * factor),
      };
    });
  }, [dateRange, kpis.totalRevenue, kpis.conversions]);

  // Traffic Channels Donut derived from campaigns + lead sources
  const trafficChannels = useMemo(() => {
    const buckets: Record<string, number> = {
      'Organic Search': 0,
      'Paid Search': 0,
      'Social Media': 0,
      Direct: 0,
      Email: 0,
      Referral: 0,
    };

    campaigns.forEach((c) => {
      const ch = c.channel.toLowerCase();
      const v = Math.round((c.clicks || 100) * 6);
      if (ch.includes('paid search')) buckets['Paid Search'] += v;
      else if (ch.includes('social')) buckets['Social Media'] += v;
      else if (ch.includes('email')) buckets.Email += v;
      else if (ch.includes('organic')) buckets['Organic Search'] += v;
      else if (ch.includes('display')) buckets.Direct += v;
      else buckets.Referral += v;
    });

    leads.forEach((l) => {
      if (l.source === 'Website') buckets['Organic Search'] += 1800;
      else if (l.source === 'Paid Ads') buckets['Paid Search'] += 1200;
      else if (l.source === 'Social Media') buckets['Social Media'] += 1100;
      else if (l.source === 'Email') buckets.Email += 800;
      else if (l.source === 'Referral') buckets.Referral += 700;
      else buckets.Direct += 900;
    });

    const sum = Object.values(buckets).reduce((a, b) => a + b, 0) || 1;
    return Object.entries(buckets).map(([name, raw], idx) => {
      const pct = Math.round((raw / sum) * 100);
      return {
        name,
        pct,
        visitors: Math.round((kpis.visitors * pct) / 100),
        color: CHANNEL_COLORS[idx % CHANNEL_COLORS.length],
      };
    });
  }, [campaigns, leads, kpis.visitors]);

  // Social Media Growth bars
  const socialData = useMemo(() => {
    const base = Math.max(campaigns.filter((c) => c.channel.toLowerCase().includes('social')).length, 1);
    return [
      { platform: 'IG', name: 'Instagram', followers: Math.round(42000 * base * 0.45) },
      { platform: 'TT', name: 'TikTok', followers: Math.round(54000 * base * 0.45) },
      { platform: 'IN', name: 'LinkedIn', followers: Math.round(62000 * base * 0.45) },
      { platform: 'YT', name: 'YouTube', followers: Math.round(73000 * base * 0.45) },
      { platform: 'X', name: 'X', followers: Math.round(86000 * base * 0.45) },
      { platform: 'PI', name: 'Pinterest', followers: Math.round(104000 * base * 0.45) },
    ];
  }, [campaigns]);

  // Email Performance derived from emailCampaigns
  const emailMetrics = useMemo(() => {
    const sent = emailCampaigns.reduce((s, e) => s + (e.sentCount || 0), 0);
    const opened = emailCampaigns.reduce((s, e) => s + (e.openedCount || 0), 0);
    const clicked = emailCampaigns.reduce((s, e) => s + (e.clickedCount || 0), 0);
    const openRate = sent > 0 ? (opened / sent) * 100 : 0;
    const clickRate = sent > 0 ? (clicked / sent) * 100 : 0;

    const trend = emailCampaigns.map((e, i) => ({
      name: e.name.split(' ').slice(0, 2).join(' ') || `Send ${i + 1}`,
      clicks: e.clickedCount || 0,
      opens: e.openedCount || 0,
    }));

    return { sent, openRate, clickRate, trend };
  }, [emailCampaigns]);

  // Ad Spend vs ROAS derived from adCampaigns + campaigns
  const adSpendSeries = useMemo(() => {
    const labels = ['Apr 1', 'Apr 7', 'Apr 14', 'Apr 21', 'Apr 30'];
    const totalSpend = adCampaigns.reduce((s, a) => s + (a.dailySpend || 0) * 10, 0) || kpis.campSpend || 18000;
    const totalRev = adCampaigns.reduce((s, a) => s + (a.revenue || 0), 0) || kpis.totalRevenue || 90000;
    const avgRoas = totalSpend > 0 ? totalRev / totalSpend : 4.2;
    const weights = [0.45, 0.72, 0.64, 0.92, 1.15];

    return labels.map((label, i) => ({
      label,
      spend: Math.round((totalSpend / 5) * weights[i]),
      roas: Number(Math.min(6, Math.max(1.8, avgRoas * (0.75 + i * 0.12))).toFixed(1)),
    }));
  }, [adCampaigns, kpis.campSpend, kpis.totalRevenue]);

  // Conversion Funnel derived from visitors & conversions
  const funnelSteps = useMemo(() => {
    const v = Math.max(kpis.visitors, 1000);
    const pv = Math.round(v * 0.25);
    const atc = Math.round(v * 0.096);
    const chk = Math.round(v * 0.048);
    const pur = Math.max(kpis.conversions, Math.round(v * 0.033));
    return [
      { label: 'Website Visitors', count: v, pct: 100, icon: Users, color: 'from-purple-300/80 to-purple-200/60' },
      { label: 'Product Views', count: pv, pct: Number(((pv / v) * 100).toFixed(1)), icon: Eye, color: 'from-pink-300/80 to-purple-200/60' },
      { label: 'Add to Cart', count: atc, pct: Number(((atc / v) * 100).toFixed(1)), icon: ShoppingCart, color: 'from-rose-300/80 to-pink-200/60' },
      { label: 'Checkout Started', count: chk, pct: Number(((chk / v) * 100).toFixed(1)), icon: CreditCard, color: 'from-amber-200/90 to-rose-200/70' },
      { label: 'Purchases', count: pur, pct: Number(((pur / v) * 100).toFixed(1)), icon: ShoppingBag, color: 'from-orange-200/90 to-amber-100/80' },
    ];
  }, [kpis.visitors, kpis.conversions]);

  // Audience Demographics derived from contacts + segmented breakdown
  const demographics = useMemo(() => {
    const age = [
      { label: '18-24', pct: 12 },
      { label: '25-34', pct: 28 },
      { label: '35-44', pct: 24 },
      { label: '45-54', pct: 20 },
      { label: '55-64', pct: 11 },
      { label: '65+', pct: 5 },
    ];
    const gender = [
      { label: 'Female', pct: 62 },
      { label: 'Male', pct: 38 },
    ];
    const locationCount: Record<string, number> = {};
    contacts.forEach((c) => {
      const loc = c.location?.split(',').pop()?.trim() || 'US';
      locationCount[loc] = (locationCount[loc] || 0) + 1;
    });
    const totalLoc = Object.values(locationCount).reduce((a, b) => a + b, 0) || 1;
    const locData = Object.entries(locationCount)
      .slice(0, 5)
      .map(([label, cnt]) => ({ label, pct: Math.round((cnt / totalLoc) * 100) }));

    return { age, gender, locData };
  }, [contacts]);

  // Top Locations derived from contacts
  const topLocations = useMemo(() => {
    const counts = {
      US: 0,
      CA: 0,
      UK: 0,
      AU: 0,
      DE: 0,
    };
    contacts.forEach((c) => {
      const loc = (c.location || '').toLowerCase();
      if (loc.includes('canada') || loc.includes('toronto')) counts.CA += 1;
      else if (loc.includes('uk') || loc.includes('london')) counts.UK += 1;
      else if (loc.includes('australia') || loc.includes('sydney')) counts.AU += 1;
      else if (loc.includes('germany') || loc.includes('berlin')) counts.DE += 1;
      else counts.US += 1;
    });
    const total = Object.values(counts).reduce((a, b) => a + b, 0) || 1;
    return [
      { code: 'US', flag: '🇺🇸', name: 'United States', pct: Math.round((counts.US / total) * 100) || 38, cx: 82, cy: 56 },
      { code: 'CA', flag: '🇨🇦', name: 'Canada', pct: Math.round((counts.CA / total) * 100) || 12, cx: 80, cy: 38 },
      { code: 'UK', flag: '🇬🇧', name: 'United Kingdom', pct: Math.round((counts.UK / total) * 100) || 10, cx: 186, cy: 42 },
      { code: 'AU', flag: '🇦🇺', name: 'Australia', pct: Math.round((counts.AU / total) * 100) || 8, cx: 336, cy: 136 },
      { code: 'DE', flag: '🇩🇪', name: 'Germany', pct: Math.round((counts.DE / total) * 100) || 7, cx: 204, cy: 48 },
    ].sort((a, b) => b.pct - a.pct);
  }, [contacts]);

  // Top Performing Campaigns table filter/sort/pagination
  const filteredCampaigns = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return campaigns
      .filter((c) => {
        if (q && !c.name.toLowerCase().includes(q) && !c.channel.toLowerCase().includes(q)) return false;
        if (channelFilter !== 'ALL' && c.channel !== channelFilter) return false;
        if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
        return true;
      })
      .sort((a, b) => {
        const roasA = a.spend > 0 ? a.revenue / a.spend : 0;
        const roasB = b.spend > 0 ? b.revenue / b.spend : 0;
        const valA = sortBy === 'roas' ? roasA : a[sortBy];
        const valB = sortBy === 'roas' ? roasB : b[sortBy];
        return sortDir === 'desc' ? valB - valA : valA - valB;
      });
  }, [campaigns, tableSearch, channelFilter, statusFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredCampaigns.length / pageSize));
  const pagedCampaigns = filteredCampaigns.slice((page - 1) * pageSize, page * pageSize);

  const uniqueChannels = useMemo(
    () => Array.from(new Set(campaigns.map((c) => c.channel))),
    [campaigns]
  );

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const handleToggleCampaignStatus = async (campId: string, current: string) => {
    if (!canManageMarketing(role)) {
      notify('Only Marketing Managers or Admins can pause/resume campaigns.', 'error');
      return;
    }
    const nextStatus = current === 'Active' ? 'Paused' : 'Active';
    await updateRecord('campaigns', campId, { status: nextStatus }, `campaign_${nextStatus.toLowerCase()}`);
    notify(`Campaign marked as ${nextStatus}`);
  };

  const hasDemoData = campaigns.some((c) => c.isDemo);

  return (
    <div className="space-y-6">
      {/* Welcome Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[var(--nexa-text-muted)]">
            Welcome back, {firstName} 👋 ·{' '}
            <span>
              {new Date().toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
            </span>
          </p>
          <h1 className="text-3xl font-extrabold tracking-tight text-[var(--nexa-deep)] mt-1">
            Marketing Dashboard
          </h1>
          <p className="text-sm text-[var(--nexa-text-muted)] mt-1">
            Track performance, optimize campaigns, and grow your brand — all in one place.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {hasDemoData && (
            <button
              type="button"
              onClick={resetDemoData}
              title="Sample demo data active — click to reset"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs font-medium text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Demo Data · Reset
            </button>
          )}

          <div className="relative flex items-center">
            <Calendar className="w-4 h-4 text-[var(--nexa-text-muted)] absolute left-3 pointer-events-none" />
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangePreset)}
              aria-label="Select date range"
              className="pl-9 pr-4 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs font-semibold text-[var(--nexa-text)] shadow-2xs focus:outline-none focus:ring-2 focus:ring-purple-400 cursor-pointer"
            >
              {(Object.keys(DATE_RANGE_LABELS) as DateRangePreset[]).map((key) => (
                <option key={key} value={key}>
                  {DATE_RANGE_LABELS[key]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {[
          {
            title: 'Total Revenue',
            value: formatCurrency(kpis.totalRevenue, currency),
            delta: '+12.5%',
            positive: true,
            icon: DollarSign,
            iconBg: 'bg-[#EDE9FE] dark:bg-purple-900/50 text-[#7C3AED]',
          },
          {
            title: 'Website Visitors',
            value: formatCompactNumber(kpis.visitors),
            delta: '+8.3%',
            positive: true,
            icon: Users,
            iconBg: 'bg-[#F3E8FF] dark:bg-purple-900/50 text-[#8B5CF6]',
          },
          {
            title: 'Conversions',
            value: formatCompactNumber(kpis.conversions),
            delta: '+14.7%',
            positive: true,
            icon: MousePointerClick,
            iconBg: 'bg-[#FCE7F3] dark:bg-pink-900/40 text-[#EC4899]',
          },
          {
            title: 'ROAS',
            value: `${kpis.roas}x`,
            delta: '+20.1%',
            positive: kpis.roas >= 2,
            icon: BarChart2,
            iconBg: 'bg-[#FFE4E6] dark:bg-rose-900/40 text-[#F43F5E]',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className="nexa-card p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${card.iconBg}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--nexa-text-muted)]">{card.title}</p>
                <p className="text-2xl font-extrabold text-[var(--nexa-text)] tabular-nums mt-0.5 truncate">
                  {card.value}
                </p>
                <div className="flex items-center gap-1.5 mt-1 text-xs">
                  <span
                    className={`inline-flex items-center gap-0.5 font-semibold tabular-nums ${
                      card.positive ? 'text-[#16A36A]' : 'text-[#EF4444]'
                    }`}
                  >
                    {card.positive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {card.delta}
                  </span>
                  <span className="text-[var(--nexa-text-muted)]">vs last period</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 2: Campaign Performance (8) + Traffic Channels (4) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-8 nexa-card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-[var(--nexa-text)]">Campaign Performance</h2>
              <p className="text-xs text-[var(--nexa-text-muted)]">
                Revenue and conversions over time
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={perfMetric}
                onChange={(e) => setPerfMetric(e.target.value as typeof perfMetric)}
                aria-label="Select chart metric"
                className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs font-medium text-[var(--nexa-text)] cursor-pointer"
              >
                <option value="both">Revenue & Conversions</option>
                <option value="revenue">Revenue Only</option>
                <option value="conversions">Conversions Only</option>
              </select>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)]">
                {(['7D', '30D', '3M', '1Y'] as DateRangePreset[]).map((tf) => (
                  <button
                    key={tf}
                    type="button"
                    onClick={() => setDateRange(tf)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      dateRange === tf
                        ? 'bg-[#FCE7F3] text-[#BE185D] dark:bg-pink-900/50 dark:text-pink-200'
                        : 'text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)]'
                    }`}
                  >
                    {tf}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 text-xs mb-3">
            {(perfMetric === 'both' || perfMetric === 'revenue') && (
              <span className="flex items-center gap-1.5 font-medium text-[var(--nexa-text-muted)]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#EC4899]" /> Revenue
              </span>
            )}
            {(perfMetric === 'both' || perfMetric === 'conversions') && (
              <span className="flex items-center gap-1.5 font-medium text-[var(--nexa-text-muted)]">
                <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6]" /> Conversions
              </span>
            )}
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={performanceSeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#EC4899" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#EC4899" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="convGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: '#81768F' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}K`}
                />
                <YAxis yAxisId="right" orientation="right" hide />
                <Tooltip
                  contentStyle={{
                    borderRadius: '14px',
                    border: '1px solid rgba(139,92,246,0.15)',
                    boxShadow: '0 10px 25px rgba(50,16,95,0.12)',
                    fontSize: '12px',
                  }}
                  formatter={(value, name) =>
                    name === 'revenue'
                      ? [formatCurrency(Number(value), currency), 'Revenue']
                      : [formatCompactNumber(Number(value)), 'Conversions']
                  }
                />
                {(perfMetric === 'both' || perfMetric === 'revenue') && (
                  <Area
                    yAxisId="left"
                    type="monotone"
                    dataKey="revenue"
                    stroke="#EC4899"
                    strokeWidth={2.5}
                    fill="url(#revGrad)"
                  />
                )}
                {(perfMetric === 'both' || perfMetric === 'conversions') && (
                  <Area
                    yAxisId="right"
                    type="monotone"
                    dataKey="conversions"
                    stroke="#8B5CF6"
                    strokeWidth={2.5}
                    fill="url(#convGrad)"
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-4 nexa-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Traffic Channels</h2>
            <p className="text-xs text-[var(--nexa-text-muted)]">Share of website traffic</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-2 gap-3 items-center my-3">
            <div className="relative h-48">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={trafficChannels}
                    dataKey="pct"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {trafficChannels.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} stroke="none" />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: unknown, _n: unknown, item: { payload?: { visitors?: number } }) => [`${val}% (${formatCompactNumber(item.payload?.visitors || 0)})`, 'Traffic']} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-extrabold text-[var(--nexa-text)] tabular-nums">
                  {formatCompactNumber(kpis.visitors)}
                </span>
                <span className="text-[10px] text-[var(--nexa-text-muted)]">Total Visitors</span>
              </div>
            </div>

            <div className="space-y-2.5">
              {trafficChannels.map((ch) => (
                <div key={ch.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-[var(--nexa-text-muted)] truncate">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ch.color }} />
                    <span className="truncate">{ch.name}</span>
                  </span>
                  <span className="font-bold text-[var(--nexa-text)] tabular-nums ml-2">
                    {ch.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Social Media Growth + Email Performance + Ad Spend vs ROAS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Social Media Growth */}
        <div className="nexa-card p-6">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-[var(--nexa-text)]">Social Media Growth</h2>
              <p className="text-xs text-[var(--nexa-text-muted)]">Followers across all platforms</p>
            </div>
            <span className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-[var(--nexa-bg)] text-[var(--nexa-text-muted)]">
              {DATE_RANGE_LABELS[dateRange]}
            </span>
          </div>
          <div className="flex items-baseline gap-2.5 mb-3">
            <span className="text-2xl font-extrabold text-[var(--nexa-text)] tabular-nums">
              {formatCompactNumber(socialData.reduce((s, d) => s + Math.round(d.followers * 0.17), 0))}
            </span>
            <span className="text-xs font-semibold text-[#16A36A] tabular-nums">↑ 16.8%</span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={socialData} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="socialBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EC4899" />
                    <stop offset="100%" stopColor="#8B5CF6" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.08)" vertical={false} />
                <XAxis dataKey="platform" tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fontSize: 10, fill: '#81768F' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${Math.round(Number(v) / 1000)}K`}
                />
                <Tooltip formatter={(val: unknown) => [formatCompactNumber(Number(val)), 'Followers']} />
                <Bar dataKey="followers" fill="url(#socialBarGrad)" radius={[8, 8, 2, 2]} barSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Email Performance */}
        <div className="nexa-card p-6">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-[var(--nexa-text)]">Email Performance</h2>
              <p className="text-xs text-[var(--nexa-text-muted)]">Campaign metrics (Demo sends)</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/email-marketing')}
              className="text-xs font-semibold text-[var(--nexa-primary)] hover:underline cursor-pointer"
            >
              Details
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2 mb-3">
            <div>
              <p className="text-[11px] text-[var(--nexa-text-muted)]">Sent</p>
              <p className="text-lg font-extrabold text-[var(--nexa-text)] tabular-nums">
                {formatCompactNumber(emailMetrics.sent)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--nexa-text-muted)]">Open Rate</p>
              <p className="text-lg font-extrabold text-[var(--nexa-text)] tabular-nums">
                {emailMetrics.openRate.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-[11px] text-[var(--nexa-text-muted)]">Click Rate</p>
              <p className="text-lg font-extrabold text-[var(--nexa-text)] tabular-nums">
                {emailMetrics.clickRate.toFixed(1)}%
              </p>
            </div>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={emailMetrics.trend} margin={{ top: 10, right: 6, left: -18, bottom: 0 }}>
                <defs>
                  <linearGradient id="emailAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#81768F' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#81768F' }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Area type="monotone" dataKey="clicks" stroke="#8B5CF6" strokeWidth={2.5} fill="url(#emailAreaGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Ad Spend vs ROAS */}
        <div className="nexa-card p-6">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div>
              <h2 className="text-base font-bold text-[var(--nexa-text)]">Ad Spend vs ROAS</h2>
              <p className="text-xs text-[var(--nexa-text-muted)]">Performance by spend</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/ads')}
              className="text-xs font-semibold text-[var(--nexa-primary)] hover:underline cursor-pointer"
            >
              Manage Ads
            </button>
          </div>
          <div className="flex items-center gap-4 text-xs mb-2">
            <span className="flex items-center gap-1.5 text-[var(--nexa-text-muted)]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8B5CF6]" /> Ad Spend
            </span>
            <span className="flex items-center gap-1.5 text-[var(--nexa-text-muted)]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#EC4899]" /> ROAS
            </span>
          </div>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={adSpendSeries} margin={{ top: 8, right: 0, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.08)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#81768F' }} axisLine={false} tickLine={false} />
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 10, fill: '#81768F' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `$${Math.round(Number(v) / 1000)}K`}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  domain={[0, 6]}
                  tick={{ fontSize: 10, fill: '#81768F' }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => `${v}x`}
                />
                <Tooltip />
                <Bar yAxisId="left" dataKey="spend" fill="#A78BFA" radius={[6, 6, 2, 2]} barSize={20} />
                <Line yAxisId="right" type="monotone" dataKey="roas" stroke="#EC4899" strokeWidth={2.5} dot={{ r: 3.5 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Row 4: Conversion Funnel + Audience Demographics + Top Locations */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Conversion Funnel */}
        <div className="nexa-card p-6">
          <div className="mb-4">
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Conversion Funnel</h2>
            <p className="text-xs text-[var(--nexa-text-muted)]">From visitor to customer</p>
          </div>
          <div className="space-y-2.5">
            {funnelSteps.map((step, i) => {
              const Icon = step.icon;
              const widthPct = Math.max(46, 100 - i * 12);
              return (
                <div key={step.label} className="flex items-center justify-between gap-3">
                  <div
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl bg-gradient-to-r ${step.color} dark:from-purple-900/50 dark:to-pink-900/40 transition-all`}
                    style={{ width: `${widthPct}%` }}
                  >
                    <div className="w-7 h-7 rounded-lg bg-white/80 dark:bg-black/30 text-[#32105F] dark:text-white flex items-center justify-center shrink-0">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-[#21143B] dark:text-purple-100 truncate">
                        {step.label}
                      </p>
                      <p className="text-xs font-extrabold text-[#21143B] dark:text-white tabular-nums">
                        {formatCompactNumber(step.count)}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-[var(--nexa-text-muted)] tabular-nums shrink-0">
                    {step.pct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Audience Demographics */}
        <div className="nexa-card p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Audience Demographics</h2>
            <p className="text-xs text-[var(--nexa-text-muted)]">Your total audience</p>
            <div className="grid grid-cols-3 gap-1 p-1 mt-3 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)]">
              {(['age', 'gender', 'location'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setDemoTab(tab)}
                  className={`py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    demoTab === tab
                      ? 'bg-[#FCE7F3] text-[#BE185D] dark:bg-pink-900/50 dark:text-pink-200'
                      : 'text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)]'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="h-44 w-full my-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={
                  demoTab === 'age'
                    ? demographics.age
                    : demoTab === 'gender'
                    ? demographics.gender
                    : demographics.locData
                }
                margin={{ top: 12, right: 6, left: -24, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="demoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#EC4899" />
                    <stop offset="100%" stopColor="#A78BFA" />
                  </linearGradient>
                </defs>
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#81768F' }} axisLine={false} tickLine={false} tickFormatter={(v) => `${v}%`} />
                <Tooltip formatter={(val: unknown) => [`${val}%`, 'Share']} />
                <Bar dataKey="pct" fill="url(#demoGrad)" radius={[8, 8, 2, 2]} barSize={28} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-xl bg-[#FDF2F8] dark:bg-pink-950/30 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-pink-200/70 dark:bg-pink-900/50 text-pink-600 flex items-center justify-center text-xs font-bold">
                ♀
              </div>
              <div>
                <p className="text-sm font-extrabold text-[var(--nexa-text)] tabular-nums">62%</p>
                <p className="text-[11px] text-[var(--nexa-text-muted)]">Female</p>
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[#F5F3FF] dark:bg-purple-950/30 flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-purple-200/70 dark:bg-purple-900/50 text-purple-600 flex items-center justify-center text-xs font-bold">
                ♂
              </div>
              <div>
                <p className="text-sm font-extrabold text-[var(--nexa-text)] tabular-nums">38%</p>
                <p className="text-[11px] text-[var(--nexa-text-muted)]">Male</p>
              </div>
            </div>
          </div>
        </div>

        {/* Top Locations */}
        <div className="nexa-card p-6 flex flex-col justify-between">
          <div className="mb-3">
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Top Locations</h2>
            <p className="text-xs text-[var(--nexa-text-muted)]">Audience distribution by country</p>
          </div>

          <WorldHotspotsMap
            hotspots={topLocations.map((l) => ({
              id: l.code,
              label: l.name,
              cx: l.cx,
              cy: l.cy,
              pct: l.pct,
            }))}
          />

          <div className="space-y-2.5 mt-4">
            {topLocations.map((loc) => (
              <div key={loc.code} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2.5 font-medium text-[var(--nexa-text)]">
                  <span className="text-base leading-none">{loc.flag}</span>
                  <span>{loc.name}</span>
                </span>
                <span className="font-bold text-[var(--nexa-text)] tabular-nums">{loc.pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Row 5: Top Performing Campaigns Table */}
      <div className="nexa-card p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Top Performing Campaigns</h2>
            <p className="text-xs text-[var(--nexa-text-muted)]">Based on revenue generated</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[var(--nexa-text-muted)] absolute left-3 top-2.5" />
              <input
                type="text"
                value={tableSearch}
                onChange={(e) => {
                  setTableSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search campaigns..."
                className="pl-8 pr-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            </div>

            <select
              value={channelFilter}
              onChange={(e) => {
                setChannelFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by channel"
              className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs font-medium cursor-pointer"
            >
              <option value="ALL">All Channels</option>
              {uniqueChannels.map((ch) => (
                <option key={ch} value={ch}>
                  {ch}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs font-medium cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Draft">Draft</option>
            </select>

            <button
              type="button"
              onClick={() => navigate('/campaigns')}
              className="px-3.5 py-1.5 rounded-xl border border-[var(--nexa-border)] text-xs font-semibold text-[var(--nexa-text)] hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              View All
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--nexa-border)] text-[11px] font-semibold text-[var(--nexa-text-muted)]">
                <th className="py-3 px-2">#</th>
                <th className="py-3 px-3">Campaign</th>
                <th className="py-3 px-3">Channel</th>
                <th className="py-3 px-3 text-right cursor-pointer" onClick={() => toggleSort('impressions')}>
                  Impressions {sortBy === 'impressions' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                <th className="py-3 px-3 text-right">Clicks</th>
                <th className="py-3 px-3 text-right cursor-pointer" onClick={() => toggleSort('conversions')}>
                  Conversions {sortBy === 'conversions' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                <th className="py-3 px-3 text-right cursor-pointer" onClick={() => toggleSort('revenue')}>
                  Revenue {sortBy === 'revenue' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                <th className="py-3 px-3 text-right cursor-pointer" onClick={() => toggleSort('roas')}>
                  ROAS {sortBy === 'roas' ? (sortDir === 'desc' ? '↓' : '↑') : ''}
                </th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--nexa-border)] text-xs">
              {pagedCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-8 text-center text-[var(--nexa-text-muted)]">
                    No campaigns match your filters.
                  </td>
                </tr>
              ) : (
                pagedCampaigns.map((camp, idx) => {
                  const roasVal = camp.spend > 0 ? (camp.revenue / camp.spend).toFixed(1) : '0.0';
                  return (
                    <tr
                      key={camp.id}
                      className="hover:bg-purple-50/40 dark:hover:bg-purple-900/15 transition-colors"
                    >
                      <td className="py-3.5 px-2 font-medium text-[var(--nexa-text-muted)] tabular-nums">
                        {(page - 1) * pageSize + idx + 1}
                      </td>
                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => navigate(`/campaigns/${camp.id}`)}
                          className="text-left group cursor-pointer"
                        >
                          <p className="font-semibold text-[var(--nexa-text)] group-hover:text-[var(--nexa-primary)] transition-colors">
                            {camp.name}
                          </p>
                          <p className="text-[11px] text-[var(--nexa-text-muted)]">
                            {camp.subtitle || camp.type}
                          </p>
                        </button>
                      </td>
                      <td className="py-3.5 px-3 font-medium text-[var(--nexa-primary)]">
                        {camp.channel}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[var(--nexa-text)]">
                        {formatCompactNumber(camp.impressions)}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[var(--nexa-text)]">
                        {formatCompactNumber(camp.clicks)}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-[var(--nexa-text)]">
                        {formatCompactNumber(camp.conversions)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-bold tabular-nums text-[var(--nexa-text)]">
                        {formatCurrency(camp.revenue, currency)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-bold tabular-nums text-[var(--nexa-text)]">
                        {roasVal}x
                      </td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`text-xs font-semibold ${
                            camp.status === 'Active'
                              ? 'text-[#16A36A]'
                              : camp.status === 'Paused'
                              ? 'text-[#D97706]'
                              : 'text-[var(--nexa-text-muted)]'
                          }`}
                        >
                          {camp.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-2 text-right">
                        <div className="inline-flex items-center gap-1">
                          {(camp.status === 'Active' || camp.status === 'Paused') && (
                            <button
                              type="button"
                              onClick={() => handleToggleCampaignStatus(camp.id, camp.status)}
                              title={camp.status === 'Active' ? 'Pause campaign' : 'Resume campaign'}
                              className="p-1.5 rounded-lg text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] hover:bg-purple-100/60 dark:hover:bg-purple-900/30 cursor-pointer"
                            >
                              {camp.status === 'Active' ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate(`/campaigns/${camp.id}`)}
                            title="View campaign details"
                            className="p-1.5 rounded-lg text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] hover:bg-purple-100/60 dark:hover:bg-purple-900/30 cursor-pointer"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => navigate(`/campaigns/${camp.id}`)}
                            aria-label="Campaign options"
                            className="p-1.5 rounded-lg text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] cursor-pointer"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-[var(--nexa-border)] text-xs text-[var(--nexa-text-muted)]">
          <span>
            Showing {filteredCampaigns.length === 0 ? 0 : (page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, filteredCampaigns.length)} of {filteredCampaigns.length} campaigns
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-lg border border-[var(--nexa-border)] disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="tabular-nums font-semibold text-[var(--nexa-text)]">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-lg border border-[var(--nexa-border)] disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
