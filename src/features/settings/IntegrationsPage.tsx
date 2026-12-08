import React, { useState } from 'react';
import {
  Plug,
  BarChart3,
  Target,
  Share2,
  Mail,
  Calendar,
  Webhook,
  CheckCircle2,
  AlertCircle,
  Settings2,
  ShieldAlert,
} from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { IntegrationConfig, IntegrationProvider } from '../../types/crm';
import { canManageOrg } from '../../utils/permissions';
import { Modal } from '../../components/common/Modal';

const PROVIDER_META: Record<
  IntegrationProvider,
  {
    description: string;
    category: string;
    icon: React.ComponentType<{ className?: string }>;
    setupHint: string;
  }
> = {
  'Google Analytics': {
    description: 'Attribution, organic traffic channels, and conversion funnel telemetry.',
    category: 'Analytics',
    icon: BarChart3,
    setupHint: 'Requires OAuth property authorization and GA4 Measurement ID.',
  },
  'Google Ads': {
    description: 'Sync search campaign spend, CPC, impressions, and ROAS metrics.',
    category: 'Advertising',
    icon: Target,
    setupHint: 'Requires Google Ads Developer Token and OAuth Manager account link.',
  },
  'Meta Ads': {
    description: 'Import Instagram & Facebook ad sets, reach, and paid social conversions.',
    category: 'Advertising',
    icon: Share2,
    setupHint: 'Requires Meta Business App OAuth and Ad Account permission.',
  },
  LinkedIn: {
    description: 'B2B sponsored content attribution and lead gen form capture.',
    category: 'Social & ABM',
    icon: Share2,
    setupHint: 'Requires LinkedIn Marketing Developer Platform OAuth grant.',
  },
  'Email Provider': {
    description: 'Outbound SMTP / transactional email delivery, open tracking, and bounces.',
    category: 'Email',
    icon: Mail,
    setupHint: 'Connect a verified domain sender (Resend, SendGrid, or Postmark) on the server.',
  },
  'Calendar Provider': {
    description: 'Two-way meeting scheduling and follow-up sync with team calendars.',
    category: 'Productivity',
    icon: Calendar,
    setupHint: 'Requires Google Workspace Calendar OAuth scope authorization.',
  },
  Webhooks: {
    description: 'Push real-time lead, deal, and campaign lifecycle events to your endpoints.',
    category: 'Developer API',
    icon: Webhook,
    setupHint: 'Provide an HTTPS webhook endpoint URL to save a demo webhook configuration.',
  },
};

