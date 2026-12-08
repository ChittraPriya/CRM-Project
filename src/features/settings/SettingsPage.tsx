import React, { useEffect, useState } from 'react';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  Building2,
  User,
  Palette,
  Users,
  Shield,
  RotateCcw,
  Plus,
  Trash2,
  Sun,
  Moon,
  Check,
} from 'lucide-react';
import { useCrm } from '../../contexts/CrmContext';
import { AccentPreset, CurrencyCode, OrgMember, UserRole } from '../../types/crm';
import { canManageOrg, ROLE_LABELS } from '../../utils/permissions';
import { sanitizeId } from '../../utils/validation';
import { db } from '../../services/firebase';
import { ConfirmDialog, Modal } from '../../components/common/Modal';

type SettingsTab = 'org' | 'profile' | 'appearance' | 'team' | 'audit';

const ACCENT_PRESETS: { id: AccentPreset; label: string; primary: string; secondary: string }[] = [
  { id: 'purple-pink', label: 'Nexa Violet & Pink', primary: '#8B5CF6', secondary: '#EC4899' },
  { id: 'indigo-cyan', label: 'Indigo & Cyan', primary: '#6366F1', secondary: '#06B6D4' },
  { id: 'emerald-teal', label: 'Emerald & Teal', primary: '#10B981', secondary: '#14B8A6' },
  { id: 'rose-amber', label: 'Rose & Amber', primary: '#F43F5E', secondary: '#F59E0B' },
];

const ROLES: UserRole[] = [
  'org_admin',
  'marketing_manager',
  'sales_manager',
  'sales_rep',
  'analyst',
];

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'CAD', 'AUD', 'INR'];

