import type { Meta, StoryObj } from '@storybook/web-components-vite'

import { createIntl } from '@/shared/i18n/create-intl'
import {
  mockP10XEligiblePlan,
  mockP10XEligiblePlanWithUnequalInstallments,
} from '@/test/fixtures/plans'
import {
  type MoreInstallmentsParams,
  moreInstallmentsStyles,
  moreInstallmentsTemplate,
} from '@/widgets/eligibility-modal/templates/schedule/more-installments/more-installments.template'

type MoreInstallmentsArgs = Omit<MoreInstallmentsParams, 'intl'>

const meta: Meta<MoreInstallmentsArgs> = {
  render: (args, { globals }) =>
    moreInstallmentsTemplate({ ...args, intl: createIntl(globals.locale) }),
  parameters: { modalContainer: true, shadowStyles: moreInstallmentsStyles },
}

export default meta

type Story = StoryObj<MoreInstallmentsArgs>

// The installments between the second and the last of a 10x plan.
export const SameAmounts: Story = {
  args: { installments: mockP10XEligiblePlan.payment_plan.slice(2, 9) },
}

export const DifferentAmounts: Story = {
  args: { installments: mockP10XEligiblePlanWithUnequalInstallments.payment_plan.slice(2, 9) },
}
