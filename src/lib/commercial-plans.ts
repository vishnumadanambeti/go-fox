/**
 * GoFox Canonical Commercial Plans & Entitlements Configuration
 * Authoritative single source of truth matching app.gofox.io/membership-plans
 */

export type ProductFamily = 'all-in-one' | 'marketing-fox' | 'sales-fox'
export type PlanTier = 'launch' | 'core' | 'prime' | 'elite'
export type BillingFrequency = 'monthly' | 'yearly' | 'biennial'

export interface PlanFeatureMatrix {
  // Seats & Core Capacities
  includedSeats: number
  additionalUserPriceMonthly: number
  contacts: number
  leadsPerMonth: number
  companies: number
  emailSendsPerMonth: number
  emailSequencesActive: number
  emailAbTesting: boolean
  aiEmailTemplates: boolean
  smsSendsPerMonth: number | 'metered' | null
  whatsappMessagesPerMonth: number | null
  aiCreditsPerMonth: number | null

  // Forms & Landing Pages
  aiForms: number
  emailCampaigns: number
  aiLandingPages: number
  landingPageAbTests: number | null
  landingPages: boolean
  customDomain: boolean

  // Marketing Automation
  aiMarketingWorkflows: number | null
  aiMarketingAutomations: number | null
  automationWorkflowNodes: number | null
  dashboards: boolean
  conversationalInbox: boolean
  storageMb: number
  webAnalytics: boolean
  socialSuite: boolean
  socialAds: boolean
  tagManager: boolean
  pushNotifications: boolean
  siteMessages: boolean
  singleSignOn: boolean
  customReporting: boolean

  // Sales CRM & Pipeline
  goals: boolean
  proposalAnalytics: boolean
  customDealMilestones: boolean
  leadScoring: boolean
  customDealTracks: boolean
  multiCurrency: boolean
  calendar: boolean
  callRecords: boolean
  products: boolean
  proposals: boolean
  projects: boolean
  tasks: boolean
  estimations: boolean
  quotes: boolean
  invoices: boolean
  gmailOutlookOffice365: boolean
  aiSalesWorkflows: number | null
  aiSalesAutomations: number | null
  fileRepository: boolean

  // Support & Helpdesk
  ticketingManagement: boolean
  ticketViews: number
  ticketMacros: number | null
  groups: number | null
  groupManagement: boolean
  cannedResponses: number | 'unlimited' | null
  personalNote: boolean
  desktopNotifications: boolean
  pushNotificationCount: number | null
  aiTicketingAutomations: number | null
  aiTicketingWorkflows: number | null
  liveChatWithAibot: boolean
  knowledgeBaseHelpCenter: boolean

  // Admin & Integrations
  roleManagement: boolean
  apiAccess: boolean
  webhooks: boolean
  integrations: boolean
  purchaseAiCredits: boolean
  purchaseEmailCredits: boolean
  purchaseSmsWhatsappCredits: boolean
  purchaseExtraContacts: boolean
  dedicatedAccountManager: boolean
  uptimeSla: boolean
  phoneSupport: boolean
  emailChatSupport: boolean
}

export interface PlanPricing {
  monthly: number
  yearly: number // Monthly equivalent when billed yearly (10% off)
  biennial: number // Monthly equivalent when billed biennially (20% off)
  additionalUserMonthly: number
  additionalUserYearly: number
  additionalUserBiennial: number
}

export interface CommercialPlan {
  id: string
  family: ProductFamily
  tier: PlanTier
  name: string
  slug: string
  headline: string
  badge?: string
  pricing: PlanPricing
  matrix: PlanFeatureMatrix
}

// ---------------------------------------------------------------------------------
// Matrix definitions based on GoFox authoritative screenshots
// ---------------------------------------------------------------------------------

