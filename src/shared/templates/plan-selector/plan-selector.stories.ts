import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { render, unsafeCSS } from 'lit'
import { fn } from 'storybook/test'

import type { EligibilityPlanToDisplay } from '@/domain/plans.types'
import { createIntl } from '@/shared/i18n/create-intl'
import type { IntlShape } from '@/shared/i18n/i18n.types'
import planSelectorStoryCss from '@/shared/templates/plan-selector/plan-selector.stories.css?inline'
import {
  type PlanSelectorParams,
  planSelectorStyles,
  planSelectorTemplate,
  type PlanSelectorTransition,
} from '@/shared/templates/plan-selector/plan-selector.template'
import { mockDisplayPlansAllEligible, mockPayLater30DaysEligiblePlan } from '@/test/fixtures/plans'

const [p1x, m1, p2x, p3x, p4x, p10x] = mockDisplayPlansAllEligible

// The plans of the Figma frames.
const BADGE_PLANS = [p2x, p3x, p10x]
const MODAL_PLANS = [p2x, p3x, p4x, p10x]

const notEligible = (plan: EligibilityPlanToDisplay) => ({ ...plan, eligible: false })

type HostArgs = PlanSelectorParams & {
  // Milliseconds between two plans of the badge's round, as the widget option. No round when unset.
  transitionDelay?: number
}

// The badge and the modal hold the selected plan, so the story plays them. It renders into the same
// element each time, so the indicator slides and the focus stays.
const renderAsHost = (args: HostArgs, intl: IntlShape): HTMLElement => {
  const { transitionDelay, ...params } = args
  const frame = document.createElement('div')
  frame.className = `root ${params.variant}-frame`
  // The transition control applies to the shopper's choices. The round ends with a fade anyway.
  const chosenTransition: PlanSelectorTransition = params.transition ?? 'slide'
  let current = params.current
  let transition = chosenTransition
  let timer: ReturnType<typeof setTimeout> | undefined

  // A choice of the shopper stops the round for good, as in 4.x.
  const select = (index: number): void => {
    clearTimeout(timer)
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
    render(
      planSelectorTemplate(
        {
          ...params,
          current,
          transition,
          onSelect: (index) => {
            void params.onSelect(index)
            select(index)
          },
          onClick: (event, index) => {
            params.onClick(event, index)
            if (params.plans[index]?.eligible) select(index)
          },
          // Hover only greys a plan, but stops the round where it is.
          onHover: (index) => {
            params.onHover?.(index)
            clearTimeout(timer)
          },
        },
        intl,
      ),
      frame,
    )
  }

  // In the badge, selection follows the focus. onHover can't tell a focus from a hover.
  if (params.variant === 'badge') {
    frame.addEventListener('focusin', (event) => {
      const index = [...frame.querySelectorAll('button')].indexOf(event.target as HTMLButtonElement)
      if (params.plans[index]?.eligible) select(index)
    })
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
 * - **Mouse**: hover greys a plan. Click it to turn it white.
 * - **Keyboard**: click next to the plans, then press Tab. A blue ring shows the focus. The arrows,
 *   Home and End move it and turn the plan white. In the badge, Tab does too.
 * - **Rotation**: the badge goes through every plan, then fades back to the first one. A hover, a
 *   click or a key stops it. Change the delay in Controls.
 */
const meta: Meta<PlanSelectorParams> = {
  tags: ['autodocs'],
  parameters: { shadowStyles: [planSelectorStyles, unsafeCSS(planSelectorStoryCss)] },
  // The root class of the frame gives it the custom properties.
  render: (args, { globals }) => renderAsHost(args, createIntl(globals.locale)),
  args: {
    plans: BADGE_PLANS,
    current: 1,
    variant: 'badge',
    label: 'Options de paiement disponibles',
    getAriaLabel: (_plan, shortName) => `Option de paiement ${shortName}`,
    onSelect: fn(),
    onClick: fn(),
    onHover: fn(),
    onLeave: fn(),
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
    onSelect: { table: { disable: true } },
    onClick: { table: { disable: true } },
    onHover: { table: { disable: true } },
    onLeave: { table: { disable: true } },
  },
}

export default meta

type Story = StoryObj<PlanSelectorParams>

/** Hover greys a plan. A click, Tab or the arrows select it. */
export const Badge: Story = {}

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

/** No plan is eligible, so every plan is greyed out. */
export const BadgeNotEligible: Story = {
  args: { plans: BADGE_PLANS.map(notEligible), current: 2 },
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
  play: ({ canvasElement }) => {
    const root = canvasElement.querySelector('div')?.shadowRoot
    const plan = root?.querySelector<HTMLButtonElement>('button.plan')
    plan?.focus({ focusVisible: true } as FocusOptions)
  },
}