export function IntegrationsPage() {
  const { integrations, role, firebaseUser, createRecord, updateRecord, notify } = useCrm();
  const [editing, setEditing] = useState<IntegrationConfig | null>(null);
  const [status, setStatus] = useState<IntegrationConfig['status']>('not_configured');
  const [accountLabel, setAccountLabel] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const isAdmin = canManageOrg(role);

  const openConfigure = (provider: IntegrationProvider, existing?: IntegrationConfig) => {
    setEditing(
      existing || {
        id: '',
        orgId: '',
        provider,
        status: 'not_configured',
        accountLabel: '',
        webhookUrl: '',
        updatedBy: firebaseUser?.uid || '',
      }
    );
    setStatus(existing?.status || 'not_configured');
    setAccountLabel(existing?.accountLabel || '');
    setWebhookUrl(existing?.webhookUrl || '');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || !firebaseUser) return;
    setSaving(true);
    try {
      const nextStatus = status === 'connected' ? 'configured_demo' : status;
      if (editing.id) {
        await updateRecord(
          'integrations',
          editing.id,
          {
            status: nextStatus,
            accountLabel: accountLabel.trim(),
            webhookUrl: webhookUrl.trim(),
            updatedBy: firebaseUser.uid,
          },
          'configure_integration'
        );
      } else {
        await createRecord(
          'integrations',
          {
            provider: editing.provider,
            status: nextStatus,
            accountLabel: accountLabel.trim(),
            webhookUrl: webhookUrl.trim(),
            updatedBy: firebaseUser.uid,
          },
          'configure_integration',
          { noCreatedAt: true }
        );
      }
      notify(`${editing.provider} configuration saved`);
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const providersList = Object.keys(PROVIDER_META) as IntegrationProvider[];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--nexa-text)] tracking-tight">
            Integrations
          </h1>
          <p className="text-sm text-[var(--nexa-text-muted)] mt-0.5">
            Connect analytics, ad channels, email providers, and webhooks to your organization.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800/50 text-xs font-medium text-amber-800 dark:text-amber-300">
          <AlertCircle className="w-4 h-4 shrink-0" />
          External OAuth credentials are not configured in this sandbox; statuses reflect real connection state.
        </div>
      </div>

      {!isAdmin && (
        <div className="nexa-card p-4 flex items-center gap-3 text-xs text-[var(--nexa-text-muted)]">
          <ShieldAlert className="w-4 h-4 text-[var(--nexa-primary)] shrink-0" />
          <span>
            Only Organization Admins or Super Admins can modify integration endpoints and account links.
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {providersList.map((provider) => {
          const meta = PROVIDER_META[provider];
          const Icon = meta.icon;
          const record = integrations.find((i) => i.provider === provider);
          const currentStatus = record?.status || 'not_configured';

          return (
            <div key={provider} className="nexa-card p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-100/80 dark:bg-purple-900/40 text-[var(--nexa-primary)] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[var(--nexa-text)]">{provider}</h3>
                      <span className="text-[11px] font-medium text-[var(--nexa-text-muted)]">
                        {meta.category}
                      </span>
                    </div>
                  </div>

                  {currentStatus === 'connected' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                      <CheckCircle2 className="w-3 h-3" />
                      Connected
                    </span>
                  ) : currentStatus === 'configured_demo' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-100 text-[#32105F] dark:bg-purple-900/40 dark:text-purple-200">
                      <Plug className="w-3 h-3" />
                      Demo Config
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                      Not Connected
                    </span>
                  )}
                </div>

                <p className="text-xs text-[var(--nexa-text-muted)] mt-3 leading-relaxed">
                  {meta.description}
                </p>

                {record?.accountLabel && (
                  <p className="text-[11px] font-medium text-[var(--nexa-text)] mt-2 px-2.5 py-1.5 rounded-lg bg-[var(--nexa-bg)] border border-[var(--nexa-border)] truncate">
                    Account: {record.accountLabel}
                  </p>
                )}
                {record?.webhookUrl && (
                  <p className="text-[11px] font-mono text-[var(--nexa-text-muted)] mt-1.5 px-2.5 py-1.5 rounded-lg bg-[var(--nexa-bg)] border border-[var(--nexa-border)] truncate">
                    {record.webhookUrl}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-[var(--nexa-border)] flex items-center justify-between gap-2">
                <span className="text-[11px] text-[var(--nexa-text-muted)] line-clamp-1">
                  {currentStatus === 'not_configured' ? 'Setup required' : 'Saved to workspace'}
                </span>
                <button
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => openConfigure(provider, record)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] hover:border-purple-400 text-[var(--nexa-text)] disabled:opacity-40 cursor-pointer shrink-0"
                >
                  <Settings2 className="w-3.5 h-3.5" />
                  Configure
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={editing ? `Configure ${editing.provider}` : 'Configure Integration'}
        subtitle={editing ? PROVIDER_META[editing.provider].setupHint : ''}
        maxWidth="max-w-md"
      >
        {editing && (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--nexa-text)] mb-1">
                Integration Mode
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as IntegrationConfig['status'])}
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
              >
                <option value="not_configured">Not Connected (Disabled)</option>
                <option value="configured_demo">Configured (Demo / Sandbox Preview)</option>
              </select>
              <p className="text-[11px] text-[var(--nexa-text-muted)] mt-1">
                Live OAuth connection requires server-side provider credentials.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--nexa-text)] mb-1">
                Account Label / Property ID
              </label>
              <input
                type="text"
                maxLength={120}
                value={accountLabel}
                onChange={(e) => setAccountLabel(e.target.value)}
                placeholder="e.g. G-NEXA9912 or Acme Ad Manager"
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
              />
            </div>

            {editing.provider === 'Webhooks' && (
              <div>
                <label className="block text-xs font-semibold text-[var(--nexa-text)] mb-1">
                  Webhook Endpoint URL
                </label>
                <input
                  type="url"
                  maxLength={300}
                  value={webhookUrl}
                  onChange={(e) => setWebhookUrl(e.target.value)}
                  placeholder="https://api.example.com/webhooks/nexa"
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Integration'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
