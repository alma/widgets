import type { EligibilityPlanToDisplay } from '@/domain/plans.types'

export const isP1X = (plan: EligibilityPlanToDisplay): boolean =>
  plan?.installments_count === 1 && plan?.deferred_days === 0 && plan?.deferred_months === 0

export const isDeferred = (plan: EligibilityPlanToDisplay): boolean =>
  plan.deferred_days > 0 || plan.deferred_months > 0

export const isPayLater = (plan: EligibilityPlanToDisplay): boolean =>
  plan.installments_count === 1 && isDeferred(plan)

// A month counts as 30 days, as on the checkout.
export const toDeferredDays = (days = 0, months = 0): number => days + months * 30

export const getDeferredDays = (plan: EligibilityPlanToDisplay): number =>
  toDeferredDays(plan.deferred_days, plan.deferred_months)

export const isPNX = (plan: EligibilityPlanToDisplay): boolean =>
  plan.installments_count > 1 && plan.installments_count <= 4

export const isCredit = (plan: EligibilityPlanToDisplay): boolean => plan.installments_count > 4

export const requiresLegalDisclosure = (plan: EligibilityPlanToDisplay): boolean =>
  isPayLater(plan) || isPNX(plan) || isCredit(plan)
