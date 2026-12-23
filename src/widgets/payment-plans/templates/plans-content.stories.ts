import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { nothing } from 'lit'
import { fn } from 'storybook/test'

import { createIntl } from '@/shared/i18n/create-intl'
import { mockDisplayPlansAllEligible, mockDisplayPlansNoneEligible } from '@/test/fixtures/plans'
import { MOBILE_MODES } from '@/test/storybook/storybook-modes.const'
import { paymentPlanInfoTextTemplate } from '@/widgets/payment-plans/templates/payment-plan-info-text/payment-plan-info-text.template'
import {
  plansContentStyles,
  plansLoadingTemplate,
  type PlansContentParams,
  plansContentTemplate,
} from '@/widgets/payment-plans/templates/plans-content.template'

// The info line comes from the current plan, as in the element.
type Args = Omit<PlansContentParams, 'info'>

const P2X_INDEX = 2

const meta: Meta<Args> = {
  parameters: { shadowStyles: plansContentStyles },
  render: (args, { globals }) => {
    const intl = createIntl(globals.locale)
    const plan = args.plans[args.current]
    return plansContentTemplate(
      {
        ...args,
        info: plan ? paymentPlanInfoTextTemplate({ plan, intl }) : nothing,
      },
      intl,
    )
  },
  args: {
    plans: mockDisplayPlansAllEligible,
    current: P2X_INDEX,
    monochrome: true,
    hideBorder: false,
    fullWidth: false,
    announceText: '',
    canOpenModal: true,
    onOpenModal: fn(),
    onPlansEnter: fn(),
    onPlanChange: fn(),
  },
}

export default meta

type Story = StoryObj<Args>

export const Pending: Story = {
  render: () => plansLoadingTemplate(),
}

export const SeveralPlans: Story = {
  parameters: { chromatic: { modes: MOBILE_MODES } },
}

export const HideBorder: Story = {
  args: { hideBorder: true },
}

export const FullWidth: Story = {
  args: { fullWidth: true },
}

// Without an eligible plan, the modal has nothing to show.
export const WithoutLink: Story = {
  args: { plans: mockDisplayPlansNoneEligible, current: 0, canOpenModal: false },
}
