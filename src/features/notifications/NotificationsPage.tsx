import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, CheckCheck, Trash2, Sparkles, SlidersHorizontal } from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { CrmNotification, NotificationType } from '../../types/crm';

const NOTIFICATION_TYPES: ('ALL' | NotificationType)[] = [
  'ALL',
  'New Lead',
  'Lead Assignment',
  'Upcoming Follow-up',
  'Overdue Task',
  'Campaign Completed',
  'Campaign Alert',
  'Deal Stage Changed',
  'Meeting Reminder',
];

export function NotificationsPage() {
  const {
    notifications,
    profile,
    firebaseUser,
    markNotificationRead,
    markAllNotificationsRead,
    deleteRecord,
    updatePreferences,
    notify,
  } = useCrm();
  const navigate = useNavigate();

  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');
  const [typeFilter, setTypeFilter] = useState<'ALL' | NotificationType>('ALL');
  const [savingPrefs, setSavingPrefs] = useState(false);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filterMode === 'unread' && n.read) return false;
      if (typeFilter !== 'ALL' && n.type !== typeFilter) return false;
      return true;
    });
  }, [notifications, filterMode, typeFilter]);

  const handleTogglePref = async (
    key: 'notifyLeads' | 'notifyDeals' | 'notifyTasks' | 'notifyCampaigns',
    value: boolean
  ) => {
    setSavingPrefs(true);
    try {
      await updatePreferences({ [key]: value });
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleDelete = async (item: CrmNotification) => {
    if (!firebaseUser) return;
    await deleteRecord('notifications', item.id, 'delete_notification');
    notify('Notification removed');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[var(--nexa-text)] tracking-tight">
            Notification Center
          </h1>
          <p className="text-sm text-[var(--nexa-text-muted)] mt-0.5">
            Track lead assignments, follow-up reminders, campaign alerts, and deal changes.
          </p>
        </div>
        <button
          type="button"
          disabled={unreadCount === 0}
          onClick={markAllNotificationsRead}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-white nexa-gradient-bg disabled:opacity-40 cursor-pointer self-start"
        >
          <CheckCheck className="w-4 h-4" />
          Mark All Read ({unreadCount})
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Notifications Feed */}
        <div className="lg:col-span-2 space-y-4">
          <div className="nexa-card p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  filterMode === 'all'
                    ? 'bg-purple-100 dark:bg-purple-900/40 text-[var(--nexa-deep)] dark:text-purple-200'
                    : 'text-[var(--nexa-text-muted)] hover:bg-purple-50 dark:hover:bg-purple-900/20'
                }`}
              >
                All ({notifications.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('unread')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  filterMode === 'unread'
                    ? 'bg-purple-100 dark:bg-purple-900/40 text-[var(--nexa-deep)] dark:text-purple-200'
                    : 'text-[var(--nexa-text-muted)] hover:bg-purple-50 dark:hover:bg-purple-900/20'
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'ALL' | NotificationType)}
              className="px-3 py-1.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs font-medium text-[var(--nexa-text)]"
            >
              {NOTIFICATION_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t === 'ALL' ? 'All Alert Types' : t}
                </option>
              ))}
            </select>
          </div>

          <div className="nexa-card divide-y divide-[var(--nexa-border)]">
            {filtered.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <Bell className="w-8 h-8 mx-auto text-[var(--nexa-text-muted)] opacity-60" />
                <p className="text-sm font-semibold text-[var(--nexa-text)]">
                  You are all caught up
                </p>
                <p className="text-xs text-[var(--nexa-text-muted)]">
                  No notifications match your current filter.
                </p>
              </div>
            ) : (
              filtered.map((n) => (
                <div
                  key={n.id}
                  className={`p-4 flex items-start justify-between gap-4 transition-colors ${
                    n.read ? '' : 'bg-purple-50/60 dark:bg-purple-900/15'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                        n.read ? 'bg-gray-300 dark:bg-gray-700' : 'bg-[#EC4899]'
                      }`}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--nexa-text)]">
                          {n.title}
                        </span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-purple-100/80 dark:bg-purple-900/40 text-[var(--nexa-primary)]">
                          {n.type}
                        </span>
                      </div>
                      {n.message && (
                        <p className="text-xs text-[var(--nexa-text-muted)] mt-1 leading-relaxed">
                          {n.message}
                        </p>
                      )}
                      {n.link && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!n.read) markNotificationRead(n.id);
                            navigate(n.link!);
                          }}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--nexa-primary)] hover:underline cursor-pointer"
                        >
                          Open related module →
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markNotificationRead(n.id)}
                        title="Mark as read"
                        className="p-1.5 rounded-lg border border-[var(--nexa-border)] hover:bg-purple-50 dark:hover:bg-purple-900/30 text-[var(--nexa-text-muted)] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(n)}
                      title="Delete notification"
                      className="p-1.5 rounded-lg border border-[var(--nexa-border)] hover:bg-red-50 dark:hover:bg-red-900/20 text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Notification Preferences */}
        <div className="nexa-card p-5 space-y-4 h-fit">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-[var(--nexa-primary)]" />
            <h2 className="text-sm font-bold text-[var(--nexa-text)]">Alert Preferences</h2>
          </div>
          <p className="text-xs text-[var(--nexa-text-muted)] leading-relaxed">
            Control which workspace events generate in-app alerts for your profile.
          </p>

          <div className="space-y-3 pt-1">
            {[
              {
                key: 'notifyLeads' as const,
                label: 'New Leads & Assignments',
                desc: 'Get notified when leads are created or assigned to you.',
                value: profile?.notifyLeads ?? true,
              },
              {
                key: 'notifyDeals' as const,
                label: 'Deal Stage Changes',
                desc: 'Pipeline movements, wins, and high-value updates.',
                value: profile?.notifyDeals ?? true,
              },
              {
                key: 'notifyTasks' as const,
                label: 'Upcoming & Overdue Tasks',
                desc: 'Reminders for scheduled follow-ups and deadlines.',
                value: profile?.notifyTasks ?? true,
              },
              {
                key: 'notifyCampaigns' as const,
                label: 'Campaign Alerts',
                desc: 'Budget threshold alerts and completed campaign summaries.',
                value: profile?.notifyCampaigns ?? true,
              },
            ].map((pref) => (
              <label
                key={pref.key}
                className="flex items-start justify-between gap-3 p-3 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] cursor-pointer"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--nexa-text)]">{pref.label}</p>
                  <p className="text-[11px] text-[var(--nexa-text-muted)] mt-0.5">{pref.desc}</p>
                </div>
                <input
                  type="checkbox"
                  disabled={savingPrefs}
                  checked={pref.value}
                  onChange={(e) => handleTogglePref(pref.key, e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#8B5CF6] rounded cursor-pointer"
                />
              </label>
            ))}
          </div>

          <div className="p-3 rounded-xl bg-purple-50/70 dark:bg-purple-900/20 border border-purple-200/60 dark:border-purple-800/40 text-[11px] text-[var(--nexa-text-muted)] flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-[var(--nexa-primary)] shrink-0 mt-0.5" />
            <span>
              Preferences sync directly to your user profile in Firestore across sessions.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