export function SettingsPage() {
  const {
    activeOrg,
    profile,
    firebaseUser,
    role,
    members,
    auditLogs,
    updateOrgSettings,
    updatePreferences,
    setTheme,
    setAccentColor,
    setSidebarCollapsed,
    resetDemoData,
    createRecord,
    updateRecord,
    deleteRecord,
    refreshWorkspace,
    notify,
  } = useCrm();

  const [tab, setTab] = useState<SettingsTab>('org');
  const isAdmin = canManageOrg(role);

  // Org state
  const [orgName, setOrgName] = useState(activeOrg?.name || '');
  const [industry, setIndustry] = useState(activeOrg?.industry || '');
  const [website, setWebsite] = useState(activeOrg?.website || '');
  const [address, setAddress] = useState(activeOrg?.address || '');
  const [timezone, setTimezone] = useState(activeOrg?.timezone || 'America/Los_Angeles');
  const [currency, setCurrency] = useState<CurrencyCode>(activeOrg?.currency || 'USD');
  const [savingOrg, setSavingOrg] = useState(false);

  // Profile state
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setOrgName(activeOrg?.name || '');
    setIndustry(activeOrg?.industry || '');
    setWebsite(activeOrg?.website || '');
    setAddress(activeOrg?.address || '');
    setTimezone(activeOrg?.timezone || 'America/Los_Angeles');
    setCurrency(activeOrg?.currency || 'USD');
  }, [activeOrg]);

  useEffect(() => {
    setDisplayName(profile?.displayName || '');
  }, [profile?.displayName]);

  // Demo Reset Confirmation
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  // Team Member Invite Modal
  const [inviteOpen, setInviteOpen] = useState(false);
  const [memberUid, setMemberUid] = useState('');
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<UserRole>('marketing_manager');
  const [addingMember, setAddingMember] = useState(false);
  const [removeMemberTarget, setRemoveMemberTarget] = useState<OrgMember | null>(null);

  const handleSaveOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !orgName.trim()) return;
    setSavingOrg(true);
    try {
      await updateOrgSettings({
        name: orgName.trim(),
        industry: industry.trim(),
        website: website.trim(),
        address: address.trim(),
        timezone: timezone.trim(),
        currency,
      });
    } finally {
      setSavingOrg(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingProfile(true);
    try {
      await updatePreferences({ displayName: displayName.trim() });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrg || !isAdmin || !memberEmail.trim() || !memberName.trim()) return;
    setAddingMember(true);
    try {
      const targetUid = sanitizeId(
        memberUid.trim() || `invited_${memberEmail.trim().split('@')[0]}_${Date.now().toString(36)}`
      );
      await setDoc(doc(db, 'organizations', activeOrg.id, 'members', targetUid), {
        uid: targetUid,
        email: memberEmail.trim(),
        displayName: memberName.trim(),
        role: memberRole,
        status: memberUid.trim() ? 'active' : 'invited',
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await refreshWorkspace();
      notify(`Added ${memberName.trim()} as ${ROLE_LABELS[memberRole]}`);
      setMemberUid('');
      setMemberEmail('');
      setMemberName('');
      setInviteOpen(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to add member', 'error');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRoleChange = async (m: OrgMember, nextRole: UserRole) => {
    if (!isAdmin) return;
    await updateRecord('members', m.uid, { role: nextRole }, 'update_member_role');
    notify(`Updated ${m.displayName}'s role to ${ROLE_LABELS[nextRole]}`);
  };

  const handleRemoveMember = async () => {
    if (!removeMemberTarget || !isAdmin) return;
    await deleteRecord('members', removeMemberTarget.uid, 'remove_member');
    notify(`Removed ${removeMemberTarget.displayName}`);
    setRemoveMemberTarget(null);
  };

  // Used to keep unused import clean if createRecord isn't used elsewhere
  void createRecord;

  const tabs: { id: SettingsTab; label: string; icon: React.ComponentType<{ className?: string }>; adminOnly?: boolean }[] = [
    { id: 'org', label: 'Organization', icon: Building2 },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'appearance', label: 'Theme & Accent', icon: Palette },
    { id: 'team', label: 'Team & RBAC', icon: Users },
    { id: 'audit', label: 'Audit Logs', icon: Shield, adminOnly: true },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[var(--nexa-text)] tracking-tight">Settings</h1>
        <p className="text-sm text-[var(--nexa-text-muted)] mt-0.5">
          Manage your organization profile, team access roles, appearance, and workspace data.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs
          .filter((t) => !t.adminOnly || isAdmin)
          .map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'nexa-gradient-bg text-white shadow-xs'
                    : 'bg-[var(--nexa-card)] border border-[var(--nexa-border)] text-[var(--nexa-text-muted)] hover:text-[var(--nexa-text)]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
      </div>

      {/* Organization Tab */}
      {tab === 'org' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form onSubmit={handleSaveOrg} className="lg:col-span-2 nexa-card p-6 space-y-4">
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Organization Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Organization Name</label>
                <input
                  type="text"
                  required
                  disabled={!isAdmin}
                  value={orgName}
                  onChange={(e) => setOrgName(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Industry</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Website</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Primary Currency</label>
                <select
                  disabled={!isAdmin}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm disabled:opacity-60"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Location / Address</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm disabled:opacity-60"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Timezone</label>
                <input
                  type="text"
                  disabled={!isAdmin}
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm disabled:opacity-60"
                />
              </div>
            </div>

            {isAdmin && (
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingOrg}
                  className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer disabled:opacity-50"
                >
                  {savingOrg ? 'Saving...' : 'Save Organization Settings'}
                </button>
              </div>
            )}
          </form>

          {/* Demo Data Management */}
          <div className="nexa-card p-6 space-y-4 h-fit">
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Demo Data Controls</h2>
            <p className="text-xs text-[var(--nexa-text-muted)] leading-relaxed">
              Your workspace is preloaded with clearly labelled sample records across CRM, Marketing, Productivity, and Analytics. You can reset them anytime.
            </p>
            <div className="p-3 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs space-y-1">
              <p className="font-semibold text-[var(--nexa-text)]">Workspace ID</p>
              <p className="font-mono text-[11px] text-[var(--nexa-text-muted)] break-all">
                {activeOrg?.id}
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setResetConfirmOpen(true)}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-purple-300 dark:border-purple-700 text-[var(--nexa-primary)] hover:bg-purple-50 dark:hover:bg-purple-900/20 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Demo Data
              </button>
            )}
          </div>
        </div>
      )}

      {/* Profile Tab */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="nexa-card p-6 max-w-xl space-y-4">
          <h2 className="text-base font-bold text-[var(--nexa-text)]">Personal Profile</h2>
          <div>
            <label className="block text-xs font-semibold mb-1">Display Name</label>
            <input
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Account Email</label>
            <input
              type="email"
              disabled
              value={profile?.email || ''}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm opacity-60"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Assigned Role</label>
            <input
              type="text"
              disabled
              value={ROLE_LABELS[role]}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm opacity-60"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="px-5 py-2.5 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Update Profile'}
          </button>
        </form>
      )}

      {/* Theme & Accent Tab */}
      {tab === 'appearance' && (
        <div className="nexa-card p-6 max-w-2xl space-y-6">
          <div>
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Theme Mode</h2>
            <p className="text-xs text-[var(--nexa-text-muted)] mt-0.5">
              Choose between soft lavender daylight or deep midnight mode.
            </p>
            <div className="grid grid-cols-2 gap-4 mt-3">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-4 rounded-2xl border text-left flex items-center justify-between cursor-pointer transition-all ${
                  profile?.theme !== 'dark'
                    ? 'border-[var(--nexa-primary)] bg-purple-50/70'
                    : 'border-[var(--nexa-border)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Sun className="w-5 h-5 text-amber-500" />
                  <div>
                    <p className="text-sm font-semibold">Light Mode</p>
                    <p className="text-[11px] text-[var(--nexa-text-muted)]">Soft lavender UI</p>
                  </div>
                </div>
                {profile?.theme !== 'dark' && <Check className="w-4 h-4 text-[var(--nexa-primary)]" />}
              </button>

              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-4 rounded-2xl border text-left flex items-center justify-between cursor-pointer transition-all ${
                  profile?.theme === 'dark'
                    ? 'border-[var(--nexa-primary)] bg-purple-900/20'
                    : 'border-[var(--nexa-border)]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <Moon className="w-5 h-5 text-purple-400" />
                  <div>
                    <p className="text-sm font-semibold">Dark Mode</p>
                    <p className="text-[11px] text-[var(--nexa-text-muted)]">Deep obsidian purple</p>
                  </div>
                </div>
                {profile?.theme === 'dark' && <Check className="w-4 h-4 text-[var(--nexa-primary)]" />}
              </button>
            </div>
          </div>

          <div>
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Accent Palette</h2>
            <p className="text-xs text-[var(--nexa-text-muted)] mt-0.5">
              Customize buttons, active sidebar highlights, and gradient accents.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
              {ACCENT_PRESETS.map((preset) => {
                const active = (profile?.accentColor || 'purple-pink') === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setAccentColor(preset.id)}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                      active
                        ? 'border-[var(--nexa-primary)] bg-purple-50/60 dark:bg-purple-900/20'
                        : 'border-[var(--nexa-border)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="w-7 h-7 rounded-xl shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${preset.primary}, ${preset.secondary})`,
                        }}
                      />
                      <span className="text-xs font-semibold">{preset.label}</span>
                    </div>
                    {active && <Check className="w-4 h-4 text-[var(--nexa-primary)]" />}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between p-4 rounded-2xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] cursor-pointer">
            <div>
              <p className="text-xs font-semibold">Compact Collapsed Sidebar</p>
              <p className="text-[11px] text-[var(--nexa-text-muted)]">
                Keep navigation collapsed to icons on desktop screens.
              </p>
            </div>
            <input
              type="checkbox"
              checked={Boolean(profile?.sidebarCollapsed)}
              onChange={(e) => setSidebarCollapsed(e.target.checked)}
              className="w-4 h-4 accent-[#8B5CF6] cursor-pointer"
            />
          </label>
        </div>
      )}

      {/* Team & RBAC Tab */}
      {tab === 'team' && (
        <div className="nexa-card p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[var(--nexa-text)]">
                Workspace Members & Roles
              </h2>
              <p className="text-xs text-[var(--nexa-text-muted)]">
                Role-based access permissions enforced by Firestore Security Rules.
              </p>
            </div>
            {isAdmin && (
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer self-start"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Team Member
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--nexa-border)] text-[var(--nexa-text-muted)]">
                  <th className="py-3 px-3 font-semibold">Member</th>
                  <th className="py-3 px-3 font-semibold">Email</th>
                  <th className="py-3 px-3 font-semibold">Status</th>
                  <th className="py-3 px-3 font-semibold">Role</th>
                  <th className="py-3 px-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--nexa-border)]">
                {members.map((m) => {
                  const isSelf = m.uid === firebaseUser?.uid;
                  return (
                    <tr key={m.uid}>
                      <td className="py-3 px-3 font-semibold text-[var(--nexa-text)]">
                        {m.displayName} {isSelf && <span className="text-[10px] text-[var(--nexa-primary)]">(You)</span>}
                      </td>
                      <td className="py-3 px-3 text-[var(--nexa-text-muted)]">{m.email}</td>
                      <td className="py-3 px-3">
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300">
                          {m.status}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        {isAdmin && !isSelf && m.role !== 'super_admin' ? (
                          <select
                            value={m.role}
                            onChange={(e) => handleRoleChange(m, e.target.value as UserRole)}
                            className="px-2.5 py-1 rounded-lg bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-xs font-medium"
                          >
                            {ROLES.map((r) => (
                              <option key={r} value={r}>
                                {ROLE_LABELS[r]}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="font-semibold text-[var(--nexa-text)]">
                            {ROLE_LABELS[m.role]}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {isAdmin && !isSelf && (
                          <button
                            type="button"
                            onClick={() => setRemoveMemberTarget(m)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 cursor-pointer"
                            title="Remove member"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Audit Logs Tab */}
      {tab === 'audit' && isAdmin && (
        <div className="nexa-card p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[var(--nexa-text)]">Security Audit Logs</h2>
            <p className="text-xs text-[var(--nexa-text-muted)]">
              Immutable activity log of organization changes and CRUD actions.
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--nexa-border)] text-[var(--nexa-text-muted)]">
                  <th className="py-3 px-3 font-semibold">Action</th>
                  <th className="py-3 px-3 font-semibold">Entity</th>
                  <th className="py-3 px-3 font-semibold">Actor</th>
                  <th className="py-3 px-3 font-semibold">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--nexa-border)]">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-[var(--nexa-text-muted)]">
                      No audit events recorded yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id}>
                      <td className="py-2.5 px-3 font-semibold text-[var(--nexa-text)]">
                        {log.action}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--nexa-text-muted)]">
                        {log.entityType} {log.entityId ? `(${log.entityId})` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--nexa-text-muted)]">
                        {log.actorEmail || log.actorId}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--nexa-text-muted)]">
                        {log.details || '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Reset Demo Data Dialog */}
      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={async () => {
          await resetDemoData();
          setResetConfirmOpen(false);
        }}
        title="Reset Demo Workspace Data?"
        message="This restores the default demo leads, contacts, companies, deals, campaigns, segments, tasks, and activities for this organization."
        confirmLabel="Reset Demo Data"
      />

      {/* Add Member Modal */}
      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Add Organization Member"
        subtitle="Assign a team member UID and RBAC role to collaborate in this workspace."
        maxWidth="max-w-md"
      >
        <form onSubmit={handleAddMember} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Full Name</label>
            <input
              type="text"
              required
              value={memberName}
              onChange={(e) => setMemberName(e.target.value)}
              placeholder="Jordan Rivera"
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Email Address</label>
            <input
              type="email"
              required
              value={memberEmail}
              onChange={(e) => setMemberEmail(e.target.value)}
              placeholder="jordan@company.com"
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">
              Firebase User UID <span className="font-normal text-[var(--nexa-text-muted)]">(optional for invite)</span>
            </label>
            <input
              type="text"
              value={memberUid}
              onChange={(e) => setMemberUid(e.target.value)}
              placeholder="Paste Firebase Auth UID for immediate access"
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">RBAC Role</label>
            <select
              value={memberRole}
              onChange={(e) => setMemberRole(e.target.value as UserRole)}
              className="w-full px-3.5 py-2 rounded-xl bg-[var(--nexa-bg)] border border-[var(--nexa-border)] text-sm"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setInviteOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-semibold border border-[var(--nexa-border)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={addingMember}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white nexa-gradient-bg cursor-pointer disabled:opacity-50"
            >
              {addingMember ? 'Adding...' : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeMemberTarget)}
        onClose={() => setRemoveMemberTarget(null)}
        onConfirm={handleRemoveMember}
        title="Remove Team Member"
        message={`Remove ${removeMemberTarget?.displayName || 'this member'} from ${activeOrg?.name || 'the organization'}?`}
        confirmLabel="Remove"
      />
    </div>
  );
}
