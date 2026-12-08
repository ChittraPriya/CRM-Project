import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { auth, googleProvider, testConnection } from '../services/firebase';
import {
  createNewOrganization,
  createOrgRecord,
  deleteOrgRecord,
  ensureUserAndWorkspace,
  loadAllOrgWorkspaceData,
  logAuditEvent,
  updateOrganization,
  updateOrgRecord,
  updateUserProfile,
} from '../services/crmService';
import { seedDemoDataForOrg } from '../services/demoData';
import {
  AccentPreset,
  Activity,
  AdCampaign,
  AudienceSegment,
  AuditLog,
  Campaign,
  Company,
  Contact,
  ContentPost,
  CrmNotification,
  CrmReport,
  CrmTask,
  DateRangePreset,
  Deal,
  EmailCampaign,
  EmailTemplate,
  IntegrationConfig,
  Invoice,
  Lead,
  Organization,
  OrgMember,
  ThemeMode,
  UserProfile,
  UserRole,
} from '../types/crm';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

interface CrmContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  orgs: Organization[];
  activeOrg: Organization | null;
  member: OrgMember | null;
  role: UserRole;
  loadingData: boolean;
  dateRange: DateRangePreset;
  setDateRange: (range: DateRangePreset) => void;
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;

  // Collections
  leads: Lead[];
  contacts: Contact[];
  companies: Company[];
  deals: Deal[];
  campaigns: Campaign[];
  segments: AudienceSegment[];
  emailCampaigns: EmailCampaign[];
  emailTemplates: EmailTemplate[];
  contentPosts: ContentPost[];
  adCampaigns: AdCampaign[];
  tasks: CrmTask[];
  activities: Activity[];
  notifications: CrmNotification[];
  reports: CrmReport[];
  integrations: IntegrationConfig[];
  members: OrgMember[];
  invoices: Invoice[];
  auditLogs: AuditLog[];

  // Actions
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  switchOrganization: (orgId: string) => Promise<void>;
  createOrganization: (name: string, industry: string, currency?: Organization['currency']) => Promise<void>;
  updateOrgSettings: (patch: Partial<Organization>) => Promise<void>;
  setTheme: (theme: ThemeMode) => Promise<void>;
  setAccentColor: (accent: AccentPreset) => Promise<void>;
  setSidebarCollapsed: (collapsed: boolean) => Promise<void>;
  updatePreferences: (patch: Partial<UserProfile>) => Promise<void>;
  refreshWorkspace: () => Promise<void>;
  resetDemoData: () => Promise<void>;

  // Generic CRUD helpers for modules
  createRecord: <T extends Record<string, unknown>>(
    colName: string,
    data: Omit<T, 'id' | 'orgId' | 'createdAt' | 'updatedAt'>,
    auditLabel?: string,
    options?: { id?: string; noUpdatedAt?: boolean; noCreatedAt?: boolean }
  ) => Promise<string>;
  updateRecord: (
    colName: string,
    docId: string,
    patch: Record<string, unknown>,
    auditLabel?: string,
    options?: { noUpdatedAt?: boolean }
  ) => Promise<void>;
  deleteRecord: (colName: string, docId: string, auditLabel?: string) => Promise<void>;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  notify: (message: string, type?: ToastItem['type']) => void;
}

const CrmContext = createContext<CrmContextValue | null>(null);

export function useCrm(): CrmContextValue {
  const ctx = useContext(CrmContext);
  if (!ctx) throw new Error('useCrm must be used inside CrmProvider');
  return ctx;
}