export const MATRIX_LAUNCH: PlanFeatureMatrix = {
  includedSeats: 5,
  additionalUserPriceMonthly: 0,
  contacts: 250,
  leadsPerMonth: 100,
  companies: 250,
  emailSendsPerMonth: 500,
  emailSequencesActive: 5,
  emailAbTesting: false,
  aiEmailTemplates: false,
  smsSendsPerMonth: null,
  whatsappMessagesPerMonth: null,
  aiCreditsPerMonth: null,
  aiForms: 5,
  emailCampaigns: 3,
  aiLandingPages: 1,
  landingPageAbTests: null,
  landingPages: true,
  customDomain: true,
  aiMarketingWorkflows: null,
  aiMarketingAutomations: null,
  automationWorkflowNodes: null,
  dashboards: true,
  conversationalInbox: true,
  storageMb: 512,
  webAnalytics: true,
  socialSuite: false,
  socialAds: false,
  tagManager: false,
  pushNotifications: false,
  siteMessages: false,
  singleSignOn: false,
  customReporting: false,
  goals: false,
  proposalAnalytics: false,
  customDealMilestones: false,
  leadScoring: false,
  customDealTracks: false,
  multiCurrency: true,
  calendar: true,
  callRecords: false,
  products: false,
  proposals: false,
  projects: false,
  tasks: true,
  estimations: false,
  quotes: false,
  invoices: false,
  gmailOutlookOffice365: true,
  aiSalesWorkflows: null,
  aiSalesAutomations: null,
  fileRepository: true,
  ticketingManagement: true,
  ticketViews: 5,
  ticketMacros: null,
  groups: null,
  groupManagement: false,
  cannedResponses: null,
  personalNote: false,
  desktopNotifications: false,
  pushNotificationCount: null,
  aiTicketingAutomations: null,
  aiTicketingWorkflows: null,
  liveChatWithAibot: true,
  knowledgeBaseHelpCenter: false,
  roleManagement: false,
  apiAccess: true,
  webhooks: false,
  integrations: true,
  purchaseAiCredits: true,
  purchaseEmailCredits: true,
  purchaseSmsWhatsappCredits: true,
  purchaseExtraContacts: true,
  dedicatedAccountManager: false,
  uptimeSla: false,
  phoneSupport: false,
  emailChatSupport: true,
}

export const MATRIX_CORE: PlanFeatureMatrix = {
  includedSeats: 1,
  additionalUserPriceMonthly: 6.5,
  contacts: 2500,
  leadsPerMonth: 1000,
  companies: 2500,
  emailSendsPerMonth: 5000,
  emailSequencesActive: 10,
  emailAbTesting: false,
  aiEmailTemplates: true,
  smsSendsPerMonth: null,
  whatsappMessagesPerMonth: 100,
  aiCreditsPerMonth: null,
  aiForms: 20,
  emailCampaigns: 20,
  aiLandingPages: 10,
  landingPageAbTests: null,
  landingPages: true,
  customDomain: false,
  aiMarketingWorkflows: null,
  aiMarketingAutomations: null,
  automationWorkflowNodes: null,
  dashboards: true,
  conversationalInbox: false,
  storageMb: 2048,
  webAnalytics: false,
  socialSuite: true,
  socialAds: false,
  tagManager: true,
  pushNotifications: false,
  siteMessages: false,
  singleSignOn: false,
  customReporting: false,
  goals: false,
  proposalAnalytics: false,
  customDealMilestones: false,
  leadScoring: true,
  customDealTracks: false,
  multiCurrency: true,
  calendar: true,
  callRecords: false,
  products: false,
  proposals: false,
  projects: false,
  tasks: true,
  estimations: false,
  quotes: false,
  invoices: true,
  gmailOutlookOffice365: true,
  aiSalesWorkflows: null,
  aiSalesAutomations: null,
  fileRepository: true,
  ticketingManagement: true,
  ticketViews: 10,
  ticketMacros: 10,
  groups: 10,
  groupManagement: true,
  cannedResponses: 10,
  personalNote: true,
  desktopNotifications: true,
  pushNotificationCount: null,
  aiTicketingAutomations: null,
  aiTicketingWorkflows: null,
  liveChatWithAibot: true,
  knowledgeBaseHelpCenter: false,
  roleManagement: false,
  apiAccess: false,
  webhooks: false,
  integrations: true,
  purchaseAiCredits: true,
  purchaseEmailCredits: true,
  purchaseSmsWhatsappCredits: true,
  purchaseExtraContacts: true,
  dedicatedAccountManager: false,
  uptimeSla: false,
  phoneSupport: false,
  emailChatSupport: true,
}

