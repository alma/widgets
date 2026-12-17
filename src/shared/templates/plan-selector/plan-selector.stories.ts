import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { render, unsafeCSS } from 'lit'
import { fn } from 'storybook/test'

import { createIntl } from '@/shared/i18n/create-intl'
import planSelectorStoryCss from '@/shared/templates/plan-selector/plan-selector.stories.css?inline'
import {
  type PlanSelectorParams,
  planSelectorStyles,
  planSelectorTemplate,
  type PlanSelectorTransition,
} from '@/shared/templates/plan-selector/plan-selector.template'
import {
  mockDisplayPlansAllEligible,
  mockP4XAboveMaxDisplayPlan,
  mockP10XBelowMinDisplayPlan,
  mockPayLater30DaysEligiblePlan,
} from '@/test/fixtures/plans'

const [p1x, m1, p2x, p3x, p4x, p10x] = mockDisplayPlansAllEligible

// The plans of the modal's Figma frame.
const MODAL_PLANS = [p2x, p3x, p4x, p10x]

// The selector only says what the shopper did, so the story plays a parent that selects the plan of
// each change. It renders into the same element each time, so the indicator slides and the focus stays.
const renderAsParent = (params: PlanSelectorParams, locale: string): HTMLElement => {
  const intl = createIntl(locale)
  const frame = document.createElement('div')
  frame.className = 'root frame'
  const chosenTransition: PlanSelectorTransition = params.transition ?? 'slide'
  let current = params.current
  let transition = chosenTransition

  const onChange: PlanSelectorParams['onChange'] = (index, reason, event) => {
    params.onChange(index, reason, event)
    if (index === current) return
    if (chosenTransition === 'fade') {
      // The fade only plays again once its class has left and come back.
      transition = 'slide'
      draw()
      frame.getBoundingClientRect()
    }
    current = index
    transition = chosenTransition
    draw()
  }

  const draw = (): void => {
    render(planSelectorTemplate({ ...params, current, transition, onChange }, intl), frame)
  }

  draw()
  return frame
}

/**
 * The row of plans of the badge and the modal. The white pill marks the selected plan.
 *
 * **Try it**
 *
 * - **Default**: toggle buttons, as the modal. A click or Enter selects a plan. Tab and the arrows
 *   move the focus.
 * - **Selection follows focus**: a listbox, as the badge. Hover, focus and the arrows select a
 *   plan. Tab stops once, on the selected plan.
 */
const meta: Meta<PlanSelectorParams> = {
  tags: ['autodocs'],
  parameters: {
    shadowStyles: [planSelectorStyles, unsafeCSS(planSelectorStoryCss)],
  },
  // The root class of the frame gives it the custom properties.
  render: (args, { globals }) => renderAsParent(args, globals.locale),
  args: {
    plans: MODAL_PLANS,
    current: 1,
    label: 'Options de paiement disponibles',
    onChange: fn(),
  },
  argTypes: {
    current: {
      description: 'The white plan, from 0.',
      control: { type: 'number', min: 0 },
    },
    selectionFollowsFocus: {
      description:
        'A listbox where hover and focus select, as the badge. Otherwise toggle buttons.',
      control: 'boolean',
      table: { defaultValue: { summary: 'false' } },
    },
    transition: {
      description:
        "How the white pill moves: `'slide'`, or `'fade'` at the end of the badge's round.",
      control: 'inline-radio',
      options: ['slide', 'fade'],
      table: { defaultValue: { summary: "'slide'" } },
    },
    // Only the code uses them.
    plans: { table: { disable: true } },
    label: { table: { disable: true } },
    describedBy: { table: { disable: true } },
    id: { table: { disable: true } },
    className: { table: { disable: true } },
    onChange: { table: { disable: true } },
  },
}

export default meta

type Story = StoryObj<PlanSelectorParams>

/** Toggle buttons, as the modal: a click or Enter selects a plan. */
export const Default: Story = {}

/** A listbox, as the badge: hover, focus and the arrows select a plan. */
export const SelectionFollowsFocus: Story = {
  args: { selectionFollowsFocus: true },
  // Shows the blue focus ring.
  play: ({ canvasElement }) => {
    const root = canvasElement.querySelector('div')?.shadowRoot
    const plan = root?.querySelector<HTMLButtonElement>('button.plan.selected')
    plan?.focus({ focusVisible: true } as FocusOptions)
  },
}

/** 4x and 10x are out of reach, so they're greyed out. */
export const SomeNotEligible: Story = {
  args: {
    plans: [p2x, p3x, mockP4XAboveMaxDisplayPlan, mockP10XBelowMinDisplayPlan],
    current: 0,
  },
}

/** The name of each kind of plan. */
export const ShortNames: Story = {
  args: {
    plans: [p1x, mockPayLater30DaysEligiblePlan, m1, p3x, p10x],
    current: 0,
  },
}

/** Past 12 plans, the white pill no longer slides. */
export const ManyPlans: Story = {
  args: {
    plans: Array.from({ length: 13 }, (_, index) => ({ ...p2x, installments_count: index + 2 })),
    current: 4,
  },
}
