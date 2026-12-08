import React, { useState } from 'react';
import { Plus, AlertCircle, Pause, Play, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useCrm } from '../../contexts/CrmContext';
import { AdCampaign } from '../../types/crm';
import { formatCompactNumber, formatCurrency } from '../../utils/format';
import { canManageMarketing } from '../../utils/permissions';
import { Modal } from '../../components/common/Modal';

export function AdvertisementsPage() {
  const { adCampaigns, integrations, activeOrg, firebaseUser, role, createRecord, updateRecord, deleteRecord, notify } =
    useCrm();
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [channel, setChannel] = useState<AdCampaign['channel']>('Google Ads');
  const [adGroup, setAdGroup] = useState('');
  const [budget, setBudget] = useState(5000);
  const [dailySpend, setDailySpend] = useState(150);

  const currency = activeOrg?.currency || 'USD';
  const uid = firebaseUser?.uid || '';
  const canWrite = canManageMarketing(role);

  const liveAdsConnected = integrations.some(
    (i) => ['Google Ads', 'Meta Ads', 'LinkedIn'].includes(i.provider) && i.status === 'connected'
  );

  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await createRecord('adCampaigns', {
      name: name.trim(),
      channel,
      adGroup: adGroup.trim() || 'Core Ad Group',
      budget,
      dailySpend,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      revenue: 0,
      status: 'Draft',
      ownerId: uid,
      isDemo: false,
    }, 'create_ad_campaign');
    setName('');
    setAdGroup('');
    setModalOpen(false);
    notify('Ad campaign created');
  };

  const chartData = adCampaigns.map((a) => ({
    name: a.channel,
    budget: a.budget,
    revenue: a.revenue,
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[var(--nexa-deep)]">Advertisement Management</h1>
          <p className="text-xs text-[var(--nexa-text-muted)] mt-1">
            Monitor ad groups, daily spend, conversions, and channel ROAS across paid networks.
          </p>
        </div>
        {canWrite && (
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">
            <Plus className="w-4 h-4" /> New Ad Campaign
          </button>
        )}
      </div>

      {!liveAdsConnected && (
        <div className="nexa-card p-4 flex items-center gap-3 bg-purple-50/70 dark:bg-purple-950/30 text-xs">
          <AlertCircle className="w-4 h-4 text-[var(--nexa-primary)] shrink-0" />
          <p>
            <strong>Sample Ad Data:</strong> Google Ads, Meta Ads, and LinkedIn Ads are not live-connected yet. Connect an integration in <strong>Integrations</strong> when credentials are ready.
          </p>
        </div>
      )}

      <div className="nexa-card p-6">
        <h2 className="text-base font-bold mb-4">Budget vs Attributed Revenue by Ad Channel</h2>
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(139,92,246,0.1)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: '#81768F' }} axisLine={false} tickLine={false} />
              <Tooltip />
              <Bar dataKey="budget" name="Budget" fill="#A78BFA" radius={[6, 6, 0, 0]} barSize={24} />
              <Bar dataKey="revenue" name="Revenue" fill="#EC4899" radius={[6, 6, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="nexa-card overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--nexa-border)] text-[11px] font-semibold text-[var(--nexa-text-muted)]">
              <th className="py-3 px-4">Ad Campaign</th>
              <th className="py-3 px-3">Channel</th>
              <th className="py-3 px-3 text-right">Daily Spend</th>
              <th className="py-3 px-3 text-right">Impressions</th>
              <th className="py-3 px-3 text-right">Clicks</th>
              <th className="py-3 px-3 text-right">Conv.</th>
              <th className="py-3 px-3 text-right">Revenue</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--nexa-border)] text-xs">
            {adCampaigns.map((a) => (
              <tr key={a.id} className="hover:bg-purple-50/40 dark:hover:bg-purple-900/15">
                <td className="py-3.5 px-4">
                  <p className="font-semibold">{a.name}</p>
                  <p className="text-[11px] text-[var(--nexa-text-muted)]">{a.adGroup}</p>
                </td>
                <td className="py-3.5 px-3 font-medium text-[var(--nexa-primary)]">{a.channel}</td>
                <td className="py-3.5 px-3 text-right tabular-nums">{formatCurrency(a.dailySpend, currency)}</td>
                <td className="py-3.5 px-3 text-right tabular-nums">{formatCompactNumber(a.impressions)}</td>
                <td className="py-3.5 px-3 text-right tabular-nums">{formatCompactNumber(a.clicks)}</td>
                <td className="py-3.5 px-3 text-right tabular-nums">{formatCompactNumber(a.conversions)}</td>
                <td className="py-3.5 px-3 text-right font-bold tabular-nums">{formatCurrency(a.revenue, currency)}</td>
                <td className="py-3.5 px-3 font-semibold">{a.status}</td>
                <td className="py-3.5 px-4 text-right">
                  {canWrite && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => updateRecord('adCampaigns', a.id, { status: a.status === 'Active' ? 'Paused' : 'Active' }, 'toggle_ad')}
                        className="p-1.5 rounded-lg hover:bg-purple-100/60 cursor-pointer"
                        title={a.status === 'Active' ? 'Pause' : 'Activate'}
                      >
                        {a.status === 'Active' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteRecord('adCampaigns', a.id, 'delete_ad')}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Ad Campaign">
        <form onSubmit={handleCreateAd} className="space-y-3">
          <div>
            <label className="block text-xs font-semibold mb-1">Campaign Name *</label>
            <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Ad Channel</label>
              <select value={channel} onChange={(e) => setChannel(e.target.value as AdCampaign['channel'])} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs">
                <option value="Google Ads">Google Ads</option>
                <option value="Meta Ads">Meta Ads</option>
                <option value="LinkedIn Ads">LinkedIn Ads</option>
                <option value="TikTok Ads">TikTok Ads</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Ad Group</label>
              <input value={adGroup} onChange={(e) => setAdGroup(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Total Budget</label>
              <input type="number" value={budget} onChange={(e) => setBudget(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Daily Spend Cap</label>
              <input type="number" value={dailySpend} onChange={(e) => setDailySpend(Number(e.target.value))} className="w-full px-3 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer">Save Ad Campaign</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