export function CrmProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [orgs, setOrgs] = useState<Organization[]>([]);
  const [activeOrg, setActiveOrg] = useState<Organization | null>(null);
  const [member, setMember] = useState<OrgMember | null>(null);
  const [loadingData, setLoadingData] = useState(false);
  const [dateRange, setDateRange] = useState<DateRangePreset>('30D');
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Workspace data states
  const [leads, setLeads] = useState<Lead[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [deals, setDeals] = useState<Deal[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [segments, setSegments] = useState<AudienceSegment[]>([]);
  const [emailCampaigns, setEmailCampaigns] = useState<EmailCampaign[]>([]);
  const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([]);
  const [contentPosts, setContentPosts] = useState<ContentPost[]>([]);
  const [adCampaigns, setAdCampaigns] = useState<AdCampaign[]>([]);
  const [tasks, setTasks] = useState<CrmTask[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [notifications, setNotifications] = useState<CrmNotification[]>([]);
  const [reports, setReports] = useState<CrmReport[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationConfig[]>([]);
  const [members, setMembers] = useState<OrgMember[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const notify = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  // Apply theme & accent attributes to document root
  useEffect(() => {
    const theme = profile?.theme || 'light';
    const accent = profile?.accentColor || 'purple-pink';
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.setAttribute('data-accent', accent);
  }, [profile?.theme, profile?.accentColor]);

  // Global Cmd+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Startup connection validation
  useEffect(() => {
    testConnection();
  }, []);

  const loadWorkspace = useCallback(async (orgId: string, uid: string, role: UserRole) => {
    setLoadingData(true);
    try {
      const data = await loadAllOrgWorkspaceData(orgId, uid, role);
      setLeads(data.leads);
      setContacts(data.contacts);
      setCompanies(data.companies);
      setDeals(data.deals);
      setCampaigns(data.campaigns);
      setSegments(data.segments);
      setEmailCampaigns(data.emailCampaigns);
      setEmailTemplates(data.emailTemplates);
      setContentPosts(data.contentPosts);
      setAdCampaigns(data.adCampaigns);
      setTasks(data.tasks);
      setActivities(data.activities);
      setNotifications(data.notifications);
      setReports(data.reports);
      setIntegrations(data.integrations);
      setMembers(data.members);
      setInvoices(data.invoices);
      setAuditLogs(data.auditLogs);
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Auth Readiness Gate
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setProfile(null);
        setOrgs([]);
        setActiveOrg(null);
        setMember(null);
        setAuthReady(true);
        return;
      }

      try {
        setLoadingData(true);
        const ws = await ensureUserAndWorkspace(user);
        setProfile(ws.profile);
        setOrgs(ws.orgs);
        setActiveOrg(ws.activeOrg);
        setMember(ws.member);

        // Guarded first-run demo seeding (runs once per org when demoSeeded === false)
        if (!ws.activeOrg.demoSeeded) {
          await seedDemoDataForOrg(ws.activeOrg.id, user.uid, ws.profile.displayName, false);
          setActiveOrg({ ...ws.activeOrg, demoSeeded: true });
        }

        await loadWorkspace(ws.activeOrg.id, user.uid, ws.member.role);
      } catch (err) {
        console.error(err);
        notify(err instanceof Error ? err.message : 'Failed to initialize workspace', 'error');
      } finally {
        setLoadingData(false);
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [loadWorkspace, notify]);

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Google sign-in failed', 'error');
    }
  }, [notify]);

  const logout = useCallback(async () => {
    await signOut(auth);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    if (!activeOrg || !firebaseUser || !member) return;
    await loadWorkspace(activeOrg.id, firebaseUser.uid, member.role);
  }, [activeOrg, firebaseUser, member, loadWorkspace]);

  const switchOrganization = useCallback(
    async (orgId: string) => {
      if (!firebaseUser) return;
      const target = orgs.find((o) => o.id === orgId);
      if (!target) return;
      await updateUserProfile(firebaseUser.uid, { defaultOrgId: orgId });
      setProfile((p) => (p ? { ...p, defaultOrgId: orgId } : p));
      const ws = await ensureUserAndWorkspace(firebaseUser);
      setActiveOrg(ws.activeOrg);
      setMember(ws.member);
      if (!ws.activeOrg.demoSeeded) {
        await seedDemoDataForOrg(ws.activeOrg.id, firebaseUser.uid, ws.profile.displayName, false);
      }
      await loadWorkspace(ws.activeOrg.id, firebaseUser.uid, ws.member.role);
      notify(`Switched workspace to ${target.name}`);
    },
    [firebaseUser, orgs, loadWorkspace, notify]
  );

  const createOrganization = useCallback(
    async (name: string, industry: string, currency: Organization['currency'] = 'USD') => {
      if (!firebaseUser || !profile) return;
      const newOrg = await createNewOrganization(firebaseUser, name, industry, currency);
      await seedDemoDataForOrg(newOrg.id, firebaseUser.uid, profile.displayName, false);
      const seededOrg = { ...newOrg, demoSeeded: true };
      setOrgs((prev) => [...prev, seededOrg]);
      setActiveOrg(seededOrg);
      setProfile((p) => (p ? { ...p, defaultOrgId: newOrg.id } : p));
      await loadWorkspace(newOrg.id, firebaseUser.uid, 'org_admin');
      notify(`Created organization "${newOrg.name}"`);
    },
    [firebaseUser, profile, loadWorkspace, notify]
  );

  const updateOrgSettings = useCallback(
    async (patch: Partial<Organization>) => {
      if (!activeOrg || !firebaseUser) return;
      await updateOrganization(activeOrg.id, patch);
      setActiveOrg((prev) => (prev ? { ...prev, ...patch } : prev));
      setOrgs((prev) => prev.map((o) => (o.id === activeOrg.id ? { ...o, ...patch } : o)));
      await logAuditEvent(activeOrg.id, firebaseUser.uid, firebaseUser.email || '', 'update_org', 'Organization', activeOrg.id, Object.keys(patch).join(', '));
      notify('Organization settings updated');
    },
    [activeOrg, firebaseUser, notify]
  );

  const setTheme = useCallback(
    async (theme: ThemeMode) => {
      setProfile((p) => (p ? { ...p, theme } : p));
      if (firebaseUser) {
        await updateUserProfile(firebaseUser.uid, { theme });
      }
    },
    [firebaseUser]
  );

  const setAccentColor = useCallback(
    async (accentColor: AccentPreset) => {
      setProfile((p) => (p ? { ...p, accentColor } : p));
      if (firebaseUser) {
        await updateUserProfile(firebaseUser.uid, { accentColor });
      }
    },
    [firebaseUser]
  );

  const setSidebarCollapsed = useCallback(
    async (sidebarCollapsed: boolean) => {
      setProfile((p) => (p ? { ...p, sidebarCollapsed } : p));
      if (firebaseUser) {
        await updateUserProfile(firebaseUser.uid, { sidebarCollapsed });
      }
    },
    [firebaseUser]
  );

  const updatePreferences = useCallback(
    async (patch: Partial<UserProfile>) => {
      if (!firebaseUser) return;
      await updateUserProfile(firebaseUser.uid, patch);
      setProfile((p) => (p ? { ...p, ...patch } : p));
      notify('User preferences saved');
    },
    [firebaseUser, notify]
  );

  const resetDemoData = useCallback(async () => {
    if (!activeOrg || !firebaseUser || !profile) return;
    setLoadingData(true);
    try {
      await seedDemoDataForOrg(activeOrg.id, firebaseUser.uid, profile.displayName, true);
      await loadWorkspace(activeOrg.id, firebaseUser.uid, member?.role || 'org_admin');
      notify('Demo data reset to fresh sample records');
    } finally {
      setLoadingData(false);
    }
  }, [activeOrg, firebaseUser, profile, member?.role, loadWorkspace, notify]);

  const createRecord = useCallback(
    async <T extends Record<string, unknown>>(
      colName: string,
      data: Omit<T, 'id' | 'orgId' | 'createdAt' | 'updatedAt'>,
      auditLabel?: string,
      options?: { id?: string; noUpdatedAt?: boolean; noCreatedAt?: boolean }
    ): Promise<string> => {
      if (!activeOrg || !firebaseUser) throw new Error('Workspace not ready');
      const id = await createOrgRecord<T>(activeOrg.id, colName, data, options);
      await logAuditEvent(
        activeOrg.id,
        firebaseUser.uid,
        firebaseUser.email || '',
        auditLabel || `create_${colName}`,
        colName,
        id
      );
      await loadWorkspace(activeOrg.id, firebaseUser.uid, member?.role || 'org_admin');
      return id;
    },
    [activeOrg, firebaseUser, member?.role, loadWorkspace]
  );

  const updateRecord = useCallback(
    async (
      colName: string,
      docId: string,
      patch: Record<string, unknown>,
      auditLabel?: string,
      options?: { noUpdatedAt?: boolean }
    ) => {
      if (!activeOrg || !firebaseUser) throw new Error('Workspace not ready');
      await updateOrgRecord(activeOrg.id, colName, docId, patch, options);
      await logAuditEvent(
        activeOrg.id,
        firebaseUser.uid,
        firebaseUser.email || '',
        auditLabel || `update_${colName}`,
        colName,
        docId
      );
      await loadWorkspace(activeOrg.id, firebaseUser.uid, member?.role || 'org_admin');
    },
    [activeOrg, firebaseUser, member?.role, loadWorkspace]
  );

  const deleteRecord = useCallback(
    async (colName: string, docId: string, auditLabel?: string) => {
      if (!activeOrg || !firebaseUser) throw new Error('Workspace not ready');
      await deleteOrgRecord(activeOrg.id, colName, docId);
      await logAuditEvent(
        activeOrg.id,
        firebaseUser.uid,
        firebaseUser.email || '',
        auditLabel || `delete_${colName}`,
        colName,
        docId
      );
      await loadWorkspace(activeOrg.id, firebaseUser.uid, member?.role || 'org_admin');
    },
    [activeOrg, firebaseUser, member?.role, loadWorkspace]
  );

  const markNotificationRead = useCallback(
    async (id: string) => {
      if (!activeOrg) return;
      await updateOrgRecord(activeOrg.id, 'notifications', id, { read: true }, { noUpdatedAt: true });
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    },
    [activeOrg]
  );

  const markAllNotificationsRead = useCallback(async () => {
    if (!activeOrg) return;
    const unread = notifications.filter((n) => !n.read);
    await Promise.all(
      unread.map((n) =>
        updateOrgRecord(activeOrg.id, 'notifications', n.id, { read: true }, { noUpdatedAt: true })
      )
    );
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    notify('All notifications marked as read');
  }, [activeOrg, notifications, notify]);

  const role: UserRole = member?.role || 'org_admin';

  return (
    <CrmContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        orgs,
        activeOrg,
        member,
        role,
        loadingData,
        dateRange,
        setDateRange,
        globalSearchOpen,
        setGlobalSearchOpen,
        leads,
        contacts,
        companies,
        deals,
        campaigns,
        segments,
        emailCampaigns,
        emailTemplates,
        contentPosts,
        adCampaigns,
        tasks,
        activities,
        notifications,
        reports,
        integrations,
        members,
        invoices,
        auditLogs,
        signInWithGoogle,
        logout,
        switchOrganization,
        createOrganization,
        updateOrgSettings,
        setTheme,
        setAccentColor,
        setSidebarCollapsed,
        updatePreferences,
        refreshWorkspace,
        resetDemoData,
        createRecord,
        updateRecord,
        deleteRecord,
        markNotificationRead,
        markAllNotificationsRead,
        notify,
      }}
    >
      {children}
      {/* Toast Notifications Stack */}
      <div className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2.5 transition-all ${
              t.type === 'error'
                ? 'bg-red-600 text-white border-red-500'
                : t.type === 'info'
                ? 'bg-[var(--nexa-deep)] text-white border-purple-500/30'
                : 'bg-[var(--nexa-card)] text-[var(--nexa-text)] border-[var(--nexa-border)]'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                t.type === 'error'
                  ? 'bg-white'
                  : t.type === 'info'
                  ? 'bg-pink-400'
                  : 'bg-[#16A36A]'
              }`}
            />
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </CrmContext.Provider>
  );
}
