import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { render } from 'lit'
import { fn } from 'storybook/test'

import { createIntl } from '@/shared/i18n/create-intl'
import { mockDisplayPlansAllEligible, mockPayLaterWithFeesDisplayPlan } from '@/test/fixtures/plans'
import {
  type PlansInlineParams,
  plansInlineStyles,
  plansInlineTemplate,
} from '@/widgets/payment-plans/templates/plans-inline/plans-inline.template'

const P1M_INDEX = 1
const P2X_INDEX = 2
const P10X_INDEX = 5

// The template only says what the shopper did, so the story plays a parent that moves to the plan of
// each key. It renders into the same element each time, so the focus stays on the plan.
const renderAsParent = (params: PlansInlineParams, locale: string): HTMLElement => {
  const intl = createIntl(locale)
  const frame = document.createElement('div')
  let current = params.current

  const onPlanChange: PlansInlineParams['onPlanChange'] = (index, reason, event) => {
    params.onPlanChange(index, reason, event)
    if (reason !== 'key') return
    current = index
    draw()
  }

  const draw = (): void => {
    render(plansInlineTemplate({ ...params, current, onPlanChange }, intl), frame)
  }

  draw()
  return frame
}

/**
 * The plans on one line, one plan at a time. The element rotates it; here the arrows, Home and End
 * move to another plan. The element's Playground shows the rotation.
 */
const meta: Meta<PlansInlineParams> = {
  parameters: { shadowStyles: plansInlineStyles },
  render: (args, { globals }) => renderAsParent(args, globals.locale),
  args: {
    plans: mockDisplayPlansAllEligible,
    current: P2X_INDEX,
    monochrome: true,
    hideBorder: false,
    announceText: '',
    onOpenModal: fn(),
    onLineEnter: fn(),
    onPlanChange: fn(),
  },
  argTypes: {
    current: {
      description: 'The plan shown, from 0.',
      control: { type: 'number', min: 0 },
    },
    monochrome: {
      description: 'A black plan and logo. Otherwise orange.',
      control: 'boolean',
    },
    // Only the code uses them.
    plans: { table: { disable: true } },
    announceText: { table: { disable: true } },
    ineligibleAmount: { table: { disable: true } },
    planRef: { table: { disable: true } },
  },
}

export default meta

type Story = StoryObj<PlansInlineParams>

export const NoFee: Story = {}

// A credit: the shopper pays fees.
export const WithFees: Story = {
  args: { current: P10X_INDEX },
}

export const PayLater: Story = {
  args: { current: P1M_INDEX },
}

export const PayLaterWithFees: Story = {
  args: { plans: [mockPayLaterWithFeesDisplayPlan], current: 0 },
}

// No plan is eligible: no plan button and no link.
export const BelowMinimum: Story = {
  args: { plans: [], current: 0, ineligibleAmount: { kind: 'lowerThanMin', amount: 90000 } },
}

export const AboveMaximum: Story = {
  args: { plans: [], current: 0, ineligibleAmount: { kind: 'greaterThanMax', amount: 20000 } },
}

export const HideBorder: Story = {
  args: { hideBorder: true },
}
