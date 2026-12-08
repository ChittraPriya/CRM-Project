export type UserRole =
  | 'super_admin'
  | 'org_admin'
  | 'marketing_manager'
  | 'sales_manager'
  | 'sales_rep'
  | 'analyst';

export type ThemeMode = 'light' | 'dark';
export type AccentPreset = 'purple-pink' | 'indigo-cyan' | 'emerald-teal' | 'rose-amber';
export type PlanTier = 'Free' | 'Starter' | 'Professional' | 'Enterprise';
export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD' | 'INR';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  defaultOrgId?: string;
  theme: ThemeMode;
  accentColor: AccentPreset;
  sidebarCollapsed?: boolean;
  notifyLeads?: boolean;
  notifyDeals?: boolean;
  notifyTasks?: boolean;
  notifyCampaigns?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Organization {
  id: string;
  name: string;
  industry?: string;
  website?: string;
  address?: string;
  timezone?: string;
  currency: CurrencyCode;
  plan: PlanTier;
  ownerId: string;
  demoSeeded?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OrgMember {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  status: 'active' | 'invited';
  joinedAt?: unknown;
  updatedAt?: unknown;
}

export type LeadStatus =
  | 'New'
  | 'Contacted'
  | 'Qualified'
  | 'Proposal Sent'
  | 'Negotiation'
  | 'Converted'
  | 'Lost';

export type LeadSource =
  | 'Website'
  | 'Social Media'
  | 'Paid Ads'
  | 'Referral'
  | 'Email'
  | 'Events'
  | 'Manual Entry';

export type PriorityLevel = 'Low' | 'Medium' | 'High' | 'Urgent';

export interface Lead {
  id: string;
  orgId: string;
  name: string;
  email: string;
  phone?: string;
  company?: string;
  title?: string;
  source: LeadSource;
  status: LeadStatus;
  priority: PriorityLevel;
  score: number;
  expectedRevenue: number;
  ownerId: string;
  ownerName?: string;
  lastContactedAt?: string;
  nextFollowUpAt?: string;
  notes?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Contact {
  id: string;
  orgId: string;
  name: string;
  email: string;
  phone?: string;
  companyId?: string;
  companyName?: string;
  jobTitle?: string;
  location?: string;
  ownerId: string;
  ownerName?: string;
  tags?: string[];
  engagementScore?: number;
  lifetimeValue?: number;
  notes?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CompanySize = '1-10' | '11-50' | '51-200' | '201-500' | '501-1000' | '1000+';

export interface Company {
  id: string;
  orgId: string;
  name: string;
  industry: string;
  website?: string;
  size: CompanySize;
  address?: string;
  revenueRange?: string;
  ownerId: string;
  ownerName?: string;
  notes?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type DealStage =
  | 'New Opportunity'
  | 'Qualified'
  | 'Discovery'
  | 'Proposal'
  | 'Negotiation'
  | 'Won'
  | 'Lost';

export interface Deal {
  id: string;
  orgId: string;
  name: string;
  companyId?: string;
  companyName?: string;
  contactId?: string;
  contactName?: string;
  value: number;
  expectedCloseDate?: string;
  ownerId: string;
  ownerName?: string;
  stage: DealStage;
  probability: number;
  source?: string;
  notes?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type CampaignType =
  | 'Email'
  | 'Social Media'
  | 'Paid Search'
  | 'Display Ads'
  | 'Influencer Marketing'
  | 'Content Marketing'
  | 'Product Launch'
  | 'Brand Awareness';

export type CampaignStatus =
  | 'Draft'
  | 'Scheduled'
  | 'Active'
  | 'Paused'
  | 'Completed'
  | 'Archived';

export interface Campaign {
  id: string;
  orgId: string;
  name: string;
  subtitle?: string;
  type: CampaignType;
  channel: string;
  status: CampaignStatus;
  objective?: string;
  targetAudience?: string;
  budget: number;
  spend: number;
  impressions: number;
  reach?: number;
  clicks: number;
  conversions: number;
  revenue: number;
  startDate?: string;
  endDate?: string;
  ownerId: string;
  ownerName?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AudienceSegment {
  id: string;
  orgId: string;
  name: string;
  description?: string;
  criteriaSummary?: string;
  filterField: string;
  filterOperator: string;
  filterValue: string;
  memberCount: number;
  engagementLevel?: 'High' | 'Medium' | 'Low' | 'Inactive';
  ownerId: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmailCampaign {
  id: string;
  orgId: string;
  name: string;
  subject: string;
  senderName?: string;
  senderEmail?: string;
  segmentId?: string;
  segmentName?: string;
  bodyHtml?: string;
  status: 'Draft' | 'Scheduled' | 'Sent (Demo)';
  scheduledAt?: string;
  sentCount?: number;
  deliveredCount?: number;
  bouncedCount?: number;
  openedCount?: number;
  clickedCount?: number;
  unsubscribedCount?: number;
  ownerId: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface EmailTemplate {
  id: string;
  orgId: string;
  name: string;
  category:
    | 'Welcome'
    | 'Promotional'
    | 'Product Announcement'
    | 'Newsletter'
    | 'Abandoned Cart'
    | 'Re-engagement';
  subject: string;
  body: string;
  ownerId: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type SocialPlatform = 'Instagram' | 'TikTok' | 'LinkedIn' | 'YouTube' | 'X' | 'Pinterest' | 'Blog';
export type ContentStatus = 'Idea' | 'Draft' | 'In Review' | 'Approved' | 'Scheduled' | 'Published';

export interface ContentPost {
  id: string;
  orgId: string;
  title: string;
  platform: SocialPlatform;
  caption?: string;
  mediaUrl?: string;
  scheduledDate: string;
  status: ContentStatus;
  ownerId: string;
  ownerName?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AdCampaign {
  id: string;
  orgId: string;
  name: string;
  channel: 'Google Ads' | 'Meta Ads' | 'LinkedIn Ads' | 'TikTok Ads';
  adGroup?: string;
  budget: number;
  dailySpend: number;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  status: 'Active' | 'Paused' | 'Draft';
  ownerId: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TaskStatus = 'To Do' | 'In Progress' | 'Completed' | 'Overdue';

export interface CrmTask {
  id: string;
  orgId: string;
  title: string;
  description?: string;
  dueDate: string;
  priority: PriorityLevel;
  status: TaskStatus;
  relatedType?: 'Lead' | 'Contact' | 'Company' | 'Deal' | 'Campaign' | 'General';
  relatedId?: string;
  relatedName?: string;
  assigneeId: string;
  assigneeName?: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ActivityType =
  | 'Email'
  | 'Call'
  | 'Meeting'
  | 'Note'
  | 'Follow-up'
  | 'Task'
  | 'Status Update';

export interface Activity {
  id: string;
  orgId: string;
  type: ActivityType;
  subject: string;
  summary?: string;
  relatedType: 'Lead' | 'Contact' | 'Company' | 'Deal' | 'Campaign';
  relatedId: string;
  relatedName?: string;
  actorId: string;
  actorName?: string;
  occurredAt: string;
  isDemo?: boolean;
  createdAt?: unknown;
}

export type NotificationType =
  | 'New Lead'
  | 'Lead Assignment'
  | 'Upcoming Follow-up'
  | 'Overdue Task'
  | 'Campaign Completed'
  | 'Campaign Alert'
  | 'Deal Stage Changed'
  | 'Meeting Reminder';

export interface CrmNotification {
  id: string;
  orgId: string;
  userId: string;
  type: NotificationType;
  title: string;
  message?: string;
  read: boolean;
  link?: string;
  createdAt?: unknown;
}

export interface CrmReport {
  id: string;
  orgId: string;
  title: string;
  reportType:
    | 'Marketing Performance'
    | 'Campaign Report'
    | 'Sales Performance'
    | 'Lead Conversion'
    | 'Customer Growth'
    | 'Email Performance'
    | 'Revenue Report';
  dateRange: string;
  ownerFilter?: string;
  metrics?: string[];
  summaryText?: string;
  createdBy: string;
  createdAt?: unknown;
}

export type IntegrationProvider =
  | 'Google Analytics'
  | 'Google Ads'
  | 'Meta Ads'
  | 'LinkedIn'
  | 'Email Provider'
  | 'Calendar Provider'
  | 'Webhooks';

export interface IntegrationConfig {
  id: string;
  orgId: string;
  provider: IntegrationProvider;
  status: 'not_configured' | 'configured_demo' | 'connected';
  accountLabel?: string;
  webhookUrl?: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface Invoice {
  id: string;
  orgId: string;
  invoiceNumber: string;
  plan: PlanTier;
  amount: number;
  status: 'Paid' | 'Demo' | 'Pending';
  issuedAt: string;
  createdAt?: unknown;
}

export interface AuditLog {
  id: string;
  orgId: string;
  actorId: string;
  actorEmail?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: string;
  createdAt?: unknown;
}

export type DateRangePreset = '7D' | '30D' | '3M' | '1Y' | 'ALL';
