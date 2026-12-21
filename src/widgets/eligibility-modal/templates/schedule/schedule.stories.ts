import type { Meta, StoryObj } from '@storybook/web-components-vite'

import { createIntl } from '@/shared/i18n/create-intl'
import {
  mockP10XEligiblePlan,
  mockP10XEligiblePlanWithUnequalInstallments,
  mockP1XEligiblePlan,
  mockP2XEligiblePlan,
} from '@/test/fixtures/plans'
import {
  type ScheduleParams,
  scheduleStyles,
  scheduleTemplate,
} from '@/widgets/eligibility-modal/templates/schedule/schedule.template'

type ScheduleArgs = Omit<ScheduleParams, 'intl'>

const meta: Meta<ScheduleArgs> = {
  render: (args, { globals }) => scheduleTemplate({ ...args, intl: createIntl(globals.locale) }),
  args: { id: 'payment-schedule' },
  parameters: { modalContainer: true, shadowStyles: scheduleStyles },
}

export default meta

type Story = StoryObj<ScheduleArgs>

export const Pnx: Story = { args: { currentPlan: mockP2XEligiblePlan } }

// No warning and no legal mentions.
export const PayNow: Story = { args: { currentPlan: mockP1XEligiblePlan } }

// Above four installments: the first two, one row for the others, then the last.
export const LongSchedule: Story = { args: { currentPlan: mockP10XEligiblePlan } }

// The row gives no amount when the installments it stands for differ.
export const LongScheduleUnequalAmounts: Story = {
  args: { currentPlan: mockP10XEligiblePlanWithUnequalInstallments },
}
