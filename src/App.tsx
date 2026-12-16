import { lazy, Suspense, useEffect } from 'react'
import { useApp } from './lib/app-context'
import { RouterProvider, matchPath, useNavigate, usePath } from './lib/router'
import { AppShell } from './components/shell'
import { Spinner, Toasts } from './components/ui'
import { LoginPage } from './pages/login'
import { SignupPage } from './pages/signup'
import { ForgotPasswordPage } from './pages/forgot-password'
import { SitePage } from './pages/site'
import { PlatformLoginPage } from './pages/platform/login'

// Lazy-load heavy visual builder canvases for lightning-fast initial load
const WorkflowBuilderRoute = lazy(() => import('./pages/workflow-builder').then((m) => ({ default: m.WorkflowBuilderRoute })))
const LandingPageGrapesEditor = lazy(() => import('./pages/landing-editor').then((m) => ({ default: m.LandingPageGrapesEditor })))
const EmailStudioPage = lazy(() => import('./pages/email-studio').then((m) => ({ default: m.EmailStudioPage })))
const EmailBuilderEditor = lazy(() => import('./pages/email-builder-editor').then((m) => ({ default: m.EmailBuilderEditor })))

const HomePage = lazy(() => import('./pages/home').then((m) => ({ default: m.HomePage })))
const ExplorePage = lazy(() => import('./pages/explore').then((m) => ({ default: m.ExplorePage })))
const GoFoxAiPage = lazy(() => import('./pages/explore').then((m) => ({ default: m.GoFoxAiPage })))
const SalesDashboardNutshell = lazy(() => import('./pages/sales-command').then((m) => ({ default: m.SalesDashboardNutshell })))
const SchedulerPage = lazy(() => import('./pages/scheduler').then((m) => ({ default: m.SchedulerPage })))
const SalesCallsPage = lazy(() => import('./pages/scheduler').then((m) => ({ default: m.SalesCallsPage })))
const NewslettersPage = lazy(() => import('./pages/marketing-nutshell').then((m) => ({ default: m.NewslettersPage })))
const MyLeadsMapPage = lazy(() => import('./pages/marketing-nutshell').then((m) => ({ default: m.MyLeadsMapPage })))
const MeetingSettingsPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.MeetingSettingsPage })))
const PhoneSettingsPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.PhoneSettingsPage })))
const CalendarSettingsPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.CalendarSettingsPage })))
const GeneralSetupPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.GeneralSetupPage })))
const AiFeaturesSettingsPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.AiFeaturesSettingsPage })))
const SecurityNutshellPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.SecurityNutshellPage })))
const EmailSecurityPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.EmailSecurityPage })))
const ImportDataPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.ImportDataPage })))
const ExportsNutshellPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.ExportsNutshellPage })))
const PeopleIqSettingsPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.PeopleIqSettingsPage })))
const OrgTaxonomySettingsPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.OrgTaxonomySettingsPage })))
const ApiKeysWebhooksPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.ApiKeysWebhooksPage })))
const MobileDevicesPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.MobileDevicesPage })))
const DomainsSettingsPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.DomainsSettingsPage })))
const TrackingSnippetPage = lazy(() => import('./pages/settings-nutshell').then((m) => ({ default: m.TrackingSnippetPage })))
const CRMAnalyticsDashboardPage = lazy(() => import('./pages/crm-analytics').then((m) => ({ default: m.CRMAnalyticsDashboardPage })))
const CompaniesPage = lazy(() => import('./pages/crm').then((m) => ({ default: m.CompaniesPage })))
const CompanyDetailPage = lazy(() => import('./pages/crm').then((m) => ({ default: m.CompanyDetailPage })))
const ContactDetailPage = lazy(() => import('./pages/crm').then((m) => ({ default: m.ContactDetailPage })))
const ContactsPage = lazy(() => import('./pages/crm').then((m) => ({ default: m.ContactsPage })))
const LeadDetailPage = lazy(() => import('./pages/crm').then((m) => ({ default: m.LeadDetailPage })))
const LeadsPage = lazy(() => import('./pages/crm').then((m) => ({ default: m.LeadsPage })))
const ListDetailPage = lazy(() => import('./pages/crm').then((m) => ({ default: m.ListDetailPage })))
const ListsPage = lazy(() => import('./pages/crm').then((m) => ({ default: m.ListsPage })))
const CalendarPage = lazy(() => import('./pages/sales').then((m) => ({ default: m.CalendarPage })))
const DealDetailPage = lazy(() => import('./pages/sales').then((m) => ({ default: m.DealDetailPage })))
const DealsPage = lazy(() => import('./pages/sales').then((m) => ({ default: m.DealsPage })))
const DocumentsPage = lazy(() => import('./pages/sales').then((m) => ({ default: m.DocumentsPage })))
const ProductsPage = lazy(() => import('./pages/sales').then((m) => ({ default: m.ProductsPage })))
const TasksPage = lazy(() => import('./pages/sales').then((m) => ({ default: m.TasksPage })))
const ActivitiesPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.ActivitiesPage })))
const AdsPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.AdsPage })))
const CampaignDetailPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.CampaignDetailPage })))
const CampaignWizardPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.CampaignWizardPage })))
const CampaignsPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.CampaignsPage })))
const ContentPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.ContentPage })))
const FormBuilderPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.FormBuilderPage })))
const FormsPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.FormsPage })))
const LandingPageEditorPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.LandingPageEditorPage })))
const LandingPagesPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.LandingPagesPage })))
const MarketingDashboardPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.MarketingDashboardPage })))
const EmailAnalyticsDashboardPage = lazy(() => import('./pages/email-analytics').then((m) => ({ default: m.EmailAnalyticsDashboardPage })))
const SequenceDetailPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.SequenceDetailPage })))
const SequencesPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.SequencesPage })))
const SocialPostsPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.SocialPostsPage })))
const WebAnalyticsPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.WebAnalyticsPage })))
const WhatsappPage = lazy(() => import('./pages/marketing').then((m) => ({ default: m.WhatsappPage })))
const WorkflowRunsPage = lazy(() => import('./pages/automation').then((m) => ({ default: m.WorkflowRunsPage })))
const WorkflowsPage = lazy(() => import('./pages/automation').then((m) => ({ default: m.WorkflowsPage })))
const InboxPage = lazy(() => import('./pages/inbox').then((m) => ({ default: m.InboxPage })))
const KnowledgeBasePage = lazy(() => import('./pages/support').then((m) => ({ default: m.KnowledgeBasePage })))
const LiveChatPage = lazy(() => import('./pages/support').then((m) => ({ default: m.LiveChatPage })))
const SlaPoliciesPage = lazy(() => import('./pages/support').then((m) => ({ default: m.SlaPoliciesPage })))
const SupportAutomationsPage = lazy(() => import('./pages/support').then((m) => ({ default: m.SupportAutomationsPage })))
const SupportChatSettingsPage = lazy(() => import('./pages/support-chat-settings').then((m) => ({ default: m.SupportChatSettingsPage })))
const LiveOperationsPage = lazy(() => import('./pages/support').then((m) => ({ default: m.LiveOperationsPage })))
const SupportTeamsPage = lazy(() => import('./pages/support').then((m) => ({ default: m.SupportTeamsPage })))
const SupportFeedbackPage = lazy(() => import('./pages/support').then((m) => ({ default: m.SupportFeedbackPage })))
const SupportDashboardPage = lazy(() => import('./pages/support').then((m) => ({ default: m.SupportDashboardPage })))
const SupportInboxPage = lazy(() => import('./pages/support').then((m) => ({ default: m.SupportInboxPage })))
const CustomerPortalPage = lazy(() => import('./pages/support').then((m) => ({ default: m.CustomerPortalPage })))
const CannedResponsesPage = lazy(() => import('./pages/support').then((m) => ({ default: m.CannedResponsesPage })))
const TicketDetailPage = lazy(() => import('./pages/support').then((m) => ({ default: m.TicketDetailPage })))
const TicketsPage = lazy(() => import('./pages/support').then((m) => ({ default: m.TicketsPage })))
const AccountSettingsPage = lazy(() => import('./pages/settings').then((m) => ({ default: m.AccountSettingsPage })))
const AuditLogPage = lazy(() => import('./pages/settings').then((m) => ({ default: m.AuditLogPage })))
const CompliancePage = lazy(() => import('./pages/compliance').then((m) => ({ default: m.CompliancePage })))
const ConnectedAppsPage = lazy(() => import('./pages/integrations').then((m) => ({ default: m.IntegrationsMarketplacePage })))
const EmailAccountsPage = lazy(() => import('./pages/settings').then((m) => ({ default: m.EmailAccountsPage })))
const FinancialSettingsPage = lazy(() => import('./pages/settings').then((m) => ({ default: m.FinancialSettingsPage })))
const IntegrationDetailPage = lazy(() => import('./pages/integrations').then((m) => ({ default: m.IntegrationDetailPage })))
const LanguageSettingsPage = lazy(() => import('./pages/settings').then((m) => ({ default: m.LanguageSettingsPage })))
const ProfileSettingsPage = lazy(() => import('./pages/settings').then((m) => ({ default: m.ProfileSettingsPage })))
const RolesPermissionsPage = lazy(() => import('./pages/settings').then((m) => ({ default: m.RolesPermissionsPage })))
const ThemeGalleryPage = lazy(() => import('./pages/settings').then((m) => ({ default: m.ThemeGalleryPage })))
const FilesPage = lazy(() => import('./pages/misc').then((m) => ({ default: m.FilesPage })))
const NotFoundPage = lazy(() => import('./pages/misc').then((m) => ({ default: m.NotFoundPage })))
const PublicFormPage = lazy(() => import('./pages/misc').then((m) => ({ default: m.PublicFormPage })))
const PublicLandingPage = lazy(() => import('./pages/misc').then((m) => ({ default: m.PublicLandingPage })))
const ReportsPage = lazy(() => import('./pages/misc').then((m) => ({ default: m.ReportsPage })))
const TrashPage = lazy(() => import('./pages/misc').then((m) => ({ default: m.TrashPage })))