export const MATRIX_PRIME: PlanFeatureMatrix = {
  includedSeats: 2,
  additionalUserPriceMonthly: 25.0,
  contacts: 15000,
  leadsPerMonth: 5000,
  companies: 15000,
  emailSendsPerMonth: 30000,
  emailSequencesActive: 50,
  emailAbTesting: true,
  aiEmailTemplates: true,
  smsSendsPerMonth: 'metered',
  whatsappMessagesPerMonth: 1000,
  aiCreditsPerMonth: 500,
  aiForms: 50,
  emailCampaigns: 50,
  aiLandingPages: 25,
  landingPageAbTests: 10,
  landingPages: true,
  customDomain: true,
  aiMarketingWorkflows: 10,
  aiMarketingAutomations: 10,
  automationWorkflowNodes: 20,
  dashboards: true,
  conversationalInbox: true,
  storageMb: 10240,
  webAnalytics: true,
  socialSuite: true,
  socialAds: true,
  tagManager: true,
  pushNotifications: true,
  siteMessages: true,
  singleSignOn: true,
  customReporting: true,
  goals: true,
  proposalAnalytics: true,
  customDealMilestones: true,
  leadScoring: true,
  customDealTracks: true,
  multiCurrency: true,
  calendar: true,
  callRecords: true,
  products: true,
  proposals: true,
  projects: true,
  tasks: true,
  estimations: true,
  quotes: true,
  invoices: true,
  gmailOutlookOffice365: true,
  aiSalesWorkflows: 10,
  aiSalesAutomations: 10,
  fileRepository: true,
  ticketingManagement: true,
  ticketViews: 50,
  ticketMacros: 50,
  groups: 50,
  groupManagement: true,
  cannedResponses: 50,
  personalNote: true,
  desktopNotifications: true,
  pushNotificationCount: 50,
  aiTicketingAutomations: 20,
  aiTicketingWorkflows: 20,
  liveChatWithAibot: true,
  knowledgeBaseHelpCenter: true,
  roleManagement: true,
  apiAccess: true,
  webhooks: true,
  integrations: true,
  purchaseAiCredits: true,
  purchaseEmailCredits: true,
  purchaseSmsWhatsappCredits: true,
  purchaseExtraContacts: true,
  dedicatedAccountManager: true,
  uptimeSla: false,
  phoneSupport: true,
  emailChatSupport: true,
}

export const MATRIX_ELITE: PlanFeatureMatrix = {
  includedSeats: 2,
  additionalUserPriceMonthly: 40.0,
  contacts: 100000,
  leadsPerMonth: 10000,
  companies: 100000,
  emailSendsPerMonth: 200000,
  emailSequencesActive: 100,
  emailAbTesting: true,
  aiEmailTemplates: true,
  smsSendsPerMonth: 'metered',
  whatsappMessagesPerMonth: 2500,
  aiCreditsPerMonth: 2000,
  aiForms: 100,
  emailCampaigns: 100,
  aiLandingPages: 50,
  landingPageAbTests: 20,
  landingPages: true,
  customDomain: true,
  aiMarketingWorkflows: 50,
  aiMarketingAutomations: 50,
  automationWorkflowNodes: 50,
  dashboards: true,
  conversationalInbox: true,
  storageMb: 30720,
  webAnalytics: true,
  socialSuite: true,
  socialAds: true,
  tagManager: true,
  pushNotifications: true,
  siteMessages: true,
  singleSignOn: true,
  customReporting: true,
  goals: true,
  proposalAnalytics: true,
  customDealMilestones: true,
  leadScoring: true,
  customDealTracks: true,
  multiCurrency: true,
  calendar: true,
  callRecords: true,
  products: true,
  proposals: true,
  projects: true,
  tasks: true,
  estimations: true,
  quotes: true,
  invoices: true,
  gmailOutlookOffice365: true,
  aiSalesWorkflows: 50,
  aiSalesAutomations: 50,
  fileRepository: true,
  ticketingManagement: true,
  ticketViews: 100,
  ticketMacros: 100,
  groups: 100,
  groupManagement: true,
  cannedResponses: 'unlimited',
  personalNote: true,
  desktopNotifications: true,
  pushNotificationCount: 100,
  aiTicketingAutomations: 50,
  aiTicketingWorkflows: 50,
  liveChatWithAibot: true,
  knowledgeBaseHelpCenter: true,
  roleManagement: true,
  apiAccess: true,
  webhooks: true,
  integrations: true,
  purchaseAiCredits: true,
  purchaseEmailCredits: true,
  purchaseSmsWhatsappCredits: true,
  purchaseExtraContacts: true,
  dedicatedAccountManager: true,
  uptimeSla: true,
  phoneSupport: true,
  emailChatSupport: true,
}

// ---------------------------------------------------------------------------------
// Commercial Plan Catalog across All-in-One, Marketing Fox, and Sales Fox
// ---------------------------------------------------------------------------------

