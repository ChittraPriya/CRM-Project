import React, { useState } from 'react';
import { Crown, Check, Receipt, Sparkles, ShieldCheck } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { PlanTier } from '../../types/crm';
import { canManageOrg } from '../../utils/permissions';
import { formatCurrency } from '../../utils/format';

interface PlanSpec {
  id: PlanTier;
  priceMonthly: number;
  tagline: string;
  limits: {
    seats: string;
    leads: string;
    campaigns: string;
    aiQueries: string;
  };
  features: string[];
}

const PLANS: PlanSpec[] = [
  {
    id: 'Free',
    priceMonthly: 0,
    tagline: 'For solo founders testing marketing & pipeline workflows.',
    limits: { seats: '2 users', leads: '500 leads', campaigns: '5 campaigns', aiQueries: '25 / mo' },
    features: ['Core CRM & Pipeline', 'Basic Dashboard KPIs', 'CSV Export'],
  },
  {
    id: 'Starter',
    priceMonthly: 39,
    tagline: 'For emerging marketing teams automating lead capture.',
    limits: { seats: '5 users', leads: '5,000 leads', campaigns: '25 campaigns', aiQueries: '250 / mo' },
    features: ['Audience Segmentation', 'Email Templates & Drafts', 'Content Calendar'],
  },
  {
    id: 'Professional',
    priceMonthly: 99,
    tagline: 'Full-stack growth intelligence, AI strategist, and attribution.',
    limits: { seats: '20 users', leads: '50,000 leads', campaigns: 'Unlimited', aiQueries: '2,500 / mo' },
    features: ['Gemini AI CRM Assistant', 'Custom Reports & Exports', 'Multi-Workspace RBAC'],
  },
  {
    id: 'Enterprise',
    priceMonthly: 249,
    tagline: 'Dedicated security governance, audit trails, and unlimited scale.',
    limits: { seats: 'Unlimited', leads: 'Unlimited', campaigns: 'Unlimited', aiQueries: 'Unlimited' },
    features: ['Immutable Security Audit Logs', 'Custom Webhook Flows', 'Priority Support SLA'],
  },
];

