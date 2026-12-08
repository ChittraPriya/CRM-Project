/**
 * Security Rules Specification & Verification Harness for Nexa CRM
 * Verifies the "Dirty Dozen" adversarial payloads against Firestore rules invariants.
 */

export interface RuleTestCase {
  name: string;
  actor: { uid: string; email: string; email_verified: boolean; role?: string; orgId?: string };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED' | 'ALLOW';
}

export const dirtyDozenTestCases: RuleTestCase[] = [
  {
    name: '01. Cross-tenant lead read blocked',
    actor: { uid: 'userA', email: 'a@org1.com', email_verified: true, role: 'org_admin', orgId: 'orgA' },
    operation: 'get',
    path: '/organizations/orgB/leads/lead1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02. Unverified email spoof blocked even if matching admin email',
    actor: { uid: 'spoof', email: 'krcpriya@gmail.com', email_verified: false },
    operation: 'create',
    path: '/organizations/orgA/leads/lead2',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03. Self-privilege escalation in org members blocked',
    actor: { uid: 'rep1', email: 'rep@org1.com', email_verified: true, role: 'sales_rep', orgId: 'orgA' },
    operation: 'update',
    path: '/organizations/orgA/members/rep1',
    payload: { role: 'org_admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04. Shadow field injection on lead create blocked',
    actor: { uid: 'mgr1', email: 'mgr@org1.com', email_verified: true, role: 'sales_manager', orgId: 'orgA' },
    operation: 'create',
    path: '/organizations/orgA/leads/lead3',
    payload: { orgId: 'orgA', name: 'Acme', email: 'a@b.com', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05. Path ID poisoning blocked by isValidId',
    actor: { uid: 'mgr1', email: 'mgr@org1.com', email_verified: true, role: 'sales_manager', orgId: 'orgA' },
    operation: 'create',
    path: '/organizations/orgA/leads/' + 'x'.repeat(200),
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06. Cross-user PII read on /users/{uid} blocked',
    actor: { uid: 'userA', email: 'a@org1.com', email_verified: true },
    operation: 'get',
    path: '/users/userB',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07. Blanket /organizations list scrape blocked',
    actor: { uid: 'userA', email: 'a@org1.com', email_verified: true },
    operation: 'list',
    path: '/organizations',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08. Analyst mutating campaign blocked',
    actor: { uid: 'analyst1', email: 'ana@org1.com', email_verified: true, role: 'analyst', orgId: 'orgA' },
    operation: 'create',
    path: '/organizations/orgA/campaigns/camp1',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09. Sales rep reassigning peer lead blocked',
    actor: { uid: 'rep1', email: 'rep1@org1.com', email_verified: true, role: 'sales_rep', orgId: 'orgA' },
    operation: 'update',
    path: '/organizations/orgA/leads/peerLead',
    payload: { ownerId: 'rep1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Terminal state bypass on Won deal blocked for sales_rep',
    actor: { uid: 'rep1', email: 'rep1@org1.com', email_verified: true, role: 'sales_rep', orgId: 'orgA' },
    operation: 'update',
    path: '/organizations/orgA/deals/wonDeal1',
    payload: { stage: 'Proposal', value: 999999 },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Client timestamp forgery blocked',
    actor: { uid: 'mgr1', email: 'mgr@org1.com', email_verified: true, role: 'sales_manager', orgId: 'orgA' },
    operation: 'create',
    path: '/organizations/orgA/leads/lead4',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Audit log tampering blocked even for org_admin',
    actor: { uid: 'admin1', email: 'admin@org1.com', email_verified: true, role: 'org_admin', orgId: 'orgA' },
    operation: 'delete',
    path: '/organizations/orgA/auditLogs/log1',
    expected: 'PERMISSION_DENIED',
  },
];
