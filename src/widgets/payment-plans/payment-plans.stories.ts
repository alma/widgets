import type { Meta, StoryContext, StoryObj } from '@storybook/web-components-vite'
import { waitFor } from 'storybook/test'

import type { EligibilityPlan } from '@/domain/plans.types'
import { ApiMode, Widgets } from '@/index'
import type { PaymentPlanWidgetOptions } from '@/public-api/public-api.types'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  mockEligibilityWithGrayedOutPlan,
  mockP10XIneligiblePlan,
  mockP4XIneligiblePlan,
  mockPlansAllEligible,
} from '@/test/fixtures/plans'
import {
  eligibilityError,
  eligibilityPending,
  eligibilityPlans,
} from '@/test/msw/eligibility-handlers'
import {
  DEFAULT_PLAYGROUND_PLANS,
  eligiblePlansArgType,
  PLAYGROUND_CONFIG_PLANS,
  type PlaygroundPlan,
  toEligibilityPlans,
} from '@/test/storybook/playground-plans'

// The stories only use the public API, so they render the same way after the Lit migration

type Options = Omit<PaymentPlanWidgetOptions, 'container'>

// Both out of the purchase amount range
const NO_ELIGIBLE_PLAN = [mockP4XIneligiblePlan, mockP10XIneligiblePlan]

const inCountry = (plans: EligibilityPlan[], transactionCountry: string) =>
  plans.map((plan) => ({ ...plan, transaction_country: transactionCountry }))

const API_RESPONSES = {
  'Eligible plans': (country: string, plans: PlaygroundPlan[]) =>
    eligibilityPlans(toEligibilityPlans(plans, country)),
  'Some plans not eligible': (country: string) =>
    eligibilityPlans(inCountry(mockEligibilityWithGrayedOutPlan, country)),
  'No plan eligible': (country: string) => eligibilityPlans(inCountry(NO_ELIGIBLE_PLAN, country)),
  'Request fails': () => eligibilityError(),
  'Request never answers': () => eligibilityPending(),
}

type Args = Options & {
  apiResponse?: keyof typeof API_RESPONSES
  eligiblePlans?: PlaygroundPlan[]
  transactionCountry?: string
}

const CONTAINER_ID = 'alma-widget'

const waitForEligibility = ({ canvasElement }: StoryContext) =>
  waitFor(() => {
    if (canvasElement.querySelector('[data-testid="loader"]')) throw new Error('Still loading')
  })

const meta = {
  args: {
    purchaseAmount: 45000,
    locale: Locale.fr,
  },
  parameters: { msw: { handlers: [eligibilityPlans(mockPlansAllEligible)] } },
  render: ({ apiResponse, eligiblePlans, transactionCountry, ...options }) => {
    const container = document.createElement('div')
    container.id = CONTAINER_ID
    // add() needs the container in the page, and Storybook inserts it right after render returns
    queueMicrotask(() =>
      Widgets.initialize('merchant_storybook', ApiMode.TEST).add(Widgets.PaymentPlans, {
        ...options,
        container: `#${CONTAINER_ID}`,
      }),
    )
    return container
  },
  play: waitForEligibility,
} satisfies Meta<Args>

export default meta

type Story = StoryObj<Args>

// The fade at the end of the round, which a snapshot can't catch.
export const RoundEnd: Story = {
  args: { transitionDelay: 1000 },
  parameters: { chromatic: { disableSnapshot: true } },
}

// Not snapshotted
export const Playground: Story = {
  args: {
    apiResponse: 'Eligible plans',
    eligiblePlans: DEFAULT_PLAYGROUND_PLANS,
    transactionCountry: 'FR',
    plans: PLAYGROUND_CONFIG_PLANS,
    transitionDelay: 5500,
    monochrome: true,
    hideBorder: false,
    inline: false,
    hideIfNotEligible: false,
    suggestedPaymentPlan: 1,
    cards: ['cb', 'visa', 'mastercard', 'amex'],
  },
  argTypes: {
    apiResponse: {
      description: 'Mocked eligibility API response',
      control: 'select',
      options: Object.keys(API_RESPONSES),
    },
    eligiblePlans: { ...eligiblePlansArgType, if: { arg: 'apiResponse', eq: 'Eligible plans' } },
    transactionCountry: {
      description: 'Country the transaction is booked in (`transaction_country`)',
      control: 'select',
      options: ['FR', 'BE', 'LU', 'NL', 'IT', 'DE', 'PT', 'ES', 'GB'],
    },
    locale: { control: 'select', options: Object.values(Locale) },
    inline: {
      description: 'One line instead of the badge. It rotates until a hover or a focus.',
      control: 'boolean',
    },
    cards: {
      description: 'Card logos shown in the modal',
      control: 'check',
      options: ['cb', 'visa', 'mastercard', 'amex'],
    },
  },
  parameters: { chromatic: { disableSnapshot: true } },
  beforeEach: ({ args, msw }) => {
    msw.use(
      API_RESPONSES[args.apiResponse ?? 'Eligible plans'](
        args.transactionCountry ?? 'FR',
        args.eligiblePlans ?? DEFAULT_PLAYGROUND_PLANS,
      ),
    )
  },
}