// Platform admin pages
import { PlatformShell } from './components/platform-shell'
const PlatformDashboardPage = lazy(() => import('./pages/platform/dashboard').then((m) => ({ default: m.PlatformDashboardPage })))
const PlatformOrganizationsPage = lazy(() => import('./pages/platform/organizations').then((m) => ({ default: m.PlatformOrganizationsPage })))
const PlatformPlansPage = lazy(() => import('./pages/platform/plans').then((m) => ({ default: m.PlatformPlansPage })))
const PlatformBillingPage = lazy(() => import('./pages/platform/billing').then((m) => ({ default: m.PlatformBillingPage })))
const PlatformSystemHealthPage = lazy(() => import('./pages/platform/system-health').then((m) => ({ default: m.PlatformSystemHealthPage })))
const PlatformSecurityPage = lazy(() => import('./pages/platform/security').then((m) => ({ default: m.PlatformSecurityPage })))
const PlatformAuditLogsPage = lazy(() => import('./pages/platform/audit-logs').then((m) => ({ default: m.PlatformAuditLogsPage })))
const PlatformSettingsPage = lazy(() => import('./pages/platform/settings').then((m) => ({ default: m.PlatformSettingsPage })))
const MembershipPlansPage = lazy(() => import('./pages/membership-plans').then((m) => ({ default: m.MembershipPlansPage })))

