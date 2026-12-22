import type { StoryContext } from '@storybook/web-components-vite'

import type { ConfigPlan, EligibilityPlan } from '@/domain/plans.types'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  mockDeferredMultiInstallmentPlanWithFees,
  mockEligibilityWithGrayedOutPlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
  mockP4XIneligiblePlan,
  mockP10XEligiblePlan,
  mockP10XIneligiblePlan,
  mockP1XEligiblePlan,
  mockPayLaterOneMonthEligiblePlan,
  toConfigPlan,
} from '@/test/fixtures/plans'
import {
  eligibilityError,
  eligibilityPending,
  eligibilityPlans,
} from '@/test/msw/eligibility-handlers'

// The controls that both Playgrounds share

// No two with the same installments count and deferral, or ticking one would show both.
const PLANS = {
  'Pay now': mockP1XEligiblePlan,
  'Pay later': mockPayLaterOneMonthEligiblePlan,
  '2x': mockP2XEligiblePlan,
  '3x': mockP3XEligiblePlanWithFees,
  '3x deferred': mockDeferredMultiInstallmentPlanWithFees,
  '4x': mockP4XEligiblePlanWithFees,
  '10x': mockP10XEligiblePlan,
}

// Both out of the purchase amount range
const NO_ELIGIBLE_PLAN = [mockP4XIneligiblePlan, mockP10XIneligiblePlan]

const inCountry = (plans: EligibilityPlan[], transactionCountry: string) =>
  plans.map((plan) => ({ ...plan, transaction_country: transactionCountry }))

const API_RESPONSES = {
  'All plans eligible': (country: string) =>
    eligibilityPlans(inCountry(Object.values(PLANS), country)),
  'Some plans not eligible': (country: string) =>
    eligibilityPlans(inCountry(mockEligibilityWithGrayedOutPlan, country)),
  'No plan eligible': (country: string) => eligibilityPlans(inCountry(NO_ELIGIBLE_PLAN, country)),
  'Request fails': () => eligibilityError(),
  'Request never answers': () => eligibilityPending(),
}

type PlanName = keyof typeof PLANS

export type PlaygroundArgs = {
  apiResponse?: keyof typeof API_RESPONSES
  plans?: PlanName[]
  transactionCountry?: string
}

export const playgroundArgs: Required<PlaygroundArgs> = {
  apiResponse: 'All plans eligible',
  plans: ['Pay now', 'Pay later', '2x', '3x', '4x', '10x'],
  transactionCountry: 'FR',
}

export const playgroundArgTypes = {
  apiResponse: {
    description: 'Mocked eligibility API response',
    control: 'select',
    options: Object.keys(API_RESPONSES),
  },
  plans: {
    description: 'Plans of the merchant. The widget shows the ones that the API returns.',
    control: 'check',
    options: Object.keys(PLANS),
  },
  transactionCountry: {
    description: 'Country the transaction is booked in (`transaction_country`)',
    control: 'select',
    options: ['FR', 'BE', 'LU', 'NL', 'IT', 'DE', 'PT', 'ES', 'GB'],
  },
  locale: {
    description: "Visitor's language",
    control: 'select',
    options: Object.values(Locale),
  },
  cards: {
    description: 'Card logos shown in the modal',
    control: 'check',
    options: ['cb', 'visa', 'mastercard', 'amex'],
  },
} as const

export const toConfigPlans = (names?: PlanName[]): ConfigPlan[] | undefined =>
  names?.map((name) => toConfigPlan(PLANS[name]))

export const mockPlaygroundApi = ({ args, msw }: StoryContext<PlaygroundArgs>): void => {
  const { apiResponse, transactionCountry } = { ...playgroundArgs, ...args }
  msw.use(API_RESPONSES[apiResponse](transactionCountry))
}