export function BillingPage() {
  const { activeOrg, members, leads, campaigns, invoices, role, updateOrgSettings, createRecord, notify } =
    useCrm();
  const [changingPlan, setChangingPlan] = useState<PlanTier | null>(null);

  const isAdmin = canManageOrg(role);
  const currentPlan = activeOrg?.plan || 'Professional';
  const currency = activeOrg?.currency || 'USD';

  const handleSelectPlan = async (plan: PlanSpec) => {
    if (!isAdmin || plan.id === currentPlan) return;
    setChangingPlan(plan.id);
    try {
      await updateOrgSettings({ plan: plan.id });
      await createRecord(
        'invoices',
        {
          invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
          plan: plan.id,
          amount: plan.priceMonthly,
          status: 'Demo',
          issuedAt: new Date().toISOString().slice(0, 10),
        },
        'demo_plan_change',
        { noUpdatedAt: true }
      );
      notify(`Workspace plan updated to ${plan.id} (Demo billing workflow)`);
    } finally {
      setChangingPlan(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--nexa-text)] tracking-tight">
            Subscription & Billing
          </h1>
          <p className="text-sm text-[var(--nexa-text-muted)] mt-0.5">
            Compare plans, track active workspace usage, and review demo billing history.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-purple-100/80 dark:bg-purple-900/40 text-xs font-semibold text-[var(--nexa-deep)] dark:text-purple-200">
          <Crown className="w-4 h-4 text-[var(--nexa-primary)]" />
          Current Plan: {currentPlan}
        </div>
      </div>

      {/* Live Usage Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="nexa-card p-5">
          <p className="text-xs font-medium text-[var(--nexa-text-muted)]">Active Team Seats</p>
          <p className="text-2xl font-bold text-[var(--nexa-text)] mt-1 font-mono-tabular">
            {members.length}
          </p>
        </div>
        <div className="nexa-card p-5">
          <p className="text-xs font-medium text-[var(--nexa-text-muted)]">Tracked Leads</p>
          <p className="text-2xl font-bold text-[var(--nexa-text)] mt-1 font-mono-tabular">
            {leads.length}
          </p>
        </div>
        <div className="nexa-card p-5">
          <p className="text-xs font-medium text-[var(--nexa-text-muted)]">Marketing Campaigns</p>
          <p className="text-2xl font-bold text-[var(--nexa-text)] mt-1 font-mono-tabular">
            {campaigns.length}
          </p>
        </div>
      </div>

      {/* Plan Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
        {PLANS.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          return (
            <div
              key={plan.id}
              className={`nexa-card p-5 flex flex-col justify-between gap-5 ${
                isCurrent ? 'ring-2 ring-[var(--nexa-primary)]' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-[var(--nexa-text)]">{plan.id}</h3>
                  {isCurrent && (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-[var(--nexa-deep)] dark:bg-purple-900/50 dark:text-purple-200">
                      Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--nexa-text-muted)] mt-1.5 leading-relaxed">
                  {plan.tagline}
                </p>

                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-[var(--nexa-text)] font-mono-tabular">
                    {formatCurrency(plan.priceMonthly, currency)}
                  </span>
                  <span className="text-xs text-[var(--nexa-text-muted)]">/month</span>
                </div>

                <div className="mt-4 p-3 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] space-y-1.5 text-[11px]">
                  <div className="flex justify-between">
                    <span className="text-[var(--nexa-text-muted)]">Team Seats</span>
                    <span className="font-semibold">{plan.limits.seats}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--nexa-text-muted)]">Lead Capacity</span>
                    <span className="font-semibold">{plan.limits.leads}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--nexa-text-muted)]">Campaigns</span>
                    <span className="font-semibold">{plan.limits.campaigns}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[var(--nexa-text-muted)]">AI Assistant</span>
                    <span className="font-semibold">{plan.limits.aiQueries}</span>
                  </div>
                </div>

                <ul className="mt-4 space-y-2">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2 text-xs text-[var(--nexa-text)]">
                      <Check className="w-3.5 h-3.5 text-[#16A36A] shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={!isAdmin || isCurrent || changingPlan !== null}
                onClick={() => handleSelectPlan(plan)}
                className={`w-full py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer disabled:opacity-50 ${
                  isCurrent
                    ? 'bg-purple-100 dark:bg-purple-900/40 text-[var(--nexa-deep)] dark:text-purple-200'
                    : 'nexa-gradient-bg text-white hover:opacity-95'
                }`}
              >
                {isCurrent
                  ? 'Current Plan'
                  : changingPlan === plan.id
                  ? 'Updating...'
                  : `Switch to ${plan.id} (Demo)`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Billing History */}
      <div className="nexa-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[var(--nexa-primary)]" />
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Billing & Demo Invoice History</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[var(--nexa-text-muted)]">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16A36A]" />
            No real payment card charged in demo billing mode
          </span>
        </div>

        {!isAdmin ? (
          <p className="text-xs text-[var(--nexa-text-muted)] py-4">
            Invoice records are restricted to Organization Admins.
          </p>
        ) : invoices.length === 0 ? (
          <div className="py-8 text-center space-y-1.5">
            <Sparkles className="w-6 h-6 mx-auto text-[var(--nexa-primary)] opacity-70" />
            <p className="text-xs font-semibold text-[var(--nexa-text)]">No demo invoices yet</p>
            <p className="text-[11px] text-[var(--nexa-text-muted)]">
              Switching plans above generates a timestamped demo invoice record in Firestore.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--nexa-border)] text-[var(--nexa-text-muted)]">
                  <th className="py-2.5 px-3 font-semibold">Invoice #</th>
                  <th className="py-2.5 px-3 font-semibold">Plan</th>
                  <th className="py-2.5 px-3 font-semibold">Amount</th>
                  <th className="py-2.5 px-3 font-semibold">Issued Date</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--nexa-border)]">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2.5 px-3 font-mono font-semibold">{inv.invoiceNumber}</td>
                    <td className="py-2.5 px-3">{inv.plan}</td>
                    <td className="py-2.5 px-3 font-mono-tabular">
                      {formatCurrency(inv.amount, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-[var(--nexa-text-muted)]">{inv.issuedAt}</td>
                    <td className="py-2.5 px-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-100 text-[var(--nexa-deep)] dark:bg-purple-900/40 dark:text-purple-200">
                        {inv.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