// The landing-page gallery carries megabytes of template HTML; keep it out of the app shell.
const TemplateLibraryPage = lazy(() => import('./pages/templates').then((module) => ({ default: module.TemplateLibraryPage })))

const PUBLIC_PREFIXES = ['/f/', '/p/', '/login', '/signup', '/forgot-password', '/welcome', '/website', '/site', '/support-platform', '/support-product', '/platform/login', '/membership-plans']

function isPublic(path: string, me?: any) {
  if (path === '/') return !me
  return PUBLIC_PREFIXES.some((prefix) => path.startsWith(prefix))
}

export function App() {
  const { me, loading } = useApp()
  const path = usePath()
  const navigate = useNavigate()
  const isPub = isPublic(path, me)

  useEffect(() => {
    if (loading) return
    // Unauthenticated visitors to workspace URLs land on sign-in
    if (!me && !isPub) {
      if (path.startsWith('/platform')) {
        navigate('/platform/login', { replace: true })
      } else {
        navigate('/login', { replace: true })
      }
    }
    if (me && path === '/login') navigate('/app', { replace: true })
    if (me && me.role === 'platform_admin' && path === '/platform/login') navigate('/platform/dashboard', { replace: true })
  }, [me, loading, path, navigate, isPub])

  // Dedicated Platform Super Admin Console Routing
  if (path.startsWith('/platform') && path !== '/platform/login') {
    if (!me || me.role !== 'platform_admin') {
      return <PlatformLoginPage />
    }
    return (
      <>
        <PlatformShell>
          <Suspense fallback={<div className="flex h-full items-center justify-center p-8"><Spinner label="Loading platform…" /></div>}>
            <PlatformRoutes path={path} />
          </Suspense>
        </PlatformShell>
        <Toasts />
      </>
    )
  }

  if (isPub) {
    return (
      <>
        <Suspense fallback={<div className="flex min-h-dvh items-center justify-center"><Spinner label="Loading page…" /></div>}>
          <PublicRoutes path={path} />
        </Suspense>
        <Toasts />
      </>
    )
  }

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-sm border border-line">
            <img src="/brand/gofox-fox-icon.png" alt="GoFox CRM" className="size-full object-contain" />
          </span>
          <Spinner label="Opening your workspace" />
        </div>
      </div>
    )
  }

  if (!me) {
    if (path === '/welcome' || path.startsWith('/welcome/')) return <SitePage />
    return <LoginPage />
  }

  // Full-screen Studio routes (Visual Email & Landing Page Builders) - Rendered without AppShell chrome
  const emailEditorMatch = matchPath('/marketing/emails/:id/edit', path)
  if (emailEditorMatch) {
    return (
      <div className="h-dvh w-dvw overflow-hidden bg-[#F7F8FA]">
        <Suspense fallback={<div className="flex h-full items-center justify-center"><Spinner label="Opening Email Builder..." /></div>}>
          <EmailBuilderEditor id={emailEditorMatch.id} key={emailEditorMatch.id} />
        </Suspense>
        <Toasts />
      </div>
    )
  }

  const landingEditorMatch = matchPath('/marketing/landing-pages/:id/edit', path)
  if (landingEditorMatch) {
    return (
      <div className="h-dvh w-dvw overflow-hidden bg-[#F7F8FA]">
        <Suspense fallback={<div className="flex h-full items-center justify-center"><Spinner label="Opening Page Builder..." /></div>}>
          <LandingPageGrapesEditor id={landingEditorMatch.id} />
        </Suspense>
        <Toasts />
      </div>
    )
  }

  return (
    <>
      <AppShell>
        <Suspense fallback={<div className="flex h-full items-center justify-center p-8"><Spinner label="Loading workspace…" /></div>}>
          <WorkspaceRoutes path={path} />
        </Suspense>
      </AppShell>
      <Toasts />
    </>
  )
}

