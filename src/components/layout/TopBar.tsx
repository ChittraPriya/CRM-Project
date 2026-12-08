import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  HelpCircle,
  Plus,
  Menu,
  Building2,
  ChevronDown,
  Moon,
  Sun,
  LogOut,
  Check,
  Sparkles,
  User,
  CreditCard,
} from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { ROLE_LABELS } from '../../utils/permissions';
import { Modal } from '../common/Modal';

interface TopBarProps {
  onOpenMobileNav: () => void;
}

export function TopBar({ onOpenMobileNav }: TopBarProps) {
  const {
    profile,
    orgs,
    activeOrg,
    role,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    setTheme,
    switchOrganization,
    createOrganization,
    logout,
    globalSearchOpen,
    setGlobalSearchOpen,
    leads,
    contacts,
    companies,
    deals,
    campaigns,
    reports,
    notify,
  } = useCrm();

  const navigate = useNavigate();
  const [notifOpen, setNotifOpen] = useState(false);
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [newOrgOpen, setNewOrgOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgIndustry, setNewOrgIndustry] = useState('SaaS & Marketing');

  const unreadCount = notifications.filter((n) => !n.read).length;

  const initials = useMemo(() => {
    const name = profile?.displayName || 'User';
    return name
      .split(' ')
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  }, [profile?.displayName]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { type: string; title: string; subtitle: string; to: string }[] = [];

    campaigns
      .filter((c) => c.name.toLowerCase().includes(q) || c.channel.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((c) =>
        results.push({ type: 'Campaign', title: c.name, subtitle: `${c.channel} · ${c.status}`, to: `/campaigns/${c.id}` })
      );

    leads
      .filter((l) => l.name.toLowerCase().includes(q) || (l.company || '').toLowerCase().includes(q) || l.email.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((l) =>
        results.push({ type: 'Lead', title: l.name, subtitle: `${l.company || l.email} · ${l.status}`, to: `/leads/${l.id}` })
      );

    contacts
      .filter((c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((c) =>
        results.push({ type: 'Contact', title: c.name, subtitle: c.companyName || c.email, to: '/contacts' })
      );

    companies
      .filter((c) => c.name.toLowerCase().includes(q) || c.industry.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((c) =>
        results.push({ type: 'Company', title: c.name, subtitle: c.industry, to: '/companies' })
      );

    deals
      .filter((d) => d.name.toLowerCase().includes(q) || (d.companyName || '').toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((d) =>
        results.push({ type: 'Deal', title: d.name, subtitle: `${d.stage} · $${d.value.toLocaleString()}`, to: '/pipeline' })
      );

    reports
      .filter((r) => r.title.toLowerCase().includes(q) || r.reportType.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((r) =>
        results.push({ type: 'Report', title: r.title, subtitle: r.reportType, to: '/reports' })
      );

    return results;
  }, [searchQuery, campaigns, leads, contacts, companies, deals, reports]);

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;
    await createOrganization(newOrgName, newOrgIndustry);
    setNewOrgName('');
    setNewOrgOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 h-16 px-4 lg:px-6 flex items-center justify-between gap-4 bg-[var(--nexa-bg)]/90 backdrop-blur-md border-b border-[var(--nexa-border)] no-print">
      {/* Left: Mobile drawer + Global Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-[var(--nexa-text)] cursor-pointer"
          aria-label="Open navigation"
        >
          <Menu className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => setGlobalSearchOpen(true)}
          className="flex items-center justify-between w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] shadow-2xs text-left hover:border-purple-300 dark:hover:border-purple-700 transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2.5 text-sm text-[var(--nexa-text-muted)] truncate">
            <Search className="w-4 h-4 shrink-0" />
            <span className="truncate">Search campaigns, contacts, leads, reports...</span>
          </span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 text-[11px] font-medium rounded-md bg-purple-50 dark:bg-purple-900/40 text-[var(--nexa-text-muted)] shrink-0">
            ⌘ K
          </kbd>
        </button>
      </div>

      {/* Right: Quick Create, Org Switcher, Theme, Help, Notifications, Profile */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Quick Create */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setQuickCreateOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg shadow-xs hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Quick Create</span>
          </button>
          {quickCreateOpen && (
            <div
              className="absolute right-0 mt-2 w-48 nexa-card p-1.5 z-50"
              onMouseLeave={() => setQuickCreateOpen(false)}
            >
              {[
                { label: 'New Lead', to: '/leads?new=1' },
                { label: 'New Contact', to: '/contacts?new=1' },
                { label: 'New Deal', to: '/deals?new=1' },
                { label: 'New Campaign', to: '/campaigns?new=1' },
                { label: 'New Task', to: '/tasks?new=1' },
                { label: 'Ask AI Assistant', to: '/ai-assistant' },
              ].map((action) => (
                <button
                  key={action.label}
                  type="button"
                  onClick={() => {
                    setQuickCreateOpen(false);
                    navigate(action.to);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[var(--nexa-text)] hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-colors cursor-pointer"
                >
                  {action.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Organization Switcher */}
        <div className="relative hidden md:block">
          <button
            type="button"
            onClick={() => setOrgMenuOpen((v) => !v)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-xs font-medium text-[var(--nexa-text)] hover:border-purple-300 transition-colors cursor-pointer max-w-[180px]"
          >
            <Building2 className="w-3.5 h-3.5 text-[var(--nexa-primary)] shrink-0" />
            <span className="truncate">{activeOrg?.name || 'Workspace'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--nexa-text-muted)] shrink-0" />
          </button>
          {orgMenuOpen && (
            <div
              className="absolute right-0 mt-2 w-64 nexa-card p-2 z-50"
              onMouseLeave={() => setOrgMenuOpen(false)}
            >
              <div className="px-2.5 py-1.5 text-[11px] font-semibold text-[var(--nexa-text-muted)]">
                Switch Organization
              </div>
              {orgs.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setOrgMenuOpen(false);
                    if (o.id !== activeOrg?.id) switchOrganization(o.id);
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium text-[var(--nexa-text)] hover:bg-purple-50 dark:hover:bg-purple-900/30 cursor-pointer"
                >
                  <span className="truncate">{o.name}</span>
                  {o.id === activeOrg?.id && <Check className="w-3.5 h-3.5 text-[var(--nexa-primary)]" />}
                </button>
              ))}
              <div className="border-t border-[var(--nexa-border)] mt-1.5 pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setOrgMenuOpen(false);
                    setNewOrgOpen(true);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-[var(--nexa-primary)] hover:bg-purple-50 dark:hover:bg-purple-900/30 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Create Organization
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Theme Switcher */}
        <button
          type="button"
          onClick={() => setTheme(profile?.theme === 'dark' ? 'light' : 'dark')}
          title="Toggle light/dark theme"
          className="p-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] transition-colors cursor-pointer"
        >
          {profile?.theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        {/* Help & Support */}
        <button
          type="button"
          onClick={() => setHelpOpen(true)}
          title="Help & Support"
          className="hidden sm:flex p-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] transition-colors cursor-pointer"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {/* Notifications */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            title="Notifications"
            className="relative p-2 rounded-xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#EC4899] text-white text-[10px] font-bold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 nexa-card p-3 z-50">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[var(--nexa-border)]">
                <span className="text-xs font-bold text-[var(--nexa-text)]">
                  Notifications ({unreadCount} unread)
                </span>
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="text-[11px] font-semibold text-[var(--nexa-primary)] hover:underline cursor-pointer"
                >
                  Mark all read
                </button>
              </div>
              <div className="max-h-64 overflow-y-auto space-y-1.5">
                {notifications.length === 0 ? (
                  <p className="text-xs text-[var(--nexa-text-muted)] py-6 text-center">
                    No notifications yet.
                  </p>
                ) : (
                  notifications.slice(0, 8).map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        markNotificationRead(n.id);
                        setNotifOpen(false);
                        if (n.link) navigate(n.link);
                      }}
                      className={`w-full text-left p-2.5 rounded-xl transition-colors cursor-pointer ${
                        n.read
                          ? 'opacity-70 hover:bg-purple-50/50 dark:hover:bg-purple-900/20'
                          : 'bg-purple-50/70 dark:bg-purple-900/30 hover:bg-purple-100/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[var(--nexa-text)] truncate">
                          {n.title}
                        </span>
                        <span className="text-[10px] text-[var(--nexa-text-muted)] shrink-0">
                          {n.type}
                        </span>
                      </div>
                      {n.message && (
                        <p className="text-[11px] text-[var(--nexa-text-muted)] mt-0.5 line-clamp-2">
                          {n.message}
                        </p>
                      )}
                    </button>
                  ))
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  setNotifOpen(false);
                  navigate('/notifications');
                }}
                className="w-full mt-2 pt-2 border-t border-[var(--nexa-border)] text-center text-xs font-semibold text-[var(--nexa-primary)] hover:underline cursor-pointer"
              >
                Open Notification Center
              </button>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setUserMenuOpen((v) => !v)}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-2xl bg-[var(--nexa-card)] border border-[var(--nexa-border)] hover:border-purple-300 transition-colors cursor-pointer"
          >
            {profile?.photoURL ? (
              <img
                src={profile.photoURL}
                alt={profile.displayName}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-purple-100 dark:bg-purple-900/50 text-[#32105F] dark:text-purple-200 text-xs font-bold flex items-center justify-center">
                {initials}
              </div>
            )}
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-xs font-semibold text-[var(--nexa-text)] truncate max-w-[110px]">
                {profile?.displayName || 'Workspace User'}
              </p>
              <p className="text-[10px] text-[var(--nexa-text-muted)] truncate max-w-[110px]">
                {ROLE_LABELS[role]}
              </p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[var(--nexa-text-muted)] hidden sm:block" />
          </button>

          {userMenuOpen && (
            <div
              className="absolute right-0 mt-2 w-56 nexa-card p-1.5 z-50"
              onMouseLeave={() => setUserMenuOpen(false)}
            >
              <div className="px-3 py-2 border-b border-[var(--nexa-border)] mb-1">
                <p className="text-xs font-bold text-[var(--nexa-text)] truncate">
                  {profile?.displayName}
                </p>
                <p className="text-[11px] text-[var(--nexa-text-muted)] truncate">
                  {profile?.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  navigate('/settings');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--nexa-text)] hover:bg-purple-50 dark:hover:bg-purple-900/30 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                Profile & Org Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  navigate('/billing');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--nexa-text)] hover:bg-purple-50 dark:hover:bg-purple-900/30 cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Subscription & Billing
              </button>
              <button
                type="button"
                onClick={() => {
                  setUserMenuOpen(false);
                  navigate('/ai-assistant');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-[var(--nexa-text)] hover:bg-purple-50 dark:hover:bg-purple-900/30 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-[var(--nexa-primary)]" />
                AI CRM Strategist
              </button>
              <div className="border-t border-[var(--nexa-border)] mt-1 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Global Search Modal (Cmd+K) */}
      <Modal
        open={globalSearchOpen}
        onClose={() => setGlobalSearchOpen(false)}
        title="Global CRM Search"
        subtitle="Search across campaigns, leads, contacts, companies, deals, and reports."
        maxWidth="max-w-2xl"
      >
        <div className="relative mb-4">
          <Search className="w-4 h-4 text-[var(--nexa-text-muted)] absolute left-3.5 top-3" />
          <input
            type="text"
            autoFocus
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Type a name, company, email, channel, or report..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm text-[var(--nexa-text)] focus:outline-none focus:ring-2 focus:ring-purple-400"
          />
        </div>
        <div className="max-h-72 overflow-y-auto space-y-1.5">
          {searchQuery.trim() === '' ? (
            <p className="text-xs text-[var(--nexa-text-muted)] py-6 text-center">
              Start typing to search all records in {activeOrg?.name}.
            </p>
          ) : searchResults.length === 0 ? (
            <p className="text-xs text-[var(--nexa-text-muted)] py-6 text-center">
              No matching records found for “{searchQuery}”.
            </p>
          ) : (
            searchResults.map((r, i) => (
              <button
                key={`${r.type}_${i}`}
                type="button"
                onClick={() => {
                  setGlobalSearchOpen(false);
                  setSearchQuery('');
                  navigate(r.to);
                }}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl hover:bg-purple-50 dark:hover:bg-purple-900/30 transition-colors text-left cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--nexa-text)]">{r.title}</p>
                  <p className="text-xs text-[var(--nexa-text-muted)]">{r.subtitle}</p>
                </div>
                <span className="text-[11px] font-semibold text-[var(--nexa-primary)]">{r.type}</span>
              </button>
            ))
          )}
        </div>
      </Modal>

      {/* Create Organization Modal */}
      <Modal
        open={newOrgOpen}
        onClose={() => setNewOrgOpen(false)}
        title="Create New Organization"
        subtitle="Launch an isolated multi-tenant workspace with its own CRM records and RBAC."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateOrg} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--nexa-text)] mb-1">
              Organization Name
            </label>
            <input
              type="text"
              required
              value={newOrgName}
              onChange={(e) => setNewOrgName(e.target.value)}
              placeholder="Acme Growth Labs"
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[var(--nexa-text)] mb-1">
              Industry
            </label>
            <input
              type="text"
              value={newOrgIndustry}
              onChange={(e) => setNewOrgIndustry(e.target.value)}
              placeholder="B2B SaaS, E-Commerce, Agency..."
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewOrgOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
            >
              Create Workspace
            </button>
          </div>
        </form>
      </Modal>

      {/* Help & Support Modal */}
      <Modal
        open={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="Nexa CRM Help & Keyboard Shortcuts"
        maxWidth="max-w-md"
      >
        <div className="space-y-3 text-xs text-[var(--nexa-text-muted)]">
          <div className="p-3 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)]">
            <p className="font-semibold text-[var(--nexa-text)] mb-1">Global Search (⌘K / Ctrl+K)</p>
            <p>Jump immediately to any lead, contact, company, deal, campaign, or report.</p>
          </div>
          <div className="p-3 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)]">
            <p className="font-semibold text-[var(--nexa-text)] mb-1">Demo Data & Live Mode</p>
            <p>
              Sample CRM records are labelled as demo data so you can explore dashboards immediately, edit or delete records, or reset demo data in Settings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setHelpOpen(false);
              notify('Support documentation opened in Help Guide');
              navigate('/ai-assistant');
            }}
            className="w-full py-2.5 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer"
          >
            Ask Nexa AI Assistant for Help
          </button>
        </div>
      </Modal>
    </header>
  );
}
