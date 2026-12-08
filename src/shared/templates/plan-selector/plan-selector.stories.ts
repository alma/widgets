import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html, nothing, render, unsafeCSS } from 'lit'
import { fn } from 'storybook/test'

import { createIntl } from '@/shared/i18n/create-intl'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import planSelectorStoryCss from '@/shared/templates/plan-selector/plan-selector.stories.css?inline'
import {
  type PlanSelectorChange,
  type PlanSelectorParams,
  planSelectorStyles,
  planSelectorTemplate,
  type PlanSelectorTransition,
} from '@/shared/templates/plan-selector/plan-selector.template'
import {
  mockDisplayPlansAllEligible,
  mockDisplayPlansNoneEligible,
  mockP4XAboveMaxDisplayPlan,
  mockP10XBelowMinDisplayPlan,
  mockPayLater30DaysEligiblePlan,
} from '@/test/fixtures/plans'
import {
  paymentPlanInfoTextStyles,
  paymentPlanInfoTextTemplate,
} from '@/widgets/payment-plans/templates/payment-plan-info-text/payment-plan-info-text.template'

const [p1x, m1, p2x, p3x, p4x, p10x] = mockDisplayPlansAllEligible

// The plans of the Figma frames.
const BADGE_PLANS = [p2x, p3x, p10x]
const MODAL_PLANS = [p2x, p3x, p4x, p10x]

const INFO_ID = 'payment-info-text'

type HostArgs = PlanSelectorParams & {
  // Milliseconds between two plans of the badge's round, as the widget option. No round when unset.
  transitionDelay?: number
}

// The badge and the modal hold the selected plan, so the story plays them. It renders into the same
// element each time, so the indicator slides and the focus stays. Under the badge, the widget's
// text of the shown plan.
const renderAsHost = (args: HostArgs, intl: IntlShape): HTMLElement => {
  const { transitionDelay, ...params } = args
  const isBadge = params.variant === 'badge'
  const frame = document.createElement('div')
  frame.className = `root ${params.variant}-frame`
  // The transition control applies to the shopper's choices. The round ends with a fade anyway.
  const chosenTransition: PlanSelectorTransition = params.transition ?? 'slide'
  let current = params.current
  let shown = current
  let transition = chosenTransition
  let timer: ReturnType<typeof setTimeout> | undefined

  // A move of the shopper stops the round for good, as in 4.x.
  const change = (next: PlanSelectorChange): void => {
    void params.onChange(next)
    clearTimeout(timer)
    shown = next.shown
    if (next.selected !== current) {
      if (chosenTransition === 'fade') {
        // The fade only plays again once its class has left and come back.
        transition = 'slide'
        draw()
        frame.getBoundingClientRect()
      }
      current = next.selected
      transition = chosenTransition
    }
    draw()
  }

  const draw = (): void => {
    const plan = params.plans[shown]
    const info =
      isBadge && plan
        ? html`<div id=${INFO_ID} class="info">${paymentPlanInfoTextTemplate({ plan, intl })}</div>`
        : nothing
    const selector = planSelectorTemplate(
      {
        ...params,
        current,
        transition,
        describedBy: isBadge ? INFO_ID : params.describedBy,
        onChange: change,
      },
      intl,
    )
    render(html`${selector}${info}`, frame)
  }

  // One round over the eligible plans, back to the start plan with a fade, as PlanCyclingController.
  const eligible = params.plans.flatMap((plan, index) => (plan.eligible ? [index] : []))
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (
    transitionDelay !== undefined &&
    transitionDelay >= 0 &&
    !reducedMotion &&
    eligible.length > 1 &&
    eligible.includes(current)
  ) {
    const start = current
    const delay = Math.max(transitionDelay, 1000)
    const tick = (): void => {
      // The story was left, or rendered again with new args.
      if (!frame.isConnected) return
      current = eligible[(eligible.indexOf(current) + 1) % eligible.length]
      shown = current
      transition = current === start ? 'fade' : 'slide'
      draw()
      if (current !== start) timer = setTimeout(tick, delay)
    }
    timer = setTimeout(tick, delay)
  }

  draw()
  return frame
}