function Redirect({ to }: { to: string }) {
  const navigate = useNavigate()
  useEffect(() => {
    navigate(to, { replace: true })
  }, [navigate, to])
  return (
    <div className="flex items-center justify-center py-24">
      <Spinner />
    </div>
  )
}

function PublicRoutes({ path }: { path: string }) {
  if (path === '/membership-plans') return <MembershipPlansPage />
  if (path === '/platform/login') return <PlatformLoginPage />
  if (path === '/login') return <LoginPage />
  if (path === '/signup') return <SignupPage />
  if (path === '/forgot-password') return <ForgotPasswordPage />
  if (path === '/' || path === '/welcome' || path === '/website' || path === '/site' || path === '/welcome/support' || path === '/support-platform' || path === '/support-product') {
    return <SitePage />
  }
  const scopedForm = matchPath('/f/:orgId/:slug', path)
  if (scopedForm) return <PublicFormPage slug={scopedForm.slug} orgId={scopedForm.orgId} />
  const form = matchPath('/f/:slug', path)
  if (form) return <PublicFormPage slug={form.slug} />
  const scopedPage = matchPath('/p/:orgId/:slug', path)
  if (scopedPage) return <PublicLandingPage slug={scopedPage.slug} orgId={scopedPage.orgId} />
  const page = matchPath('/p/:slug', path)
  if (page) return <PublicLandingPage slug={page.slug} />
  return <NotFoundPage />
}

