import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { waitFor } from 'storybook/test'

import { ApiMode, Widgets } from '@/index'
import type { ModalOptions } from '@/public-api/public-api.types'
import { Locale } from '@/shared/i18n/i18n.const'
import { mockPlansAllEligible } from '@/test/fixtures/plans'
import { eligibilityPlans } from '@/test/msw/eligibility-handlers'
import {
  DEFAULT_PLAYGROUND_PLANS,
  eligiblePlansArgType,
  PLAYGROUND_CONFIG_PLANS,
  type PlaygroundPlan,
  toEligibilityPlans,
} from '@/test/storybook/playground-plans'

// Only the public API, as merchants use it. The template stories show each state of the modal,
// so this file keeps the playground alone.

type Args = Omit<ModalOptions, 'container' | 'clickableSelector'> & {
  eligiblePlans?: PlaygroundPlan[]
  transactionCountry?: string
}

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
    plans: PLAYGROUND_CONFIG_PLANS,
  },
  parameters: { msw: { handlers: [eligibilityPlans(mockPlansAllEligible)] }, fullViewport: true },
  render: ({ eligiblePlans, transactionCountry, ...options }) => {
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
    eligiblePlans: DEFAULT_PLAYGROUND_PLANS,
    transactionCountry: 'FR',
    cards: [],
  },
  argTypes: {
    eligiblePlans: eligiblePlansArgType,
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
    controls: {
      include: ['eligiblePlans', 'transactionCountry', 'locale', 'cards', 'purchaseAmount'],
    },
    chromatic: { disableSnapshot: true },
  },
  beforeEach: ({ args, msw }) => {
    const plans = args.eligiblePlans ?? DEFAULT_PLAYGROUND_PLANS
    msw.use(eligibilityPlans(toEligibilityPlans(plans, args.transactionCountry ?? 'FR')))
  },
}
