import { COMMERCIAL_PLANS, type BillingFrequency, type PlanTier } from './commercial-plans'

const PLAN_TIERS: PlanTier[] = ['launch', 'core', 'prime', 'elite']

export interface PublicPlanCard {
  id: string
  name: string
  price: string
  billingNote: string
  description: string
  features: string[]
  featured: boolean
}

function formatUsd(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: value === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value)
}

function formatCount(value: number): string {
  return new Intl.NumberFormat('en-US').format(value)
}

export function getPublicPlanCards(frequency: BillingFrequency): PublicPlanCard[] {
  return PLAN_TIERS.map((tier) => {
    const plan = COMMERCIAL_PLANS[`all-in-one_${tier}`]
    const { matrix, pricing } = plan
    const additionalUserPrice = pricing[
      frequency === 'monthly'
        ? 'additionalUserMonthly'
        : frequency === 'yearly'
          ? 'additionalUserYearly'
          : 'additionalUserBiennial'
    ]

    const features = [
      `${matrix.includedSeats} included ${matrix.includedSeats === 1 ? 'seat' : 'seats'}`,
      ...(additionalUserPrice > 0 ? [`Additional seats: ${formatUsd(additionalUserPrice)} / user / month`] : []),
      `${formatCount(matrix.contacts)} contacts · ${formatCount(matrix.companies)} companies`,
      `${formatCount(matrix.leadsPerMonth)} leads / month`,
      `${formatCount(matrix.emailSendsPerMonth)} email sends / month`,
    ]

    if (matrix.aiForms > 0 || matrix.aiLandingPages > 0) {
      const landingPageLabel = matrix.aiLandingPages === 1 ? 'AI landing page' : 'AI landing pages'
      features.push(`${formatCount(matrix.aiForms)} forms · ${formatCount(matrix.aiLandingPages)} ${landingPageLabel}`)
    }
    if (matrix.aiMarketingWorkflows !== null && matrix.aiMarketingWorkflows > 0) {
      features.push(`${formatCount(matrix.aiMarketingWorkflows)} marketing workflows`)
    }
    if (matrix.aiSalesWorkflows !== null && matrix.aiSalesWorkflows > 0) {
      features.push(`${formatCount(matrix.aiSalesWorkflows)} sales workflows`)
    }
    if (matrix.liveChatWithAibot) features.push('Live chat; AI replies require provider setup')
    if (matrix.knowledgeBaseHelpCenter) features.push('Knowledge base and help center')
    if (matrix.dedicatedAccountManager) features.push('Dedicated account manager')
    if (matrix.uptimeSla) features.push('Uptime SLA terms subject to service agreement')

    return {
      id: plan.id,
      name: plan.name,
      price: formatUsd(pricing[frequency]),
      billingNote: tier === 'launch'
        ? 'Forever free'
        : frequency === 'monthly'
          ? 'per user / month, billed monthly'
          : frequency === 'yearly'
            ? 'per user / month, billed yearly'
            : 'per user / month, billed every 2 years',
      description: `${formatCount(matrix.includedSeats)} included ${matrix.includedSeats === 1 ? 'seat' : 'seats'} · ${formatCount(matrix.contacts)} contacts · ${formatCount(matrix.leadsPerMonth)} leads / month`,
      features,
      featured: tier === 'prime',
    }
  })
}