/**
 * The row of plans of the badge and the modal. The white pill marks the selected plan.
 *
 * **Try it**
 *
 * - **Mouse**: in the badge, hover shows a plan's text below, but the white pill stays. A click
 *   selects the plan.
 * - **Keyboard**: click next to the plans, then press Tab. A blue ring shows the focus. The arrows,
 *   Home and End move it and select the plan. In the badge, Tab does too.
 * - **Greyed plans**: their text says why. They can be selected, but open nothing.
 * - **Rotation**: the badge goes through every plan, then fades back to the first one. A hover, a
 *   click or a key stops it. Change the delay in Controls.
 */
const meta: Meta<PlanSelectorParams> = {
  tags: ['autodocs'],
  parameters: {
    shadowStyles: [planSelectorStyles, paymentPlanInfoTextStyles, unsafeCSS(planSelectorStoryCss)],
  },
  // The root class of the frame gives it the custom properties.
  render: (args, { globals }) => renderAsHost(args, createIntl(globals.locale)),
  args: {
    plans: BADGE_PLANS,
    current: 1,
    variant: 'badge',
    label: 'Options de paiement disponibles',
    getAriaLabel: (_plan, shortName) => `Option de paiement ${shortName}`,
    onChange: fn(),
  },
  argTypes: {
    variant: {
      description: "`'badge'`, the smaller one of the widget, or `'modal'`.",
      control: 'inline-radio',
      options: ['badge', 'modal'],
    },
    current: {
      description: 'The white plan, from 0.',
      control: { type: 'number', min: 0 },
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
    getAriaLabel: { table: { disable: true } },
    describedBy: { table: { disable: true } },
    id: { table: { disable: true } },
    onChange: { table: { disable: true } },
  },
}

export default meta

type Story = StoryObj<PlanSelectorParams>

/** Hover shows a plan's text. A click, Tab or the arrows select it. */
export const Badge: Story = {}

/** 4x and 10x are out of reach. Hover or select them to read why. */
export const BadgeSomeNotEligible: Story = {
  args: {
    plans: [p2x, p3x, mockP4XAboveMaxDisplayPlan, mockP10XBelowMinDisplayPlan],
    current: 0,
  },
}

/** No plan is eligible, so every plan is greyed out. */
export const BadgeNotEligible: Story = {
  args: { plans: mockDisplayPlansNoneEligible, current: 1 },
}

/** Hover greys a plan, a click selects it. */
export const Modal: Story = {
  args: { variant: 'modal', plans: MODAL_PLANS },
}

/** The name of each kind of plan. */
export const ShortNames: Story = {
  args: {
    variant: 'modal',
    plans: [p1x, mockPayLater30DaysEligiblePlan, m1, p3x, p10x],
    current: 0,
  },
}

/** Past 12 plans, the white pill no longer slides. */
export const ManyPlans: Story = {
  args: {
    variant: 'modal',
    plans: Array.from({ length: 13 }, (_, index) => ({ ...p2x, installments_count: index + 2 })),
    current: 4,
  },
}

/** The automatic round. Reload the story to replay it. */
// Not snapshotted: a snapshot taken on load would be the Badge story's.
export const Rotation: StoryObj<HostArgs> = {
  args: { current: 0, transitionDelay: 5500 },
  argTypes: {
    transitionDelay: {
      description: 'Milliseconds between two plans. The widget waits 5500.',
      control: { type: 'number', min: 1000, step: 500 },
    },
  },
  parameters: { chromatic: { disableSnapshot: true } },
}

/** The blue focus ring. */
export const Focus: Story = {
  // The selected plan, since the focus selects in the badge.
  play: ({ canvasElement }) => {
    const root = canvasElement.querySelector('div')?.shadowRoot
    const plan = root?.querySelector<HTMLButtonElement>('button.plan.selected')
    plan?.focus({ focusVisible: true } as FocusOptions)
  },
}