function PlatformRoutes({ path }: { path: string }) {
  if (path === '/platform' || path === '/platform/dashboard') return <PlatformDashboardPage />
  if (path === '/platform/organizations') return <PlatformOrganizationsPage />
  if (path === '/platform/plans') return <PlatformPlansPage />
  if (path === '/platform/billing' || path === '/platform/subscriptions') return <PlatformBillingPage />
  if (path === '/platform/system-health' || path === '/platform/health') return <PlatformSystemHealthPage />
  if (path === '/platform/security') return <PlatformSecurityPage />
  if (path === '/platform/audit-logs') return <PlatformAuditLogsPage />
  if (path === '/platform/settings') return <PlatformSettingsPage />
  return <NotFoundPage />
}

function WorkspaceRoutes({ path }: { path: string }) {
  const param = (pattern: string) => matchPath(pattern, path)

  // Short links people type or bookmark. They render the canonical page at its canonical URL.
  const alias: Record<string, string> = {
    '/deals': '/sales/deals',
    '/tasks': '/sales/tasks',
    '/apps': '/settings/apps',
    '/crm/contact-list': '/contacts',
    '/contact-list': '/contacts',
    '/leads-list': '/leads',
    '/crm/leads-list': '/leads',
    '/crm/leads': '/leads',
    '/crm/contacts': '/contacts',
    '/dashboard/marketing-dashboard': '/marketing',
    '/dashboard/deals-dashboard': '/sales',
    '/dashboard/support-dashboard': '/support',
  }
  if (alias[path]) {
    return <Redirect to={alias[path]} />
  }

  if (path === '/membership-plans' || path === '/settings/membership' || path === '/settings/plans') return <MembershipPlansPage />

  if (path === '/explore' || path === '/' || path === '/app') return <ExplorePage />
  if (path === '/dashboard' || path === '/home') return <HomePage />
  if (path === '/ai') return <GoFoxAiPage />

  if (path === '/companies') return <CompaniesPage />
  const company = param('/companies/:id')
  if (company) return <CompanyDetailPage id={company.id} />

  if (path === '/leads/map') return <MyLeadsMapPage />
  if (path === '/leads') return <LeadsPage />
  const lead = param('/leads/:id')
  if (lead) return <LeadDetailPage id={lead.id} />

  if (path === '/crm/analytics' || path === '/analytics/crm') return <CRMAnalyticsDashboardPage />

  if (path === '/contacts') return <ContactsPage />
  const contact = param('/contacts/:id')
  if (contact) return <ContactDetailPage id={contact.id} />

  if (path === '/lists' || path === '/marketing/lists') return <ListsPage />
  const list = param('/lists/:id')
  if (list) return <ListDetailPage id={list.id} />

  if (path === '/marketing') return <MarketingDashboardPage />
  if (path === '/marketing/forms') return <FormsPage />
  if (path === '/marketing/forms/new') return <FormBuilderPage id="new" />
  const formBuilder = param('/marketing/forms/:id')
  if (formBuilder) return <FormBuilderPage id={formBuilder.id} />
  if (path === '/marketing/landing-pages') return <LandingPagesPage />
  if (path === '/marketing/templates') {
    return (
      <Suspense fallback={<Spinner label="Loading template library" />}>
        <TemplateLibraryPage />
      </Suspense>
    )
  }
  const grapesEditor = param('/marketing/landing-pages/:id/edit')
  if (grapesEditor) return <LandingPageGrapesEditor id={grapesEditor.id} />
  const pageEditor = param('/marketing/landing-pages/:id')
  if (pageEditor) return <LandingPageEditorPage id={pageEditor.id} />
  if (path === '/marketing/emails') return <EmailStudioPage />
  if (path === '/marketing/email-analytics' || path === '/email-analytics') return <EmailAnalyticsDashboardPage />
  const emailEditor = param('/marketing/emails/:id/edit')
  if (emailEditor) return <EmailBuilderEditor id={emailEditor.id} key={emailEditor.id} />
  if (path === '/marketing/campaigns' || path === '/crm/campaign' || path === '/crm/campaigns') return <CampaignsPage />
  if (path === '/marketing/campaigns/new' || path === '/crm/campaigns/new') return <CampaignWizardPage />
  const campaignWizard = param('/marketing/campaigns/:id/wizard') || param('/crm/campaigns/:id/wizard')
  if (campaignWizard) return <CampaignWizardPage campaignId={campaignWizard.id} />
  const campaign = param('/marketing/campaigns/:id') || param('/crm/campaigns/:id')
  if (campaign) return <CampaignDetailPage id={campaign.id} />
  if (path === '/marketing/newsletters') return <NewslettersPage />
  if (path === '/marketing/preferences') return <CompliancePage />
  if (path === '/marketing/sms') return <WhatsappPage />
  if (path === '/marketing/sequences') return <SequencesPage />
  const sequence = param('/marketing/sequences/:id')
  if (sequence) return <SequenceDetailPage id={sequence.id} />
  if (path === '/marketing/whatsapp') return <WhatsappPage />
  if (path === '/marketing/social') return <SocialPostsPage />
  if (path === '/marketing/ads') return <AdsPage />
  if (path === '/marketing/content') return <ContentPage />
  if (path === '/marketing/automations') return <WorkflowRunsPage />
  if (path === '/marketing/workflows') return <WorkflowsPage />
  const workflow = param('/marketing/workflows/:id')
  if (workflow) return <WorkflowBuilderRoute id={workflow.id} />
  if (path === '/marketing/analytics') return <WebAnalyticsPage />
  if (path === '/marketing/activities') return <ActivitiesPage />

  if (path === '/files') return <FilesPage />
  if (path === '/trash') return <TrashPage />

  if (path === '/sales') return <SalesDashboardNutshell />
  if (path === '/sales/quotas') return <SalesDashboardNutshell />
  if (path === '/sales/prospects') return <GoFoxAiPage />
  if (path === '/sales/scheduler') return <SchedulerPage initialTab="overview" />
  if (path === '/sales/scheduler/managed') return <SchedulerPage initialTab="managed" />
  if (path === '/sales/calls') return <SalesCallsPage />
  if (path === '/sales/deals') return <DealsPage />
  const deal = param('/sales/deals/:id')
  if (deal) return <DealDetailPage id={deal.id} />
  if (path === '/sales/tasks') return <TasksPage />
  if (path === '/sales/calendar') return <CalendarPage />
  if (path === '/sales/inbox') return <InboxPage />
  if (path === '/sales/automations') return <WorkflowRunsPage module="sales" />
  if (path === '/sales/proposals') return <DocumentsPage docType="proposal" />
  if (path === '/sales/quotes') return <DocumentsPage docType="quote" />
  if (path === '/sales/invoices') return <DocumentsPage docType="invoice" />
  if (path === '/sales/products') return <ProductsPage />

  if (path === '/support') return <SupportDashboardPage />
  if (path === '/support/overview' || path === '/support/product') return <SupportDashboardPage />
  if (path === '/support/live-operations') return <LiveOperationsPage />
  if (path === '/support/inbox') return <SupportInboxPage />
  if (path === '/support/tickets') return <TicketsPage />
  const ticket = param('/support/tickets/:id')
  if (ticket) return <TicketDetailPage id={ticket.id} />
  if (path === '/support/automations') return <SupportAutomationsPage />
  if (path === '/support/live-chat') return <LiveChatPage />
  if (path === '/support/conversations') return <LiveChatPage />
  if (path === '/support/customers') return <ContactsPage />
  if (path === '/support/teams' || path === '/support/agents') return <SupportTeamsPage />
  if (path === '/support/kb') return <KnowledgeBasePage />
  if (path === '/support/portal') return <CustomerPortalPage />
  if (path === '/support/canned-responses') return <CannedResponsesPage />
  if (path === '/support/activities') return <ActivitiesPage scope="support" />
  if (path === '/support/sla') return <SlaPoliciesPage />
  if (path === '/support/reports') return <ReportsPage />
  if (path === '/support/feedback') return <SupportFeedbackPage />
  if (path === '/support/chat-settings' || path === '/support/settings' || path === '/support/live-chat/settings') return <SupportChatSettingsPage />

  if (path === '/reports') return <ReportsPage />

  if (path === '/settings' || path === '/settings/themes' || path === '/settings/theme') return <ThemeGalleryPage />
  if (path === '/settings/language') return <LanguageSettingsPage />
  if (path === '/settings/roles') return <RolesPermissionsPage />
  if (path === '/settings/users' || path === '/settings/account') return <AccountSettingsPage />
  if (path === '/settings/profile') return <ProfileSettingsPage />
  if (path === '/settings/financial') return <FinancialSettingsPage />
  if (path === '/settings/apps') return <ConnectedAppsPage />
  if (path.startsWith('/settings/apps/')) {
    const provider = path.replace('/settings/apps/', '')
    return <IntegrationDetailPage provider={provider === 'google' ? 'gmail' : provider} />
  }
  if (path === '/settings/integrations') return <ConnectedAppsPage />
  if (
    path === '/general-settings/email-accounts' ||
    path === '/general-settings' ||
    path === '/settings/email-accounts' ||
    path === '/settings/email' ||
    path === '/settings/mailboxes'
  ) {
    return <EmailAccountsPage />
  }
  if (path === '/settings/meetings') return <MeetingSettingsPage />
  if (path === '/settings/phone') return <PhoneSettingsPage />
  if (path === '/settings/calendar') return <CalendarSettingsPage />
  if (path === '/settings/general') return <GeneralSetupPage />
  if (path === '/settings/ai-features') return <AiFeaturesSettingsPage />
  if (path === '/settings/security') return <SecurityNutshellPage />
  if (path === '/settings/billing') return <MembershipPlansPage />
  if (path === '/settings/email-security') return <EmailSecurityPage />
  if (path === '/settings/import') return <ImportDataPage />
  if (path === '/settings/export') return <ExportsNutshellPage scheduled={false} />
  if (path === '/settings/scheduled-exports') return <ExportsNutshellPage scheduled={true} />
  if (path === '/settings/people-iq') return <PeopleIqSettingsPage />
  if (path === '/settings/activity-types') return <OrgTaxonomySettingsPage kind="activity-types" />
  if (path === '/settings/sources') return <OrgTaxonomySettingsPage kind="sources" />
  if (path === '/settings/company-types') return <OrgTaxonomySettingsPage kind="company-types" />
  if (path === '/settings/competitors') return <OrgTaxonomySettingsPage kind="competitors" />
  if (path === '/settings/custom-fields') return <OrgTaxonomySettingsPage kind="custom-fields" />
  if (path === '/settings/tags') return <OrgTaxonomySettingsPage kind="tags" />
  if (path === '/settings/api-keys' || path === '/settings/webhooks') return <ApiKeysWebhooksPage />
  if (path === '/settings/mobile-devices') return <MobileDevicesPage />
  if (path === '/settings/domains') return <DomainsSettingsPage />
  if (path === '/settings/tracking-snippet') return <TrackingSnippetPage />
  if (path === '/settings/audit') return <AuditLogPage />
  if (path === '/settings/compliance' || path === '/compliance') return <CompliancePage />

  return <NotFoundPage />
}

export function Root() {
  return (
    <RouterProvider>
      <App />
    </RouterProvider>
  )
}
