import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  Contact2,
  Building2,
  Briefcase,
  Kanban,
  Megaphone,
  Mail,
  UserCheck,
  Filter,
  CalendarDays,
  Target,
  Inbox,
  FileText,
  Activity as ActivityIcon,
  CheckSquare,
  Calendar,
  BarChart3,
  TrendingUp,
  PieChart,
  GitBranch,
  FileSpreadsheet,
  Sparkles,
  Plug,
  Settings,
  Crown,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  X,
} from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';

interface NavGroup {
  label: string;
  items: { label: string; to: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ label: 'Dashboard', to: '/', icon: LayoutDashboard }],
  },
  {
    label: 'CRM',
    items: [
      { label: 'Leads', to: '/leads', icon: Users },
      { label: 'Contacts', to: '/contacts', icon: Contact2 },
      { label: 'Companies', to: '/companies', icon: Building2 },
      { label: 'Deals', to: '/deals', icon: Briefcase },
      { label: 'Sales Pipeline', to: '/pipeline', icon: Kanban },
    ],
  },
  {
    label: 'Marketing',
    items: [
      { label: 'Campaigns', to: '/campaigns', icon: Megaphone },
      { label: 'Email Marketing', to: '/email-marketing', icon: Mail },
      { label: 'Audience', to: '/audience', icon: UserCheck },
      { label: 'Segments', to: '/segments', icon: Filter },
      { label: 'Content Calendar', to: '/content-calendar', icon: CalendarDays },
      { label: 'Advertisements', to: '/ads', icon: Target },
    ],
  },
  {
    label: 'Communication',
    items: [
      { label: 'Inbox', to: '/inbox', icon: Inbox },
      { label: 'Email Templates', to: '/email-templates', icon: FileText },
      { label: 'Activities', to: '/activities', icon: ActivityIcon },
    ],
  },
  {
    label: 'Productivity',
    items: [
      { label: 'Tasks', to: '/tasks', icon: CheckSquare },
      { label: 'Calendar', to: '/calendar', icon: Calendar },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { label: 'Marketing Analytics', to: '/analytics/marketing', icon: BarChart3 },
      { label: 'Sales Analytics', to: '/analytics/sales', icon: TrendingUp },
      { label: 'Customer Analytics', to: '/analytics/customers', icon: PieChart },
      { label: 'Conversion Funnel', to: '/analytics/funnel', icon: GitBranch },
      { label: 'Reports', to: '/reports', icon: FileSpreadsheet },
      { label: 'AI Assistant', to: '/ai-assistant', icon: Sparkles },
    ],
  },
  {
    label: 'System',
    items: [
      { label: 'Integrations', to: '/integrations', icon: Plug },
      { label: 'Settings', to: '/settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function NexaLogo({ collapsed = false }: { collapsed?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-xl nexa-gradient-bg flex items-center justify-center shadow-sm shrink-0">
        <svg viewBox="0 0 24 24" className="w-4.5 h-4.5 text-white" fill="currentColor">
          <path d="M12 13.5C10.2 8.2 5.4 5 2.8 6.5c-2.2 1.3-1.4 6.2 2.4 9 2.3 1.7 5.2 2.2 6.8 1.4 1.6.8 4.5.3 6.8-1.4 3.8-2.8 4.6-7.7 2.4-9-2.6-1.5-7.4 1.7-9.2 7z" />
        </svg>
      </div>
      {!collapsed && (
        <span className="text-[19px] font-bold tracking-tight text-[var(--nexa-text)] whitespace-nowrap">
          Nexa
        </span>
      )}
    </div>
  );
}

export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const { profile, setSidebarCollapsed, activeOrg } = useCrm();
  const collapsed = Boolean(profile?.sidebarCollapsed);
  const location = useLocation();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({
    Overview: true,
    CRM: true,
    Marketing: true,
    Communication: false,
    Productivity: true,
    Intelligence: true,
    System: true,
  });

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => ({ ...prev, [label]: !prev[label] }));
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[var(--nexa-sidebar)] border-r border-[var(--nexa-border)]">
      {/* Brand + Collapse */}
      <div className="flex items-center justify-between px-4 h-16 shrink-0">
        <NavLink to="/" onClick={onCloseMobile} className="focus:outline-none">
          <NexaLogo collapsed={collapsed} />
        </NavLink>
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!collapsed)}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex p-1.5 rounded-lg text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] hover:bg-purple-100/60 dark:hover:bg-purple-900/30 transition-colors cursor-pointer"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-[var(--nexa-text-muted)] cursor-pointer"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-3">
        {NAV_GROUPS.map((group) => {
          const isOpen = openGroups[group.label] ?? true;
          const showHeader = group.label !== 'Overview' && !collapsed;
          return (
            <div key={group.label}>
              {showHeader && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.label)}
                  className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] transition-colors cursor-pointer"
                >
                  <span>{group.label}</span>
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5" />
                  )}
                </button>
              )}
              {(isOpen || collapsed || group.label === 'Overview') && (
                <div className="space-y-0.5 mt-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive =
                      item.to === '/'
                        ? location.pathname === '/'
                        : location.pathname.startsWith(item.to);
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        onClick={onCloseMobile}
                        title={collapsed ? item.label : undefined}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-all whitespace-nowrap ${
                          isActive
                            ? 'nexa-active-nav text-[var(--nexa-deep)] font-semibold shadow-2xs'
                            : 'text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)] hover:bg-purple-50/70 dark:hover:bg-purple-900/20'
                        }`}
                      >
                        <Icon
                          className={`w-4 h-4 shrink-0 ${
                            isActive ? 'text-[var(--nexa-primary)]' : ''
                          }`}
                        />
                        {!collapsed && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Upgrade to Pro Card */}
      {!collapsed && (
        <div className="p-3 shrink-0 space-y-3">
          <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FDF2F8] via-[#FAF5FF] to-[#FCE7F3] dark:from-[#2D193E] dark:to-[#3A1935] border border-pink-200/60 dark:border-pink-800/40">
            <div className="w-8 h-8 rounded-xl bg-pink-200/70 dark:bg-pink-800/50 text-pink-600 dark:text-pink-300 flex items-center justify-center mb-2.5">
              <Crown className="w-4 h-4" />
            </div>
            <p className="text-[13px] font-bold text-[var(--nexa-text)]">
              {activeOrg?.plan === 'Enterprise' ? 'Enterprise Plan' : 'Upgrade to Pro'}
            </p>
            <p className="text-[11px] text-[var(--nexa-text-muted)] mt-0.5 leading-relaxed">
              Unlock advanced insights and growth tools.
            </p>
            <NavLink
              to="/billing"
              onClick={onCloseMobile}
              className="mt-3 block w-full text-center py-2 px-3 rounded-xl text-xs font-semibold bg-gradient-to-r from-pink-200 to-rose-200 dark:from-pink-600 dark:to-purple-600 text-[#32105F] dark:text-white hover:opacity-90 transition-opacity"
            >
              {activeOrg?.plan === 'Enterprise' ? 'Manage Plan' : 'Upgrade'}
            </NavLink>
          </div>
          <div className="px-2 pb-1 text-[11px] text-[var(--nexa-text-muted)] leading-tight">
            <p className="font-medium">Smarter Marketing</p>
            <p>Brighter Growth</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-[232px]'
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={onCloseMobile} />
          <div className="relative w-64 max-w-[85vw] h-full z-10">{navContent}</div>
        </div>
      )}
    </>
  );
}
