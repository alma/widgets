import type { Meta, StoryObj } from '@storybook/web-components-vite'

import { createIntl } from '@/shared/i18n/create-intl'
import {
  mockP10XEligiblePlan,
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
  parameters: { modalContainer: true, shadowStyles: scheduleStyles },
}

export default meta

type Story = StoryObj<ScheduleArgs>

export const Pnx: Story = { args: { currentPlan: mockP2XEligiblePlan } }

// No warning.
export const PayNow: Story = { args: { currentPlan: mockP1XEligiblePlan } }

export const LongSchedule: Story = { args: { currentPlan: mockP10XEligiblePlan } }
