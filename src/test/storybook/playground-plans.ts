import type { ConfigPlan, EligibilityPlan } from '@/domain/plans.types'
import {
  configPlans,
  mockDeferredMultiInstallmentPlanWithFees,
  mockDeferredMultiInstallmentPlanWithoutFees,
  mockP1XEligiblePlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
  mockP10XEligiblePlan,
  mockPayLater30DaysEligiblePlan,
  mockPayLaterOneMonthEligiblePlan,
} from '@/test/fixtures/plans'

// Letters, digits, spaces, - and _ only: Storybook drops any other name from a link.
const PLANS = {
  'Pay now': mockP1XEligiblePlan,
  'Pay later 30 days': mockPayLater30DaysEligiblePlan,
  'Pay later 1 month': mockPayLaterOneMonthEligiblePlan,
  '2x without fees': mockP2XEligiblePlan,
  '3x with fees': mockP3XEligiblePlanWithFees,
  '3x deferred without fees': mockDeferredMultiInstallmentPlanWithoutFees,
  '3x deferred with fees': mockDeferredMultiInstallmentPlanWithFees,
  '4x with fees': mockP4XEligiblePlanWithFees,
  '10x credit': mockP10XEligiblePlan,
}

export type PlaygroundPlan = keyof typeof PLANS

export const DEFAULT_PLAYGROUND_PLANS: PlaygroundPlan[] = [
  'Pay now',
  'Pay later 1 month',
  '2x without fees',
  '3x with fees',
  '4x with fees',
  '10x credit',
]

// The merchant's plans, so that the widget shows every plan of the list.
export const PLAYGROUND_CONFIG_PLANS: ConfigPlan[] = [
  ...configPlans,
  { installmentsCount: 3, deferredDays: 30, minAmount: 90_00, maxAmount: 3350_00 },
]

export const eligiblePlansArgType = {
  description: 'Plans that the eligibility API returns. Tick one to add it.',
  control: 'check',
  options: Object.keys(PLANS),
} as const

export const toEligibilityPlans = (names: PlaygroundPlan[], country: string): EligibilityPlan[] =>
  names.map((name) => PLANS[name].withCountry(country))