export const COMMERCIAL_PLANS: Record<string, CommercialPlan> = {
  // All-in-One
  'all-in-one_launch': {
    id: 'all-in-one_launch',
    family: 'all-in-one',
    tier: 'launch',
    name: 'Launch',
    slug: 'launch',
    headline: 'Essential CRM, marketing, and support tools for early stage startups.',
    pricing: {
      monthly: 0,
      yearly: 0,
      biennial: 0,
      additionalUserMonthly: 0,
      additionalUserYearly: 0,
      additionalUserBiennial: 0,
    },
    matrix: MATRIX_LAUNCH,
  },
  'all-in-one_core': {
    id: 'all-in-one_core',
    family: 'all-in-one',
    tier: 'core',
    name: 'Core',
    slug: 'core',
    headline: 'Core customer platform for growing teams needing integrated workflows.',
    pricing: {
      monthly: 12.99,
      yearly: 11.69,
      biennial: 10.39, // From screenshot ($10.39/mo billed biennially)
      additionalUserMonthly: 6.5,
      additionalUserYearly: 5.85,
      additionalUserBiennial: 5.2, // From screenshot (+$5.20/mo per additional user)
    },
    matrix: MATRIX_CORE,
  },
  'all-in-one_prime': {
    id: 'all-in-one_prime',
    family: 'all-in-one',
    tier: 'prime',
    name: 'Prime',
    slug: 'prime',
    headline: 'Full-featured omni-channel platform with AI automation and team collaboration.',
    badge: 'Selected',
    pricing: {
      monthly: 49.99,
      yearly: 44.99,
      biennial: 39.99, // From screenshot ($39.99/mo billed biennially)
      additionalUserMonthly: 25.0,
      additionalUserYearly: 22.5,
      additionalUserBiennial: 20.0, // From screenshot (+$20.00/mo per additional user)
    },
    matrix: MATRIX_PRIME,
  },
  'all-in-one_elite': {
    id: 'all-in-one_elite',
    family: 'all-in-one',
    tier: 'elite',
    name: 'Elite',
    slug: 'elite',
    headline: 'Higher capacity with a dedicated account manager; availability terms are confirmed by agreement.',
    pricing: {
      monthly: 79.99,
      yearly: 71.99,
      biennial: 63.99, // From screenshot ($63.99/mo billed biennially)
      additionalUserMonthly: 40.0,
      additionalUserYearly: 36.0,
      additionalUserBiennial: 32.0, // From screenshot (+$32.00/mo per additional user)
    },
    matrix: MATRIX_ELITE,
  },

  // Marketing Fox
  'marketing-fox_launch': {
    id: 'marketing-fox_launch',
    family: 'marketing-fox',
    tier: 'launch',
    name: 'Launch',
    slug: 'launch',
    headline: 'Kickstart your marketing campaigns with foundational tools.',
    pricing: { monthly: 0, yearly: 0, biennial: 0, additionalUserMonthly: 0, additionalUserYearly: 0, additionalUserBiennial: 0 },
    matrix: { ...MATRIX_LAUNCH, ticketingManagement: false, liveChatWithAibot: false, callRecords: false, quotes: false },
  },
  'marketing-fox_core': {
    id: 'marketing-fox_core',
    family: 'marketing-fox',
    tier: 'core',
    name: 'Core',
    slug: 'core',
    headline: 'Advanced email marketing, forms, and social suite for fast acquisition.',
    pricing: {
      monthly: 10.99,
      yearly: 9.89,
      biennial: 8.79, // Starts at $8.79 USD
      additionalUserMonthly: 5.5,
      additionalUserYearly: 4.95,
      additionalUserBiennial: 4.4,
    },
    matrix: { ...MATRIX_CORE, ticketingManagement: false, liveChatWithAibot: false, quotes: false },
  },
  'marketing-fox_prime': {
    id: 'marketing-fox_prime',
    family: 'marketing-fox',
    tier: 'prime',
    name: 'Prime',
    slug: 'prime',
    headline: 'Automated multi-channel marketing with AI email designer and A/B testing.',
    pricing: {
      monthly: 39.99,
      yearly: 35.99,
      biennial: 31.99,
      additionalUserMonthly: 20.0,
      additionalUserYearly: 18.0,
      additionalUserBiennial: 16.0,
    },
    matrix: { ...MATRIX_PRIME, ticketingManagement: false, callRecords: false },
  },
  'marketing-fox_elite': {
    id: 'marketing-fox_elite',
    family: 'marketing-fox',
    tier: 'elite',
    name: 'Elite',
    slug: 'elite',
    headline: 'Unlimited marketing scale with 200,000 monthly sends and custom domain routing.',
    pricing: {
      monthly: 69.99,
      yearly: 62.99,
      biennial: 55.99,
      additionalUserMonthly: 35.0,
      additionalUserYearly: 31.5,
      additionalUserBiennial: 28.0,
    },
    matrix: { ...MATRIX_ELITE, ticketingManagement: false },
  },

  // Sales Fox
  'sales-fox_launch': {
    id: 'sales-fox_launch',
    family: 'sales-fox',
    tier: 'launch',
    name: 'Launch',
    slug: 'launch',
    headline: 'Track contacts, deals, and daily pipeline activities for free.',
    pricing: { monthly: 0, yearly: 0, biennial: 0, additionalUserMonthly: 0, additionalUserYearly: 0, additionalUserBiennial: 0 },
    matrix: { ...MATRIX_LAUNCH, emailCampaigns: 0, aiLandingPages: 0, landingPages: false },
  },
  'sales-fox_core': {
    id: 'sales-fox_core',
    family: 'sales-fox',
    tier: 'core',
    name: 'Core',
    slug: 'core',
    headline: 'Lead scoring, automated task workflows, and invoicing for active reps.',
    pricing: {
      monthly: 10.99,
      yearly: 9.89,
      biennial: 8.79, // Starts at $8.79 USD
      additionalUserMonthly: 5.5,
      additionalUserYearly: 4.95,
      additionalUserBiennial: 4.4,
    },
    matrix: { ...MATRIX_CORE, emailCampaigns: 0, aiLandingPages: 0, landingPages: false },
  },
  'sales-fox_prime': {
    id: 'sales-fox_prime',
    family: 'sales-fox',
    tier: 'prime',
    name: 'Prime',
    slug: 'prime',
    headline: 'Telephony calling, custom deal milestones, proposal analytics, and quotes.',
    pricing: {
      monthly: 39.99,
      yearly: 35.99,
      biennial: 31.99,
      additionalUserMonthly: 20.0,
      additionalUserYearly: 18.0,
      additionalUserBiennial: 16.0,
    },
    matrix: { ...MATRIX_PRIME, emailCampaigns: 0, aiLandingPages: 0, landingPages: false },
  },
  'sales-fox_elite': {
    id: 'sales-fox_elite',
    family: 'sales-fox',
    tier: 'elite',
    name: 'Elite',
    slug: 'elite',
    headline: '100,000 deals & contacts, advanced revenue forecasting, and dedicated manager.',
    pricing: {
      monthly: 69.99,
      yearly: 62.99,
      biennial: 55.99,
      additionalUserMonthly: 35.0,
      additionalUserYearly: 31.5,
      additionalUserBiennial: 28.0,
    },
    matrix: { ...MATRIX_ELITE, emailCampaigns: 0, aiLandingPages: 0, landingPages: false },
  },
}

