import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { waitFor } from 'storybook/test'

import type { ConfigPlan } from '@/domain/plans.types'
import { ApiMode, Widgets } from '@/index'
import type { ModalOptions } from '@/public-api/public-api.types'
import { Locale } from '@/shared/i18n/i18n.const'
import {
  configPlans,
  mockDeferredMultiInstallmentPlanWithFees,
  mockDeferredMultiInstallmentPlanWithoutFees,
  mockP10XEligiblePlan,
  mockP1XEligiblePlan,
  mockP2XEligiblePlan,
  mockP3XEligiblePlanWithFees,
  mockP4XEligiblePlanWithFees,
  mockPayLater30DaysEligiblePlan,
  mockPayLaterOneMonthEligiblePlan,
  mockPlansAllEligible,
} from '@/test/fixtures/plans'
import { eligibilityPlans } from '@/test/msw/eligibility-handlers'

// Only the public API, as merchants use it. The template stories show each state of the modal,
// so this file keeps the playground alone.

const PLANS = {
  'Pay now (P1X)': mockP1XEligiblePlan,
  'Pay later (M+1)': mockPayLaterOneMonthEligiblePlan,
  'Pay later (D+30)': mockPayLater30DaysEligiblePlan,
  '2x without fees': mockP2XEligiblePlan,
  '3x with fees': mockP3XEligiblePlanWithFees,
  '4x with fees': mockP4XEligiblePlanWithFees,
  '10x credit': mockP10XEligiblePlan,
  '3x deferred without fees': mockDeferredMultiInstallmentPlanWithoutFees,
  '3x deferred with fees': mockDeferredMultiInstallmentPlanWithFees,
}

type Args = Omit<ModalOptions, 'container' | 'clickableSelector'> & {
  plan?: keyof typeof PLANS
  transactionCountry?: string
}

// Every plan of the fixtures, P1X and the deferred 3x included
const MERCHANT_PLANS: ConfigPlan[] = [
  ...configPlans,
  { installmentsCount: 3, deferredDays: 30, minAmount: 90_00, maxAmount: 3350_00 },
]

const CONTAINER_ID = 'alma-modal'
const OPEN_BUTTON_ID = 'alma-modal-open'

// Shared by every render, so add() replaces the open modal when a control changes
const container = document.createElement('div')
container.id = CONTAINER_ID

const queryModal = <E extends Element = Element>(selector: string) =>
  document.querySelector('alma-eligibility-modal')?.shadowRoot?.querySelector<E>(selector)

const isModalOpen = () => !!queryModal('[data-testid="modal-close-button"]')

const waitForModal = () =>
  waitFor(() => {
    if (!isModalOpen() || queryModal('[data-testid="loader"]')) {
      throw new Error('Still loading')
    }
  })

const meta = {
  args: {
    purchaseAmount: 45000,
    locale: Locale.fr,
    plans: MERCHANT_PLANS,
  },
  parameters: { msw: { handlers: [eligibilityPlans(mockPlansAllEligible)] }, fullViewport: true },
  render: ({ plan, transactionCountry, ...options }) => {
    const openButton = document.createElement('button')
    openButton.id = OPEN_BUTTON_ID
    openButton.textContent = 'Open the modal'

    const page = document.createElement('div')
    page.append(openButton, container)

    // add() needs the page in the document, and Storybook inserts it right after render returns
    queueMicrotask(() =>
      Widgets.initialize('merchant_storybook', ApiMode.TEST)
        .add(Widgets.Modal, {
          ...options,
          container: `#${CONTAINER_ID}`,
          clickableSelector: `#${OPEN_BUTTON_ID}`,
        })
        ?.open(),
    )
    return page
  },
  play: waitForModal,
} satisfies Meta<Args>

export default meta

type Story = StoryObj<Args>

// Not snapshotted
export const Playground: Story = {
  args: {
    plan: '3x deferred with fees',
    transactionCountry: 'FR',
    cards: [],
  },
  argTypes: {
    plan: {
      description: 'Plan returned by the eligibility API',
      control: 'select',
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
  },
  parameters: {
    controls: { include: ['plan', 'transactionCountry', 'locale', 'cards', 'purchaseAmount'] },
    chromatic: { disableSnapshot: true },
  },
  beforeEach: ({ args, msw }) => {
    const plan = PLANS[args.plan ?? '3x deferred with fees']
    msw.use(eligibilityPlans([plan.withCountry(args.transactionCountry ?? 'FR')]))
  },
}
