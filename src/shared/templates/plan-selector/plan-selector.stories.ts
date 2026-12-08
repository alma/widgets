import type { Meta, StoryObj } from '@storybook/web-components-vite'
import { html, nothing, render, unsafeCSS } from 'lit'
import { fn } from 'storybook/test'

// Defines <alma-eligibility-modal>, which the badge opens.
import '@/widgets/eligibility-modal/eligibility-modal.element'

import { createIntl } from '@/shared/i18n/create-intl'
import planSelectorStoryCss from '@/shared/templates/plan-selector/plan-selector.stories.css?inline'
import {
  type PlanSelectorParams,
  planSelectorStyles,
  planSelectorTemplate,
  type PlanSelectorTransition,
} from '@/shared/templates/plan-selector/plan-selector.template'
import {
  mockCards,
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

// The story CSS styles this class as the badge's CSS will.
const BADGE_CLASS = 'badge'

const BADGE_ARGS = { className: BADGE_CLASS, plans: BADGE_PLANS }

const INFO_ID = 'payment-info-text'

type HostArgs = PlanSelectorParams & {
  // Milliseconds between two plans of the badge's round, as the widget option. No round when unset.
  transitionDelay?: number
}

// The selector only says what the shopper did, so the story plays its parent. It renders into the
// same element each time, so the indicator slides and the focus stays. The badge shows the selected
// plan's text, and opens the real modal on a click.
const renderAsHost = (args: HostArgs, locale: string): HTMLElement => {
  const { transitionDelay, ...params } = args
  const intl = createIntl(locale)
  const isBadge = params.className === BADGE_CLASS
  const eligiblePlans = params.plans.filter((plan) => plan.eligible)
  const frame = document.createElement('div')
  frame.className = `root ${isBadge ? 'badge' : 'default'}-frame`
  // The transition control applies to the shopper's choices. The round ends with a fade anyway.
  const chosenTransition: PlanSelectorTransition = params.transition ?? 'slide'
  let current = params.current
  let transition = chosenTransition
  let isModalOpen = false
  let timer: ReturnType<typeof setTimeout> | undefined

  // A move of the shopper stops the round for good, as in 4.x.
  const select = (index: number): void => {
    clearTimeout(timer)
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

  const onSelect = (index: number): void => {
    params.onSelect?.(index)
    select(index)
  }

  // As the widget: a click selects, and opens the modal on an eligible plan.
  const onClick = (index: number): void => {
    params.onClick(index)
    select(index)
    if (isBadge && params.plans[index]?.eligible) {
      isModalOpen = true
      draw()
    }
  }

  const closeModal = (): void => {
    isModalOpen = false
    draw()
  }

  const draw = (): void => {
    const plan = params.plans[current]
    const selector = planSelectorTemplate(
      {
        ...params,
        current,
        transition,
        describedBy: isBadge ? INFO_ID : params.describedBy,
        // As the modal, the other stories select on a click or Enter only.
        onSelect: isBadge ? onSelect : undefined,
        onClick,
      },
      intl,
    )
    const info =
      isBadge && plan
        ? html`<div id=${INFO_ID} class="info">${paymentPlanInfoTextTemplate({ plan, intl })}</div>`
        : nothing
    const modal =
      isModalOpen && plan
        ? html`<alma-eligibility-modal
            .plans=${eligiblePlans}
            .initialPlanIndex=${eligiblePlans.indexOf(plan)}
            .purchaseAmount=${plan.purchase_amount}
            .cards=${mockCards}
            .locale=${locale}
            .onClose=${closeModal}
            .onDismiss=${closeModal}
          ></alma-eligibility-modal>`
        : nothing
    render(html`${selector}${info}${modal}`, frame)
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
 * The row of plans of the badge and the modal. The white pill marks the selected plan. The selector
 * only says what the shopper did, and each story plays the parent that decides.
 *
 * **Try it**
 *
 * - **Badge**: hover, Tab or the arrows select a plan. A click or Enter on an eligible plan also
 *   opens the modal. Greyed plans can be selected, and the text says why they're greyed.
 * - **Default**: as the modal, only a click or Enter selects a plan. Tab and the arrows move the
 *   focus.
 * - **Keyboard**: click next to the plans, then press Tab. A blue ring shows the focus.
 * - **Rotation**: the badge goes through every plan, then fades back to the first one. A hover, a
 *   click or a key stops it. Change the delay in Controls.
 */
const meta: Meta<PlanSelectorParams> = {
  tags: ['autodocs'],
  parameters: {
    shadowStyles: [planSelectorStyles, paymentPlanInfoTextStyles, unsafeCSS(planSelectorStoryCss)],
  },
  // The root class of the frame gives it the custom properties.
  render: (args, { globals }) => renderAsHost(args, globals.locale),
  args: {
    plans: MODAL_PLANS,
    current: 1,
    label: 'Options de paiement disponibles',
    getAriaLabel: (_plan, shortName) => `Option de paiement ${shortName}`,
    onSelect: fn(),
    onClick: fn(),
  },
  argTypes: {
    className: {
      description: "The parent's class. In these stories, `'badge'` gives the badge's look.",
      control: 'text',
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
  },
}

export default meta

type Story = StoryObj<PlanSelectorParams>

/** Hover, Tab or the arrows select a plan. A click or Enter opens the modal. */
export const Badge: Story = {
  args: BADGE_ARGS,
}

/** 4x and 10x are out of reach. Select them to read why. */
export const BadgeSomeNotEligible: Story = {
  args: {
    ...BADGE_ARGS,
    plans: [p2x, p3x, mockP4XAboveMaxDisplayPlan, mockP10XBelowMinDisplayPlan],
    current: 0,
  },
}

/** No plan is eligible, so every plan is greyed out. */
export const BadgeNotEligible: Story = {
  args: { ...BADGE_ARGS, plans: mockDisplayPlansNoneEligible },
}

/** No class and no onSelect, as the modal: a click or Enter selects. */
export const Default: Story = {}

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

/** The badge's automatic round. Reload the story to replay it. */
// Not snapshotted: a snapshot taken on load would be the Badge story's.
export const Rotation: StoryObj<HostArgs> = {
  args: { ...BADGE_ARGS, current: 0, transitionDelay: 5500 },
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
  args: BADGE_ARGS,
  // The selected plan, since the focus selects.
  play: ({ canvasElement }) => {
    const root = canvasElement.querySelector('div')?.shadowRoot
    const plan = root?.querySelector<HTMLButtonElement>('button.plan.selected')
    plan?.focus({ focusVisible: true } as FocusOptions)
  },
}
