import {
  collection,
  collectionGroup,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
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
  Deal,
  EmailCampaign,
  EmailTemplate,
  IntegrationConfig,
  Invoice,
  Lead,
  Organization,
  OrgMember,
  UserProfile,
  UserRole,
} from '../types/crm';
import { sanitizeId } from '../utils/validation';

function stripUndefined<T extends object>(obj: T): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      clean[k] = v;
    }
  }
  return clean;
}

export async function ensureUserAndWorkspace(
  firebaseUser: User
): Promise<{ profile: UserProfile; orgs: Organization[]; activeOrg: Organization; member: OrgMember }> {
  const uid = firebaseUser.uid;
  const email = firebaseUser.email || `${uid}@nexacrm.local`;
  const displayName = firebaseUser.displayName || email.split('@')[0] || 'Workspace User';
  const isPlatformAdmin = email.toLowerCase() === 'krcpriya@gmail.com';

  // 1. Load or create user profile
  const userRef = doc(db, 'users', uid);
  let profile: UserProfile;
  try {
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) {
      const initialProfile: UserProfile = {
        uid,
        email,
        displayName,
        photoURL: firebaseUser.photoURL || '',
        theme: 'light',
        accentColor: 'purple-pink',
        sidebarCollapsed: false,
        notifyLeads: true,
        notifyDeals: true,
        notifyTasks: true,
        notifyCampaigns: true,
      };
      await setDoc(userRef, {
        ...stripUndefined(initialProfile),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      profile = initialProfile;
    } else {
      profile = userSnap.data() as UserProfile;
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  // 2. Discover organizations where user is a member
  let orgs: Organization[] = [];
  try {
    const memberQ = query(
      collectionGroup(db, 'members'),
      where('uid', '==', uid),
      limit(20)
    );
    const memberSnaps = await getDocs(memberQ);
    const orgPromises = memberSnaps.docs.map(async (mDoc) => {
      const orgRef = mDoc.ref.parent.parent;
      if (!orgRef) return null;
      const orgSnap = await getDoc(orgRef);
      return orgSnap.exists() ? (orgSnap.data() as Organization) : null;
    });
    const resolved = await Promise.all(orgPromises);
    orgs = resolved.filter((o): o is Organization => o !== null);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'members');
  }

  // 3. If user has no org yet, atomically bootstrap their default workspace + owner member
  if (orgs.length === 0) {
    const newOrgId = sanitizeId(`org_${uid.slice(0, 12)}_${Date.now().toString(36)}`);
    const orgRef = doc(db, 'organizations', newOrgId);
    const memberRef = doc(db, 'organizations', newOrgId, 'members', uid);
    const role: UserRole = isPlatformAdmin ? 'super_admin' : 'org_admin';

    const newOrg: Organization = {
      id: newOrgId,
      name: `${displayName.split(' ')[0]}'s Marketing Hub`,
      industry: 'SaaS & Digital Commerce',
      website: 'https://nexacrm.app',
      address: 'San Francisco, CA',
      timezone: 'America/Los_Angeles',
      currency: 'USD',
      plan: 'Professional',
      ownerId: uid,
      demoSeeded: false,
    };

    const newMember: OrgMember = {
      uid,
      email,
      displayName,
      role,
      status: 'active',
    };

    try {
      const batch = writeBatch(db);
      batch.set(orgRef, {
        ...newOrg,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(memberRef, {
        ...newMember,
        joinedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.update(userRef, {
        defaultOrgId: newOrgId,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      orgs = [newOrg];
      profile = { ...profile, defaultOrgId: newOrgId };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `organizations/${newOrgId}`);
    }
  }

  const activeOrg =
    orgs.find((o) => o.id === profile.defaultOrgId) || orgs[0];

  // 4. Load active membership
  let member: OrgMember;
  const activeMemberRef = doc(db, 'organizations', activeOrg.id, 'members', uid);
  try {
    const mSnap = await getDoc(activeMemberRef);
    member = mSnap.data() as OrgMember;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `organizations/${activeOrg.id}/members/${uid}`);
  }

  return { profile, orgs, activeOrg, member };
}

export async function createNewOrganization(
  user: User,
  name: string,
  industry: string,
  currency: Organization['currency'] = 'USD'
): Promise<Organization> {
  const uid = user.uid;
  const email = user.email || `${uid}@nexacrm.local`;
  const displayName = user.displayName || email.split('@')[0] || 'Owner';
  const orgId = sanitizeId(`org_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const isPlatformAdmin = email.toLowerCase() === 'krcpriya@gmail.com';

  const newOrg: Organization = {
    id: orgId,
    name: name.trim().slice(0, 120),
    industry: industry.trim().slice(0, 80) || 'Technology',
    currency,
    plan: 'Starter',
    ownerId: uid,
    demoSeeded: false,
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'organizations', orgId), {
      ...newOrg,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'organizations', orgId, 'members', uid), {
      uid,
      email,
      displayName,
      role: isPlatformAdmin ? 'super_admin' : 'org_admin',
      status: 'active',
      joinedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', uid), {
      defaultOrgId: orgId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return newOrg;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `organizations/${orgId}`);
  }
}

export async function updateUserProfile(uid: string, patch: Partial<UserProfile>): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...stripUndefined(patch),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function updateOrganization(orgId: string, patch: Partial<Organization>): Promise<void> {
  const path = `organizations/${orgId}`;
  try {
    await updateDoc(doc(db, 'organizations', orgId), {
      ...stripUndefined(patch),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// Generic scoped org collection list & CRUD helpers
export async function listOrgCollection<T>(
  orgId: string,
  colName: string,
  maxDocs = 100
): Promise<T[]> {
  const path = `organizations/${orgId}/${colName}`;
  try {
    const q = query(
      collection(db, 'organizations', orgId, colName),
      where('orgId', '==', orgId),
      limit(maxDocs)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as T);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listOrgMembers(orgId: string): Promise<OrgMember[]> {
  const path = `organizations/${orgId}/members`;
  try {
    const q = query(collection(db, 'organizations', orgId, 'members'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as OrgMember);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function listUserNotifications(orgId: string, uid: string): Promise<CrmNotification[]> {
  const path = `organizations/${orgId}/notifications`;
  try {
    const q = query(
      collection(db, 'organizations', orgId, 'notifications'),
      where('orgId', '==', orgId),
      where('userId', '==', uid),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }) as CrmNotification);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function createOrgRecord<T extends Record<string, unknown>>(
  orgId: string,
  colName: string,
  data: Omit<T, 'id' | 'orgId' | 'createdAt' | 'updatedAt'>,
  options?: { id?: string; noUpdatedAt?: boolean; noCreatedAt?: boolean }
): Promise<string> {
  const docId = sanitizeId(options?.id || `${colName.slice(0, 4)}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
  const path = `organizations/${orgId}/${colName}/${docId}`;
  try {
    const payload: Record<string, unknown> = {
      ...stripUndefined(data),
      orgId,
    };
    if (!options?.noCreatedAt) {
      payload.createdAt = serverTimestamp();
    }
    if (!options?.noUpdatedAt) {
      payload.updatedAt = serverTimestamp();
    }
    await setDoc(doc(db, 'organizations', orgId, colName, docId), payload);
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateOrgRecord(
  orgId: string,
  colName: string,
  docId: string,
  patch: Record<string, unknown>,
  options?: { noUpdatedAt?: boolean }
): Promise<void> {
  const path = `organizations/${orgId}/${colName}/${docId}`;
  try {
    const payload: Record<string, unknown> = { ...stripUndefined(patch) };
    if (!options?.noUpdatedAt) {
      payload.updatedAt = serverTimestamp();
    }
    await updateDoc(doc(db, 'organizations', orgId, colName, docId), payload);
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteOrgRecord(
  orgId: string,
  colName: string,
  docId: string
): Promise<void> {
  const path = `organizations/${orgId}/${colName}/${docId}`;
  try {
    await deleteDoc(doc(db, 'organizations', orgId, colName, docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function logAuditEvent(
  orgId: string,
  actorId: string,
  actorEmail: string,
  action: string,
  entityType: string,
  entityId?: string,
  details?: string
): Promise<void> {
  try {
    const logId = sanitizeId(`log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`);
    await setDoc(doc(db, 'organizations', orgId, 'auditLogs', logId), {
      orgId,
      actorId,
      actorEmail: actorEmail.slice(0, 200),
      action: action.slice(0, 100),
      entityType: entityType.slice(0, 60),
      entityId: entityId ? entityId.slice(0, 128) : '',
      details: details ? details.slice(0, 400) : '',
      createdAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking audit logger
  }
}

export async function loadAllOrgWorkspaceData(orgId: string, uid: string, role: UserRole) {
  const [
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
  ] = await Promise.all([
    listOrgCollection<Lead>(orgId, 'leads', 100),
    listOrgCollection<Contact>(orgId, 'contacts', 100),
    listOrgCollection<Company>(orgId, 'companies', 100),
    listOrgCollection<Deal>(orgId, 'deals', 100),
    listOrgCollection<Campaign>(orgId, 'campaigns', 100),
    listOrgCollection<AudienceSegment>(orgId, 'segments', 50),
    listOrgCollection<EmailCampaign>(orgId, 'emailCampaigns', 50),
    listOrgCollection<EmailTemplate>(orgId, 'emailTemplates', 50),
    listOrgCollection<ContentPost>(orgId, 'contentPosts', 80),
    listOrgCollection<AdCampaign>(orgId, 'adCampaigns', 50),
    listOrgCollection<CrmTask>(orgId, 'tasks', 100),
    listOrgCollection<Activity>(orgId, 'activities', 100),
    listUserNotifications(orgId, uid),
    listOrgCollection<CrmReport>(orgId, 'reports', 50),
    listOrgCollection<IntegrationConfig>(orgId, 'integrations', 20),
    listOrgMembers(orgId),
  ]);

  let invoices: Invoice[] = [];
  let auditLogs: AuditLog[] = [];
  if (role === 'super_admin' || role === 'org_admin') {
    [invoices, auditLogs] = await Promise.all([
      listOrgCollection<Invoice>(orgId, 'invoices', 30),
      listOrgCollection<AuditLog>(orgId, 'auditLogs', 50),
    ]);
  }

  return {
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
    orderBy,
  };
}
