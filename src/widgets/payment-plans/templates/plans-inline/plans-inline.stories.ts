import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { render } from 'lit'
import { fn } from 'storybook/test'

import filterEligibility from '@/domain/utils/filter-plans'
import { createIntl } from '@/shared/i18n/create-intl'
import { eligiblePlanBuilder } from '@/test/fixtures/plan-builders'
import { mockDisplayPlansAllEligible, mockPayLaterWithFeesDisplayPlan } from '@/test/fixtures/plans'
import {
  type PlansInlineParams,
  plansInlineStyles,
  plansInlineTemplate,
} from '@/widgets/payment-plans/templates/plans-inline/plans-inline.template'

const PAY_LATER_INDEX = 1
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

const basePlan = eligiblePlanBuilder().withPurchaseAmount(45000)
const [p3x, p4x, p4xWithFees, payLater15Days] = filterEligibility([
  basePlan.withInstallmentsCount(3),
  basePlan.withInstallmentsCount(4),
  basePlan.withInstallmentsCount(4).withFees(1062),
  basePlan.withInstallmentsCount(1).withDeferredDays(15),
])

const ROTATIONS = {
  'Plan only': [p3x, p4x],
  '"sans frais" goes': [p3x, p4xWithFees],
  '"en" becomes "dans"': [p3x, payLater15Days],
}

// Shorter than the widget's 5.5 s, to see more changes.
const ROTATION_DELAY_MS = 2000

// Plays the element's rotation, which stops for good on a hover or a focus.
const renderRotating = (params: PlansInlineParams, locale: string): HTMLElement => {
  const intl = createIntl(locale)
  const frame = document.createElement('div')
  let current = 0
  let previous: number | undefined
  let step = 0

  const timer = setInterval(() => {
    // Storybook drops the frame when the story or its args change.
    if (!frame.isConnected) {
      clearInterval(timer)
      return
    }
    previous = current
    current = (current + 1) % params.plans.length
    step += 1
    draw()
  }, ROTATION_DELAY_MS)

  const onLineEnter = (): void => {
    params.onLineEnter()
    clearInterval(timer)
    previous = undefined
    draw()
  }

  const onPlanChange: PlansInlineParams['onPlanChange'] = (index, reason, event) => {
    params.onPlanChange(index, reason, event)
    if (reason !== 'key') return
    current = index
    draw()
  }

  const draw = (): void => {
    const shown = { ...params, current, previous, step, onLineEnter, onPlanChange }
    render(plansInlineTemplate(shown, intl), frame)
  }

  draw()
  return frame
}

/**
 * The plans on one line, one plan at a time. Here the arrows, Home and End move to another plan,
 * and the Rotation story plays the element's rotation and its fade.
 */
const meta: Meta<PlansInlineParams> = {
  parameters: { shadowStyles: plansInlineStyles },
  render: (args, { globals }) => renderAsParent(args, globals.locale),
  args: {
    plans: mockDisplayPlansAllEligible,
    current: P2X_INDEX,
    monochrome: true,
    hideBorder: false,
    fullWidth: false,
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
  args: { current: PAY_LATER_INDEX },
}

export const PayLaterWithFees: Story = {
  args: { plans: [mockPayLaterWithFeesDisplayPlan], current: 0 },
}

// No plan is eligible: no plan button and no link.
export const BelowMinimum: Story = {
  args: { plans: [], current: 0, ineligibleAmount: { minAmount: 90000 } },
}

export const AboveMaximum: Story = {
  args: { plans: [], current: 0, ineligibleAmount: { maxAmount: 20000 } },
}

export const HideBorder: Story = {
  args: { hideBorder: true },
}

export const FullWidth: Story = {
  args: { fullWidth: true },
}

type RotationArgs = PlansInlineParams & {
  change: keyof typeof ROTATIONS
}

// The line fades from one plan to the next. Not snapshotted: a snapshot can't show a fade.
export const Rotation: StoryObj<RotationArgs> = {
  render: ({ change, ...args }, { globals }) =>
    renderRotating({ ...args, plans: ROTATIONS[change] }, globals.locale),
  args: { change: 'Plan only' },
  argTypes: {
    change: {
      description: 'What changes in the sentence from one plan to the next.',
      control: 'select',
      options: Object.keys(ROTATIONS),
    },
    current: { table: { disable: true } },
  },
  parameters: {
    shadowStyles: [plansInlineStyles],
    chromatic: { disableSnapshot: true },
  },
}
