import { z } from 'zod';

/**
 * Synchronized validation schemas matching firebase-blueprint.json maxLength & pattern constraints.
 */
export const ID_REGEX = /^[a-zA-Z0-9_\-]+$/;

export const leadSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(200),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  company: z.string().trim().max(120).optional().or(z.literal('')),
  title: z.string().trim().max(100).optional().or(z.literal('')),
  source: z.enum(['Website', 'Social Media', 'Paid Ads', 'Referral', 'Email', 'Events', 'Manual Entry']),
  status: z.enum(['New', 'Contacted', 'Qualified', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost']),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
  score: z.coerce.number().min(0).max(100),
  expectedRevenue: z.coerce.number().min(0),
  nextFollowUpAt: z.string().max(40).optional().or(z.literal('')),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  email: z.string().trim().email('Valid email is required').max(200),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  companyName: z.string().trim().max(120).optional().or(z.literal('')),
  jobTitle: z.string().trim().max(100).optional().or(z.literal('')),
  location: z.string().trim().max(120).optional().or(z.literal('')),
  lifetimeValue: z.coerce.number().min(0).optional(),
  engagementScore: z.coerce.number().min(0).max(100).optional(),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

export const companySchema = z.object({
  name: z.string().trim().min(1, 'Company name is required').max(140),
  industry: z.string().trim().min(1, 'Industry is required').max(80),
  website: z.string().trim().max(200).optional().or(z.literal('')),
  size: z.enum(['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+']),
  address: z.string().trim().max(240).optional().or(z.literal('')),
  revenueRange: z.string().trim().max(60).optional().or(z.literal('')),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

export const dealSchema = z.object({
  name: z.string().trim().min(1, 'Deal name is required').max(140),
  companyName: z.string().trim().max(140).optional().or(z.literal('')),
  contactName: z.string().trim().max(120).optional().or(z.literal('')),
  value: z.coerce.number().min(0, 'Deal value must be non-negative'),
  expectedCloseDate: z.string().max(40).optional().or(z.literal('')),
  stage: z.enum(['New Opportunity', 'Qualified', 'Discovery', 'Proposal', 'Negotiation', 'Won', 'Lost']),
  probability: z.coerce.number().min(0).max(100),
  source: z.string().max(60).optional().or(z.literal('')),
  notes: z.string().max(2000).optional().or(z.literal('')),
});

export const campaignSchema = z.object({
  name: z.string().trim().min(1, 'Campaign name is required').max(140),
  subtitle: z.string().trim().max(160).optional().or(z.literal('')),
  type: z.enum([
    'Email',
    'Social Media',
    'Paid Search',
    'Display Ads',
    'Influencer Marketing',
    'Content Marketing',
    'Product Launch',
    'Brand Awareness',
  ]),
  channel: z.string().trim().min(1, 'Channel is required').max(60),
  status: z.enum(['Draft', 'Scheduled', 'Active', 'Paused', 'Completed', 'Archived']),
  objective: z.string().trim().max(300).optional().or(z.literal('')),
  targetAudience: z.string().trim().max(200).optional().or(z.literal('')),
  budget: z.coerce.number().min(0),
  spend: z.coerce.number().min(0),
  impressions: z.coerce.number().min(0),
  clicks: z.coerce.number().min(0),
  conversions: z.coerce.number().min(0),
  revenue: z.coerce.number().min(0),
  startDate: z.string().max(40).optional().or(z.literal('')),
  endDate: z.string().max(40).optional().or(z.literal('')),
});

export const taskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(160),
  description: z.string().max(1500).optional().or(z.literal('')),
  dueDate: z.string().min(1, 'Due date is required').max(40),
  priority: z.enum(['Low', 'Medium', 'High', 'Urgent']),
  status: z.enum(['To Do', 'In Progress', 'Completed', 'Overdue']),
  relatedType: z.enum(['Lead', 'Contact', 'Company', 'Deal', 'Campaign', 'General']).optional(),
  relatedName: z.string().max(140).optional().or(z.literal('')),
});

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 128);
  return cleaned || `id_${Date.now()}`;
}
