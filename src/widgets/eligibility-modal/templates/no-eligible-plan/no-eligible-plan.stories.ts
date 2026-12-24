import type { Meta, StoryObj } from '@storybook/web-components-vite'

import { createIntl } from '@/shared/i18n/create-intl'
import {
  type NoEligiblePlanParams,
  noEligiblePlanStyles,
  noEligiblePlanTemplate,
} from '@/widgets/eligibility-modal/templates/no-eligible-plan/no-eligible-plan.template'

type NoEligiblePlanArgs = Omit<NoEligiblePlanParams, 'intl'>

const meta: Meta<NoEligiblePlanArgs> = {
  render: (args, { globals }) =>
    noEligiblePlanTemplate({ ...args, intl: createIntl(globals.locale) }),
  parameters: { modalContainer: true, shadowStyles: noEligiblePlanStyles },
}

export default meta

type Story = StoryObj<NoEligiblePlanArgs>

// The cart is below a plan's minimum.
export const MinimumAmount: Story = { args: { reason: { minAmount: 50_00 } } }

// No plan has a minimum above the cart, such as when the cart is above every maximum.
export const NoPlan: Story = { args: { reason: {} } }

export const Failed: Story = { args: { reason: { failed: true } } }
