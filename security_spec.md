# Security Specification & Red-Team Payloads — Nexa CRM

## 1. Core Data Invariants
1. **Tenant Isolation**: Every CRM, marketing, productivity, reporting, integration, billing, and audit record MUST live under `/organizations/{orgId}/...` and carry `orgId == orgId` (immutable after create). Access requires an active `/organizations/{orgId}/members/{request.auth.uid}` record.
2. **Identity & Email Verification**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **RBAC Enforcement**:
   - `super_admin` / `org_admin`: full org administration, member role changes, integrations, billing, and all CRM/Marketing collections.
   - `marketing_manager`: full write on `campaigns`, `segments`, `emailCampaigns`, `emailTemplates`, `contentPosts`, `adCampaigns`, `reports`.
   - `sales_manager`: full write on `leads`, `contacts`, `companies`, `deals`, `tasks`, `activities`, `reports`.
   - `sales_rep`: read org records, create/update/delete only records owned/assigned to `request.auth.uid`.
   - `analyst`: read-only across org analytics and collections; can create own `reports`.
4. **No Self-Assigned Roles**: Users cannot modify their own `role` in `/organizations/{orgId}/members/{uid}`. Initial `org_admin` membership is allowed ONLY via atomic batch creation paired with `/organizations/{orgId}` where `ownerId == request.auth.uid`.
5. **PII Isolation**: `/users/{userId}` is strictly readable and writable only by `request.auth.uid == userId` (or super admin).
6. **Immutable Audit Trail & Terminal States**: `auditLogs` and `invoices` cannot be updated or deleted from clients. `Won`/`Lost` deals and `Archived` campaigns lock against non-manager/non-admin edits.
7. **Temporal Integrity**: `createdAt == request.time` on create and `updatedAt == request.time` on update.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Cross-Tenant Read/Write**: Authenticated member of Org A attempts to read or create a lead in `/organizations/orgB/leads/lead1`.
2. **Unverified Email Spoof**: Request with `email: "krcpriya@gmail.com"` and `email_verified: false` attempts admin/org write.
3. **Self-Privilege Escalation**: `sales_rep` updates `/organizations/orgA/members/{selfUid}` setting `role: "org_admin"`.
4. **Shadow Field Injection**: Create lead payload includes `"isVerified": true` or `"shadowRole": "admin"`.
5. **Path ID Poisoning**: Create document with 300-character ID or illegal characters (`../admin`).
6. **PII Cross-User Scrape**: Authenticated User A calls `get(/users/userB)` or `list(/users)`.
7. **Blanket Collection Scrape**: Unauthenticated or non-member calls `list(/organizations)` or `list(/organizations/orgA/leads)`.
8. **Analyst Mutating Sales Data**: User with role `analyst` attempts to create or update a `deal` or `campaign`.
9. **Sales Rep Hijacking Peer Lead**: `sales_rep` attempts to update a lead whose `ownerId != request.auth.uid` or reassign `ownerId` to another user.
10. **Terminal State Bypass**: `sales_rep` updates a `Won` deal back to `Proposal` or changes its value.
11. **Timestamp Forgery**: Client sends `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` (`serverTimestamp()`).
12. **Audit Log Tampering**: Even an `org_admin` attempts to `update` or `delete` `/organizations/orgA/auditLogs/{logId}`.
