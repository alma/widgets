import type { Meta, StoryObj } from '@storybook/web-components-vite'

import { ApiMode, Widgets } from '@/index'
import type { PaymentPlanWidgetOptions } from '@/public-api/public-api.types'
import { Locale } from '@/shared/i18n/i18n.const'
import { mockPlansAllEligible } from '@/test/fixtures/plans'
import { eligibilityPlans } from '@/test/msw/eligibility-handlers'
import {
  mockPlaygroundApi,
  type PlaygroundArgs,
  playgroundArgs,
  playgroundArgTypes,
  toConfigPlans,
} from '@/test/storybook/playground'

// The stories only use the public API, so they render the same way after the Lit migration

type Args = Omit<PaymentPlanWidgetOptions, 'container' | 'plans'> & PlaygroundArgs

const CONTAINER_ID = 'alma-widget'

const meta = {
  args: {
    purchaseAmount: 45000,
    locale: Locale.fr,
  },
  parameters: { msw: { handlers: [eligibilityPlans(mockPlansAllEligible)] } },
  render: ({ apiResponse, transactionCountry, plans, ...options }) => {
    const container = document.createElement('div')
    container.id = CONTAINER_ID
    // add() needs the container in the page, and Storybook inserts it right after render returns
    queueMicrotask(() =>
      Widgets.initialize('merchant_storybook', ApiMode.TEST).add(Widgets.PaymentPlans, {
        ...options,
        plans: toConfigPlans(plans),
        container: `#${CONTAINER_ID}`,
      }),
    )
    return container
  },
} satisfies Meta<Args>

export default meta

type Story = StoryObj<Args>

// The fade from the last plan to the first, which a snapshot can't catch.
export const LoopToFirst: Story = {
  args: { transitionDelay: 1000, suggestedPaymentPlan: 2 },
  parameters: { chromatic: { disableSnapshot: true } },
}

// Not snapshotted
export const Playground: Story = {
  args: {
    ...playgroundArgs,
    transitionDelay: 5500,
    monochrome: true,
    hideBorder: false,
    inline: false,
    fullWidth: false,
    hideIfNotEligible: false,
    suggestedPaymentPlan: 1,
    cards: ['cb', 'visa', 'mastercard', 'amex'],
  },
  argTypes: {
    ...playgroundArgTypes,
    inline: {
      description: 'One line instead of the badge. It rotates until a hover or a focus.',
      control: 'boolean',
    },
  },
  parameters: { chromatic: { disableSnapshot: true } },
  beforeEach: mockPlaygroundApi,
}
