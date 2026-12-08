/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { CrmProvider } from './contexts/CrmContext';
import { AppShell } from './components/layout/AppShell';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { LeadsPage } from './features/leads/LeadsPage';
import { LeadDetailPage } from './features/leads/LeadDetailPage';
import { ContactsPage } from './features/contacts/ContactsPage';
import { CompaniesPage } from './features/companies/CompaniesPage';
import { DealsPage } from './features/deals/DealsPage';
import { CampaignsPage } from './features/campaigns/CampaignsPage';
import { CampaignDetailPage } from './features/campaigns/CampaignDetailPage';
import { EmailMarketingPage } from './features/email-marketing/EmailMarketingPage';
import { AudiencePage } from './features/audience/AudiencePage';
import { ContentCalendarPage } from './features/content-calendar/ContentCalendarPage';
import { AdvertisementsPage } from './features/advertisements/AdvertisementsPage';
import { ActivitiesPage } from './features/communication/ActivitiesPage';
import { TasksPage } from './features/tasks/TasksPage';
import { AnalyticsPage } from './features/analytics/AnalyticsPage';
import { ReportsPage } from './features/reports/ReportsPage';
import { AiAssistantPage } from './features/ai-assistant/AiAssistantPage';
import { NotificationsPage } from './features/notifications/NotificationsPage';
import { IntegrationsPage } from './features/settings/IntegrationsPage';
import { SettingsPage } from './features/settings/SettingsPage';
import { BillingPage } from './features/billing/BillingPage';

export default function App() {
  return (
    <ErrorBoundary>
      <CrmProvider>
        <BrowserRouter>
          <AppShell>
            <Routes>
              <Route path="/" element={<DashboardPage />} />

              {/* CRM */}
              <Route path="/leads" element={<LeadsPage />} />
              <Route path="/leads/:leadId" element={<LeadDetailPage />} />
              <Route path="/contacts" element={<ContactsPage />} />
              <Route path="/companies" element={<CompaniesPage />} />
              <Route path="/deals" element={<DealsPage defaultView="table" />} />
              <Route path="/pipeline" element={<DealsPage defaultView="pipeline" />} />

              {/* Marketing */}
              <Route path="/campaigns" element={<CampaignsPage />} />
              <Route path="/campaigns/:campaignId" element={<CampaignDetailPage />} />
              <Route path="/email-marketing" element={<EmailMarketingPage defaultTab="campaigns" />} />
              <Route path="/audience" element={<AudiencePage defaultTab="audience" />} />
              <Route path="/segments" element={<AudiencePage defaultTab="segments" />} />
              <Route path="/content-calendar" element={<ContentCalendarPage />} />
              <Route path="/ads" element={<AdvertisementsPage />} />

              {/* Communication & Productivity */}
              <Route path="/inbox" element={<ActivitiesPage mode="inbox" />} />
              <Route path="/email-templates" element={<EmailMarketingPage defaultTab="templates" />} />
              <Route path="/activities" element={<ActivitiesPage mode="activities" />} />
              <Route path="/tasks" element={<TasksPage defaultView="tasks" />} />
              <Route path="/calendar" element={<TasksPage defaultView="calendar" />} />

              {/* Intelligence */}
              <Route path="/analytics/marketing" element={<AnalyticsPage section="marketing" />} />
              <Route path="/analytics/sales" element={<AnalyticsPage section="sales" />} />
              <Route path="/analytics/customers" element={<AnalyticsPage section="customers" />} />
              <Route path="/analytics/funnel" element={<AnalyticsPage section="funnel" />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/ai-assistant" element={<AiAssistantPage />} />

              {/* System & Account */}
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/integrations" element={<IntegrationsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/billing" element={<BillingPage />} />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </AppShell>
        </BrowserRouter>
      </CrmProvider>
    </ErrorBoundary>
  );
}
