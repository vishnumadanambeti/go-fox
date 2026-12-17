import type { BillingFrequency, CommercialPlan } from './commercial-plans'

export type PlanComparisonValue = boolean | string

const includedCount = (value: number | null | undefined) =>
  value == null || value <= 0 ? 'Not included' : value.toLocaleString('en-US')

function storageLabel(megabytes: number): string {
  return megabytes >= 1024 && megabytes % 1024 === 0
    ? `${megabytes / 1024} GB`
    : `${megabytes} MB`
}

export function getPlanComparisonValue(
  featureId: string,
  plan: CommercialPlan,
  frequency: BillingFrequency,
): PlanComparisonValue {
  const matrix = plan.matrix

  switch (featureId) {
    case 'seats': return `${matrix.includedSeats} ${matrix.includedSeats === 1 ? 'seat' : 'seats'}`
    case 'add_seat': {
      if (plan.tier === 'launch') return 'Not available'
      const key = frequency === 'monthly'
        ? 'additionalUserMonthly'
        : frequency === 'yearly'
          ? 'additionalUserYearly'
          : 'additionalUserBiennial'
      return `$${plan.pricing[key].toFixed(2)} / seat / month`
    }
    case 'contacts': return includedCount(matrix.contacts)
    case 'leads': return includedCount(matrix.leadsPerMonth)
    case 'companies': return includedCount(matrix.companies)
    case 'storage': return storageLabel(matrix.storageMb)
    case 'email_sends': return includedCount(matrix.emailSendsPerMonth)
    case 'sequences': return includedCount(matrix.emailSequencesActive)
    case 'email_ab': return matrix.emailAbTesting
    case 'ai_templates': return matrix.aiEmailTemplates
    case 'ai_forms': return includedCount(matrix.aiForms)
    case 'campaigns': return includedCount(matrix.emailCampaigns)
    case 'landing_pages': return matrix.landingPages ? includedCount(matrix.aiLandingPages) : 'Not included'
    case 'page_ab': return includedCount(matrix.landingPageAbTests)
    case 'custom_domain': return matrix.customDomain
    case 'mktg_workflows': return includedCount(matrix.aiMarketingWorkflows ?? matrix.aiMarketingAutomations)
    case 'social_suite': return matrix.socialSuite
    case 'deal_milestones': return matrix.customDealMilestones
    case 'lead_scoring': return matrix.leadScoring
    case 'deal_tracks': return matrix.customDealTracks
    case 'multi_currency': return matrix.multiCurrency
    case 'calendar': return matrix.calendar
    case 'call_logging': return matrix.callRecords
    case 'proposals_quotes': return matrix.proposals && matrix.quotes
    case 'invoices': return matrix.invoices
    case 'email_sync': return matrix.gmailOutlookOffice365
    case 'sales_workflows': return includedCount(matrix.aiSalesWorkflows ?? matrix.aiSalesAutomations)
    case 'tickets': return matrix.ticketingManagement
    case 'ticket_views': return matrix.ticketingManagement ? includedCount(matrix.ticketViews) : 'Not included'
    case 'ticket_macros': return matrix.ticketingManagement ? includedCount(matrix.ticketMacros) : 'Not included'
    case 'agent_groups': return matrix.ticketingManagement && matrix.groupManagement ? includedCount(matrix.groups) : 'Not included'
    case 'canned_responses': {
      if (!matrix.ticketingManagement || matrix.cannedResponses == null || matrix.cannedResponses === 0) return 'Not included'
      return matrix.cannedResponses === 'unlimited' ? 'Unlimited' : includedCount(matrix.cannedResponses)
    }
    case 'live_chat_ai': return matrix.liveChatWithAibot
    case 'knowledge_base': return matrix.knowledgeBaseHelpCenter
    case 'notifications': return matrix.desktopNotifications || matrix.pushNotifications
    case 'sso': return matrix.singleSignOn
    case 'rbac': return matrix.roleManagement
    case 'api_webhooks': {
      const access = matrix.apiAccess ? 'API' : ''
      const webhooks = matrix.webhooks ? 'Webhooks' : ''
      return [access, webhooks].filter(Boolean).join(' + ') || 'Not included'
    }
    case 'ai_credits': return matrix.aiCreditsPerMonth == null ? 'Not included' : includedCount(matrix.aiCreditsPerMonth)
    case 'whatsapp': return matrix.whatsappMessagesPerMonth == null ? 'Not included' : includedCount(matrix.whatsappMessagesPerMonth)
    case 'account_manager': return matrix.dedicatedAccountManager
    case 'uptime_sla': return matrix.uptimeSla
    case 'phone_support': return matrix.phoneSupport
    case 'email_support': return matrix.emailChatSupport
    default: return 'Not included'
  }
}