export function getPlan(family: ProductFamily, tier: PlanTier): CommercialPlan {
  const key = `${family}_${tier}`
  return COMMERCIAL_PLANS[key] || COMMERCIAL_PLANS['all-in-one_launch']
}

export function calculatePlanTotal(
  family: ProductFamily,
  tier: PlanTier,
  frequency: BillingFrequency,
  userCount: number
): {
  basePerMonth: number
  additionalUsersCount: number
  additionalPerMonth: number
  totalPerMonth: number
  billedAmount: number
  monthsMultiplier: number
} {
  const plan = getPlan(family, tier)
  const basePerMonth = plan.pricing[frequency]
  const included = plan.matrix.includedSeats
  const extraUsers = Math.max(0, userCount - included)

  let addPerUser = plan.pricing.additionalUserMonthly
  if (frequency === 'yearly') addPerUser = plan.pricing.additionalUserYearly
  if (frequency === 'biennial') addPerUser = plan.pricing.additionalUserBiennial

  const additionalPerMonth = Math.round(extraUsers * addPerUser * 100) / 100
  const totalPerMonth = Math.round((basePerMonth + additionalPerMonth) * 100) / 100

  const multiplier = frequency === 'biennial' ? 24 : frequency === 'yearly' ? 12 : 1
  const billedAmount = Math.round(totalPerMonth * multiplier * 100) / 100

  return {
    basePerMonth,
    additionalUsersCount: extraUsers,
    additionalPerMonth,
    totalPerMonth,
    billedAmount,
    monthsMultiplier: multiplier,
  }
}
