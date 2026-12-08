import { UserRole } from '../types/crm';

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: 'Super Admin',
  org_admin: 'Organization Admin',
  marketing_manager: 'Marketing Manager',
  sales_manager: 'Sales Manager',
  sales_rep: 'Sales Representative',
  analyst: 'Analyst',
};

export function canManageOrg(role: UserRole): boolean {
  return role === 'super_admin' || role === 'org_admin';
}

export function canManageMarketing(role: UserRole): boolean {
  return role === 'super_admin' || role === 'org_admin' || role === 'marketing_manager';
}

export function canManageAllSales(role: UserRole): boolean {
  return role === 'super_admin' || role === 'org_admin' || role === 'sales_manager';
}

export function canWriteSalesRecord(role: UserRole, ownerId: string, currentUid: string): boolean {
  if (canManageAllSales(role)) return true;
  if (role === 'sales_rep') return ownerId === currentUid;
  return false;
}

export function canCreateSalesRecord(role: UserRole): boolean {
  return canManageAllSales(role) || role === 'sales_rep';
}

export function canManageTasks(role: UserRole): boolean {
  return role !== 'analyst';
}

export function isReadOnlyAnalyst(role: UserRole): boolean {
  return role === 'analyst';
}
